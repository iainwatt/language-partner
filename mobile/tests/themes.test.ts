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
