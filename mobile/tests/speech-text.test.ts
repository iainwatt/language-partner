import test from "node:test";
import assert from "node:assert/strict";
import { prepareSpeechText, spokenMessage, stripEmphasis } from "../src/core/speechText";

test("Russian quotation marks and ASCII quote wrappers do not reach speech", () => {
  for (const phrase of [
    "Он сказал: «Привет, как дела?»",
    "Он сказал: <<Привет, как дела?>>",
    "Он сказал: „Привет, как дела?“",
    'Он сказал: "Привет, как дела?"',
    "Он сказал: “Привет, как дела?”",
  ]) {
    assert.equal(prepareSpeechText(phrase), "Он сказал: Привет, как дела?");
  }
  assert.equal(
    prepareSpeechText("Выражение«доброе утро» — это приветствие."),
    "Выражение доброе утро — это приветствие.",
  );
  assert.equal(prepareSpeechText("«да», «нет»."), "да, нет.");
});

test("speech retains the words inside common LLM formatting and paragraph pauses", () => {
  assert.equal(
    prepareSpeechText(
      "## Полезные выражения\n\n- **«Доброе утро»** — приветствие.\n• *Спасибо!*\n- __Пожалуйста.__\n\n`До встречи!`",
    ),
    "Полезные выражения\n\nДоброе утро — приветствие.\nСпасибо!\nПожалуйста.\n\nДо встречи!",
  );
  assert.equal(prepareSpeechText("**Очень _хорошо_!**"), "Очень хорошо!");
  assert.equal(prepareSpeechText("«**Да!**» <<_Нет._>>"), "Да! Нет.");
  assert.equal(prepareSpeechText("```text\nПривет!\n```"), "Привет!");
});

test("speech cleanup preserves meaningful punctuation, numbers and Unicode", () => {
  for (const text of [
    "Не делай этого! Почему? Подожди… Да, хорошо.",
    "Don't stop. It’s Jean-Luc’s turn; l’été est là.",
    "Кто-то сказал: ёж, ещё, всё. 中文 日本語 العربية.",
    "2 < 3; 5 > 4; 2 * 3 * 4 = 24; -5 + 2 = -3.",
    "Цена: 12,50 €; скидка 10%; время 12:30; дата 17.09.2026.",
    'A 5" screen and a 7" screen. file_name, C#, C++.',
  ]) {
    assert.equal(prepareSpeechText(text), text);
  }
});

test("empty or decorative-only replies produce no speech text", () => {
  for (const text of ["", " \n\t", "«»", "<<>>", "***", "* * *", "---", "___"]) {
    assert.equal(prepareSpeechText(text), "");
  }
});

test("emoji and arrows are not spoken, and correction lists lose their emphasis markers", () => {
  assert.equal(prepareSpeechText("Понимаю 🙂 Здесь можно сказать так:"), "Понимаю Здесь можно сказать так:");
  assert.equal(prepareSpeechText("Отлично! 👍🏽 👨‍👩‍👧 ❤️ 🇪🇸"), "Отлично!");
  assert.equal(
    prepareSpeechText("Небольшие исправления:\n- **sky** → **Скай**\n- **смешная девушка** → для ребёнка лучше **смешная девочка**"),
    "Небольшие исправления:\nsky, Скай\nсмешная девушка, для ребёнка лучше смешная девочка",
  );
  assert.equal(prepareSpeechText("2 * 3 = 6, №5, 10:30"), "2 * 3 = 6, №5, 10:30");
});

test("replies are stored without emphasis markers but otherwise unchanged", () => {
  assert.equal(
    stripEmphasis("А, поняла 🙂\n\n**Она убегает от меня.**\n- **sky** → **Скай**\n2 * 3 * 4"),
    "А, поняла 🙂\n\nОна убегает от меня.\n- sky → Скай\n2 * 3 * 4",
  );
});

test("only the language being learned is said aloud when a reply carries both", async () => {
  const { spokenInTarget } = await import("../src/core/speechText");
  const reply = "Тебе понравилось видео?\nDid you like the video?\n\nя идти → я иду (present tense)\nКак зовут Sabrina?";
  assert.equal(spokenInTarget(reply, "ru-RU", "en-US"), "Тебе понравилось видео?\n\nя идти → я иду\nКак зовут Sabrina?");
  // A message wholly in the learner's language has nothing to say aloud.
  assert.equal(spokenInTarget("Which forms should I use for you?", "ru-RU", "en-US"), "");
  // Where both languages share a script they cannot be told apart, and nothing is dropped.
  assert.equal(spokenInTarget("¿Te gustó?\nDid you like it?", "es-ES", "en-US"), "¿Te gustó?\nDid you like it?");
  assert.equal(spokenInTarget("ビデオは好きでしたか？\nDid you like the video?", "ja-JP", "en-US"), "ビデオは好きでしたか？");
});

test("spokenMessage speaks only the partner's reply and never reads corrections aloud", () => {
  const message = {
    text: "Понимаю. А что тебе помогает самому успокоиться?",
    corrections: "обнимать → обнять её (more natural)\nсохранять спокойствие сама → сохранять спокойствие сам (male form)",
  };
  const spoken = spokenMessage(message.text, { target: "ru-RU", native: "en-US" });
  assert.equal(spoken, "Понимаю. А что тебе помогает самому успокоиться?");
  assert.doesNotMatch(spoken, /обнимать|сохранять|→/);
  // When reply includes a native translation line, only target-language speech remains.
  assert.equal(
    spokenMessage("Привет!\nHi there!", { target: "ru-RU", native: "en-US" }),
    "Привет!",
  );
});

test("a grammar lesson's mixed lines are not read aloud, and of its opening only the exercise is", async () => {
  const { spokenMessage } = await import("../src/core/speechText");
  const lesson = { target: "ru-RU", native: "en-US", grammar: {} };
  const opening = "Dative singular\n• M/N -у/-ю: брату, учителю, окну, морю.\n• Pronouns: мне, тебе, ему.\nновому другу · младшей сестре\n\nExercise:\nКому вы чаще всего звоните? Выберите: мама (mum), брат (brother) или подруга (friend).\nWho do you call most often? Choose: mum, brother or friend.";
  // The reference is for looking at; the question is said, without its English.
  assert.equal(spokenMessage(opening, lesson, true), "Кому вы чаще всего звоните? Выберите: мама, брат или подруга.");
  // Later in the lesson, Russian is read and a line that mixes the two is not.
  const later = "Почти правильно!\nM/N -у/-ю: брату\nExercise:\nКому вы пишете письма?\nWho do you write letters to?";
  assert.equal(spokenMessage(later, lesson), "Почти правильно!\n\nКому вы пишете письма?");
  // The line above an item saying what it practises mixes the two languages, so it is not read.
  const item = "Right.\nУ меня нет времени.\nNot having: нет + genitive, as in У меня нет книг.\nExercise:\nУ вас есть книги. А если их нет?\nYou have books. And if you have none?";
  assert.equal(spokenMessage(item, lesson), "У меня нет времени.\n\nУ вас есть книги. А если их нет?");
  // The answer in brackets after an item is to look at, and is not read out.
  const answered = "Right.\nExercise:\nВрач. К кому вы идёте? (Я иду к врачу.)\nDoctor. Who are you going to?";
  assert.equal(spokenMessage(answered, lesson), "Врач. К кому вы идёте?");
  // Outside a lesson nothing changes: a mostly Russian line with a name in it is still read.
  assert.equal(spokenMessage("Как зовут Sabrina?\nя идти → я иду (present tense)", { target: "ru-RU", native: "en-US" }), "Как зовут Sabrina?\nя идти → я иду");
});
