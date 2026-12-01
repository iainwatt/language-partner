import assert from "node:assert/strict";
import test from "node:test";
import { instructionOf, itemBlock, lessonForCoach, lessonForWriter, lessonWithoutExamples, soundItems, usesWord, wordsForDrill } from "../src/core/drills";
import { bundledGrammarTopics, grammarPracticeSchema } from "../src/core/grammar";
import { spokenMessage } from "../src/core/speechText";
import { chatInstruction, executeLlm, llmRequestSchema } from "../server/llm";
import { drillPrompt, drillPrompts } from "../server/prompts";

const topic = bundledGrammarTopics("ru-RU").find(({ id }) => id === "instrumental-uses")!;
const friend = { use: "With: с + instrumental", sentence: "Я хожу в кино с (старый друг).", answer: "со старым другом", said: "Я хожу в кино со старым другом.", translation: "I go to the cinema with an old friend." };
const guys = { use: "With: с + instrumental", sentence: "Ты учился с (эти ребята).", answer: "с этими ребятами", said: "Ты учился с этими ребятами.", translation: "You studied with these guys." };
const pen = { use: "Tool", sentence: "Она пишет (красная ручка).", answer: "красной ручкой", said: "Она пишет красной ручкой.", translation: "She writes with a red pen." };
const settings = { native: "en-US", target: "ru-RU", provider: "openai", model: "gpt-5.4-mini", mode: "api", autoSpeak: false } as const;
const turn = (text: string, role = "user") => ({ id: text, role, text, final: true, createdAt: "" });
const answering = (text: string) => async () => Response.json({ output: [{ content: [{ type: "output_text", text }] }] });

