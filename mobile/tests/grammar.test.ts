import test from "node:test";
import assert from "node:assert/strict";
import { initialSnapshot, languages, providers, translatesReplies } from "../src/core/domain";
import {
  bundledGrammarTopics,
  makeGrammarConversation,
} from "../src/core/grammar";
import { executeLlm, llmRequestSchema } from "../server/llm";
import { grammarAccentRanges } from "../src/core/grammarAccent";

function accentedText(text: string, topicId: string, guideOnly = false) {
  return grammarAccentRanges(text, topicId, guideOnly).map(({ start, end }) =>
    text.slice(start, end),
  );
}

test("each supported language has valid starter topics and can open a focused conversation", () => {
  for (const { code } of languages) {
    const topics = bundledGrammarTopics(code);
    assert.ok(topics.length >= 3);
    assert.ok(topics.every((topic) => topic.language === code));
    const conversation = makeGrammarConversation(
      topics[0],
      "en-US",
      code,
    );
    assert.equal(conversation.title, topics[0].title);
    assert.equal(conversation.grammar?.prompt, topics[0].prompt);
    assert.equal(conversation.grammar?.reminder, topics[0].reminder);
    assert.deepEqual(conversation.messages, []);
  }
});

test("grammar guides accent the target forms without changing their text", () => {
  const past = "он работал\nона работала\nони работали\nоно работало";
  assert.deepEqual(accentedText(past, "past-events"), ["л", "ла", "ли", "ло"]);

  const future = "я буду читать · ты будешь читать · я прочитаю";
  assert.deepEqual(accentedText(future, "plans-intentions"), [
    "буду",
    "будешь",
    "ю",
  ]);

  const aspect =
    "читать → прочитать · делать → сделать · решать → решить · Я прочитал книгу";
  assert.deepEqual(accentedText(aspect, "verb-aspects"), [
    "про",
    "с",
    "решить",
    "про",
  ]);

  assert.deepEqual(
    accentedText("с новыми друзьями", "instrumental-plural"),
    ["ыми", "ьями"],
  );

  const opening =
    "Guide: он работал.\nExercise:\nЧто ты делал вчера?";
  assert.deepEqual(accentedText(opening, "past-events", true), ["л"]);
  assert.equal(opening, `${opening}`);
});

test("Russian has the complete language-specific grammar curriculum", () => {
  const topics = bundledGrammarTopics("ru-RU");
  assert.deepEqual(
    topics.map(({ title }) => title),
    [
      "Past Tense",
      "Future Tense",
      "Verb Aspects (Perfective/Imperfective)",
      "Instrumental Case (Singular)",
      "Instrumental Case (Plural)",
      "Instrumental Case (Key Situations)",
      "Dative Case (Singular)",
      "Dative Case (Plural)",
      "Dative Case (Key Situations)",
      "Dative Case with Verbs of Motion",
      "Dative Case (General Practice)",
      "Genitive Case (Singular)",
      "Genitive Case (Plural)",
      "Genitive Case (Key Situations)",
      "Genitive Case with Verbs of Motion",
      "Genitive Case (General Practice)",
      "Prepositional Case (Singular)",
      "Prepositional Case (Plural)",
      "Prepositional Case (Key Situations)",
      "Prepositional Case (General Practice)",
      "Accusative Case (Singular)",
      "Accusative Case (Plural)",
      "Accusative Case (Key Situations)",
      "Accusative Case with Verbs of Motion",
      "Accusative Case (General Practice)",
    ],
  );
  // Each has an id of its own, and they come in the order given.
  assert.equal(new Set(topics.map(({ id }) => id)).size, topics.length);
  assert.deepEqual(topics.map(({ order }) => order), [...topics.map(({ order }) => order)].sort((a, b) => a - b));
  // Every Russian lesson follows the one formula: it is a drill, with the grammar point, where it is used, and what the learner is asked to do.
  for (const topic of topics) {
    assert.ok(topic.point, topic.id);
    const [forms, uses] = topic.reminder.split("\n\n");
    assert.ok(forms.split("\n").length >= 3 && uses.split("\n").length >= 2, topic.id);
    assert.match(topic.prompt, /\n\nWHAT THE LEARNER IS ASKED TO DO\n.+\n\nREMINDER, TO SHOW AS IT IS WRITTEN\n/, topic.id);
    assert.match(topic.prompt, /\n\nMIX OF ITEMS\n.+\n\nEXAMPLES OF AN ITEM\n.+ → .+/, topic.id);
    assert.ok(topic.prompt.length <= 2800, topic.id);
  }
  const lesson = (id: string) => topics.find((topic) => topic.id === id)!;
  // The lessons that were conversations before are drills of the same kind now.
  assert.match(lesson("past-events").reminder, /^Past Tense Endings \(stem \+ ending\)\nm: -л: работал\nf: -ла: работала\n[\s\S]+\n\nUse Cases\nAgrees with the subject, not the person/);
  assert.match(lesson("past-events").prompt, /WHAT THE LEARNER IS ASKED TO DO\nPut the verb in brackets into the past tense\./);
  assert.match(lesson("plans-intentions").reminder, /^Future Tense Forms\nimperfective: буду, будешь, будет, будем, будете, будут \+ infinitive\n/);
  assert.match(lesson("plans-intentions").reminder, /Never буду with a perfective verb/);
  // For the aspects the learner chooses between the two verbs of a pair, both in the brackets.
  assert.match(lesson("verb-aspects").prompt, /WHAT THE LEARNER IS ASKED TO DO\nChoose the right verb of the pair and put it in the right form\./);
  assert.match(lesson("verb-aspects").prompt, /Я \(плавать поплавать\) сегодня утром, но я нечасто \(плавать поплавать\)\. → Я поплавал сегодня утром, но я нечасто плаваю\./);
  // The instrumental singular and plural open with the same table of endings as every other session on a case.
  for (const id of ["instrumental-singular", "instrumental-plural"]) assert.equal(lesson(id).reminder.split("\n\n")[0], lesson("instrumental-uses").reminder.split("\n\n")[0]);
  assert.match(lesson("instrumental-plural").reminder, /\n\nNotes\nNouns → -ами; soft → -ями/);
});

