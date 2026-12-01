import assert from "node:assert/strict";
import test from "node:test";
import { readThemes, themesMessage, unthemed } from "../src/core/themes";
import { themesPrompt } from "../server/prompts";

test("a conversation's saved words are put into themes that other conversations can share", () => {
  // The model is told what a theme is, to use the learner's own where they fit, and that a word may be left out or be in several.
  const prompt = themesPrompt("English", "Русский");
  assert.match(prompt, /broad enough that words from other conversations will belong to it too, and narrow enough that its words can be used together/);
  assert.match(prompt, /Use a theme the learner already has wherever it fits, with its name exactly as it is given/);
  assert.match(prompt, /A word can be in more than one theme\. Not every word needs a theme/);
  assert.match(prompt, /more than about thirty words has stopped being useful/);

  const words = [{ phrase: "истерика", meaning: "tantrum" }, { phrase: "сознательный", meaning: "aware" }, { phrase: "заранее", meaning: "in advance" }];
  assert.deepEqual(JSON.parse(themesMessage("Текст.", words, ["parenting"])), {
    text: "Текст.",
    words: [{ number: 1, phrase: "истерика", meaning: "tantrum" }, { number: 2, phrase: "сознательный", meaning: "aware" }, { number: 3, phrase: "заранее", meaning: "in advance" }],
    themes: ["parenting"],
  });

  const themes = readThemes([
    // A theme the learner has is that theme, however the model marked or spelt it.
    { theme: " Parenting ", new: true, words: [1, 2, 2, 9, 0] },
    { theme: "adjectives for people", new: true, words: [2] },
    // No words left, a repeat, and nonsense are dropped.
    { theme: "holidays", new: true, words: [7] },
    { theme: "parenting", new: false, words: [3] },
    { words: [1] }, "nothing",
  ], words.length, ["parenting", "work and money"]);
  assert.deepEqual(themes, [
    { theme: "parenting", new: false, words: [1, 2] },
    { theme: "adjectives for people", new: true, words: [2] },
  ]);
  // A word can be in two themes; one in none is left out.
  assert.deepEqual(unthemed(themes, words.length), [3]);
  assert.deepEqual(readThemes("nothing", 3, []), []);
});

test("a second job checks the themes: words that do not belong are dropped or moved, and themes that say the same are merged", async () => {
  const { applyThemesCheck, seedThemes, themesCheckMessage } = await import("../src/core/themes");
  const { themesCheckPrompt } = await import("../server/prompts");
  const prompt = themesCheckPrompt("English", "Русский");
  assert.match(prompt, /would someone talking about this theme, in any conversation and not only this text, have a use for this word\?/);
  assert.match(prompt, /An everyday expression that would turn up on any subject .+ belongs to no subject/);
  assert.match(prompt, /Two that cover the same ground are merged into the one with the better name/);
  // The themes a learner starts with include the kinds of word that belong to no one subject.
  for (const theme of ["parenting", "change and decline", "time expressions", "linking words and fillers"]) assert.ok(seedThemes.includes(theme), theme);

  const words = [
    { phrase: "выбирать лагерь грамотно", meaning: "choose the camp wisely" }, { phrase: "по сей день", meaning: "to this day" },
    { phrase: "вожатые", meaning: "counselors" }, { phrase: "ветшало", meaning: "was deteriorating" }, { phrase: "разрушалось", meaning: "was falling apart" },
  ];
  const themes = [
    { theme: "parenting", new: false, words: [1] }, { theme: "soviet history", new: true, words: [2, 4] },
    { theme: "summer camps", new: true, words: [1, 3] }, { theme: "change and decline", new: false, words: [5] }, { theme: "things falling apart", new: true, words: [4, 5] },
  ];
  assert.deepEqual(JSON.parse(themesCheckMessage(themes, words)).themes[1], { theme: "soviet history", words: [{ number: 2, phrase: "по сей день", meaning: "to this day" }, { number: 4, phrase: "ветшало", meaning: "was deteriorating" }] });
  const checked = applyThemesCheck(themes, words, [
    // A more general form of a phrase tied to the text.
    { theme: "parenting", number: 1, verdict: "keep", to: null, general: "выбирать грамотно", reason: "the camp is this text only" },
    // An everyday expression goes to a theme for its kind of word, which is made if it is not there.
    { theme: "soviet history", number: 2, verdict: "move", to: "Time expressions", general: null, reason: "not about history" },
    { theme: "soviet history", number: 4, verdict: "drop", to: null, general: null, reason: "about buildings" },
    // A verdict on a word that is not in the theme, or a move to where it is, changes nothing.
    { theme: "parenting", number: 3, verdict: "drop", to: null, general: null, reason: "" },
    { theme: "summer camps", number: 3, verdict: "move", to: "summer camps", general: null, reason: "" },
    "nonsense",
  ], [{ from: "things falling apart", into: "change and decline", reason: "the same" }, { from: "nowhere", into: "parenting", reason: "" }]);
  assert.deepEqual(checked.themes, [
    { theme: "parenting", new: false, words: [1] },
    { theme: "summer camps", new: true, words: [1, 3] },
    { theme: "change and decline", new: false, words: [4, 5] },
    { theme: "time expressions", new: true, words: [2] },
  ]);
  assert.deepEqual(checked.general, { 1: "выбирать грамотно" });
  assert.deepEqual(checked.changes.map((change) => change.kind), ["reworded", "moved", "dropped", "merged"]);
  // With nothing to say, the themes are as they were.
  assert.deepEqual(applyThemesCheck(themes, words, null, null).themes, themes);
});

