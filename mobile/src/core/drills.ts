// A grammar drill's items. They are written in a batch by the writer, ahead of
// the session, so that between them they mix genders, number and adjectives;
// the coach then only gives them and marks the answers. An item is a sentence
// with the words to change in brackets, in their dictionary form, which the
// learner says aloud with those words in the right form.
import { z } from "zod";

export const drillItemSchema = z.object({
  // What the item practises, in a few words of the learner's language.
  use: z.string().trim().max(120),
  // The sentence, with the words to change in brackets.
  sentence: z.string().trim().min(1).max(300),
  // Those words as they should be said.
  answer: z.string().trim().min(1).max(200),
  // The whole sentence as it should be said.
  said: z.string().trim().min(1).max(300),
  // The sentence in the learner's language.
  translation: z.string().trim().max(300),
});
export type DrillItem = z.infer<typeof drillItemSchema>;

// How many items are written at a time, and how few may be left before more are written.
export const drillBatch = 20;
export const drillLow = 3;

const drillsHeading = "DRILLS, EASIEST FIRST";
const examplesHeading = "EXAMPLES OF AN ITEM";
const mixHeading = "MIX OF ITEMS";
const instructionHeading = "WHAT THE LEARNER IS ASKED TO DO";

// The lesson as the writer of the items is given it: the kinds of item, but
// not the single cue each kind had when the coach made the items up itself.
export function lessonForWriter(prompt: string): string {
  return prompt.split("\n")
    .filter((line) => !/^(Item|Answer): /.test(line))
    // A kind's name is kept; how the coach used to cue it is not.
    .map((line) => (/^\d+\. /.test(line) ? line.split(". ").slice(0, 2).join(". ") : line))
    .join("\n").replace(drillsHeading, "KINDS OF ITEM, IN ORDER");
}
// The lesson as the coach is given it once the items are written: what the
// session drills, the reminder and the one mistake to correct.
export function lessonForCoach(prompt: string): string {
  return prompt.split(/\n\n(?=[A-Z][A-Z ,]+\n)/).filter((part) => !part.startsWith(drillsHeading) && !part.startsWith(examplesHeading) && !part.startsWith(mixHeading)).join("\n\n");
}
// What the lesson asks the learner to do with each item, in a line: shown
// above the first item of a session. Empty for a lesson that does not say.
export function instructionOf(prompt: string): string {
  const part = prompt.split(/\n\n(?=[A-Z][A-Z ,]+\n)/).find((section) => section.startsWith(`${instructionHeading}\n`));
  return part ? part.slice(instructionHeading.length + 1).trim().split("\n")[0] : "";
}
// The lesson as the coach is given it when no items could be written and it
// makes them up as it goes: without the examples of a written item.
export function lessonWithoutExamples(prompt: string): string {
  return prompt.split(/\n\n(?=[A-Z][A-Z ,]+\n)/).filter((part) => !part.startsWith(examplesHeading)).join("\n\n");
}

const flat = (text: string) => text.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// The items worth giving, of those the writer returned. An item must have
// words in brackets to change and a whole sentence without any. One whose
// words are said just as they stand in the brackets drills nothing, and is
// dropped, unless the session is one where that can be the right answer (the
// accusative leaves many nouns as they are).
export function soundItems(written: unknown, unchangedAllowed = false): DrillItem[] {
  const items: DrillItem[] = [];
  for (const raw of Array.isArray(written) ? written : []) {
    const parsed = drillItemSchema.safeParse(raw);
    if (!parsed.success) continue;
    const item = parsed.data;
    if (!/\([^()]+\)/.test(item.sentence) || /[()]/.test(item.said)) continue;
    if (!unchangedAllowed && flat(item.sentence) === flat(item.said)) continue;
    if (items.some((other) => flat(other.said) === flat(item.said))) continue;
    items.push(item);
  }
  return items;
}

// An item as the learner sees it: what it practises, when that has changed
// since the item before, then the sentence, and under it the translation
// unless the learner has turned that off. It is one block with no empty line
// in it, set off from the coach's words by one: that is how it is found again.
export function itemBlock(item: DrillItem, before: DrillItem | undefined, help: boolean, instruction = ""): string {
  return [
    // What the learner is to do, above the first item of a session.
    ...(instruction ? [instruction] : []),
    ...(item.use && item.use !== before?.use ? [item.use] : []),
    item.sentence,
    // The translation is in brackets, to set it apart from the sentence to say.
    ...(help && item.translation ? [`(${item.translation.replace(/^\((.*)\)$/s, "$1")})`] : []),
  ].join("\n");
}

// Where the item starts in a turn of a drill whose items are written: after
// the last empty line. The whole turn when there is none.
export function itemStart(text: string): number {
  const at = text.trimEnd().lastIndexOf("\n\n");
  return at < 0 ? 0 : at + 2;
}

// The saved words a drill's writer is given to build items around. For a
// session on a case they are all the words and phrases tagged as being in that
// case: the learner has met the case in them already. When nothing is tagged
// with the case they are nouns and adjectives, by their tags, taken evenly
// through the dictionary; a list with no tags at all (one exported before
// tagging) is taken as it is.
const caseTags = ["nominative", "genitive", "dative", "accusative", "instrumental", "prepositional"];
const verbLessons = ["past-events", "plans-intentions", "verb-aspects"];
export function wordsForDrill(entries: { phrase: string; meaning: string; tags?: string[] }[], topicId = "", limit = 40): { phrase: string; meaning: string }[] {
  const plain = (entry: { phrase: string; meaning: string }) => ({ phrase: entry.phrase.trim(), meaning: entry.meaning.trim() });
  const inCase = entries.filter((entry) => caseTags.includes(topicId.split("-")[0]) && entry.tags?.includes(topicId.split("-")[0]));
  if (inCase.length) return inCase.slice(0, 100).map(plain);
  const tagged = entries.some((entry) => entry.tags?.length);
  // A lesson on verbs is given the learner's verbs; any other, their nouns and adjectives.
  const kinds = verbLessons.includes(topicId) ? ["verb"] : ["noun", "adjective"];
  const fit = entries.filter((entry) => entry.phrase.trim().split(/\s+/).length <= 4 && (!tagged || entry.tags?.some((tag) => kinds.includes(tag))));
  return fit
    .filter((_, index) => fit.length <= limit || Math.floor((index * limit) / fit.length) !== Math.floor(((index - 1) * limit) / fit.length))
    .map(plain);
}
// Whether an item uses one of those words, in any form: a rough match on the
// start of each of its longer words. For looking over a writer's work only.
export function usesWord(item: { said: string }, words: { phrase: string }[]): string | undefined {
  const said = flat(item.said);
  return words.find((word) => {
    const stems = flat(word.phrase).split(" ").filter((part) => part.length >= 4).map((part) => part.slice(0, Math.max(3, part.length - 2)));
    return stems.length > 0 && stems.every((stem) => said.includes(stem));
  })?.phrase;
}
