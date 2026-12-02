import assert from "node:assert/strict";
import test from "node:test";
import { makeConversation, saveEntry, snapshotSchema, initialSnapshot, type Entry } from "../src/core/domain";
import { everySuggestion, recallTopics, starterRequest, suggestions, suggestionsAsText, topicsWithoutStarters, withStarters, wordsForKey } from "../src/core/starters";
import { executeLlm, llmRequestSchema } from "../server/llm";
import { startersPrompt } from "../server/prompts";

const chat = makeConversation("en-US", "ru-RU", false);
const context = (id: string, title: string) => ({ id, title, description: "", summary: "", summarySourceMessageId: "", native: "en-US", target: "ru-RU", createdAt: "2026-11-03T00:00:00.000Z", updatedAt: "2026-11-03T00:00:00.000Z" }) as any;
function entries(words: [phrase: string, context: string, themes: string[]][]): Entry[] {
  let all: Entry[] = [];
  words.forEach(([phrase, conversationId], index) => { all = saveEntry(all, { phrase, meaning: `meaning of ${phrase}`, native: "en-US", target: "ru-RU", conversationId }, new Date(Date.UTC(2026, 10, 1, 0, index))).entries; });
  return all.map((entry) => ({ ...entry, themes: words.find(([phrase]) => phrase === entry.phrase)![2] }));
}

test("a new chat suggests things to talk about, each with a lesson or theme behind it", async () => {
  // The writer is to sound like a friend, not a lesson.
  const prompt = startersPrompt("English", "Русский");
  assert.match(prompt, /the way a friend or a casual acquaintance would ask, in passing: chatty, curious, a little personal/);
  assert.match(prompt, /It must not sound like a lesson\. Do not name a theme, do not mention words, vocabulary or practising/);
  // A video is something the learner watched: it is asked about as a whole, by its subject, never by its details.
  assert.match(prompt, /ask about it as a friend would who has not seen it: what that video on its subject was about, or what they thought of it/);
  assert.match(prompt, /Do not ask about particular things in it, which you cannot know, and do not take what happens in it for something that happened to the learner/);
  assert.match(prompt, /in English \("native"\) and in natural, everyday Русский \("target"\)/);

  const all = entries([
    ...Array.from({ length: 6 }, (_, index) => [`лагерь ${index}`, "video-camps", ["summer camps"]] as [string, string, string[]]),
    ...Array.from({ length: 5 }, (_, index) => [`деньги ${index}`, "chat-money", ["money and business", ...(index < 2 ? ["summer camps"] : [])]] as [string, string, string[]]),
    ["привет", "chat-small", []],
  ]);
  const saved = [context("video-camps", "Пионерские лагеря"), context("chat-money", "Investing"), context("chat-small", "Hello")];
  // Every lesson and theme with words, lessons first.
  const topics = recallTopics(saved, [], all, chat);
  assert.deepEqual(topics.map((topic) => [topic.kind, topic.key, topic.words.length]), [
    ["lesson", "video-camps", 6], ["lesson", "chat-money", 5], ["lesson", "chat-small", 1],
    ["theme", "theme:summer camps", 8], ["theme", "theme:money and business", 5],
  ]);
  assert.equal(wordsForKey(all, "theme:summer camps", chat).length, 8);
  assert.equal(wordsForKey(all, "video-camps", chat).length, 6);
  // Starters are written for those with five words or more, and only once.
  const waiting = topicsWithoutStarters(topics, {}, chat);
  assert.deepEqual(waiting.map((topic) => topic.key), ["video-camps", "chat-money", "theme:summer camps", "theme:money and business"]);
  assert.deepEqual(starterRequest(waiting.slice(0, 1))[0], { kind: "video", name: "Пионерские лагеря", words: wordsForKey(all, "video-camps", chat).map((word) => `${word.phrase} (${word.meaning})`) });
  const question = (text: string) => ({ native: text, target: `${text} по-русски` });
  const starters = withStarters({}, waiting, [[question("Did you ever go to camp?"), { native: "", target: "x" } as any], [], [question("Where would you send your kids?")], [question("How's the investing going?")]], chat);
  // A question missing a language is dropped, and a topic given none is asked about again.
  assert.deepEqual(Object.keys(starters), ["en-US|ru-RU|video-camps#2", "en-US|ru-RU|theme:summer camps", "en-US|ru-RU|theme:money and business"]);
  assert.equal(starters["en-US|ru-RU|video-camps#2"].length, 1);
  // A conversation the learner had is told apart from a video they watched.
  assert.deepEqual(starterRequest(waiting).map((topic) => topic.kind), ["video", "conversation", "theme", "theme"]);
  // What was written for a video before the writer knew it was one is passed over, and written again.
  assert.deepEqual(topicsWithoutStarters(topics.slice(0, 1), { "en-US|ru-RU|video-camps": [question("An old one?")] }, chat).map((topic) => topic.key), ["video-camps"]);
  assert.deepEqual(topicsWithoutStarters(topics, starters, chat).map((topic) => topic.key), ["chat-money"]);
  // They are kept with the app's data.
  assert.deepEqual(snapshotSchema.parse({ ...initialSnapshot(false), starters }).starters, starters);
  // A new chat suggests one question for each topic that has any.
  const offered = suggestions(topics, starters, chat, () => 0);
  assert.deepEqual(offered.map((item) => item.key).sort(), ["theme:money and business", "theme:summer camps", "video-camps"]);
  assert.equal(offered.find((item) => item.key === "video-camps")!.starter.target, "Did you ever go to camp? по-русски");
  // Every question can be read through, and sent as text, each with what it is for.
  const every = everySuggestion(topics, starters, chat);
  assert.deepEqual(every.map((item) => item.key), ["video-camps", "theme:summer camps", "theme:money and business"]);
  assert.equal(suggestionsAsText(every).split("\n\n")[0], "1. [lesson: Пионерские лагеря]\nDid you ever go to camp?\nDid you ever go to camp? по-русски");
  // Another pair of languages has its own.
  assert.deepEqual(suggestions(topics, starters, { native: "en-US", target: "es-ES" }), []);

  // The server answers topic by topic, in order.
  const settings = { native: "en-US", target: "ru-RU", provider: "openai", model: "gpt-5.4", mode: "api", autoSpeak: false } as const;
  const request = llmRequestSchema.parse({ action: "starters", settings, topics: starterRequest(waiting.slice(0, 2)) });
  let sent = "";
  const reply = (text: string) => (async (_url: string, options: any) => {
    sent = String(options.body);
    return { ok: true, status: 200, headers: new Headers(), json: async () => ({ output_text: text, output: [{ content: [{ type: "output_text", text }] }], usage: {} }), text: async () => "" };
  }) as unknown as typeof fetch;
  assert.deepEqual(await executeLlm(request as any, { openai: "k" }, reply(JSON.stringify({ topics: [{ questions: [{ native: " Did you go to camp? ", target: "Ты ездил в лагерь?" }, { native: "Half", target: "" }] }, { questions: [] }, { questions: [{ native: "Extra", target: "Лишний" }] }] }))), {
    starters: [[{ native: "Did you go to camp?", target: "Ты ездил в лагерь?" }], []],
  });
  assert.match(sent, /conversation_starters/);
  await assert.rejects(executeLlm(request as any, { openai: "k" }, reply("not json")), /could not be written/);
});
