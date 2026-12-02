// Prompt lab: a local page for checking one prompt against another.
//   cd prompt-lab && npm start      then open http://localhost:4477
// It lives beside the mobile app, not in it, and reads the app's prompts and
// eval cases from ../mobile. It is run from the mobile folder (npm start does
// that), so the app's own packages and its local key file are found.
// Pick a kind of prompt, an input, and a version on each side of a split
// screen; run both and read what each produces, side by side. The wording of
// a version can be changed on the page before running, to try an idea without
// writing a new version file. Nothing here is part of the app or is deployed.
// Running needs an OpenAI key, in prompt-lab/.env (see .env.example). Without
// one the prompts can still be read and compared.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { managedModel, managedPartner } from "../mobile/src/core/managedAi";
import { parseChatReply } from "../mobile/src/core/corrections";
import { bundledGrammarTopics, grammarPracticeSchema } from "../mobile/src/core/grammar";
import { spokenMessage } from "../mobile/src/core/speechText";
import { coachHints, readHint, transcriptWithHighlights, videoSchema, type CoachQuestion } from "../mobile/src/core/videos";
import { chatInstruction, llmRequestSchema, parseKeys } from "../mobile/server/llm";
import { chatPrompts, chatPromptVersion, drillPrompts, drillPromptVersion, grammarPrompts, grammarPromptVersion, stepPrompts, stepPromptVersion, tagsPrompts, tagsPromptVersion, themesPrompts, themesPromptVersion, themesCheckPrompts, themesCheckPromptVersion, startersPrompts, startersPromptVersion } from "../mobile/server/prompts";
import { allTags, knownTags, wordTypes } from "../mobile/src/core/tags";
import { applyThemesCheck, readThemes, seedThemes, themesCheckMessage, themesMessage, unthemed } from "../mobile/src/core/themes";
import { drillBatch, itemBlock, lessonForWriter, soundItems, usesWord, wordsForDrill } from "../mobile/src/core/drills";
import { generate } from "../mobile/server/providers";
import { chatSchemaFormat, drillItemsSchemaFormat, grammarChatSchemaFormat, videoQuestionsSchemaFormat, wordTagsSchemaFormat, themesSchemaFormat, themesCheckSchemaFormat, startersSchemaFormat } from "../mobile/server/schemas";
import { judge } from "../mobile/evals/checks";
import { russianCases } from "../mobile/evals/cases.ru";
import { allVideoCases as russianVideoCases } from "../mobile/evals/video.cases.ru";

const port = Number(process.env.PORT ?? 4477);
const native = "English", target = "Русский";

