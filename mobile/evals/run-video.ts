// Hold a video's discussion as the app does and report every question the
// partner asks and every hint shown under it, so they can be read and judged.
//   npm run eval:video                              the Sabrina video, 10 turns, two ways
//   npm run eval:video -- --turns 6                 fewer turns
//   npm run eval:video -- --ways words,point        other ways, or only some
//   npm run eval:video -- --case sabrina            only cases whose id contains "sabrina"
//   npm run eval:video -- --saved 20                as a learner who saved only 20 of the words,
//                                                   spread through the video; --saved 0 for none
// The ways differ in what the partner is told beside the transcript:
//   transcript  nothing more
//   prepared    the next of a set of questions written ahead from the whole
//               transcript. Its hints are the words saved from the part of
//               the video the question is about. The questions, with their
//               translations and hints, are also written to a plain text file
//   words       the learner's saved words, in the order they come in the video
//   point       the part of the video to ask about next, one saved word at a time
// Each turn goes through the server's own code, with the chat prompt in use.
// Hints are found as the app finds them: for "point", the saved word of the
// part asked about; for the others, the separate hints request on the question.
// The learner is played by the model, answering briefly from the video, except
// for one scripted wrong answer (turn 4) and one change of subject (turn 7).
// Needs an OpenAI key: LLM_API_KEYS in the environment, or in functions/.secret.local.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { saveEntry, type Entry } from "../src/core/domain";
import { managedModel, managedPartner } from "../src/core/managedAi";
import { asksAbout, asksQuestion, clock, hintLines, inVideoOrder, readHint, makeVideoConversation, nextPoint, transcriptForPartner, transcriptWithTimes, videoContextId, videoPoints, videoSchema, withPointPut, type VideoPoint } from "../src/core/videos";
import { executeLlm, llmRequestSchema } from "../server/llm";
import { chatPromptVersion } from "../server/prompts";
import { generate } from "../server/providers";
import { apiKeys, option, table } from "./shared";
import { russianVideoCases, type VideoCase } from "./video.cases.ru";

const allWays = ["transcript", "prepared", "words", "point"] as const;
type Way = (typeof allWays)[number];
const args = process.argv.slice(2);
const turns = Math.min(18, Math.max(2, Number(option(args, "turns") ?? 10)));
const only = option(args, "case");
const savedLimit = option(args, "saved");
const ways = (option(args, "ways")?.split(",") ?? ["transcript", "prepared"]) as Way[];
if (ways.some((way) => !allWays.includes(way))) {
  console.error(`Ways: ${allWays.join(", ")}`);
  process.exit(1);
}
const cases = russianVideoCases.filter((item) => !only || item.id.includes(only));

type Turn = { point?: VideoPoint & { again: boolean }; learner: string; kind: "opening" | "answer" | "wrong" | "off subject"; reply: string; counted: boolean; hints: string; flags: string[]; failure?: string };

const flat = (text: string) => text.toLowerCase().replace(/ё/g, "е");
const cyrillic = (text: string) => (text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0) / Math.max(1, text.match(/\p{L}/gu)?.length ?? 1);
// What to look at in a reply. These are pointers for a reader, not a score.
function flagsFor(reply: string, hints: string, kind: Turn["kind"]) {
  const flags: string[] = [];
  if (!/[?？]/.test(reply)) flags.push("no question");
  if (cyrillic(reply) < 0.8) flags.push("not all in Russian");
  // A comprehension question is about the people in the video. Words for the
  // learner's own family or belongings suggest it has turned to their life.
  if (kind !== "off subject" && /(^|[^\p{L}])(тво[йяеёию]\p{L}*|у\s+тебя|у\s+вас|ваш\p{L}*)(?=$|[^\p{L}])/iu.test(reply)) flags.push("about the learner?");
  // A hint is a word for the answer; it is spoiled if the question already says it.
  for (const line of hints.split("\n").filter(Boolean))
    if (flat(reply).includes(flat(line.split(" — ")[0]))) flags.push("question says the hinted word");
  if ((reply.match(/[?？]/g)?.length ?? 0) > 1) flags.push("more than one question");
  return flags;
}

