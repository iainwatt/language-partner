import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { entrySchema, saveEntry } from "../src/core/domain";
import { cloudEntry } from "../src/core/cloudDictionary";
import { allTags, knownTags, shownTags, untagged, wordTypesIn } from "../src/core/tags";
import { executeLlm, llmRequestSchema } from "../server/llm";

test("a saved word carries tags from one fixed list, and shows what kind of word it is", () => {
  const [word] = saveEntry([], { phrase: "детей", meaning: "children", native: "en-US", target: "ru-RU" }).entries;
  // Not yet tagged is different from tagged with nothing certain.
  assert.equal(word.tags, undefined);
  assert.deepEqual(untagged([word, { ...word, tags: [] }]).length, 1);
  // Only tags from the list are kept, once each, in the list's order; one no
  // longer in the list is dropped on reading and never stops a word loading.
  assert.deepEqual(knownTags(["plural", "noun", "made up", "noun"]), ["noun", "plural"]);
  const read = entrySchema.parse({ ...word, tags: ["plural", "noun", "an old tag"] });
  assert.deepEqual(read.tags, ["noun", "plural"]);
  assert.deepEqual(cloudEntry(read).tags, ["noun", "plural"]);
  // The card and the filter show what the word is, not the form it is in.
  assert.deepEqual(shownTags(read), ["noun"]);
  // Shown: the main kinds of word and the case, but not the nominative; small words and other forms are kept unseen.
  assert.deepEqual(shownTags({ tags: ["verb", "phrase", "instrumental", "imperfective"] }), ["verb", "phrase", "instrumental"]);
  assert.deepEqual(shownTags({ tags: ["noun", "adverb", "pronoun", "conjunction", "numeral", "particle", "interjection", "nominative", "plural"] }), ["noun"]);
  assert.deepEqual(wordTypesIn([{ tags: ["pronoun", "dative"] }, { tags: ["particle"] }]), [{ tag: "dative", count: 1 }]);
  assert.deepEqual(shownTags(word), []);
  assert.deepEqual(wordTypesIn([read, { tags: ["verb", "phrase"] }, { tags: ["noun"] }, word]), [{ tag: "noun", count: 2 }, { tag: "verb", count: 1 }, { tag: "phrase", count: 1 }]);
  assert.match(readFileSync("firestore.rules", "utf8"), /'tags' in d\) \|\| \(d.tags is list/);
});

test("words are tagged a batch at a time, only with what is certain", async () => {
  const settings = { native: "en-US", target: "ru-RU", provider: "openai", model: "gpt-5.4-mini", mode: "api", autoSpeak: false } as const;
  const sent: any[] = [];
  const transport = (async (_url: string, options: any) => {
    sent.push(JSON.parse(options.body));
    const text = JSON.stringify({ items: [{ number: 2, tags: ["phrase", "verb", "instrumental", "imperfective"] }, { number: 1, tags: ["noun", "not a tag"] }] });
    return { ok: true, status: 200, headers: new Headers(), json: async () => ({ output_text: text, output: [{ content: [{ type: "output_text", text }] }], usage: {} }), text: async () => "" };
  }) as unknown as typeof fetch;
  const request = llmRequestSchema.parse({ action: "tags", settings, items: [
    { phrase: "детей", meaning: "children", sentence: "У них двое детей." },
    { phrase: "справляться с эмоциями", meaning: "to cope with emotions" },
    { phrase: "ну", meaning: "well" },
  ] });
  const result: any = await executeLlm(request as any, { openai: "k" }, transport);
  // Matched by number; a word the answer leaves out stays untagged, to be asked about again.
  assert.deepEqual(result.tags, [["noun"], ["verb", "phrase", "instrumental", "imperfective"], null]);
  const given = JSON.parse(sent[0].input[0].content);
  assert.deepEqual(given.tags, [...allTags]);
  assert.deepEqual(given.items[0], { number: 1, phrase: "детей", meaning: "children", sentence: "У них двое детей." });
  assert.match(sent[0].instructions, /"phrase", together with the kinds of its main words.+Give a tag only when it is certain.+gets neither tag unless the sentence settles it/s);
});
