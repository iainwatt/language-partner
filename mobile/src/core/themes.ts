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

// ---- Themes in the dictionary ----

// A word as the dictionary holds it, for what is done here.
type Held = { id: string; phrase: string; meaning: string; native: string; target: string; conversationIds: string[]; themes?: string[]; general?: string };
// A text words were saved from: a video's transcript, or what was said in a saved conversation.
export type ThemeSource = { id: string; text: string };
// One request to make: a text (empty for words saved on their own) and the words to put into themes.
export type ThemeJob<T extends Held> = { text: string; entries: T[] };

// How many words go in one request. A text with more is taken in parts.
// Sixty keeps each of the two requests well inside the time one is allowed.
export const themeBatch = 60;
// How many themes one word may carry.
export const themesPerWord = 12;

// The words not yet looked at. One that has been, and that no theme took, has an empty list and is left alone.
export const withoutThemes = <T extends { themes?: string[] }>(entries: T[]) => entries.filter((entry) => entry.themes === undefined);

// The requests to make for some words: each word goes with the first text it
// was saved from that there is, and those saved on their own go together with
// no text at all. With `all`, every word is done again.
export function themeJobs<T extends Held>(entries: T[], sources: ThemeSource[], all = false): ThemeJob<T>[] {
  const texts = new Map(sources.filter((source) => source.text.trim()).map((source) => [source.id, source.text.trim()]));
  const groups = new Map<string, T[]>();
  for (const entry of all ? entries : withoutThemes(entries)) {
    const from = entry.conversationIds.find((id) => texts.has(id)) ?? "";
    // Words of different language pairs never go in one request.
    const key = `${entry.native}|${entry.target}|${from}`;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups].flatMap(([key, words]) => {
    const text = texts.get(key.split("|").slice(2).join("|")) ?? "";
    return Array.from({ length: Math.ceil(words.length / themeBatch) }, (_, part) => ({ text, entries: words.slice(part * themeBatch, (part + 1) * themeBatch) }));
  });
}
// The words of a request with what came back for them. Every word of it is
// marked as looked at, with an empty list if no theme took it. With `all`,
// what a word had before is replaced; otherwise it is added to.
export function withThemes<T extends Held>(entries: T[], job: ThemeJob<T>, found: { themes: string[][]; general: (string | null | undefined)[] }, all = false): T[] {
  const at = new Map(job.entries.map((entry, index) => [entry.id, index]));
  return entries.map((entry) => {
    const index = at.get(entry.id);
    if (index === undefined) return entry;
    const names = [...new Set([...(all ? [] : entry.themes ?? []), ...(found.themes[index] ?? []).map((name) => plain(name).slice(0, 60)).filter(Boolean)])].slice(0, themesPerWord);
    const general = found.general[index]?.trim().slice(0, 300);
    const { general: _had, ...rest } = entry;
    return { ...(all ? rest : entry), themes: names, ...(general && names.length ? { general } : {}) } as T;
  });
}
// The themes a learner has: the ones they are started with, their own, and
// any their words carry, in that order, each once.
export function knownThemes(entries: { themes?: string[] }[], own: string[] = []): string[] {
  return [...new Set([...seedThemes, ...own.map(plain), ...entries.flatMap((entry) => entry.themes ?? [])].filter(Boolean))];
}
// The themes to list, each with how many words it has: those with the most
// first. A theme of the learner's own is listed even with none yet.
export function themeCounts(entries: { themes?: string[] }[], own: string[] = []): { theme: string; count: number }[] {
  const counts = new Map<string, number>(own.map((name) => [plain(name), 0]));
  for (const entry of entries) for (const name of entry.themes ?? []) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].filter(([name]) => name).map(([theme, count]) => ({ theme, count })).sort((a, b) => b.count - a.count || a.theme.localeCompare(b.theme));
}
// A theme's name as it is kept: lower case, single spaces.
export const themeName = (name: string) => plain(name).slice(0, 60);
