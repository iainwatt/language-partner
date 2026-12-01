// The recall round outside a video's discussion: in an ordinary chat the
// learner can take words saved in an earlier conversation and try to use them
// as they talk. They are shown what each means, in their own language; each
// one they use is recognised and taken off the list. Which words those are is
// chosen here; recognising them is the same check a video's recall round uses.
import type { Conversation, Entry, SavedConversation } from "./domain";
import { byRecentUse, contextEntries, contextId } from "./practiceContext";

export const recallRoundSize = 10;
export type RecallWord = { phrase: string; meaning: string };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// The words of a saved conversation that can go in a round: in the languages
// of this chat, with a meaning to show, newest first.
export function wordsOf(entries: Entry[], id: string, chat: Pick<Conversation, "native" | "target">): RecallWord[] {
  return contextEntries(entries, id)
    .filter((entry) => entry.target === chat.target && entry.native === chat.native && entry.phrase.trim() && entry.meaning.trim() && entry.phrase.length <= 300 && entry.meaning.length <= 300)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((entry) => ({ phrase: entry.phrase.trim(), meaning: entry.meaning.trim() }));
}
// The conversations to offer words from: the ones used most recently that
// have any, other than this chat itself.
export function recallSources(saved: SavedConversation[], conversations: Conversation[], entries: Entry[], chat: Conversation, limit = 5): { id: string; title: string; words: number }[] {
  return byRecentUse(saved, conversations, entries)
    .filter((context) => context.id !== contextId(chat))
    .map((context) => ({ id: context.id, title: context.title, words: wordsOf(entries, context.id, chat).length }))
    .filter((source) => source.words > 0)
    .slice(0, limit);
}
// The phrases a chat's round has had so far, used or not.
const had = (chat: Conversation) => [...(chat.recall?.done ?? []), ...(chat.recall?.words ?? []).map((word) => word.phrase)];
// Words added to a chat's round. Those still to be used stay; the ones used
// make room, and the round is filled up to ten with the words given, none of
// them one the chat has had before. The chat as it is when nothing can be added.
export function withWordsToRecall(chat: Conversation, words: RecallWord[], from?: string): Conversation {
  const left = (chat.recall?.words ?? []).filter((word) => !chat.recall!.found.includes(word.phrase));
  const before = had(chat);
  const fresh = words
    .filter((word, index, all) => all.findIndex((other) => same(other.phrase, word.phrase)) === index)
    .filter((word) => !before.some((phrase) => same(phrase, word.phrase)))
    .slice(0, recallRoundSize - left.length);
  if (!fresh.length) return chat;
  return {
    ...chat,
    recall: {
      words: [...left, ...fresh],
      found: [],
      // What has been used or passed over is remembered, so it is not given again.
      done: before.filter((phrase) => !left.some((word) => same(word.phrase, phrase))).slice(-300),
      ...(from ?? chat.recall?.from ? { from: from ?? chat.recall?.from } : {}),
    },
  };
}
// How many words of a conversation this chat's round has not had yet.
export const wordsNotYetHad = (chat: Conversation, words: RecallWord[]) =>
  words.filter((word) => !had(chat).some((phrase) => same(phrase, word.phrase))).length;
// The chat with its round put away for good.
export function withoutRecall(chat: Conversation): Conversation {
  const { recall: _recall, ...rest } = chat;
  return rest;
}

// ---- Words by theme ----

// The words of a theme that can go in a round: in the languages of this chat, with a meaning to show.
export function wordsOfTheme(entries: Entry[], theme: string, chat: Pick<Conversation, "native" | "target">): RecallWord[] {
  return entries
    .filter((entry) => entry.themes?.includes(theme) && entry.target === chat.target && entry.native === chat.native && entry.phrase.trim() && entry.meaning.trim() && entry.phrase.length <= 300 && entry.meaning.length <= 300)
    .map((entry) => ({ phrase: entry.phrase.trim(), meaning: entry.meaning.trim() }));
}
// The themes to offer a chat words from: those with the most words in its languages first.
export function recallThemes(entries: Entry[], chat: Pick<Conversation, "native" | "target">, limit = 12): { theme: string; words: number }[] {
  const counts = new Map<string, number>();
  for (const entry of entries)
    if (entry.target === chat.target && entry.native === chat.native && entry.meaning.trim())
      for (const theme of entry.themes ?? []) counts.set(theme, (counts.get(theme) ?? 0) + 1);
  return [...counts].map(([theme, words]) => ({ theme, words })).sort((a, b) => b.words - a.words || a.theme.localeCompare(b.theme)).slice(0, limit);
}
// Some words in a chance order, so that a theme gives a different ten each time.
export function shuffled<T>(items: T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let at = next.length - 1; at > 0; at--) {
    const other = Math.floor(random() * (at + 1));
    [next[at], next[other]] = [next[other], next[at]];
  }
  return next;
}
