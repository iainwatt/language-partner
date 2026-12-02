// Conversation starters for a new chat: questions a friend might ask, each
// written with one of the learner's lessons or themes in mind, so that
// answering it calls for the words saved there. They are shown one at a time
// on a new chat's screen. Tapping one puts ten of that lesson's or theme's
// words in the recall box and has the partner open with the question.
import { starterSchema, startersSchema, type Starter, type Starters } from "./starterTypes";
import type { Conversation, Entry, SavedConversation } from "./domain";
import { recallSources, recallThemes, wordsOf, wordsOfTheme, type RecallWord } from "./recall";

export { starterSchema, startersSchema, type Starter, type Starters };

// A lesson or theme with fewer words than this is not worth a conversation of its own.
export const fewestForStarter = 5;
// How many topics go in one request for starters.
export const starterBatch = 12;

export type StarterTopic = { key: string; kind: "lesson" | "theme"; name: string; words: RecallWord[] };

// The key of a lesson, and of a theme in a pair of languages. The same keys
// say where a chat's recall words were taken from.
export const lessonKey = (id: string) => id;
export const themeKey = (theme: string) => `theme:${theme}`;
// Whether a lesson is a video the learner watched, and not a conversation they had.
const isVideo = (key: string) => key.startsWith("video-");
// Where a topic's starters are kept. A video's were first written without the
// writer knowing it was a video, and read wrongly; those are left behind by
// keeping the new ones under another name, so they are written again.
const starterKey = (topic: Pick<StarterTopic, "key">, chat: Pick<Conversation, "native" | "target">) => `${chat.native}|${chat.target}|${topic.key}${isVideo(topic.key) ? "#2" : ""}`;

// Every lesson and theme with words in the chat's languages, lessons first, the most recently used and the fullest first.
export function recallTopics(saved: SavedConversation[], conversations: Conversation[], entries: Entry[], chat: Conversation): StarterTopic[] {
  return [
    ...recallSources(saved, conversations, entries, chat, 500).map((source): StarterTopic => ({ key: lessonKey(source.id), kind: "lesson", name: source.title, words: wordsOf(entries, source.id, chat) })),
    ...recallThemes(entries, chat, 500).map((item): StarterTopic => ({ key: themeKey(item.theme), kind: "theme", name: item.theme, words: wordsOfTheme(entries, item.theme, chat) })),
  ];
}
// The words of a lesson or theme, by its key.
export function wordsForKey(entries: Entry[], key: string, chat: Pick<Conversation, "native" | "target">): RecallWord[] {
  return key.startsWith("theme:") ? wordsOfTheme(entries, key.slice("theme:".length), chat) : wordsOf(entries, key, chat);
}
// The topics big enough for a starter that have none written yet.
export function topicsWithoutStarters(topics: StarterTopic[], starters: Starters, chat: Pick<Conversation, "native" | "target">): StarterTopic[] {
  return topics.filter((topic) => topic.words.length >= fewestForStarter && !starters[starterKey(topic, chat)]?.length);
}
// The starters written for some topics, kept under their keys.
export function withStarters(starters: Starters, topics: StarterTopic[], written: Starter[][], chat: Pick<Conversation, "native" | "target">): Starters {
  const next = { ...starters };
  topics.forEach((topic, index) => {
    const mine = (written[index] ?? []).flatMap((item) => { const read = starterSchema.safeParse(item); return read.success ? [read.data] : []; }).slice(0, 4);
    if (mine.length) next[starterKey(topic, chat)] = mine;
  });
  return next;
}
// What a new chat can suggest: one question for each topic that has any and
// still has words this chat could take, in a chance order.
export type Suggestion = { key: string; kind: "lesson" | "theme"; name: string; starter: Starter };
export function suggestions(topics: StarterTopic[], starters: Starters, chat: Pick<Conversation, "native" | "target">, random: () => number = Math.random): Suggestion[] {
  const all = topics.flatMap((topic): Suggestion[] => {
    const mine = starters[starterKey(topic, chat)] ?? [];
    return mine.length && topic.words.length ? [{ key: topic.key, kind: topic.kind, name: topic.name, starter: mine[Math.floor(random() * mine.length)] }] : [];
  });
  for (let at = all.length - 1; at > 0; at--) {
    const other = Math.floor(random() * (at + 1));
    [all[at], all[other]] = [all[other], all[at]];
  }
  return all;
}
// Every question there is, topic by topic in the order of the topics, for reading through them all.
export function everySuggestion(topics: StarterTopic[], starters: Starters, chat: Pick<Conversation, "native" | "target">): Suggestion[] {
  return topics.flatMap((topic) => (starters[starterKey(topic, chat)] ?? []).map((starter): Suggestion => ({ key: topic.key, kind: topic.kind, name: topic.name, starter })));
}
// The same as text, numbered, to send somewhere: each with what it is for and both languages.
export function suggestionsAsText(all: Suggestion[]): string {
  return all.map((item, index) => `${index + 1}. [${item.kind}: ${item.name}]\n${item.starter.native}\n${item.starter.target}`).join("\n\n");
}
// What the writer of starters is told about a topic: what it is, and a few of its words.
export function starterRequest(topics: StarterTopic[]): { kind: "video" | "conversation" | "theme"; name: string; words: string[] }[] {
  return topics.map((topic) => ({ kind: topic.kind === "theme" ? "theme" as const : isVideo(topic.key) ? "video" as const : "conversation" as const, name: topic.name.slice(0, 200), words: topic.words.slice(0, 12).map((word) => `${word.phrase} (${word.meaning})`.slice(0, 200)) }));
}
