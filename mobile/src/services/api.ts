import type { DrillItem } from "../core/drills";
import { knownTags, type Tag } from "../core/tags";
import type { RoleplayPractice } from "../core/roleplayTypes";
import { httpsCallable } from "firebase/functions";
import { demoReply, demoTranslation } from "../core/demo";
import { stripEmphasis } from "../core/speechText";
import { annotateScript, scriptCases, scriptText, turnNotes } from "../core/script";
import { type Message, type Provider, type Settings, type PracticeCounter } from "../core/domain";
import type { UsageOverview } from "../core/usage";
import { firebase } from "./firebase";
import type { PracticeContext } from "../core/practiceContext";
import type { VideoPractice } from "../core/videos";
import type { GrammarPractice } from "../core/grammar";
import { conversationSessionId, isPaywallError, publishConversationAccess } from "./conversationAccess";
import type { ConversationAccess } from "../core/conversationAccess";

export type Connections = {
  providers: Record<Provider, boolean>;
  access: boolean;
  message: string;
};
async function call<T>(data: unknown, timeout = 70000): Promise<T> {
  if (!firebase?.auth.currentUser)
    throw new Error("Sign in to your Language Partner account first.");
  const uid = firebase.auth.currentUser.uid;
  try {
    const result = await httpsCallable<unknown, T & { conversationAccess?: ConversationAccess }>(firebase.functions, "llm", {
      timeout,
    })({ ...(data as object), conversationSessionId });
    if (firebase.auth.currentUser?.uid !== uid) throw new Error("The account has changed.");
    if (result.data.conversationAccess) publishConversationAccess(uid, result.data.conversationAccess);
    return result.data;
  } catch (error: any) {
    if (isPaywallError(error) && error.details.access) publishConversationAccess(uid, error.details.access);
    throw error;
  }
}
export const connections = () => call<Connections>({ action: "connections" });
export const partnerUsage = (accountId: string, practice?: PracticeCounter) =>
  call<UsageOverview>({ action: "usage", accountId, ...(practice ? { practice } : {}) });
export const connectProvider = (provider: Provider, model: string) =>
  call<{ ok: true }>({ action: "connect", provider, model, trackPractice: true });