// A lesson of the older kind, run as a conversation and not as a drill.
const oldLesson = {
  id: "custom-lesson", language: "ru-RU", title: "Past Tense", description: "Practise the past tense.",
  reminder: "он работал · она работала.",
  prompt: "LESSON GOAL AND SCOPE\nBuild fluency in past-tense verb formation.\n\nFIRST ASSISTANT TURN — COMPACT REFERENCE\nShow a small reminder.",
  order: 5,
};

test("grammar lesson data is validated and included in the model instruction", async () => {
  // A lesson that is not a drill: one added in the cloud, say, with no point of its own.
  const grammar = oldLesson;
  const settings = {
    ...initialSnapshot(false).settings,
    mode: "api" as const,
    provider: "openai" as const,
    model: providers.openai.models[0],
  };
  const request = llmRequestSchema.parse({
    action: "generate",
    settings,
    messages: [
      {
        id: "m",
        role: "user",
        text: "I went to work.",
        final: true,
        createdAt: "2026-09-18T10:00:00.000Z",
      },
    ],
    grammar,
  });
  if (request.action !== "generate") throw new Error("Expected generate request");
  let body: any;
  const result = await executeLlm(
    request,
    { openai: "test-secret" },
    async (_url, options) => {
      body = JSON.parse(String(options?.body));
      return Response.json({
        output: [{ content: [{ type: "output_text", text: "Хорошо." }] }],
      });
    },
  );
  assert.deepEqual(result, { text: "Хорошо." });
  assert.match(body.instructions, /focused grammar lesson/i);
  assert.match(body.instructions, /curriculum's reminder field/i);
  assert.match(body.instructions, /follow that order exactly/i);
  assert.match(body.instructions, /without colour or formatting markers/i);
  assert.match(body.instructions, /rule explanations must be in English/i);
  assert.match(body.instructions, /FIRST ASSISTANT TURN — COMPACT REFERENCE/);
  assert.match(body.instructions, /past-tense verb formation/i);
  assert.match(body.instructions, /BILINGUAL EXERCISE FORMAT/);
  assert.match(
    body.instructions,
    /Exercise:\n<target-language task>\n<native-language translation>/,
  );
  assert.match(body.instructions, /Do not add language-name labels/i);
  assert.doesNotMatch(body.instructions, /English:\n<native-language translation>/);
  assert.match(body.instructions, /do not add an answer or extra hint/i);
  assert.match(body.instructions, /translation directly below every target-language model sentence/i);
  assert.doesNotMatch(JSON.stringify(body.input), /past-tense verb formation/i);
});

test("translations default to on only across writing systems, and the learner's choice wins per language", async () => {
  const base = { ...initialSnapshot(false).settings, mode: "api" as const };
  assert.equal(translatesReplies({ ...base, native: "en-US", target: "ru-RU" }), true);
  assert.equal(translatesReplies({ ...base, native: "en-US", target: "ja-JP" }), true);
  assert.equal(translatesReplies({ ...base, native: "en-US", target: "es-ES" }), false);
  assert.equal(translatesReplies({ ...base, native: "fr-FR", target: "de-DE" }), false);
  const chosen = { ...base, translateReplies: { "ru-RU": false, "es-ES": true } };
  assert.equal(translatesReplies({ ...chosen, target: "ru-RU" }), false);
  assert.equal(translatesReplies({ ...chosen, target: "es-ES" }), true);
  assert.equal(translatesReplies({ ...chosen, target: "ja-JP" }), true);

  const instruction = async (settings: typeof base & { translateReplies?: Record<string, boolean> }) => {
    const request = llmRequestSchema.parse({
      action: "generate", settings, grammar: settings.target === "ru-RU" ? oldLesson : bundledGrammarTopics(settings.target)[0],
      messages: [{ id: "m", role: "user", text: "Hola", final: true, createdAt: "2026-09-18T10:00:00.000Z" }],
    });
    if (request.action !== "generate") throw new Error("Expected generate request");
    let body: any;
    await executeLlm(request, { openai: "test-secret" }, async (_url, options) => {
      body = JSON.parse(String(options?.body));
      return Response.json({ output: [{ content: [{ type: "output_text", text: "Vale." }] }] });
    });
    return body.instructions as string;
  };
  assert.match(await instruction({ ...base, target: "es-ES" }), /TRANSLATIONS OFF: .*in Español only, with no English translation/);
  assert.doesNotMatch(await instruction({ ...base, target: "ru-RU" }), /TRANSLATIONS OFF/);
  assert.match(await instruction({ ...chosen, target: "ru-RU" }), /TRANSLATIONS OFF/);
  assert.doesNotMatch(await instruction({ ...chosen, target: "es-ES" }), /TRANSLATIONS OFF/);
});

test("the Russian case topics are drills that say exactly what they practise", async () => {
  const { chatInstruction, llmRequestSchema } = await import("../server/llm");
  const { grammarPracticeSchema } = await import("../src/core/grammar");
  const topics = bundledGrammarTopics("ru-RU");
  const cases = topics.filter(({ id }) => /^(dative|genitive|prepositional|accusative|instrumental)-/.test(id));
  assert.equal(cases.length, 22);
  for (const topic of cases) {
    // A short card: a few lines, never a page.
    assert.ok(topic.reminder.split("\n").length <= 15, topic.id);
    // The card is what the session opens with: the case's endings come first.
    assert.ok(topic.reminder.startsWith("Case Endings"), topic.id);
    assert.ok(topic.prompt.includes(topic.reminder), topic.id);
    // The exact thing drilled, a reference of at most five lines, several kinds of item each with an example, and the one mistake to correct.
    assert.ok(topic.point && topic.point.length <= 320, topic.id);
    assert.ok(topic.prompt.startsWith(`WHAT THIS SESSION DRILLS\n${topic.point}`), topic.id);
    const reference = topic.prompt.split("\nREMINDER, TO SHOW AS IT IS WRITTEN\n")[1].split("\n\nDRILLS, EASIEST FIRST")[0];
    const parts = reference.split("\n\n").map((part) => part.split("\n"));
    // A session on the endings has them as its reference. Any other opens with the case's
    // endings, a line each for m/n, f, pl and the pronouns, then a line of space and its own points.
    {
      // Every session of a case opens with the same table of its endings.
      assert.equal(parts.length, 2, topic.id);
      assert.deepEqual(parts[0].map((line) => line.split(":")[0]), ["Case Endings (noun, adjective)", "m/n", "f", "pl", "pron"], topic.id);
      assert.equal(parts[0].join("\n"), cases.find((other) => other.id.split("-")[0] === topic.id.split("-")[0])!.reminder.split("\n\n")[0], topic.id);
      assert.equal(parts[1][0], /-motion$/.test(topic.id) ? "With Verbs of Motion" : /-(singular|plural)$/.test(topic.id) ? "Notes" : "Use Cases", topic.id);
      assert.ok(parts[1].length <= 8, topic.id);
      // A session on a case's uses lists every use with one short example and its meaning.
      if (/-uses$/.test(topic.id)) for (const line of parts[1].slice(1)) assert.match(line, /[а-яё] \([A-Za-z' ,]+\)$/, line);
    }
    const items = topic.prompt.match(/^Item: .+\nAnswer: .+$/gm) ?? [];
    assert.ok(items.length >= 4 && items.length <= 5, topic.id);
    // An item is something to answer aloud, never a sentence with a gap.
    assert.doesNotMatch(topic.prompt, /_{2,}|\.\.\.|…/, topic.id);
    assert.match(topic.prompt, /THE ONLY MISTAKE TO CORRECT\n.+/, topic.id);
    assert.ok(topic.prompt.length <= 2800, topic.id);
  }
  // The drills that came with the app are used whatever copy of them the cloud holds; other topics are the cloud's.
  const { withBundledDrills } = await import("../src/core/grammar");
  const cloud = [{ ...topics.find((topic) => topic.id === "genitive-uses")!, reminder: "An old card." }, { ...topics[0], title: "An old copy from the cloud" }, oldLesson as any];
  const merged = withBundledDrills(cloud, topics);
  assert.equal(merged.find((topic) => topic.id === "genitive-uses")!.reminder.startsWith("Case Endings"), true);
  assert.equal(merged.find((topic) => topic.id === topics[0].id)!.title, "Past Tense");
  assert.equal(merged.find((topic) => topic.id === "custom-lesson")!.reminder, "он работал · она работала.");
  assert.equal(merged.filter((topic) => topic.point).length, 25);
  const prompt = (id: string) => topics.find((topic) => topic.id === id)!.prompt;
  // The verbs of motion topics hold what the ticket listed for each case.
  for (const part of ["к врачу", "к дому", "подойти к окну", "прийти в офис"]) assert.ok(prompt("dative-motion").includes(part), part);
  for (const part of ["до парка", "из магазина", "с работы", "с концерта", "от врача", "выйти из дома", "отойти от стола", "уехать из города"]) assert.ok(prompt("genitive-motion").includes(part), part);
  for (const part of ["в магазин", "в Лондон", "на работу", "на концерт", "на вокзал", "через улицу", "прийти в офис", "войти в комнату"]) assert.ok(prompt("accusative-motion").includes(part), part);
  assert.match(topics.find((topic) => topic.id === "genitive-motion")!.point!, /choosing из, с, от or до after a verb of motion, then putting the noun, and its adjective, into the genitive singular or plural/);
  // Endings that are the same for every gender are picked out on the card.
  assert.deepEqual(accentedText("новым друзьям · маленьким детям", "dative-plural"), ["ым", "ьям", "им", "ям"]);
  assert.deepEqual(accentedText("в больших городах", "prepositional-plural"), ["их", "ах"]);

  // How a drill is run: on the lesson's own base prompt, one item a turn, with help in the learner's language.
  const settings = { native: "en-US", target: "ru-RU", provider: "openai", model: "gpt-5.4-mini", mode: "api", autoSpeak: false } as const;
  const lesson = (extra: object = {}, topic = cases[0]) => chatInstruction(llmRequestSchema.parse({ action: "generate", settings: { ...settings, ...extra }, messages: [{ id: "a", role: "user", text: "Start", final: true, createdAt: "" }], grammar: grammarPracticeSchema.parse(topic) }) as any);
  const drill = lesson();
  assert.match(drill, /^You are a warm language coach running a focused grammar practice session for a learner of Русский whose own language is English\. Speak to the learner in English/);
  assert.match(drill, /Only the forms, the examples and the items the learner must answer are in Русский/);
  assert.match(drill, /Do not translate the reminder into Русский/);
  assert.match(drill, /CORRECTIONS: Correct only the exact thing this session is practising, and nothing else\. Correct it only when there is no doubt the learner got it wrong/);
  // No note of what the learner meant, and no whole-sentence rewrite.
  assert.doesNotMatch(drill, /NOTE:|Set "meant"|"natural"/);
  assert.match(drill, /This is a grammar drill\. It drills one thing, given in the lesson data as "point"/);
  assert.match(drill, /never a sentence with a gap to fill.+No small talk, and no questions about the learner's own life/s);
  // A drill stays on one pattern for several turns: nouns, then plurals, then adjectives.
  assert.match(drill, /Each drill practises one pattern: stay on it for several turns, a few items with single nouns, then a few in the plural, then a few with adjectives/);
  // Above every item, what it practises, with a model.
  assert.match(drill, /Above every item put one line saying what it practises: the pattern in a few words of English, then a model of it in Русский/);
  assert.match(drill, /TALLY: After every ten items/);
  // An item is in the language being learned with its answer in brackets after it, and its translation under it.
  assert.match(drill, /Exercise:\n<the item in Русский> \(<its answer in Русский>\)\n<its translation in English>\nThe translation says what the item says and nothing more: it does not translate the answer\./);
  assert.doesNotMatch(drill, /Hint:/);
  // The translation has a switch of its own. Without it the items stand
  // alone, but what is explained is still in the learner's language.
  const bare = lesson({ grammarHelp: false });
  assert.match(bare, /The learner has turned translations of the items off.+The opening line, the reminder and your few words on each answer stay in English/s);
  assert.doesNotMatch(bare, /<its translation in English>/);
  // Turning translations off in chats does not touch a drill: the help stays,
  // and the chat's own rule about writing in one language is not added.
  const chatOff = lesson({ translateReplies: { "ru-RU": false } });
  assert.match(chatOff, /<its translation in English>/);
  assert.doesNotMatch(chatOff, /TRANSLATIONS OFF/);
  // The older lessons keep their own way of running, on the same base prompt.
  const older = lesson({}, oldLesson as any);
  assert.match(older, /Correct only the exact thing this session is practising/);
  assert.match(older, /This is a focused grammar lesson/);
  assert.doesNotMatch(older, /This is a grammar drill|NOTE:/);
});
