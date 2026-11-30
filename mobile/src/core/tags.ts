import { z } from "zod";

// Tags on a saved word or phrase: what it is, and the form it was saved in.
// One fixed list serves every language, so that a tag can be matched against
// a grammar topic; a language simply never gets the tags it has no use for.
// What it is. "phrase" is anything of more than one word.
export const wordTypes = ["noun", "verb", "adjective", "adverb", "pronoun", "preposition", "conjunction", "numeral", "particle", "interjection", "phrase"] as const;
// The form it is in, as saved.
export const formTags = [
  "nominative", "genitive", "dative", "accusative", "instrumental", "prepositional",
  "singular", "plural",
  "masculine", "feminine", "neuter",
  "past", "present", "future",
  "perfective", "imperfective",
  "infinitive", "imperative", "conditional", "subjunctive", "participle", "verbal adverb", "reflexive",
  "first person", "second person", "third person",
  "comparative", "superlative", "short form",
] as const;
export const allTags = [...wordTypes, ...formTags] as const;
export type Tag = (typeof allTags)[number];
// Only tags from the list are kept, each once, in the order of the list.
export const knownTags = (tags: unknown): Tag[] =>
  Array.isArray(tags) ? allTags.filter((tag) => tags.includes(tag)) : [];
// A stored tag that is no longer in the list is dropped when a word is read;
// it must never stop the dictionary from loading.
export const tagsSchema = z.preprocess((tags) => (Array.isArray(tags) ? knownTags(tags) : tags), z.array(z.enum(allTags)).max(allTags.length));
// The tags shown on a word's card and offered as filters: what it is. The
// form tags are kept with the word but not yet shown.
export const shownTags = (entry: { tags?: Tag[] }): Tag[] => wordTypes.filter((tag) => entry.tags?.includes(tag));
// Words that have not been through tagging. A word that has, and of which
// nothing was certain, has an empty list and is not asked about again.
export const untagged = <T extends { tags?: Tag[] }>(entries: T[]) => entries.filter((entry) => entry.tags === undefined);
// The kinds of word there are among some words, each with how many, for the filter.
export const wordTypesIn = (entries: { tags?: Tag[] }[]) =>
  wordTypes.map((tag) => ({ tag, count: entries.filter((entry) => entry.tags?.includes(tag)).length })).filter((item) => item.count > 0);