test("a drill's items are written for it: sentences with the words to change in brackets", async () => {
  // The writer is told the aim and the form of an item, and is given the lesson without the cues the coach once used.
  const prompt = drillPrompt("English", "Русский", 20);
  assert.match(prompt, /many chances to produce the forms the lesson practises/);
  assert.match(prompt, /with the words to change in brackets in their dictionary form/);
  // What the items vary between them comes from the lesson, which for a case is genders, number and adjectives.
  assert.match(prompt, /vary the items as the lesson's "MIX OF ITEMS" says/);
  assert.match(lessonForWriter(topic.prompt), /MIX OF ITEMS\na mixture of masculine, feminine, neuter and plural nouns, most of them with an adjective, and some pronouns\n/);
  assert.match(lessonForWriter(topic.prompt), /WHAT THE LEARNER IS ASKED TO DO\nPut the words in brackets into the instrumental case\.\n/);
  const forWriter = lessonForWriter(topic.prompt);
  assert.doesNotMatch(forWriter, /^(Item|Answer): /m);
  assert.match(forWriter, /KINDS OF ITEM, IN ORDER\n1\. With someone\n2\. Tool\n3\. Being and becoming\n4\. Verbs\n5\. Place\n/);
  assert.match(forWriter, /EXAMPLES OF AN ITEM\nЯ хожу в кино с \(старый друг\)\. → Я хожу в кино со старым другом\./);
  assert.match(forWriter, /Важно общаться с \(местное население\)/);
  // The coach is given neither the kinds of item nor the examples once the items are written.
  const forCoach = lessonForCoach(topic.prompt);
  assert.doesNotMatch(forCoach, /DRILLS, EASIEST FIRST|EXAMPLES OF AN ITEM|MIX OF ITEMS|Item: /);
  assert.match(forCoach, /REMINDER, TO SHOW AS IT IS WRITTEN\nCase Endings \(noun, adjective\)\n[\s\S]+\n\nUse Cases\n[\s\S]+THE ONLY MISTAKE TO CORRECT/);
  assert.match(lessonWithoutExamples(topic.prompt), /DRILLS, EASIEST FIRST/);
  assert.doesNotMatch(lessonWithoutExamples(topic.prompt), /EXAMPLES OF AN ITEM/);

  // An item with nothing in brackets, one whose words do not change, and a repeat are dropped.
  const unchanged = { ...pen, sentence: "Я читаю (новый журнал).", answer: "новый журнал", said: "Я читаю новый журнал." };
  assert.deepEqual(soundItems([friend, { ...guys, sentence: "Ты учился с этими ребятами." }, unchanged, friend, pen, { use: "x" }, "no"]), [friend, pen]);
  // In the accusative the words can rightly stay as they are.
  assert.deepEqual(soundItems([unchanged], true), [unchanged]);
  assert.deepEqual(soundItems("nothing"), []);

  const request = llmRequestSchema.parse({ action: "drillItems", settings, grammar: grammarPracticeSchema.parse(topic), asked: [friend.sentence], words: [{ phrase: "с моим участием", meaning: "with my participation" }] });
  let sent = "";
  const result: any = await executeLlm(request as any, { openai: "test-secret" }, async (_url, options) => {
    sent = String(options?.body);
    return answering(JSON.stringify({ items: [friend, unchanged, pen] }))();
  });
  assert.deepEqual(result.drillItems, [friend, pen]);
  assert.match(sent, /asked/);
  assert.match(sent, /words.+с моим участием/);
  await assert.rejects(executeLlm(request as any, { openai: "test-secret" }, answering(JSON.stringify({ items: [unchanged] }))), /could not be prepared/);
});

test("the coach of a drill marks the answer and names the next item, which is shown as it was written", async () => {
  // What the learner sees: what the item practises when that changes, the answer in brackets, the translation unless it is off.
  // The translation is in brackets under the sentence; what the learner is to do stands above the first item.
  assert.equal(itemBlock(friend, undefined, true), "With: с + instrumental\nЯ хожу в кино с (старый друг).\n(I go to the cinema with an old friend.)");
  assert.equal(itemBlock(guys, friend, true), "Ты учился с (эти ребята).\n(You studied with these guys.)");
  assert.equal(itemBlock({ ...guys, translation: "(You studied with these guys.)" }, friend, true), "Ты учился с (эти ребята).\n(You studied with these guys.)");
  assert.equal(itemBlock(friend, undefined, true, "Put the words in brackets into the instrumental case."), "Put the words in brackets into the instrumental case.\nWith: с + instrumental\nЯ хожу в кино с (старый друг).\n(I go to the cinema with an old friend.)");
  assert.equal(instructionOf(topic.prompt), "Put the words in brackets into the instrumental case.");
  assert.equal(instructionOf("An old lesson."), "");
  assert.equal(itemBlock(pen, guys, false), "Tool\nОна пишет (красная ручка).");

  const request = (messages: object[], drill: object, extra: object = {}) => llmRequestSchema.parse({ action: "generate", settings: { ...settings, ...extra }, messages, grammar: grammarPracticeSchema.parse(topic), drill });
  const opening = request([turn("Start")], { next: { ...friend, number: 1 } });
  const first = chatInstruction(opening as any);
  assert.match(first, /THE ITEMS are written already and the app shows them, so never write an item yourself/);
  assert.match(first, /The learner has no item yet\. The first is number 1\. Set "question" to the number of the item the learner should have under your reply: 1 to begin\./);
  assert.doesNotMatch(first, /DRILLS, EASIEST FIRST|EXAMPLES OF AN ITEM|ITEM FORMAT|FIRST TURN/);
  // A drill opens with its reminder and its first item exactly as they are written, the case's endings first:
  // the model is not asked. The reminder is the server's own, whatever copy of the lesson the app sent.
  const stale = llmRequestSchema.parse({ ...opening, grammar: { ...(opening as any).grammar, reminder: "An old card.", prompt: "An old lesson." } });
  const opened: any = await executeLlm(stale as any, { openai: "test-secret" }, async () => { throw new Error("The model was asked."); });
  assert.equal(opened.text, `${topic.reminder}\n\n${itemBlock(friend, undefined, true, "Put the words in brackets into the instrumental case.")}`);
  assert.match(opened.text, /^Case Endings \(noun, adjective\)\nm\/n: -ом\/-ем, -ым\/-им\n[\s\S]+\n\nUse Cases\nWith: с другом \(with a friend\)\n/);
  assert.equal(opened.question, 1);
  // Of the opening only the sentence is read out: not its answer, and not the translation.
  const chat = { target: "ru-RU", native: "en-US", grammar: { point: "x" } };
  assert.equal(spokenMessage(opened.text, chat, true), "Я хожу в кино с (старый друг).");
  // In a later turn too: the coach's word in the learner's language is not read, the sentence is.
  assert.equal(spokenMessage("Not quite.\nЯ хожу в кино со старым другом.\n\nTool\nОна пишет (красная ручка).\n(She writes with a red pen.)", chat), "Я хожу в кино со старым другом.\n\nОна пишет (красная ручка).");

  const later = request([turn("Start"), turn(opened.text, "assistant"), turn("Я хожу в кино со старым другом")], { current: { ...friend, number: 1 }, next: { ...guys, number: 2 } }, { grammarHelp: false });
  const second = chatInstruction(later as any);
  assert.match(second, /The learner has this item in front of them: \{"number":1,"sentence":"Я хожу в кино с \(старый друг\)\.","said":"Я хожу в кино со старым другом\."\}\. The one after it is number 2\./);
  assert.match(second, /2 once they have had a go at the one in front of them, right or wrong; 1 again if they asked about it/);
  const reply = (question: number | null) => executeLlm(later as any, { openai: "test-secret" }, answering(JSON.stringify({ reply: "Right.", corrections: [], misheard: [], speaker: null, question }))) as Promise<any>;
  // The next item, without its heading (the same use) and without a translation (turned off).
  assert.deepEqual(await reply(2), { text: "Right.\n\nТы учился с (эти ребята).", question: 2 });
  // The same item again, or none.
  assert.deepEqual(await reply(1), { text: "Right.\n\nWith: с + instrumental\nЯ хожу в кино с (старый друг).", question: 1 });
  assert.deepEqual(await reply(null), { text: "Right." });
  assert.deepEqual(await reply(7), { text: "Right." });

  // A wrong answer is put right in the reply itself; the conversation's block of corrections is not shown as well.
  const wrong: any = await executeLlm(later as any, { openai: "test-secret" }, answering(JSON.stringify({ reply: "Not quite.\nЯ хожу в кино со старым другом.", corrections: [{ said: "старый друг", better: "старым другом", reason: "с takes the instrumental" }], misheard: [], speaker: null, question: 2 })));
  assert.equal(wrong.text, "Not quite.\nЯ хожу в кино со старым другом.\n\nТы учился с (эти ребята).");
  assert.equal(wrong.corrections, undefined);
  assert.equal(wrong.fixes.length, 1);
  // With no item left the coach is told to close the session.
  const last = chatInstruction(request([turn("Start"), turn("x", "assistant"), turn("y")], { current: { ...pen, number: 3 } }) as any);
  assert.match(last, /There are no more items after it\..+null, as there are no more/);
  assert.match(last, /say in one line of English that the session is finished/);
});

test("the writer of a drill can be given the learner's saved nouns and adjectives to build items around", () => {
  // The version in use says what the words are for, as version 1 did.
  assert.equal(drillPrompt, drillPrompts.v2);
  assert.match(drillPrompts.v2("English", "Русский", 20), /"words", if it is there, lists words and phrases the learner has saved and wants to learn/);
  assert.match(drillPrompts.v1("English", "Русский", 20), /"words", if it is there, lists words and phrases the learner has saved and wants to learn/);
  assert.doesNotMatch(drillPrompts.v0("English", "Русский", 20), /"words"/);
  const saved = [
    { phrase: "местное население", meaning: "local population", tags: ["phrase", "noun", "adjective"] },
    { phrase: "откровенно", meaning: "frankly", tags: ["adverb"] },
    { phrase: "лагерь", meaning: "camp", tags: ["noun", "nominative"] },
    { phrase: "я не знаю, что тебе сказать сегодня", meaning: "I don't know what to tell you today", tags: ["phrase", "noun"] },
    { phrase: "строгий", meaning: "strict" },
  ];
  // Nouns and adjectives by their tags, and nothing as long as a sentence.
  assert.deepEqual(wordsForDrill(saved), [{ phrase: "местное население", meaning: "local population" }, { phrase: "лагерь", meaning: "camp" }]);
  // For a session on a case: every word and phrase tagged as being in that case, whatever its length or kind.
  const met = [...saved, { phrase: "чувствуете себя более влиятельным человеком", meaning: "you feel like a more influential person", tags: ["phrase", "adjective", "instrumental"] }, { phrase: "за рубежом", meaning: "abroad", tags: ["phrase", "instrumental"] }];
  assert.deepEqual(wordsForDrill(met, "instrumental-uses").map((word) => word.phrase), ["чувствуете себя более влиятельным человеком", "за рубежом"]);
  // A case nothing is tagged with falls back to the nouns and adjectives.
  assert.equal(wordsForDrill(met, "dative-uses").length, 2);
  // A lesson on verbs is given the learner's verbs.
  assert.deepEqual(wordsForDrill([...saved, { phrase: "договариваться", meaning: "to come to an agreement", tags: ["verb", "imperfective"] }], "verb-aspects").map((word) => word.phrase), ["договариваться"]);
  // A list with no tags at all is taken as it is, and a long one is thinned evenly.
  assert.equal(wordsForDrill(saved.map(({ tags: _tags, ...word }) => word)).length, 4);
  assert.equal(wordsForDrill(Array.from({ length: 100 }, (_, index) => ({ phrase: `слово${index}`, meaning: "word" })), "", 40).length, 40);
  // Which item was built around a saved word, whatever form it is in.
  assert.equal(usesWord({ said: "Важно общаться с местным населением." }, saved), "местное население");
  assert.equal(usesWord({ said: "Я иду домой." }, saved), undefined);
});