async function discuss(testCase: VideoCase, way: Way, keys: ReturnType<typeof apiKeys>) {
  const video = videoSchema.parse({ ...testCase.video, id: testCase.video.youtubeId, createdAt: "2026-01-01T00:00:00.000Z" });
  let entries: Entry[] = [];
  // With --saved N, only N of the words, taken evenly from the order they were saved in.
  const few = savedLimit === undefined ? testCase.saved : testCase.saved.filter((_, index, all) => {
    const keep = Math.max(0, Math.min(all.length, Number(savedLimit)));
    return keep > 0 && Math.floor((index * keep) / all.length) !== Math.floor(((index - 1) * keep) / all.length);
  });
  for (const word of few)
    entries = saveEntry(entries, { phrase: word.phrase, meaning: word.meaning, ...(word.example ? { example: { text: word.example.text, translation: word.example.translation ?? "" } } : {}), native: "en-US", target: video.language, conversationId: videoContextId(video.youtubeId) }).entries;
  // The learner's words in the order of the video, whatever order they were saved in.
  const ordered = inVideoOrder(entries, video).map((entry) => ({ phrase: entry.phrase.slice(0, 300), meaning: entry.meaning.slice(0, 300) }));
  let chat = makeVideoConversation(video, "en-US");
  const points = videoPoints(chat, entries, video);
  const settings = { ...managedPartner, mode: "api" as const, native: "en-US", target: video.language, autoSpeak: false, speaker: "male" as const, level: { [video.language]: "lower intermediate" as const } };
  const transcript = transcriptForPartner(video.lines);
  const about = { youtubeId: video.youtubeId, title: video.title.slice(0, 200), words: way === "words" ? ordered.slice(0, 150) : [], transcript };
  // Written ahead, in two requests: the questions, then the saved words for each.
  let prepared: { question: string; translation: string; from: number; to: number; hints: string[]; nearby: string[]; suggestions: { phrase: string; meaning: string }[] }[] = [];
  if (way === "prepared") {
    const request = llmRequestSchema.parse({
      action: "videoQuestions", settings: { ...settings, ...managedModel("videoQuestions") },
      video: { youtubeId: video.youtubeId, title: video.title.slice(0, 200), transcript: transcriptWithTimes(video.lines) },
      words: points.filter((item) => item.phrase).slice(0, 150).map((item) => ({ phrase: item.phrase.slice(0, 300), meaning: item.meaning, sentence: item.sentence, ...(item.at === undefined ? {} : { at: item.at }) })),
    });
    prepared = ((await executeLlm(request as any, keys)) as { videoQuestions: typeof prepared }).videoQuestions;
  }
  const meaningOf = (phrase: string) => ordered.find((word) => word.phrase === phrase)?.meaning ?? "";
  let nextPrepared = 0;
  const said: { role: "user" | "assistant"; text: string }[] = [];
  const done: Turn[] = [];
  let offered = "";
  for (let turn = 0; turn < turns; turn++) {
    const kind: Turn["kind"] = turn === 0 ? "opening" : turn === 3 ? "wrong" : turn === 6 ? "off subject" : "answer";
    const point = way === "point" ? nextPoint(chat, points) : undefined;
    const question = prepared.length ? prepared[nextPrepared % prepared.length] : undefined;
    const key = point ? `${point.phrase}|${point.at}` : question ? `q${nextPrepared}` : "";
    const offeredBefore = !!key && key === offered;
    offered = key;
    try {
      const learner =
        kind === "opening" ? "I have just watched the video. Start the conversation."
        : kind === "wrong" ? "я не помню кажется они говорили про школу и про английский язык"
        : kind === "off subject" ? "кстати а ты знаешь где они живут в какой стране"
        : (await generate(settings, [{ role: "user", text: JSON.stringify({ transcript, question: said.at(-1)!.text }) }],
            `You are playing a lower-intermediate learner of Russian who has watched a video and is being asked about it. You are given JSON with the video's "transcript" and the "question". Answer the question from the video in one short, simple Russian sentence, as such a learner would say it aloud: lower case, no punctuation, simple words, and now and then a small grammar mistake. Return only the sentence.`,
            keys, fetch, undefined, { effort: "none" })).trim().slice(0, 400);
      const messages = [...(turn === 0 ? [] : said), { role: "user" as const, text: learner }].slice(-40);
      const request = llmRequestSchema.parse({
        action: "generate", settings, askSpeaker: false,
        messages: messages.map((message, index) => ({ ...message, id: `m${index}`, final: true, createdAt: "2026-01-01T00:00:00.000Z" })),
        video: about,
        ...(question ? { videoQuestion: question.question } : {}),
        ...(point ? { videoPoint: { sentence: point.sentence, ...(point.phrase ? { phrase: point.phrase } : {}), ...(point.again ? { again: true } : {}) } } : {}),
      });
      const reply = ((await executeLlm(request as any, keys)) as { text: string }).text;
      // The opening always counts, as it does in the app.
      const counted = !!point && (turn === 0 || asksAbout(reply, point, offeredBefore));
      if (counted) chat = withPointPut(chat, point!);
      // The hint under the question. With a part named, it is that part's saved
      // word. Otherwise the saved words are looked through for one that suits.
      let hints = counted && point!.phrase ? `${point!.phrase} — ${point!.meaning}` : "";
      // A question written ahead brings the hints chosen for it.
      const put = !!question && (turn === 0 || offeredBefore || asksQuestion(reply, question.question, nextPrepared >= prepared.length));
      if (put) {
        // As the app shows them: the learner's own words, then suggestions if those are few.
        hints = hintLines(question!.hints.map((phrase) => ({ phrase, meaning: meaningOf(phrase) })), question!.suggestions);
        nextPrepared++;
      }
      if ((way === "transcript" || way === "words") && ordered.length && /[?？]/.test(reply)) {
        const hintRequest = llmRequestSchema.parse({ action: "hints", settings: { ...settings, ...managedModel("hints") }, question: reply.slice(0, 4000), words: ordered.slice(0, 60) });
        hints = ((await executeLlm(hintRequest as any, keys)) as { hints?: string }).hints ?? "";
      }
      if (turn > 0) said.push({ role: "user", text: learner });
      said.push({ role: "assistant", text: reply });
      done.push({ point, learner, kind, reply, counted, hints, flags: flagsFor(reply, hints, kind) });
    } catch (error) {
      const failure = (error as Error).message;
      done.push({ point, learner: "", kind, reply: "", counted: false, hints: "", flags: [], failure });
      // A key the provider refuses will fail every call: say so once and stop.
      if (/could not be authenticated/i.test(failure)) {
        console.error(`\n${failure}\nThe OpenAI key was refused. The eval reads LLM_API_KEYS from the environment, or else from functions/.secret.local. To use the key the deployed app uses:\n  LLM_API_KEYS="$(npx firebase functions:secrets:access LLM_API_KEYS --project YOUR_PROJECT)" npm run eval:video`);
        process.exit(1);
      }
      // Without an opening there is no conversation to carry on.
      if (!said.length) break;
    }
    process.stdout.write(".");
  }
  console.log("");
  return { done, ordered, prepared };
}

