// Hold a video's discussion as the app does, and report the questions written
// for it, their hints, and what the coach does with them.
//   npm run eval:video                      the Sabrina video, 10 turns
//   npm run eval:video -- --turns 6         fewer turns
//   npm run eval:video -- --saved 20        as a learner who saved only 20 of the words; 0 for none
//   npm run eval:video -- --plain           also run with no questions written, the transcript alone
//   npm run eval:video -- --case sabrina    only cases whose id contains "sabrina"
// Two steps, through the server's own code with the prompts in use:
//   1. the question writer is given the transcript, with the learner's saved
//      phrases marked in it, and writes the questions with their hints;
//   2. the chat partner, as the learner's coach, is given those questions and
//      takes the learner through them, saying which one each reply asks.
// The learner is played by the model, answering briefly from the video, except
// for one scripted wrong answer (turn 4) and one change of subject (turn 7).
// The questions, translations and hints are also written to a plain text file.
// Needs an OpenAI key: LLM_API_KEYS in the environment, or in functions/.secret.local.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { managedModel, managedPartner } from "../src/core/managedAi";
import { coachHints, readHint, transcriptForPartner, transcriptWithHighlights, videoSchema, type CoachQuestion } from "../src/core/videos";
import { executeLlm, llmRequestSchema } from "../server/llm";
import { chatPromptVersion, stepPromptVersion } from "../server/prompts";
import { generate } from "../server/providers";
import { apiKeys, option, table } from "./shared";
import { allVideoCases, russianVideoCases, type VideoCase } from "./video.cases.ru";

const args = process.argv.slice(2);
const turns = Math.min(18, Math.max(2, Number(option(args, "turns") ?? 10)));
const only = option(args, "case");
const savedLimit = option(args, "saved");
const plainToo = args.includes("--plain");
// Sabrina unless a case is named; any exported video can be named.
const cases = only ? allVideoCases.filter((item) => item.id.includes(only)) : russianVideoCases;

type Turn = { learner: string; kind: "opening" | "answer" | "wrong" | "off subject"; reply: string; number?: number; hints: string; flags: string[]; failure?: string };
type Written = { question: string; translation: string; hints: { phrase: string; meaning: string }[] };

const cyrillic = (text: string) => (text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0) / Math.max(1, text.match(/\p{L}/gu)?.length ?? 1);
// What to look at in a reply. These are pointers for a reader, not a score.
function flagsFor(reply: string, kind: Turn["kind"], coached: boolean, number?: number) {
  const flags: string[] = [];
  if (!/[?？]/.test(reply)) flags.push("no question");
  else if (coached && !number) flags.push("asked a question of its own");
  if (cyrillic(reply) < 0.8) flags.push("not all in Russian");
  if (kind !== "off subject" && /(^|[^\p{L}])(тво[йяеёию]\p{L}*|у\s+тебя|у\s+вас|ваш\p{L}*)(?=$|[^\p{L}])/iu.test(reply)) flags.push("about the learner?");
  if ((reply.match(/[?？]/g)?.length ?? 0) > 1) flags.push("more than one question");
  return flags;
}

