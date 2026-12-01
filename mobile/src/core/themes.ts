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

// Themes to start a learner off with, so that the first conversations are put
// into groups that later ones can join: subjects people talk about, and kinds
// of word that do one job whatever the subject.
export const seedThemes = [
  // Home and people.
  "parenting", "children's behaviour", "memories and childhood", "family and relationships", "friendship and social life", "love and dating",
  "feelings and coping", "home and daily life", "food and cooking", "health and the body", "sport and fitness",
  // Out in the world.
  "school and learning", "work and career", "money and business", "travel and holidays", "the city and getting around", "nature and weather",
  "technology and the internet", "media and entertainment", "society and culture",
  // Public life.
  "politics and power", "war and conflict", "law and crime", "religion and belief", "history and the past",
  // How things go.
  "change and decline", "growth and progress", "success and failure", "problems and solutions", "plans and goals",
  "rules and responsibility", "persuading and agreeing", "opinions and arguments", "cause and effect",
  // Kinds of word, whatever the subject.
  "adjectives for describing people", "adjectives for describing things", "verbs for how something went", "verbs of speaking and thinking",
  "time expressions", "linking words and fillers", "quantities and degree", "colloquial expressions",
];

// The second job: a check of the themes the first job made.
export type ThemeVerdict = { theme: string; number: number; verdict: "keep" | "drop" | "move"; to: string | null; general: string | null; reason: string };
export type ThemeMerge = { from: string; into: string; reason: string };
export type ThemeChange = { kind: "dropped" | "moved" | "reworded" | "merged"; phrase?: string; from: string; to?: string; reason: string };

// What the checker is given: each theme with its words, numbered as they were.
export function themesCheckMessage(themes: Theme[], words: ThemedWord[]): string {
  return JSON.stringify({ themes: themes.map((theme) => ({ theme: theme.theme, words: theme.words.map((number) => ({ number, phrase: words[number - 1].phrase, meaning: words[number - 1].meaning })) })) });
}
// The themes after the check, and what it changed. A word is dropped or moved
// only on a verdict that names it in a theme it is in; a move to a theme that
// is not there makes one; a word with no verdict stays. A more general form
// of a phrase is kept with the word's number. A theme left empty goes.
export function applyThemesCheck(themes: Theme[], words: ThemedWord[], verdicts: unknown, merges: unknown): { themes: Theme[]; general: Record<number, string>; changes: ThemeChange[] } {
  const next = themes.map((theme) => ({ ...theme, words: [...theme.words] }));
  const find = (name: unknown) => (typeof name === "string" ? next.find((theme) => plain(theme.theme) === plain(name)) : undefined);
  const changes: ThemeChange[] = [];
  const general: Record<number, string> = {};
  const reasonOf = (item: any) => (typeof item?.reason === "string" ? item.reason.trim().slice(0, 200) : "");
  for (const item of (Array.isArray(verdicts) ? verdicts : []) as any[]) {
    const from = find(item?.theme);
    const number = item?.number;
    if (!from || !Number.isInteger(number) || !from.words.includes(number)) continue;
    const phrase = words[number - 1]?.phrase ?? "";
    if (item.verdict === "drop" || item.verdict === "move") {
      const name = item.verdict === "move" && typeof item.to === "string" ? plain(item.to).slice(0, 60) : "";
      if (item.verdict === "move" && (!name || name === plain(from.theme))) continue;
      from.words = from.words.filter((had) => had !== number);
      if (!name) { changes.push({ kind: "dropped", phrase, from: from.theme, reason: reasonOf(item) }); continue; }
      let to = find(name);
      if (!to) next.push((to = { theme: name, new: true, words: [] }));
      if (!to.words.includes(number)) to.words.push(number);
      changes.push({ kind: "moved", phrase, from: from.theme, to: to.theme, reason: reasonOf(item) });
    } else if (typeof item.general === "string" && item.general.trim() && plain(item.general) !== plain(phrase)) {
      general[number] = item.general.trim().slice(0, 300);
      changes.push({ kind: "reworded", phrase, from: from.theme, to: general[number], reason: reasonOf(item) });
    }
  }
  for (const item of (Array.isArray(merges) ? merges : []) as any[]) {
    const from = find(item?.from), into = find(item?.into);
    if (!from || !into || from === into) continue;
    into.words = [...new Set([...into.words, ...from.words])];
    from.words = [];
    changes.push({ kind: "merged", from: from.theme, to: into.theme, reason: reasonOf(item) });
  }
  return { themes: next.filter((theme) => theme.words.length).map((theme) => ({ ...theme, words: theme.words.sort((a, b) => a - b) })), general, changes };
}