export async function reply(
  messages: Message[],
  settings: Settings,
  practice?: PracticeContext,
  grammar?: GrammarPractice,
  roleplay?: RoleplayPractice,
): Promise<string> {
  return (await replyWithCorrections(messages, settings, practice, grammar, roleplay)).text;
}
// The partner's reply, with its corrections of the learner's turn kept apart.
export async function replyWithCorrections(
  messages: Message[],
  settings: Settings,
  practice?: PracticeContext,
  grammar?: GrammarPractice,
  roleplay?: RoleplayPractice,
  // The learner's first name, if known, for the partner's question about their gender.
  learnerName?: string,
  // The video being discussed, with the words saved from it.
  video?: VideoPractice,
  // Whether the partner may ask which forms to use for the learner. Only an
  // ordinary turn of conversation says yes, and only until it has been asked.
  askSpeaker = false,
  // The words saved in this conversation, so the partner knows them.
  lexicon?: { phrase: string; meaning: string }[],
  // In a video's discussion: the questions prepared for the video, which the
  // partner takes the learner through, and the numbers of those already asked.
  coach?: { questions: string[]; asked: number[]; recall?: boolean },
  // In a grammar drill whose items are written: the item in front of the
  // learner and the one after it. The reply says which was put under it.
  drill?: { current?: DrillItem & { number: number }; next?: DrillItem & { number: number } },
): Promise<{ text: string; corrections?: string; meant?: string; speaker?: "male" | "female"; question?: number }> {
  if (settings.mode === "demo" && video) return { text: "Sign in to talk about this video with your partner." };
  if (settings.mode === "demo") return { text: await demoOrRoleplay(messages, settings, grammar, roleplay) };
  const result = await call<{ text: string; corrections?: string; meant?: string; speaker?: "male" | "female"; question?: number }>({
    action: "generate",
    trackPractice: true,
    messages: chatTurns(messages),
    settings,
    ...(learnerName && !settings.speaker ? { learnerName: learnerName.slice(0, 60) } : {}),
    askSpeaker: askSpeaker && !settings.speaker,
    ...(lexicon?.length && !video && !practice && !grammar && !roleplay ? { lexicon: scriptWords(lexicon, 60) } : {}),
    ...(video && coach?.questions.length ? { videoQuestions: coach.questions.slice(0, 40).map((question) => question.slice(0, 600)), ...(coach.asked.length ? { videoAsked: coach.asked } : {}), ...(coach.recall ? { videoRecall: true } : {}) } : {}),
    ...(practice ? { practice } : {}),
    ...(grammar ? { grammar } : {}),
    ...(grammar && drill && (drill.current || drill.next) ? { drill } : {}),
    ...(roleplay ? { roleplay } : {}),
    ...(video ? { video } : {}),
  });
  return finished(result);
}
// Which of the learner's saved words would suit an answer to the partner's
// question: its own request, made after the reply has been shown. The answer
// is one or two lines of "word — meaning", or nothing.
export async function partnerHints(question: string, words: { phrase: string; meaning: string }[], settings: Settings): Promise<string> {
  if (settings.mode !== "api" || !words.length) return "";
  return (await call<{ hints?: string }>({ action: "hints", settings, question: question.slice(0, 4000), words: scriptWords(words, 60) })).hints ?? "";
}
// The questions for a video's discussion, written once by the question
// writer, each with its hints. The server reads the transcript itself and
// marks in it the phrases sent here: those the learner saved from the video.
export type WrittenQuestion = { question: string; translation: string; hints: { phrase: string; meaning: string }[] };
export async function videoQuestions(
  settings: Settings,
  video: { youtubeId: string; title: string },
  saved: string[],
  // Questions already asked, when a new set is wanted.
  asked: string[] = [],
): Promise<WrittenQuestion[]> {
  if (settings.mode !== "api") return [];
  return (await call<{ videoQuestions?: WrittenQuestion[] }>({
    action: "videoQuestions", settings,
    video: { youtubeId: video.youtubeId, title: video.title.slice(0, 200) },
    words: saved.filter((phrase) => phrase.trim()).slice(0, 150).map((phrase) => ({ phrase: phrase.trim().slice(0, 300), meaning: "" })),
    ...(asked.length ? { asked: asked.slice(-60).map((question) => question.slice(0, 600)) } : {}),
  }, writerTimeout)).videoQuestions ?? [];
}
// Questions to open a new chat with, for some lessons and themes: a list for each, in order.
export async function writeStarters(topics: { kind: "video" | "conversation" | "theme"; name: string; words: string[] }[], settings: Settings): Promise<{ native: string; target: string }[][]> {
  if (settings.mode !== "api" || !topics.length) return topics.map(() => []);
  const written = (await call<{ starters?: { native: string; target: string }[][] }>({ action: "starters", settings, topics: topics.slice(0, 20) }, writerTimeout)).starters ?? [];
  return topics.map((_, index) => (Array.isArray(written[index]) ? written[index] : []));
}
// The themes some saved words belong to, and for a phrase tied to its text a
// more general form: one list and one form (or none) for each word, in order.
export async function findThemes(text: string, words: { phrase: string; meaning: string }[], themes: string[], settings: Settings): Promise<{ themes: string[][]; general: (string | null)[] }> {
  const sent = words.map((word) => ({ phrase: word.phrase.slice(0, 300), meaning: word.meaning.slice(0, 300) }));
  // Two requests, each with its own time: the themes are found, then checked.
  const found = (await call<{ found?: { theme: string; new: boolean; words: number[] }[] }>({
    action: "themes", settings, text: text.slice(0, 60000), words: sent, themes: themes.slice(0, 200),
  }, writerTimeout)).found ?? [];
  const asFound = { themes: words.map((_, index) => found.filter((theme) => theme.words.includes(index + 1)).map((theme) => theme.theme)), general: words.map(() => null as string | null) };
  if (!found.length) return asFound;
  try {
    const checked = await call<{ themes?: string[][]; general?: (string | null)[] }>({ action: "themesCheck", settings, words: sent, found: found.slice(0, 60) }, writerTimeout);
    return { themes: words.map((_, index) => (Array.isArray(checked.themes?.[index]) ? checked.themes![index] : [])), general: words.map((_, index) => checked.general?.[index] ?? null) };
  } catch (error) {
    // A check that fails leaves what was found standing, unless the account may not go on at all.
    if (isPaywallError(error)) throw error;
    return asFound;
  }
}
// Which of some phrases the learner used in what they said: their places in
// the list, from 0. Nothing found when it cannot be asked.
export async function recalledPhrases(text: string, phrases: string[], settings: Settings): Promise<number[]> {
  if (settings.mode !== "api" || !text.trim() || !phrases.length) return [];
  const used = (await call<{ recalled?: number[] }>({ action: "recalled", settings, text: text.trim().slice(0, 4000), phrases: phrases.slice(0, 10).map((phrase) => phrase.slice(0, 300)) })).recalled ?? [];
  return used.map((number) => number - 1).filter((index) => index >= 0 && index < phrases.length);
}
// The items of a grammar drill, written in one go by the writer. `asked` is
// the sentences the learner has had already, when more are wanted.
export async function drillItems(settings: Settings, grammar: GrammarPractice, asked: string[] = [], words: { phrase: string; meaning: string }[] = []): Promise<DrillItem[]> {
  if (settings.mode !== "api") return [];
  return (await call<{ drillItems?: DrillItem[] }>({
    action: "drillItems", settings, grammar,
    // Saved words in the form the drill practises, for the writer to build items around.
    ...(words.length ? { words: words.slice(0, 100).map((word) => ({ phrase: word.phrase.slice(0, 300), meaning: word.meaning.slice(0, 300) })) } : {}),
    ...(asked.length ? { asked: asked.slice(-200).map((sentence) => sentence.slice(0, 300)) } : {}),
  }, writerTimeout)).drillItems ?? [];
}
function finished(result: { text: string; corrections?: string; meant?: string; speaker?: "male" | "female"; question?: number }) {
  // The app shows plain text, so emphasis markers a model adds anyway are dropped.
  return {
    text: stripEmphasis(result.text),
    ...(result.corrections ? { corrections: stripEmphasis(result.corrections) } : {}),
    ...(result.meant ? { meant: result.meant } : {}),
    ...(result.speaker ? { speaker: result.speaker } : {}),
    ...(result.question ? { question: result.question } : {}),
  };
}
async function demoOrRoleplay(
  messages: Message[],
  settings: Settings,
  grammar?: GrammarPractice,
  roleplay?: RoleplayPractice,
): Promise<string> {

  if (settings.mode === "demo" && roleplay) {
    if (!messages.some((message) => message.role === "assistant"))
      return roleplay.openingLanguage === settings.target
        ? roleplay.openingPrompt
        : "Sign in to roleplay in your selected language.";
    return "This is a sample opening. Sign in to continue the roleplay with replies and feedback.";
  }
  return demoReply(messages, settings.target, grammar);
}
export async function summarizeConversation(
  messages: Message[],
  settings: Settings,
  previousSummary = "",
) {
  if (settings.mode !== "api")
    throw new Error(
      "Sign in to prepare a summary, or write one yourself.",
    );
  return (
    await call<{ text: string }>({
      action: "summarize",
      trackPractice: true,
      settings,
      messages: messages.slice(-40),
      previousSummary,
    })
  ).text;
}
// The chat as the server needs it: recent turns, without what the app keeps for itself.
const chatTurns = (messages: Message[], most = 40) => messages.slice(-most).map(({ corrections, meant, hints, translation, ...message }) => message);
// Step one of the conversation script: what the learner said, as one blurb in
// their own language. Pass the earlier draft and their feedback to revise it.
export async function conversationOutline(
  messages: Message[],
  settings: Settings,
  saved: { phrase: string; meaning: string }[],
  // A change to the outline already there. `whole` is the full piece when
  // `draft` is one paragraph selected from it; `points` is what the learner said.
  revise?: { draft: string; feedback: string; whole?: string; points?: string },
): Promise<{ outline: string; points?: string }> {
  if (settings.mode !== "api") throw new Error("Sign in to prepare a script.");
  const step = async (name: "points" | "write" | "check" | "revise", data: object) =>
    stripEmphasis((await call<{ text: string }>({ action: "outline", step: name, trackPractice: true, settings, ...data }, writerTimeout)).text);
  const words = scriptWords(saved, 60);
  if (revise) return { outline: await step("revise", { ...revise, saved: words }), points: revise.points };
  const notes = turnNotes(messages);
  // Three calls, each with one job: list what was said, write the piece, check
  // nothing was left out. With notes of what was meant, the chat itself is not sent.
  const said = notes ? { notes } : { messages: chatTurns(messages, 400) };
  const points = await step("points", said);
  const draft = await step("write", { points, saved: words });
  // The check gets what was actually said, so it can verify names and relationships.
  return { outline: await step("check", { ...said, points, saved: words, draft }), points };
}
// The summary and script are long pieces from the larger model, so they may take a while.
const writerTimeout = 175000;
const scriptWords = (list: { phrase: string; meaning: string }[], most: number) =>
  list.slice(0, most).map(({ phrase, meaning }) => ({ phrase: phrase.slice(0, 300), meaning: meaning.slice(0, 300) }));