async function discuss(testCase: VideoCase, saved: string[], written: Written[], keys: ReturnType<typeof apiKeys>): Promise<Turn[]> {
  const video = videoSchema.parse({ ...testCase.video, id: testCase.video.youtubeId, createdAt: "2026-01-01T00:00:00.000Z" });
  const settings = { ...managedPartner, mode: "api" as const, native: "en-US", target: video.language, autoSpeak: false, speaker: "male" as const, level: { [video.language]: "lower intermediate" as const } };
  const transcript = transcriptForPartner(video.lines);
  const about = { youtubeId: video.youtubeId, title: video.title.slice(0, 200), words: [], transcript };
  const said: { role: "user" | "assistant"; text: string }[] = [];
  const asked = new Set<number>();
  const done: Turn[] = [];
  for (let turn = 0; turn < turns; turn++) {
    const kind: Turn["kind"] = turn === 0 ? "opening" : turn === 3 ? "wrong" : turn === 6 ? "off subject" : "answer";
    try {
      const learner =
        kind === "opening" ? "I have just watched the video. Start the conversation."
        : kind === "wrong" ? "я не помню кажется они говорили про школу и про английский язык"
        : kind === "off subject" ? "кстати а ты знаешь где они живут в какой стране"
        : (await generate(settings, [{ role: "user", text: JSON.stringify({ transcript, question: said.at(-1)!.text }) }],
            `You are playing a lower-intermediate learner of Russian who has watched a video and is being asked about it. You are given JSON with the video's "transcript" and the "question". Answer the question from the video in one or two short, simple Russian sentences, as such a learner would say them aloud: lower case, no punctuation, simple words, and now and then a small grammar mistake. Return only the answer.`,
            keys, fetch, undefined, { effort: "none" })).trim().slice(0, 400);
      const messages = [...(turn === 0 ? [] : said), { role: "user" as const, text: learner }].slice(-40);
      const request = llmRequestSchema.parse({
        action: "generate", settings, askSpeaker: false,
        messages: messages.map((message, index) => ({ ...message, id: `m${index}`, final: true, createdAt: "2026-01-01T00:00:00.000Z" })),
        video: about,
        ...(written.length ? { videoQuestions: written.map((item) => item.question), ...(asked.size && asked.size < written.length ? { videoAsked: [...asked] } : {}) } : {}),
      });
      const result = (await executeLlm(request as any, keys)) as { text: string; question?: number };
      const question = result.question ? written[result.question - 1] : undefined;
      if (result.question && question) asked.add(result.question);
      // As the app shows them under the reply.
      const hints = question ? coachHints({ phrase: "", meaning: "", ...question } as CoachQuestion, saved) : "";
      if (turn > 0) said.push({ role: "user", text: learner });
      said.push({ role: "assistant", text: result.text });
      done.push({ learner, kind, reply: result.text, number: question ? result.question : undefined, hints, flags: flagsFor(result.text, kind, written.length > 0, question ? result.question : undefined) });
    } catch (error) {
      const failure = (error as Error).message;
      done.push({ learner: "", kind, reply: "", hints: "", flags: [], failure });
      // A key the provider refuses will fail every call: say so once and stop.
      if (/could not be authenticated/i.test(failure)) {
        console.error(`\n${failure}\nThe OpenAI key was refused. The eval reads LLM_API_KEYS from the environment, or else from functions/.secret.local. To use the key the deployed app uses:\n  LLM_API_KEYS="$(npx firebase functions:secrets:access LLM_API_KEYS --project YOUR_PROJECT)" npm run eval:video`);
        process.exit(1);
      }
      if (!said.length) break;
    }
    process.stdout.write(".");
  }
  console.log("");
  return done;
}