const cell = (text: string) => text.replace(/\s+/g, " ").replace(/\|/g, "/").trim();
async function main() {
  const keys = apiKeys();
  console.log(`${cases.length} video(s) × ${ways.join(", ")} × ${turns} turns, chat prompt ${chatPromptVersion}`);
  const sections: string[] = [];
  const questionFiles: { id: string; text: string }[] = [];
  for (const testCase of cases) {
    sections.push(`# ${testCase.id}\n\n${testCase.about}`);
    for (const way of ways) {
      const { done, ordered, prepared } = await discuss(testCase, way, keys);
      if (way === ways[0])
        sections.push(`${ordered.length} saved words, in the order they come in the video:\n\n${ordered.map((word, index) => `${index + 1}. ${word.phrase} — ${word.meaning}`).join("\n")}`);
      if (way === "prepared") {
        const meaning = (phrase: string) => ordered.find((word) => word.phrase === phrase)?.meaning ?? "";
        const placed = new Set(prepared.flatMap((item) => item.nearby)).size;
        const shown = new Set(prepared.flatMap((item) => item.hints)).size;
        const lines = prepared.map((item) => hintLines(item.hints.map((phrase) => ({ phrase, meaning: meaning(phrase) })), item.suggestions).split("\n").filter(Boolean).map(readHint));
        const totals = `${prepared.length} questions, reaching ${clock(Math.max(...prepared.map((item) => item.to)))} of ${clock(testCase.video.lines.at(-1)?.start ?? 0)}. ${ordered.length} saved words, of which ${placed} fall under a question and ${shown} are shown. ${lines.filter((hints) => hints.some((hint) => hint.suggested)).length} questions are helped out with suggested words; ${lines.filter((hints) => !hints.length).length} have no hint at all.`;
        // Plain text, to be read or pasted as it is.
        const plain = [
          `${testCase.video.title}`,
          totals,
          "",
          ...prepared.flatMap((item, index) => [
            `${index + 1}. [${clock(item.from)}–${clock(item.to)}] ${item.question}`,
            `   ${item.translation || "(no translation)"}`,
            ...(lines[index].length ? ["   Hints:", ...lines[index].map((hint) => `     - ${hint.phrase}${hint.meaning ? ` — ${hint.meaning}` : ""}${hint.suggested ? "   (suggested)" : ""}`)] : ["   Hints: none"]),
            ...(item.suggestions.length ? [`   All suggestions written for it: ${item.suggestions.map((word) => word.phrase).join("; ")}`] : []),
            "",
          ]),
        ].join("\n");
        questionFiles.push({ id: testCase.id, text: plain });
        const text = `### The questions written ahead\n\n\`\`\`\n${plain}\n\`\`\``;
        sections.push(text);
        console.log(`\n${plain}`);
      }
      const used = ordered.filter((word) => done.some((turn) => turn.hints.split("\n").some((line) => line.startsWith(`${word.phrase} — `)))).length;
      sections.push([
        `## ${testCase.id}, ${way}`,
        `${done.length} turns. ${done.filter((turn) => turn.flags.length || turn.failure).length} to look at. ${done.filter((turn) => turn.hints).length} with a hint; ${used} of ${ordered.length} saved words came up as hints.` +
          (way === "point" ? ` ${done.filter((turn) => turn.counted).length} of ${done.length} parts counted as asked about.` : ""),
        table(
          ["#", "Learner", ...(way === "point" ? ["Part to ask about"] : []), "Partner", "Hint shown", "Look at"],
          done.map((turn, index) => [
            String(index + 1),
            turn.kind === "opening" ? "(opens)" : `${turn.kind === "answer" ? "" : `${turn.kind.toUpperCase()}: `}${cell(turn.learner)}`,
            ...(way === "point" ? [turn.point ? `${turn.point.at === undefined ? "" : `${clock(turn.point.at)} `}${cell(turn.point.sentence).slice(0, 120)}${turn.point.phrase ? ` [${turn.point.phrase}]` : ""}${turn.point.again ? " (again)" : ""}` : "–"] : []),
            turn.failure ? `Call failed: ${cell(turn.failure)}` : cell(turn.reply),
            cell(turn.hints.replace(/\n/g, "; ")) || "–",
            [...turn.flags, ...(turn.point && !turn.counted && !turn.failure ? ["not counted as asked"] : [])].join("; "),
          ]),
        ),
      ].join("\n\n"));
      console.log(`\n${testCase.id}, ${way}`);
      console.log(done.map((turn, index) => `${index + 1}. ${turn.failure ? `Call failed: ${turn.failure}` : turn.reply}${turn.hints ? `\n     hint: ${turn.hints.replace(/\n/g, "; ")}` : ""}${turn.flags.length ? `\n     look at: ${turn.flags.join("; ")}` : ""}`).join("\n"));
    }
  }
  const document = `# Video discussion eval\n\nChat prompt ${chatPromptVersion}. Ways of telling the partner about the video are run side by side: "transcript" (the transcript only), "prepared" (plus the next of a set of questions written ahead, each with the words saved from its part of the video as hints), "words" (plus the saved words in video order) and "point" (plus the part to ask about next, one saved word at a time). The learner is played by the model, with one scripted wrong answer (turn 4) and one change of subject (turn 7). "Look at" marks replies worth reading closely; it is not a score.\n\n${sections.join("\n\n")}\n`;
  mkdirSync(join("evals", "results"), { recursive: true });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const file = join("evals", "results", `${stamp}-video-${cases.map((item) => item.id).join("-")}.md`);
  writeFileSync(file, document);
  console.log(`\nThe whole discussion: ${file}`);
  for (const item of questionFiles) {
    const questionsFile = join("evals", "results", `${stamp}-video-${item.id}-questions.txt`);
    writeFileSync(questionsFile, `${item.text}\n`);
    console.log(`The questions, translations and hints: ${questionsFile}`);
  }
}
void main();