// The key is looked for in this order: the environment, prompt-lab/.env,
// then the app's local key file. In .env either line will do:
//   OPENAI_API_KEY=sk-...
//   LLM_API_KEYS={"openai":"sk-..."}
function fromFile(path: string, name: string) {
  try {
    const value = readFileSync(path, "utf8").match(new RegExp(`^\\s*${name}\\s*=\\s*(.*?)\\s*$`, "m"))?.[1] ?? "";
    // Quotes around the whole value are allowed, as in most .env files.
    return /^(["']).*\1$/.test(value) && !value.startsWith("{") ? value.slice(1, -1) : value.replace(/^'(\{.*\})'$/, "$1");
  } catch {
    return "";
  }
}
function keys() {
  const env = join(__dirname, ".env");
  const plain = process.env.OPENAI_API_KEY || fromFile(env, "OPENAI_API_KEY");
  const raw = process.env.LLM_API_KEYS || fromFile(env, "LLM_API_KEYS") || (plain ? JSON.stringify({ openai: plain }) : "") || fromFile(join("functions", ".secret.local"), "LLM_API_KEYS");
  const parsed = parseKeys(raw);
  if (!parsed.openai) throw new Error("No OpenAI key found. Put OPENAI_API_KEY=sk-... in prompt-lab/.env and start the lab again.");
  return parsed;
}

const grammarTopics = bundledGrammarTopics("ru-RU");
// The kinds of prompt that can be compared. Each knows its versions, the
// inputs it can be run on, the wording of a version, and how to run it.
type Version = string;
const number = (version: Version) => Number(version.slice(1));
// Only versions that take the same input and give the same shape of output
// can be put side by side: for the question writer that is v5 onwards.
const questionVersions = Object.keys(stepPrompts).filter((version) => number(version) >= 5);
// Themes a learner might already have, for trying whether they are taken up.
const someThemes = ["parenting", "dealing with emotions", "describing children's behaviour", "talking about children", "adjectives for describing people", "work and money", "travel and holidays"];
// A text to find themes in, with no themes yet, with a few an earlier
// conversation might have left, or with the set a learner is started off with.
const themeSets: Record<string, string[]> = { none: [], some: someThemes, seed: seedThemes };
// The texts there are to find themes in: each video exported with the words
// saved from it, and each saved conversation exported with its words, where a
// summary or script of what was said stands in for the text
// (see mobile/scripts/export-video-words.ts, with `every`).
type ThemeText = { id: string; title: string; text: string; words: { phrase: string; meaning: string }[]; kind: "video" | "conversation" };
function themeTexts(): ThemeText[] {
  const folder = join("evals", "fixtures");
  const talks = readdirSync(folder).filter((file) => file.endsWith(".talk.json")).sort().flatMap((file): ThemeText[] => {
    try {
      const talk = JSON.parse(readFileSync(join(folder, file), "utf8")) as { title: string; text: string; words: { phrase: string; meaning: string }[] };
      return talk.words?.length && talk.text ? [{ id: file.slice(0, -".talk.json".length), title: talk.title, text: talk.text, words: talk.words.map((word) => ({ phrase: word.phrase, meaning: word.meaning })), kind: "conversation" }] : [];
    } catch {
      return [];
    }
  });
  return [
    ...russianVideoCases.filter((item) => item.saved.length).map((item): ThemeText => ({
      id: item.id, title: item.video.title, kind: "video",
      text: item.video.lines.map((line) => line.text.trim()).filter(Boolean).join(" "),
      words: item.saved.map((word) => ({ phrase: word.phrase, meaning: word.meaning })),
    })),
    ...talks,
  ];
}
const themeInputs = themeTexts().flatMap((item) => [
  { id: `${item.id}|seed`, name: `${item.title} — ${item.words.length} saved words, with the ${seedThemes.length} starter themes`, about: `${item.kind === "video" ? "A video's whole text" : "A saved conversation, by its summary or script,"} and every word saved from it. The learner has the themes every learner is started off with: ${seedThemes.join(", ")}.` },
  { id: `${item.id}|none`, name: `${item.title} — ${item.words.length} saved words, no themes yet`, about: "The learner has no themes yet, so all are new." },
  { id: `${item.id}|some`, name: `${item.title} — ${item.words.length} saved words, with ${someThemes.length} themes already`, about: `The learner already has these themes, from other conversations: ${someThemes.join(", ")}. They should be used where they fit, and new ones added only where needed.` },
]);
const families = {
  chat: {
    name: "Chat partner",
    versions: Object.keys(chatPrompts),
    current: chatPromptVersion as string,
    inputs: [
      { id: "custom", name: "Something I type" },
      ...russianCases.map((item) => ({ id: item.id, name: `${item.id} — ${item.turn}`, about: item.about })),
    ],
    text: (version: Version) => chatPrompts[version as keyof typeof chatPrompts](native, target, { speaker: "male" }),
  },
  questions: {
    name: "Video questions",
    versions: questionVersions,
    current: stepPromptVersion as string,
    inputs: russianVideoCases.flatMap((item) => [
      { id: `${item.id}|all`, name: `${item.video.title} — all ${item.saved.length} saved phrases`, about: item.about },
      { id: `${item.id}|20`, name: `${item.video.title} — 20 saved phrases`, about: item.about },
      { id: `${item.id}|0`, name: `${item.video.title} — nothing saved`, about: item.about },
    ]),
    text: (version: Version) => (stepPrompts[version as keyof typeof stepPrompts] as { videoQuestions: (native: string, target: string) => string }).videoQuestions(native, target),
  },
  tags: {
    name: "Word tags",
    versions: Object.keys(tagsPrompts),
    current: tagsPromptVersion as string,
    inputs: wordLists().flatMap((list) => [
      { id: `${list.id}|50`, name: `50 of the ${list.words.length} words in "${list.id}"`, about: "Taken evenly through the list. Sent as the app sends them, 25 to a request." },
      ...(list.words.length > 50 ? [{ id: `${list.id}|${list.words.length}`, name: `All ${list.words.length} words in "${list.id}"`, about: "Sent as the app sends them, 25 to a request." }] : []),
    ]),
    text: (version: Version) => tagsPrompts[version as keyof typeof tagsPrompts](native, target),
  },
  // A grammar lesson is the lesson base prompt with a topic's own lesson
  // added to it. What is compared and changed here is the topic's lesson, so
  // the wording shown is the chosen topic's; the version is the base prompt
  // it is run with. "Everything the model is given" shows both together.
  grammar: {
    name: "Grammar lesson",
    versions: Object.keys(grammarPrompts),
    current: grammarPromptVersion as string,
    wordingFollowsInput: true,
    inputs: grammarTopics.map((topic) => ({ id: topic.id, name: topic.title, about: `${topic.description} Shows the lesson's opening; type what the learner says to see the next turn as well.` })),
    text: (_version: Version, input = "") => (grammarTopics.find((topic) => topic.id === input) ?? grammarTopics[0]).prompt,
  },
  // The items of a grammar drill, written in one go for a topic. What is
  // compared is the writer's prompt; the topic is the input.
  drill: {
    name: "Drill items",
    versions: Object.keys(drillPrompts),
    current: drillPromptVersion as string,
    // A topic alone, or with saved words for the writer to build items around
    // (version 1 on; version 0 is not told what they are for).
    inputs: grammarTopics.filter((topic) => topic.point).flatMap((topic) => [
      { id: topic.id, name: topic.title, about: `${topic.description} Writes the ${drillBatch} items a session of this drill opens with.` },
      // Only lists that have been tagged: an untagged one cannot be chosen from by case.
      ...wordLists().filter((list) => list.words.some((word) => word.tags?.length)).map((list) => {
        const words = wordsForDrill(list.words, topic.id);
        const inCase = list.words.some((word) => word.tags?.includes(topic.id.split("-")[0]));
        return { id: `${topic.id}|${list.id}`, name: `${topic.title} — with ${words.length} saved words from "${list.id}"`, about: `${topic.description} The writer is also given ${inCase ? `every word and phrase in "${list.id}" tagged ${topic.id.split("-")[0]}: ${words.length}` : `${words.length} of the words in "${list.id}", none of which is tagged ${topic.id.split("-")[0]}`}.` };
      }),
    ]),
    text: (version: Version) => drillPrompts[version as keyof typeof drillPrompts](native, target, drillBatch),
  },
  // The themes a conversation's saved words belong to. Each text can be run
  // with no themes yet, or with a set an earlier conversation might have left,
  // to see whether those are taken up where they fit.
  themes: {
    name: "Themes for saved words",
    versions: Object.keys(themesPrompts),
    current: themesPromptVersion as string,
    inputs: themeInputs,
    text: (version: Version) => themesPrompts[version as keyof typeof themesPrompts](native, target),
  },
  // The second job: a check of the themes the first job made. The first job
  // is run as the app would run it, and the wording compared here is the check's.
  themesCheck: {
    name: "Themes, then the check",
    versions: Object.keys(themesCheckPrompts),
    current: themesCheckPromptVersion as string,
    inputs: themeInputs,
    text: (version: Version) => themesCheckPrompts[version as keyof typeof themesCheckPrompts](native, target),
  },
  // Questions a friend might ask, to open a new chat on a lesson or a theme.
  starters: {
    name: "Conversation starters",
    versions: Object.keys(startersPrompts),
    current: startersPromptVersion as string,
    inputs: [
      { id: "lessons", name: "Your lessons: every exported text, with some of its saved words", about: "Each video or saved conversation by its title, with the first twelve words saved from it." },
      { id: "themes", name: "The starter themes, by name alone", about: "In the app a theme comes with a few of its words; here there are none, so this shows what the name alone gives." },
    ],
    text: (version: Version) => startersPrompts[version as keyof typeof startersPrompts](native, target),
  },
};
type Family = keyof typeof families;

// Saved words to tag: every list of words that has been exported, the whole
// dictionary or one video's (see mobile/scripts/export-video-words.ts).
type SavedWord = { phrase: string; meaning: string; example?: { text: string }; tags?: string[] };
function wordLists(): { id: string; words: SavedWord[] }[] {
  const folder = join("evals", "fixtures");
  return readdirSync(folder).filter((file) => file.endsWith(".words.json")).sort().flatMap((file) => {
    try {
      const words = JSON.parse(readFileSync(join(folder, file), "utf8")) as SavedWord[];
      return words.length ? [{ id: file.slice(0, -".words.json".length), words }] : [];
    } catch {
      return [];
    }
  });
}
// Some of a list, taken evenly through it.
const spread = <T,>(all: T[], keep: number) => all.filter((_, index) => Math.floor((index * keep) / all.length) !== Math.floor(((index - 1) * keep) / all.length));

// Everything the model is given for a run: which model, how hard it is asked
// to think, the whole system instruction (the prompt and the context added
// after it), and the messages. Built the same way whether it is only being
// shown or is being run, so what is shown is what is sent.
type Sent = { model: string; effort?: string; format?: string; instruction: string; messages: { role: string; text: string }[] };
function chatRequest(version: Version, prompt: string, input: string, custom: { before?: string; turn?: string }) {
  const testCase = russianCases.find((item) => item.id === input);
  const history = testCase ? testCase.history : custom.before?.trim() ? [{ role: "assistant" as const, text: custom.before.trim() }] : [];
  const turn = testCase ? testCase.turn : (custom.turn ?? "").trim();
  if (!turn) throw new Error("Type what the learner says first.");
  const request = llmRequestSchema.parse({
    action: "generate", askSpeaker: false,
    settings: { ...managedPartner, mode: "api", native: "en-US", target: "ru-RU", autoSpeak: false, speaker: "male" },
    messages: [...history, { role: "user" as const, text: turn }].map((message, index) => ({ ...message, id: `m${index}`, final: true, createdAt: "2026-01-01T00:00:00.000Z" })),
  });
  if (request.action !== "generate") throw new Error("Expected a chat request");
  // From v7 the reply is JSON to a schema, with low effort; before, tagged text.
  const options = number(version) >= 7 ? { effort: "low" as const, format: chatSchemaFormat } : undefined;
  const instruction = chatInstruction(request, () => prompt);
  const sent: Sent = { model: request.settings.model, effort: options?.effort, format: options?.format.name, instruction, messages: request.messages.map(({ role, text }) => ({ role, text })) };
  return { testCase, turn, request, options, instruction, sent };
}
async function runChat(version: Version, prompt: string, input: string, custom: { before?: string; turn?: string }) {
  const { testCase, turn, request, options, instruction, sent } = chatRequest(version, prompt, input, custom);
  const raw = await generate(request.settings, request.messages, instruction, keys(), fetch, undefined, options);
  const reply = parseChatReply(raw);
  const verdict = testCase ? judge(testCase, raw) : undefined;
  return {
    kind: "chat" as const,
    learner: turn,
    reply: reply.text,
    corrections: reply.corrections.filter((item) => !item.misheard).map((item) => `${item.said} → ${item.better}${item.note ? ` (${item.note})` : ""}`),
    slips: reply.corrections.filter((item) => item.misheard).map((item) => `${item.said} → ${item.better}`),
    meant: reply.meant ?? "",
    checks: verdict ? Object.entries(verdict.checks).map(([name, passed]) => ({ name, passed: !!passed })) : [],
    raw,
    sent,
  };
}

function questionsRequest(prompt: string, input: string) {
  const [id, count] = input.split("|");
  const testCase = russianVideoCases.find((item) => item.id === id);
  if (!testCase) throw new Error("Choose a video.");
  const video = videoSchema.parse({ ...testCase.video, id: testCase.video.youtubeId, createdAt: "2026-01-01T00:00:00.000Z" });
  const keep = count === "all" ? testCase.saved.length : Number(count);
  const saved = testCase.saved.filter((_, index, all) => keep > 0 && Math.floor((index * keep) / all.length) !== Math.floor(((index - 1) * keep) / all.length)).map((word) => word.phrase);
  const model = managedModel("videoQuestions");
  const settings = { ...managedPartner, ...model, mode: "api" as const, native: "en-US", target: "ru-RU", autoSpeak: false };
  const messages = [{ role: "user" as const, text: JSON.stringify({ title: video.title, transcript: transcriptWithHighlights(video.lines, saved) }) }];
  const sent: Sent = { model: settings.model, effort: model.effort, format: videoQuestionsSchemaFormat.name, instruction: prompt, messages };
  return { saved, settings, model, messages, sent };
}
async function runQuestions(prompt: string, input: string) {
  const { saved, settings, model, messages, sent } = questionsRequest(prompt, input);
  const raw = await generate(settings, messages, prompt, keys(), fetch, undefined, { effort: model.effort, format: videoQuestionsSchemaFormat });
  const written = (JSON.parse(raw).questions ?? []) as { question: string; translation: string; hints: { phrase: string; meaning: string }[] }[];
  return {
    kind: "questions" as const,
    highlighted: saved.length,
    questions: written.map((item) => ({
      question: item.question,
      translation: item.translation,
      hints: coachHints({ phrase: "", meaning: "", ...item } as CoachQuestion, saved).split("\n").filter(Boolean).map(readHint),
    })),
    raw,
    sent,
  };
}

// A drill's items: the writer is given the topic's lesson, as the app gives it.
function drillRequest(prompt: string, input: string) {
  const [topicId, listId] = input.split("|");
  const topic = grammarTopics.find((item) => item.id === topicId && item.point);
  if (!topic) throw new Error("Choose a drill.");
  const words = listId ? wordsForDrill(wordLists().find((list) => list.id === listId)?.words ?? [], topic.id) : [];
  const model = managedModel("drillItems");
  const settings = { ...managedPartner, ...model, mode: "api" as const, native: "en-US", target: "ru-RU", autoSpeak: false };
  const messages = [{ role: "user" as const, text: JSON.stringify({ lesson: lessonForWriter(topic.prompt), ...(words.length ? { words } : {}) }) }];
  const sent: Sent = { model: settings.model, effort: model.effort, format: drillItemsSchemaFormat.name, instruction: prompt, messages };
  return { topic, words, settings, model, messages, sent };
}
async function runDrill(prompt: string, input: string) {
  const { topic, words, settings, model, messages, sent } = drillRequest(prompt, input);
  const raw = await generate(settings, messages, prompt, keys(), fetch, undefined, { effort: model.effort, format: drillItemsSchemaFormat });
  const written = (JSON.parse(raw).items ?? []) as { sentence?: string; said?: string }[];
  const kept = soundItems(written, topic.id.startsWith("accusative"));
  return {
    kind: "drill" as const,
    written: written.length,
    // Each item as the learner would see it, under a heading when what it practises changes.
    // and which saved word it was built around, if any (a rough match).
    items: kept.map((item, index) => ({ ...item, shown: itemBlock(item, kept[index - 1], true), word: usesWord(item, words) ?? "" })),
    given: words.length,
    // Items the app would not give: nothing in brackets, nothing changed, or a repeat.
    dropped: written.filter((item) => !kept.some((had) => had.said === item.said)).map((item) => `${item.sentence ?? ""} → ${item.said ?? ""}`),
    raw,
    sent,
  };
}

// Themes: the whole text and every word saved from it, in one request.
function themesRequest(prompt: string, input: string) {
  const [id, had] = input.split("|");
  const testCase = themeTexts().find((item) => item.id === id);
  if (!testCase) throw new Error("Choose a text.");
  const existing = themeSets[had] ?? [];
  const words = testCase.words;
  const model = managedModel("themes");
  const settings = { ...managedPartner, ...model, mode: "api" as const, native: "en-US", target: "ru-RU", autoSpeak: false };
  const messages = [{ role: "user" as const, text: themesMessage(testCase.text, words, existing) }];
  const sent: Sent = { model: settings.model, effort: model.effort, format: themesSchemaFormat.name, instruction: prompt, messages };
  return { words, existing, settings, model, messages, sent };
}
async function runThemes(prompt: string, input: string) {
  const { words, existing, settings, model, messages, sent } = themesRequest(prompt, input);
  const raw = await generate(settings, messages, prompt, keys(), fetch, undefined, { effort: model.effort, format: themesSchemaFormat });
  const themes = readThemes(JSON.parse(raw).themes, words.length, existing);
  return {
    kind: "themes" as const,
    count: words.length,
    themes: themes.map((theme) => ({ theme: theme.theme, new: theme.new, words: theme.words.map((number) => words[number - 1]) })),
    // Themes the learner had that this text was not given.
    unused: existing.filter((name) => !themes.some((theme) => theme.theme === name)),
    left: unthemed(themes, words.length).map((number) => words[number - 1]),
    raw,
    sent,
  };
}

// The check: the first job is run with the prompt in use, then the check on what it made.
function themesCheckRequest(prompt: string, input: string) {
  const first = themesRequest(themesPrompts[themesPromptVersion](native, target), input);
  const model = managedModel("themesCheck");
  const settings = { ...managedPartner, ...model, mode: "api" as const, native: "en-US", target: "ru-RU", autoSpeak: false };
  const sent: Sent = { model: settings.model, effort: model.effort, format: themesCheckSchemaFormat.name, instruction: prompt,
    messages: [{ role: "user", text: "The themes the first job makes for this text, each with its numbered words. They are only known once it has run: run it to see them under \"Before the check\"." }] };
  return { first, model, settings, sent };
}
async function runThemesCheck(prompt: string, input: string) {
  const { first, model, settings, sent } = themesCheckRequest(prompt, input);
  const firstRaw = await generate(first.settings, first.messages, first.sent.instruction, keys(), fetch, undefined, { effort: first.model.effort, format: themesSchemaFormat });
  const before = readThemes(JSON.parse(firstRaw).themes, first.words.length, first.existing);
  const message = themesCheckMessage(before, first.words);
  const raw = await generate(settings, [{ role: "user", text: message }], prompt, keys(), fetch, undefined, { effort: model.effort, format: themesCheckSchemaFormat });
  const answer = JSON.parse(raw);
  const checked = applyThemesCheck(before, first.words, answer.verdicts, answer.merges);
  const shown = (themes: typeof before, general: Record<number, string> = {}) => themes.map((theme) => ({
    theme: theme.theme, new: theme.new,
    words: theme.words.map((number) => ({ ...first.words[number - 1], ...(general[number] ? { general: general[number] } : {}) })),
  }));
  return {
    kind: "themesCheck" as const,
    count: first.words.length,
    before: shown(before),
    themes: shown(checked.themes, checked.general),
    changes: checked.changes,
    left: unthemed(checked.themes, first.words.length).map((number) => first.words[number - 1]),
    raw: `${firstRaw}\n\n${raw}`,
    sent: { ...sent, messages: [{ role: "user", text: message }] },
  };
}

// Starters: the topics as the app sends them, twelve to a request.
function startersRequest(prompt: string, input: string) {
  const topics = input === "themes"
    ? seedThemes.map((name) => ({ kind: "theme" as const, name, words: [] as string[] }))
    : themeTexts().map((item) => ({ kind: "lesson" as const, name: item.title.slice(0, 200), words: item.words.slice(0, 12).map((word) => `${word.phrase} (${word.meaning})`.slice(0, 200)) }));
  if (!topics.length) throw new Error("There are no texts exported yet.");
  const model = managedModel("starters");
  const settings = { ...managedPartner, ...model, mode: "api" as const, native: "en-US", target: "ru-RU", autoSpeak: false };
  const batches: (typeof topics)[] = [];
  for (let at = 0; at < topics.length; at += 12) batches.push(topics.slice(at, at + 12));
  const message = (batch: typeof topics) => JSON.stringify({ topics: batch.map((topic, index) => ({ number: index + 1, ...topic })) });
  const sent: Sent = { model: settings.model, effort: model.effort, format: startersSchemaFormat.name, instruction: prompt, messages: batches.map((batch) => ({ role: "user", text: message(batch) })) };
  return { topics, batches, settings, model, message, sent };
}
async function runStarters(prompt: string, input: string) {
  const { topics, batches, settings, model, message, sent } = startersRequest(prompt, input);
  const raws = await Promise.all(batches.map((batch) => generate(settings, [{ role: "user", text: message(batch) }], prompt, keys(), fetch, undefined, { effort: model.effort, format: startersSchemaFormat })));
  const questions = raws.flatMap((raw, at) => {
    const written = (JSON.parse(raw).topics ?? []) as { questions?: { native: string; target: string }[] }[];
    return batches[at].map((_, index) => written[index]?.questions ?? []);
  });
  return { kind: "starters" as const, topics: topics.map((topic, index) => ({ name: topic.name, kind: topic.kind, questions: questions[index] ?? [] })), raw: raws.join("\n"), sent };
}

// Tagging: the chosen words, in batches of 25 as the app sends them.
function tagsRequest(prompt: string, input: string) {
  const [id, count] = input.split("|");
  const list = wordLists().find((item) => item.id === id);
  if (!list) throw new Error("Choose a list of words.");
  const words = spread(list.words, Math.min(list.words.length, Number(count) || 50));
  const model = managedModel("tags");
  const settings = { ...managedPartner, ...model, mode: "api" as const, native: "en-US", target: "ru-RU", autoSpeak: false };
  const batches: SavedWord[][] = [];
  for (let at = 0; at < words.length; at += 25) batches.push(words.slice(at, at + 25));
  const message = (batch: SavedWord[]) => JSON.stringify({ tags: allTags, items: batch.map((word, index) => ({ number: index + 1, phrase: word.phrase, meaning: word.meaning, ...(word.example?.text ? { sentence: word.example.text } : {}) })) });
  const format = wordTagsSchemaFormat(allTags);
  const sent: Sent = { model: settings.model, effort: model.effort, format: format.name, instruction: prompt, messages: batches.map((batch) => ({ role: "user", text: message(batch) })) };
  return { words, batches, settings, model, format, message, sent };
}
async function runTags(prompt: string, input: string) {
  const { words, batches, settings, model, format, message, sent } = tagsRequest(prompt, input);
  const raws = await Promise.all(batches.map((batch) => generate(settings, [{ role: "user", text: message(batch) }], prompt, keys(), fetch, undefined, { effort: model.effort, format })));
  const tags = batches.flatMap((batch, at) => {
    const found: (string[] | null)[] = batch.map(() => null);
    for (const item of (JSON.parse(raws[at]).items ?? []) as { number: number; tags: string[] }[])
      if (item.number >= 1 && item.number <= batch.length) found[item.number - 1] = knownTags(item.tags);
    return found;
  });
  return {
    kind: "tags" as const,
    words: words.map((word, index) => ({
      phrase: word.phrase, meaning: word.meaning, sentence: word.example?.text ?? "",
      // What it is, apart from the form it is in.
      types: tags[index] ? wordTypes.filter((tag) => tags[index]!.includes(tag)) : null,
      forms: tags[index] ? tags[index]!.filter((tag) => !(wordTypes as readonly string[]).includes(tag)) : null,
    })),
    raw: raws.join("\n"),
    sent,
  };
}

// A grammar lesson: its opening, as the app asks for it, and then, if the
// learner's reply is given, the turn after. Each reply is shown with what
// would be read aloud of it, since a lesson's reference is not to be read.
const startLesson = "Start our conversation with the curriculum’s opening prompt. I have already studied this grammar and want to practise it.";
function grammarRequest(version: Version, lesson: string, input: string, turns: { role: "user" | "assistant"; text: string }[], help = true) {
  const topic = grammarTopics.find((item) => item.id === input);
  if (!topic) throw new Error("Choose a grammar topic.");
  const request = llmRequestSchema.parse({
    action: "generate", askSpeaker: false,
    // Help in the learner's own language is its own switch in the app's settings.
    settings: { ...managedPartner, mode: "api", native: "en-US", target: "ru-RU", autoSpeak: false, speaker: "male", grammarHelp: help },
    messages: turns.map((message, index) => ({ ...message, id: `m${index}`, final: true, createdAt: "2026-01-01T00:00:00.000Z" })),
    grammar: grammarPracticeSchema.parse({ ...topic, prompt: lesson }),
  });
  if (request.action !== "generate") throw new Error("Expected a chat request");
  const options = { effort: "low" as const, format: grammarChatSchemaFormat };
  const instruction = chatInstruction(request, grammarPrompts[version as keyof typeof grammarPrompts]);
  const sent: Sent = { model: request.settings.model, effort: options.effort, format: options.format.name, instruction, messages: request.messages.map(({ role, text }) => ({ role, text })) };
  return { request, options, instruction, sent };
}
async function runGrammar(version: Version, lesson: string, input: string, learner: string, help = true) {
  const lessonChat = { target: "ru-RU", native: "en-US", grammar: {} };
  const ask = async (turns: { role: "user" | "assistant"; text: string }[]) => {
    const { request, options, instruction, sent } = grammarRequest(version, lesson, input, turns, help);
    const raw = await generate(request.settings, request.messages, instruction, keys(), fetch, undefined, options);
    return { reply: parseChatReply(raw), raw, sent };
  };
  const opening = await ask([{ role: "user", text: startLesson }]);
  const turn = (reply: ReturnType<typeof parseChatReply>, first: boolean) => ({
    text: reply.text,
    spoken: spokenMessage(reply.text, lessonChat, first),
    corrections: reply.corrections.filter((item) => !item.misheard).map((item) => `${item.said} → ${item.better}${item.note ? ` (${item.note})` : ""}`),
  });
  const said = learner.trim();
  const next = said ? await ask([{ role: "user", text: startLesson }, { role: "assistant", text: opening.reply.text }, { role: "user", text: said }]) : undefined;
  return {
    kind: "grammar" as const,
    opening: turn(opening.reply, true),
    ...(next ? { learner: said, next: turn(next.reply, false) } : {}),
    raw: [opening.raw, ...(next ? [next.raw] : [])].join("\n"),
    sent: (next ?? opening).sent,
  };
}

const send = (response: ServerResponse, status: number, body: unknown, type = "application/json") => {
  response.writeHead(status, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" });
  response.end(typeof body === "string" ? body : JSON.stringify(body));
};
const read = (request: IncomingMessage) => new Promise<any>((resolve, reject) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; if (body.length > 2_000_000) reject(new Error("Too much sent.")); });
  request.on("end", () => { try { resolve(JSON.parse(body || "{}")); } catch { reject(new Error("That was not JSON.")); } });
});

createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", `http://localhost:${port}`);
    if (request.method === "GET" && url.pathname === "/")
      // Read each time, so the page can be changed without starting again.
      return send(response, 200, readFileSync(join(__dirname, "index.html"), "utf8"), "text/html");
    if (request.method === "GET" && url.pathname === "/api/families")
      return send(response, 200, Object.entries(families).map(([id, family]) => ({ id, name: family.name, versions: family.versions, current: family.current, inputs: family.inputs, wordingFollowsInput: "wordingFollowsInput" in family })));
    if (request.method === "GET" && url.pathname === "/api/prompt") {
      const family = families[url.searchParams.get("family") as Family];
      const version = url.searchParams.get("version") ?? "";
      if (!family || !family.versions.includes(version)) return send(response, 404, { error: "No such prompt." });
      return send(response, 200, { text: family.text(version, url.searchParams.get("input") ?? "") });
    }
    // What a run would send, without sending it.
    if (request.method === "POST" && url.pathname === "/api/sent") {
      const body = await read(request);
      const family = families[body.family as Family];
      if (!family || !family.versions.includes(body.version)) return send(response, 404, { error: "No such prompt." });
      const prompt = typeof body.prompt === "string" && body.prompt.trim() ? body.prompt : family.text(body.version, String(body.input ?? ""));
      if (body.family === "grammar") return send(response, 200, grammarRequest(body.version, prompt, String(body.input ?? ""), [{ role: "user", text: startLesson }], body.custom?.help !== false).sent);
      return send(response, 200, body.family === "chat" ? chatRequest(body.version, prompt, String(body.input ?? ""), body.custom ?? {}).sent : body.family === "tags" ? tagsRequest(prompt, String(body.input ?? "")).sent : body.family === "drill" ? drillRequest(prompt, String(body.input ?? "")).sent : body.family === "themes" ? themesRequest(prompt, String(body.input ?? "")).sent : body.family === "themesCheck" ? themesCheckRequest(prompt, String(body.input ?? "")).sent : body.family === "starters" ? startersRequest(prompt, String(body.input ?? "")).sent : questionsRequest(prompt, String(body.input ?? "")).sent);
    }
    if (request.method === "POST" && url.pathname === "/api/run") {
      const body = await read(request);
      const family = families[body.family as Family];
      if (!family || !family.versions.includes(body.version)) return send(response, 404, { error: "No such prompt." });
      const prompt = typeof body.prompt === "string" && body.prompt.trim() ? body.prompt : family.text(body.version, String(body.input ?? ""));
      const started = Date.now();
      const result = body.family === "grammar" ? await runGrammar(body.version, prompt, String(body.input ?? ""), String(body.custom?.turn ?? ""), body.custom?.help !== false) : body.family === "chat" ? await runChat(body.version, prompt, String(body.input ?? ""), body.custom ?? {}) : body.family === "tags" ? await runTags(prompt, String(body.input ?? "")) : body.family === "drill" ? await runDrill(prompt, String(body.input ?? "")) : body.family === "themes" ? await runThemes(prompt, String(body.input ?? "")) : body.family === "themesCheck" ? await runThemesCheck(prompt, String(body.input ?? "")) : body.family === "starters" ? await runStarters(prompt, String(body.input ?? "")) : await runQuestions(prompt, String(body.input ?? ""));
      return send(response, 200, { ...result, seconds: Math.round((Date.now() - started) / 100) / 10 });
    }
    send(response, 404, { error: "Not found." });
  } catch (error) {
    send(response, 500, { error: (error as Error).message });
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`Prompt lab: http://localhost:${port}`);
  try { keys(); } catch (error) { console.log(`${(error as Error).message}\nUntil then prompts can be read and compared, but not run.`); }
});