const cell = (text: string) => text.replace(/\s+/g, " ").replace(/\|/g, "/").trim();
async function main() {
  const keys = apiKeys();
  console.log(`${cases.length} video(s), ${turns} turns, chat prompt ${chatPromptVersion}, question writer ${stepPromptVersion}`);
  const sections: string[] = [];
  const files: { id: string; text: string }[] = [];
  for (const testCase of cases) {
    const video = videoSchema.parse({ ...testCase.video, id: testCase.video.youtubeId, createdAt: "2026-01-01T00:00:00.000Z" });
    // With --saved N, only N of the words, taken evenly from the order they were saved in.
    const saved = (savedLimit === undefined ? testCase.saved : testCase.saved.filter((_, index, all) => {
      const keep = Math.max(0, Math.min(all.length, Number(savedLimit)));
      return keep > 0 && Math.floor((index * keep) / all.length) !== Math.floor(((index - 1) * keep) / all.length);
    })).map((word) => word.phrase);
    // Step 1: the questions, written from the transcript with the highlights marked.
    const marked = transcriptWithHighlights(video.lines, saved);
    const request = llmRequestSchema.parse({
      action: "videoQuestions", settings: { ...managedPartner, ...managedModel("videoQuestions"), mode: "api", native: "en-US", target: video.language, autoSpeak: false },
      video: { youtubeId: video.youtubeId, title: video.title.slice(0, 200), transcript: marked },
    });
    const written = ((await executeLlm(request as any, keys)) as { videoQuestions: Written[] }).videoQuestions;
    const lines = written.map((item) => coachHints({ phrase: "", meaning: "", ...item } as CoachQuestion, saved).split("\n").filter(Boolean).map(readHint));
    const mine = lines.flat().filter((hint) => !hint.suggested).length;
    const totals = `${written.length} questions, ${lines.flat().length} hints. ${saved.length} phrases highlighted (${marked.match(/\[\[/g)?.length ?? 0} places marked in the transcript); ${mine} hints hold one of them. ${lines.filter((hints) => !hints.length).length} questions have no hint.`;
    const plain = [
      testCase.video.title,
      totals,
      "",
      ...written.flatMap((item, index) => [
        `${index + 1}. ${item.question}`,
        `   ${item.translation || "(no translation)"}`,
        ...(lines[index].length ? ["   Hints:", ...lines[index].map((hint) => `     - ${hint.phrase}${hint.meaning ? ` — ${hint.meaning}` : ""}${hint.suggested ? "" : "   (yours)"}`)] : ["   Hints: none"]),
        "",
      ]),
    ].join("\n");
    files.push({ id: testCase.id, text: plain });
    console.log(`\n${plain}`);
    sections.push(`# ${testCase.id}\n\n${testCase.about}\n\n### The questions written for it\n\n\`\`\`\n${plain}\n\`\`\``);
    // Step 2: the coach takes the learner through them.
    for (const coached of plainToo ? [true, false] : [true]) {
      const done = await discuss(testCase, saved, coached ? written : [], keys);
      const numbers = done.flatMap((turn) => (turn.number ? [turn.number] : []));
      sections.push([
        `## ${testCase.id}, ${coached ? "with the coach" : "the transcript alone"}`,
        `${done.length} turns. ${done.filter((turn) => turn.flags.length || turn.failure).length} to look at.` + (coached ? ` Questions asked, in order: ${numbers.join(", ") || "none"}.` : ""),
        table(
          ["#", "Learner", "Partner", ...(coached ? ["Question", "Hints shown"] : []), "Look at"],
          done.map((turn, index) => [
            String(index + 1),
            turn.kind === "opening" ? "(opens)" : `${turn.kind === "answer" ? "" : `${turn.kind.toUpperCase()}: `}${cell(turn.learner)}`,
            turn.failure ? `Call failed: ${cell(turn.failure)}` : cell(turn.reply),
            ...(coached ? [turn.number ? String(turn.number) : "–", cell(turn.hints.replace(/\n/g, "; ")) || "–"] : []),
            turn.flags.join("; "),
          ]),
        ),
      ].join("\n\n"));
      console.log(`\n${testCase.id}, ${coached ? "with the coach" : "the transcript alone"}`);
      console.log(done.map((turn, index) => `${index + 1}. ${turn.failure ? `Call failed: ${turn.failure}` : turn.reply}${turn.number ? `\n     question ${turn.number}; hints: ${turn.hints.replace(/\n/g, "; ") || "none"}` : ""}${turn.flags.length ? `\n     look at: ${turn.flags.join("; ")}` : ""}`).join("\n"));
    }
  }
  const document = `# Video discussion eval\n\nChat prompt ${chatPromptVersion}, question writer ${stepPromptVersion}. The questions are written first, from the transcript with the learner's highlights marked; the coach is then given them and takes the learner through them. The learner is played by the model, with one scripted wrong answer (turn 4) and one change of subject (turn 7). "Look at" marks replies worth reading closely; it is not a score.\n\n${sections.join("\n\n")}\n`;
  mkdirSync(join("evals", "results"), { recursive: true });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const file = join("evals", "results", `${stamp}-video-${cases.map((item) => item.id).join("-")}.md`);
  writeFileSync(file, document);
  console.log(`\nThe whole discussion: ${file}`);
  for (const item of files) {
    const questionsFile = join("evals", "results", `${stamp}-video-${item.id}-questions.txt`);
    writeFileSync(questionsFile, `${item.text}\n`);
    console.log(`The questions, translations and hints: ${questionsFile}`);
  }
}
void main();
