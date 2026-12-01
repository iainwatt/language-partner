import assert from "node:assert/strict";
import test from "node:test";
import { makeConversation, saveEntry, type Conversation, type Entry } from "../src/core/domain";
import { recallSources, withoutRecall, withWordsToRecall, wordsNotYetHad, wordsOf } from "../src/core/recall";

const chat = makeConversation("en-US", "ru-RU", false);
const context = (id: string, title: string, updatedAt: string) => ({ id, title, description: "", summary: "", summarySourceMessageId: "", native: "en-US", target: "ru-RU", createdAt: updatedAt, updatedAt }) as any;
function entries(words: [phrase: string, meaning: string, context: string][]): Entry[] {
  let all: Entry[] = [];
  words.forEach(([phrase, meaning, conversationId], index) => {
    all = saveEntry(all, { phrase, meaning, native: "en-US", target: "ru-RU", conversationId }, new Date(Date.UTC(2026, 10, 1, 0, index))).entries;
  });
  return all;
}

test("an ordinary chat can take words from an earlier conversation to recall while talking", () => {
  const saved = [context("skye", "Skye", "2026-11-03T00:00:00.000Z"), context("work", "Work", "2026-11-05T00:00:00.000Z"), context("empty", "Nothing saved", "2026-11-06T00:00:00.000Z")];
  const all = entries([
    ...Array.from({ length: 12 }, (_, index) => [`слово ${index}`, `word ${index}`, "skye"] as [string, string, string]),
    ["совещание", "meeting", "work"], ["отчёт", "report", "work"],
  ]);
  // The conversations offered are those with words to give, the most recently used first.
  assert.deepEqual(recallSources(saved, [], all, chat).map((source) => [source.id, source.words]), [["work", 2], ["skye", 12]]);
  // A conversation's words: those with a meaning to show, newest first.
  assert.deepEqual(wordsOf(all, "work", chat), [{ phrase: "отчёт", meaning: "report" }, { phrase: "совещание", meaning: "meeting" }]);
  assert.deepEqual(wordsOf(all, "work", { native: "en-US", target: "es-ES" }), []);

  // Ten go in at a time.
  let round: Conversation = withWordsToRecall(chat, wordsOf(all, "skye", chat), "skye");
  assert.equal(round.recall!.words.length, 10);
  assert.equal(round.recall!.from, "skye");
  assert.equal(round.recall!.words[0].phrase, "слово 11");
  assert.equal(wordsNotYetHad(round, wordsOf(all, "skye", chat)), 2);
  // Adding more keeps the ones still to use, lets the used ones go, and never gives a word twice.
  round = { ...round, recall: { ...round.recall!, found: round.recall!.words.slice(0, 7).map((word) => word.phrase) } };
  round = withWordsToRecall(round, wordsOf(all, "skye", chat), "skye");
  assert.deepEqual(round.recall!.words.map((word) => word.phrase), ["слово 4", "слово 3", "слово 2", "слово 1", "слово 0"]);
  assert.deepEqual(round.recall!.found, []);
  assert.equal(round.recall!.done!.length, 7);
  // Words picked by hand from another conversation fill the room there is.
  round = withWordsToRecall(round, [{ phrase: "отчёт", meaning: "report" }, { phrase: "слово 1", meaning: "word 1" }], "work");
  assert.equal(round.recall!.words.length, 6);
  assert.equal(round.recall!.from, "work");
  // With nothing new to give, the chat is as it was; and the box can be put away.
  assert.equal(withWordsToRecall(round, wordsOf(all, "skye", chat)), round);
  assert.equal(withoutRecall(round).recall, undefined);
  // The chat's own saved conversation is not offered to itself.
  assert.deepEqual(recallSources(saved, [], all, { ...chat, id: "work" }).map((source) => source.id), ["skye"]);
});