// Step two: the approved outline as natural speech in the language being learned.
export async function conversationScript(
  outline: string,
  messages: Message[],
  settings: Settings,
  saved: { phrase: string; meaning: string }[],
  dictionary: { phrase: string; meaning: string }[],
) {
  if (settings.mode !== "api") throw new Error("Sign in to prepare a script.");
  const step = async (data: object) =>
    (await call<{ text: string }>({ action: "script", trackPractice: true, settings, ...data }, writerTimeout)).text;
  const written = stripEmphasis(await step({
    step: "write", outline, messages: chatTurns(messages),
    saved: scriptWords(saved, 60), dictionary: scriptWords(dictionary, 30),
  }));
  // Case endings are marked by their own call on the finished text. If that
  // call fails, or changes the text, the script is simply shown without them.
  const cases = scriptCases[settings.target]
    ? await step({ step: "cases", text: scriptText(written) }).catch(() => undefined)
    : undefined;
  return annotateScript(written, { cases }).script;
}
// What each saved word in a script means where it stands, in the learner's
// own language. Answers that do not line up with the question are dropped.
export async function scriptMeanings(text: string, phrases: string[], settings: Settings): Promise<{ text: string; meaning: string }[]> {
  if (settings.mode !== "api") throw new Error("Sign in to see key words in your own language.");
  if (!phrases.length) return [];
  const asked = phrases.slice(0, 80);
  const answer = (await call<{ text: string }>({ action: "script", step: "meanings", settings, text: text.slice(0, 16000), phrases: asked })).text;
  let meanings: unknown;
  try {
    meanings = JSON.parse(answer.slice(answer.indexOf("["), answer.lastIndexOf("]") + 1));
  } catch {}
  if (!Array.isArray(meanings) || meanings.length !== asked.length) throw new Error("The meanings could not be prepared. Please try again.");
  return asked.flatMap((phrase, index) => {
    const meaning = typeof meanings[index] === "string" ? meanings[index].trim().slice(0, 300) : "";
    return meaning ? [{ text: phrase, meaning }] : [];
  });
}
// The end of each sentence in the learner's own language, to read on from its
// opening words. Asked for in batches; a batch that comes back the wrong
// length is dropped, and those sentences simply stay hidden.
export async function scriptRests(sentences: { start: string; rest: string }[], settings: Settings): Promise<{ rest: string; meaning: string }[]> {
  if (settings.mode !== "api") throw new Error("Sign in to see the rest of each sentence in your own language.");
  const usable = sentences.filter((item) => item.rest.length <= 1200).map((item) => ({ start: item.start.slice(-300), rest: item.rest }));
  const found: { rest: string; meaning: string }[] = [];
  for (let at = 0; at < usable.length; at += 40) {
    const batch = usable.slice(at, at + 40);
    const answer = (await call<{ text: string }>({ action: "script", step: "rests", settings, sentences: batch })).text;
    let meanings: unknown;
    try {
      meanings = JSON.parse(answer.slice(answer.indexOf("["), answer.lastIndexOf("]") + 1));
    } catch {}
    if (!Array.isArray(meanings) || meanings.length !== batch.length) continue;
    batch.forEach((item, index) => {
      const meaning = typeof meanings[index] === "string" ? meanings[index].trim() : "";
      if (meaning) found.push({ rest: item.rest, meaning });
    });
  }
  if (usable.length && !found.length) throw new Error("The sentences could not be put into your language. Please try again.");
  return found;
}
export async function translate(
  text: string,
  source: string,
  target: string,
  context: Message[],
  settings: Settings,
): Promise<string | undefined> {
  if (settings.mode === "demo") return demoTranslation(text, source, target);
  return (
    await call<{ text: string }>({
      action: "translate",
      trackPractice: true,
      text,
      source,
      target,
      context: context.slice(-8),
      settings,
    })
  ).text;
}

