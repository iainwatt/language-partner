// Themes for saved words: groups such as "parenting" or "adjectives for
// people" that take words from several conversations, so that words can be
// practised by theme and not only by the conversation they came from.
// The grouping is done by a model; this is what goes to it and what is kept
// of its answer.
export type ThemedWord = { phrase: string; meaning: string };
export type Theme = { theme: string; new: boolean; words: number[] };

// What the model is given: the text, the words numbered from 1, and the themes there are already.
export function themesMessage(text: string, words: ThemedWord[], themes: string[]): string {
  return JSON.stringify({
    text,
    words: words.map((word, index) => ({ number: index + 1, phrase: word.phrase, meaning: word.meaning })),
    themes,
  });
}
const plain = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
// The themes worth keeping of those returned. A name is tidied, and one that
// matches a theme the learner has is that theme, never a new one of the same
// name. Word numbers outside the list are dropped, and so is a theme left
// with no words or given twice.
export function readThemes(answer: unknown, count: number, existing: string[]): Theme[] {
  const themes: Theme[] = [];
  for (const raw of Array.isArray(answer) ? answer : []) {
    const name = typeof raw?.theme === "string" ? plain(raw.theme).slice(0, 60) : "";
    const words = [...new Set((Array.isArray(raw?.words) ? raw.words : []).filter((number: unknown): number is number => Number.isInteger(number) && (number as number) >= 1 && (number as number) <= count))] as number[];
    if (!name || !words.length || themes.some((theme) => theme.theme === name)) continue;
    const had = existing.find((theme) => plain(theme) === name);
    themes.push({ theme: had ?? name, new: !had, words: words.sort((a, b) => a - b) });
  }
  return themes;
}
// The numbers of the words no theme took.
export const unthemed = (themes: Theme[], count: number) =>
  Array.from({ length: count }, (_, index) => index + 1).filter((number) => !themes.some((theme) => theme.words.includes(number)));