test("the dictionary's words are put into themes a text at a time, and listed by theme", async () => {
  const { knownThemes, seedThemes, themeBatch, themeCounts, themeJobs, themeName, withThemes, withoutThemes } = await import("../src/core/themes");
  const { entrySchema } = await import("../src/core/domain");
  const { cloudEntry } = await import("../src/core/cloudDictionary");
  const { executeLlm, llmRequestSchema } = await import("../server/llm");
  type Word = { id: string; phrase: string; meaning: string; native: string; target: string; conversationIds: string[]; themes?: string[]; general?: string };
  const word = (id: string, phrase: string, conversationIds: string[] = [], extra: Partial<Word> = {}): Word =>
    ({ id, phrase, meaning: `meaning of ${phrase}`, native: "en-US", target: "ru-RU", conversationIds, ...extra });
  const entries = [
    word("a", "истерика", ["video-sabrina"]), word("b", "вожатые", ["video-camps", "video-sabrina"]), word("c", "по сей день", ["chat-1"]),
    word("d", "заранее"), word("e", "уже", ["video-sabrina"], { themes: [] }), word("f", "hola", [], { target: "es-ES" }),
  ];
  const sources = [{ id: "video-sabrina", text: "Текст о Сабрине." }, { id: "video-camps", text: "Текст о лагерях." }, { id: "chat-1", text: "  " }];
  // A word goes with the first text it was saved from that there is; words with no text go together, by language; a word already looked at is left.
  const jobs = themeJobs(entries, sources);
  assert.deepEqual(jobs.map((job) => [job.text, job.entries.map((entry) => entry.id)]), [["Текст о Сабрине.", ["a"]], ["Текст о лагерях.", ["b"]], ["", ["c", "d"]], ["", ["f"]]]);
  assert.deepEqual(withoutThemes(entries).map((entry) => entry.id), ["a", "b", "c", "d", "f"]);
  // Done again, every word is taken, the ones looked at before among them; a long text's words go in parts.
  assert.equal(themeJobs(entries, sources, true).flatMap((job) => job.entries).length, 6);
  assert.deepEqual(themeJobs(Array.from({ length: themeBatch + 5 }, (_, index) => word(`w${index}`, `слово ${index}`)), []).map((job) => job.entries.length), [themeBatch, 5]);

  // What comes back is kept with each word; a word no theme took is marked as looked at.
  const first = withThemes(entries, jobs[2], { themes: [["Time Expressions"], []], general: [null, "заранее"] });
  assert.deepEqual(first.find((entry) => entry.id === "c")!.themes, ["time expressions"]);
  assert.deepEqual(first.find((entry) => entry.id === "d")!.themes, []);
  // A more general form is kept only with a word that has a theme.
  assert.equal(first.find((entry) => entry.id === "d")!.general, undefined);
  assert.equal(first.find((entry) => entry.id === "a")!.themes, undefined);
  // Found again, what a word had is replaced; otherwise it is added to.
  const again = { text: "", entries: [first.find((entry) => entry.id === "c")!] };
  assert.deepEqual(withThemes(first, again, { themes: [["history and the past"]], general: ["по сей день вообще"] }).find((entry) => entry.id === "c")!.themes, ["time expressions", "history and the past"]);
  const replaced = withThemes(first, again, { themes: [["history and the past"]], general: ["до сих пор"] }, true).find((entry) => entry.id === "c")!;
  assert.deepEqual([replaced.themes, replaced.general], [["history and the past"], "до сих пор"]);

  // The themes on offer: the starter ones, the learner's own, and any their words carry.
  assert.deepEqual(knownThemes(first, [" My  Theme "]).slice(seedThemes.length), ["my theme"]);
  assert.equal(themeName("  Soviet   History "), "soviet history");
  // Listed with the most words first; a theme of the learner's own is listed even with none.
  assert.deepEqual(themeCounts([{ themes: ["parenting", "time expressions"] }, { themes: ["parenting"] }, {}], ["my theme"]), [{ theme: "parenting", count: 2 }, { theme: "time expressions", count: 1 }, { theme: "my theme", count: 0 }]);

  // A word keeps its themes when it is read and when it is sent to the cloud.
  const saved = entrySchema.parse({ ...word("g", "вожатые"), createdAt: "2026-12-01T00:00:00.000Z", due: "2026-12-02", interval: 1, repetitions: 0, history: [], themes: ["summer camps"], general: "вожатый" });
  assert.deepEqual([cloudEntry(saved).themes, cloudEntry(saved).general], [["summer camps"], "вожатый"]);

  // The server finds the themes in one request and checks them in another, each with its own time, and the check answers word by word.
  const settings = { native: "en-US", target: "ru-RU", provider: "openai", model: "gpt-5.4", mode: "api", autoSpeak: false } as const;
  const words = [{ phrase: "вожатые", meaning: "counselors" }, { phrase: "по сей день", meaning: "to this day" }, { phrase: "выбирать лагерь грамотно", meaning: "choose the camp wisely" }];
  const sent: string[] = [];
  const reply = (text: string) => (async (_url: string, options: any) => {
    sent.push(String(options.body));
    return { ok: true, status: 200, headers: new Headers(), json: async () => ({ output_text: text, output: [{ content: [{ type: "output_text", text }] }], usage: {} }), text: async () => "" };
  }) as unknown as typeof fetch;
  const find = llmRequestSchema.parse({ action: "themes", settings, text: "Текст о лагерях.", words, themes: ["parenting", "time expressions"] });
  const found: any = await executeLlm(find as any, { openai: "k" }, reply(JSON.stringify({ themes: [{ theme: "Summer Camps", new: true, words: [1, 2, 3, 9] }, { theme: "parenting", new: true, words: [3] }] })));
  assert.deepEqual(found, { found: [{ theme: "summer camps", new: true, words: [1, 2, 3] }, { theme: "parenting", new: false, words: [3] }] });
  assert.match(sent[0], /word_themes/);
  const check = llmRequestSchema.parse({ action: "themesCheck", settings, words, found: found.found });
  const verdicts = JSON.stringify({ verdicts: [{ theme: "summer camps", number: 2, verdict: "move", to: "time expressions", general: null, reason: "any subject" }, { theme: "parenting", number: 3, verdict: "keep", to: null, general: "выбирать грамотно", reason: "the camp is this text" }], merges: [] });
  assert.deepEqual(await executeLlm(check as any, { openai: "k" }, reply(verdicts)), {
    themes: [["summer camps"], ["time expressions"], ["summer camps", "parenting"]],
    general: [null, null, "выбирать грамотно"],
  });
  assert.match(sent[1], /themes_check/);
  // A check that cannot be read changes nothing; with nothing found there is nothing to check, and the model is not asked.
  assert.deepEqual(((await executeLlm(check as any, { openai: "k" }, reply("not json"))) as any).themes, [["summer camps"], ["summer camps"], ["summer camps", "parenting"]]);
  const asked = sent.length;
  assert.deepEqual(await executeLlm(llmRequestSchema.parse({ ...check, found: [] }) as any, { openai: "k" }, reply("x")), { themes: [[], [], []], general: [null, null, null] });
  assert.equal(sent.length, asked);
  // Words saved on their own are sent with a note that there is no text.
  await executeLlm(llmRequestSchema.parse({ ...find, text: "" }) as any, { openai: "k" }, reply(JSON.stringify({ themes: [] })));
  assert.match(sent.at(-1)!, /There is no text: these words were saved on their own/);
});
