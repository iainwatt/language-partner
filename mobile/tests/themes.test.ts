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