// How to say something in the language being learned: the natural version,
// and a close rendering of the learner's own wording when the two differ.
export async function translateNatural(
  text: string,
  source: string,
  target: string,
  context: Message[],
  settings: Settings,
): Promise<{ text?: string; literal?: string }> {
  if (settings.mode === "demo") return { text: demoTranslation(text, source, target) };
  // Only a request from the learner's own language into the one they are learning.
  if (source !== settings.native || target !== settings.target) return { text: await translate(text, source, target, context, settings) };
  return call<{ text: string; literal?: string }>({
    action: "translate", natural: true, trackPractice: true, text, source, target, context: chatTurns(context, 8), settings,
  });
}
// What each of some saved words is, and the form it is in, as tags: one list
// for each word, or null for a word the answer left out.
export async function tagWords(
  entries: { phrase: string; meaning: string; example?: { text: string } }[],
  settings: Settings,
): Promise<(Tag[] | null)[]> {
  if (settings.mode !== "api" || !entries.length) return entries.map(() => null);
  const found = (await call<{ tags?: (string[] | null)[] }>({
    action: "tags", settings,
    items: entries.slice(0, 30).map((entry) => ({ phrase: entry.phrase.slice(0, 600), meaning: entry.meaning.slice(0, 2000), ...(entry.example ? { sentence: entry.example.text.slice(0, 600) } : {}) })),
  }, writerTimeout)).tags ?? [];
  return entries.map((_, index) => (Array.isArray(found[index]) ? knownTags(found[index]) : null));
}
// After a phrase is saved: is there a more natural way to say it?
export async function reviewPhrase(
  entry: { phrase: string; meaning: string; example?: { text: string } },
  settings: Settings,
): Promise<{ phrase: string; reason: string } | undefined> {
  if (settings.mode !== "api") return undefined;
  return (await call<{ suggestion?: { phrase: string; reason: string } }>({
    action: "review", trackPractice: true, settings,
    phrase: entry.phrase.slice(0, 600), meaning: entry.meaning.slice(0, 2000),
    ...(entry.example ? { example: entry.example.text.slice(0, 600) } : {}),
  }, writerTimeout)).suggestion;
}
