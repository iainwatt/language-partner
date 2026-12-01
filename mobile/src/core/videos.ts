import { z } from "zod";
import { documentIdSchema, languages, linkEntry, makeConversation, savedConversationSchema, type Conversation, type Entry, type SavedConversation } from "./domain";

// A video to watch and repeat: a YouTube video and its timed transcript. The
// library is filled by the owner (scripts/add-video.ts); the app only reads it.
const language = z.enum(languages.map((item) => item.code) as [string, ...string[]]);
export const videoLineSchema = z.object({
  // Seconds from the start of the video at which the line begins. A line
  // lasts until the next one starts.
  start: z.number().min(0),
  text: z.string().trim().min(1).max(600),
  translation: z.string().max(600).optional(),
});
export type VideoLine = z.infer<typeof videoLineSchema>;
export const videoSchema = z.object({
  id: documentIdSchema,
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{6,20}$/),
  title: z.string().trim().min(1).max(200),
  language,
  // Empty for a video the learner saved whose transcript has not arrived, or never will.
  lines: z.array(videoLineSchema).max(2000),
  createdAt: z.string().max(40),
  // For a video the learner found and saved themselves:
  channel: z.string().max(200).optional(),
  seconds: z.number().int().min(0).max(864000).optional(),
  // "pending" while its transcript is being fetched, "none" if there is none to be had.
  status: z.enum(["pending", "ready", "none"]).optional(),
  // Why there is no transcript, in a few words, for whoever looks into it.
  note: z.string().max(200).optional(),
});
export type Video = z.infer<typeof videoSchema>;

// The video ID from any of the usual YouTube link shapes, or a bare ID.
export function youtubeId(link: string): string | undefined {
  const text = link.trim();
  const match = text.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{6,20})/);
  return match?.[1] ?? (/^[A-Za-z0-9_-]{11}$/.test(text) ? text : undefined);
}

// "7s", "1:04", "1:02:03", a number of seconds, or a spreadsheet time (a fraction of a day).
export function parseTime(value: string | number): number | undefined {
  if (typeof value === "number") return value >= 0 ? (value < 1 ? Math.round(value * 86400) : value) : undefined;
  const text = value.trim();
  const seconds = text.match(/^(\d+(?:\.\d+)?)\s*s?$/i);
  if (seconds) return Number(seconds[1]);
  if (!/^\d+(:\d{1,2}){1,2}(\.\d+)?$/.test(text)) return undefined;
  return text.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

// Rows of a subtitle export (time, subtitle, optional translation) as lines.
// Header rows and rows without a time or text are skipped.
export function linesFromRows(rows: (string | number | undefined)[][]): VideoLine[] {
  const lines: VideoLine[] = [];
  for (const [time, text, translation] of rows) {
    const start = time === undefined ? undefined : parseTime(time);
    if (start === undefined || typeof text !== "string" || !text.trim()) continue;
    const translated = typeof translation === "string" ? translation.trim().slice(0, 600) : "";
    lines.push({ start, text: text.trim().slice(0, 600), ...(translated ? { translation: translated } : {}) });
  }
  return lines.sort((a, b) => a.start - b.start);
}

// The line being spoken at a moment in the video: the last one to have started.
export function lineAt(lines: VideoLine[], seconds: number): number {
  let index = 0;
  while (index + 1 < lines.length && lines[index + 1].start <= seconds) index++;
  return index;
}
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

// Where phrases the learner has already saved appear in a line, for marking
// them. Longest phrases win where two overlap; case is ignored.
export function savedRanges(text: string, phrases: string[]): { start: number; end: number }[] {
  const lower = text.toLowerCase();
  const ranges: { start: number; end: number }[] = [];
  for (const phrase of [...new Set(phrases.map((item) => item.trim().toLowerCase()).filter(Boolean))].sort((a, b) => b.length - a.length)) {
    // Lower-casing can change a string's length in a few scripts; skip marking then.
    if (lower.length !== text.length) break;
    for (let at = lower.indexOf(phrase); at >= 0; at = lower.indexOf(phrase, at + phrase.length)) {
      const end = at + phrase.length;
      const letter = /[\p{L}\p{N}]/u;
      const whole = !(at > 0 && letter.test(lower[at - 1])) && !(end < lower.length && letter.test(lower[end]));
      if (whole && !ranges.some((range) => at < range.end && end > range.start)) ranges.push({ start: at, end });
    }
  }
  return ranges.sort((a, b) => a.start - b.start);
}

// YouTube's own still for a video, 320 by 180.
export const thumbnail = (youtubeId: string) => `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`;

// The transcript as a script to read aloud: subtitle lines run together into
// short paragraphs, each ending where a sentence does when it can.
// Each subtitle line as script text: tidied, and with the phrases the learner
// has saved marked as dictionary words. Automatic subtitles often have no full
// stops; then `punctuated` is false, and each line counts as a sentence.
const sentenceEnd = /[.!?…]["»”)]*$/;
export function markedLines(lines: VideoLine[], phrases: string[] = []): { texts: string[]; punctuated: boolean } {
  // Square brackets are the script's own marking; a subtitle's "[music]" is made round.
  const plain = lines.map((line) => line.text.replace(/\s+/g, " ").replace(/\[/g, "(").replace(/\]/g, ")").trim());
  const texts = plain.map((text) => {
    let marked = "", from = 0;
    for (const range of savedRanges(text, phrases)) {
      marked += `${text.slice(from, range.start)}[d:${text.slice(range.start, range.end)}]`;
      from = range.end;
    }
    return marked + text.slice(from);
  });
  return { texts, punctuated: plain.filter((text) => sentenceEnd.test(text)).length * 5 >= plain.length };
}
// Phrases the learner has saved are marked as dictionary words where they appear.
export function transcriptScript(lines: VideoLine[], phrases: string[] = []): string {
  const { texts, punctuated } = markedLines(lines, phrases);
  const paragraphs: string[] = [];
  let current: string[] = [];
  const close = () => { if (current.length) paragraphs.push(current.join(punctuated ? " " : "\n")); current = []; };
  for (const text of texts) {
    current.push(text);
    // The mark's closing bracket may follow the full stop's word, never the stop itself.
    if ((current.length >= 3 && sentenceEnd.test(text.replace(/\]$/, ""))) || current.length >= 6) close();
  }
  close();
  return paragraphs.join("\n\n");
}

// A video is treated like a saved conversation: one discussion, with the words
// saved from the video as its lexicon. Both carry this ID.
export const videoContextId = (youtubeId: string) => `video-${youtubeId}`;
export function videoContext(video: Video, native: string, now = new Date()): SavedConversation {
  return savedConversationSchema.parse({
    id: videoContextId(video.youtubeId),
    title: video.title.slice(0, 160),
    description: "A video to watch, repeat and talk about.",
    summary: "",
    summarySourceMessageId: "",
    native,
    target: video.language,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
}
export function makeVideoConversation(video: Video, native: string): Conversation {
  return {
    ...makeConversation(native, video.language, false),
    id: videoContextId(video.youtubeId),
    title: video.title,
    video: { youtubeId: video.youtubeId, title: video.title },
  };
}
// Words saved from a video before saving recorded which video: those whose
// example sentence is one of its lines, or part of one. Returned linked.
export function linkVideoEntries(entries: Entry[], video: Video): { entries: Entry[]; linked: number } {
  const id = videoContextId(video.youtubeId);
  const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
  const lines = video.lines.map((line) => flat(line.text));
  let linked = 0;
  const next = entries.map((entry) => {
    const example = entry.example ? flat(entry.example.text) : "";
    if (entry.target !== video.language || entry.conversationIds.includes(id) || example.length < 4) return entry;
    if (!lines.some((line) => line.includes(example))) return entry;
    linked++;
    return linkEntry(entry, id);
  });
  return { entries: linked ? next : entries, linked };
}

// How much of a transcript the partner is given: about half an hour of speech.
// A 22-minute conversation is some 18,000 characters; the limit was once
// 12,000, which left the partner without the last third of such a video.
export const transcriptLimit = 60000;
// What the partner is told about the video being discussed. The server adds the transcript.
export const videoPracticeSchema = z.object({
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{6,20}$/),
  title: z.string().max(200),
  // The words saved from it, in the order they come in the video.
  words: z.array(z.object({ phrase: z.string().max(300), meaning: z.string().max(300) })).max(150).default([]),
  transcript: z.string().max(transcriptLimit).optional(),
  // A few sentences on what the video is about, also added by the server.
  summary: z.string().max(1200).optional(),
});
export type VideoPractice = z.infer<typeof videoPracticeSchema>;
export function videoPractice(conversation: Conversation, entries: Entry[]): VideoPractice | undefined {
  if (!conversation.video) return undefined;
  const words = entries
    .filter((entry) => entry.conversationIds.includes(conversation.id) && entry.phrase.length <= 300)
    .slice(0, 60)
    .map((entry) => ({ phrase: entry.phrase, meaning: entry.meaning.slice(0, 300) }));
  return { ...conversation.video, words };
}
// The transcript as the partner reads it, cut to what fits in every turn.
export const transcriptForPartner = (lines: VideoLine[]) =>
  lines.map((line) => line.text.replace(/\s+/g, " ").trim()).join(" ").slice(0, transcriptLimit);

// The words saved from the part of the video each question is about: a saved
// word came from one line, so it belongs to the question whose answer is
// there. A word just outside every question's part goes to the nearest one,
// if that is within a quarter of a minute.
export function wordsByQuestion(questions: { from: number; to: number }[], words: { phrase: string; at?: number }[]): string[][] {
  const found: string[][] = questions.map(() => []);
  for (const word of words) {
    if (word.at === undefined) continue;
    const at = Math.round(word.at);
    const gap = (item: { from: number; to: number }) => (at < item.from ? item.from - at : at > item.to ? at - item.to : 0);
    const nearest = questions.reduce((best, item, index) => (gap(item) < gap(questions[best]) ? index : best), 0);
    if (questions.length && gap(questions[nearest]) <= 15 && !found[nearest].includes(word.phrase)) found[nearest].push(word.phrase);
  }
  return found;
}
// The hints shown under a question: every word saved from its part of the
// video, in the order they come. The same phrase saved twice is shown once.
// (They were once cut to five, with the longer of two overlapping phrases
// left out; that hid words the learner wanted to see.)
export function shownHints(phrases: string[]): string[] {
  const plain = (text: string) => text.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return phrases.filter((phrase, index) => phrases.findIndex((other) => plain(other) === plain(phrase)) === index);
}

// A video's questions as they are now written: comprehension questions on the
// whole video, each knowing which part of the video it is about. Questions
// kept from earlier ways of doing this have no such part, and are passed over.
export type VideoQuestion = PreparedQuestion & { from: number; to: number };
export const videoQuestionsOf = (conversation: Conversation): VideoQuestion[] =>
  (conversation.questions ?? []).filter((item): item is VideoQuestion => item.from !== undefined && item.to !== undefined);
// The next to ask: the one put least often, and among those the earliest in
// the video. So they are gone through in order, and then again from the start.
export function nextVideoQuestion(conversation: Conversation): (VideoQuestion & { again: boolean }) | undefined {
  const next = [...videoQuestionsOf(conversation)].sort((a, b) => (a.times ?? 0) - (b.times ?? 0) || a.from - b.from)[0];
  return next && { ...next, again: (next.times ?? 0) > 0 };
}
export const withQuestionPut = (conversation: Conversation, question: { question: string }): Conversation => ({
  ...conversation,
  questions: conversation.questions?.map((item) => (item.question === question.question ? { ...item, times: (item.times ?? 0) + 1 } : item)),
});
// The learner's saved words for a video, each with where in it they come.
export function videoWords(conversation: Conversation, entries: Entry[], video?: Video) {
  // Words from one line come in the order they stand in it.
  const within = (word: { phrase: string; sentence: string }) => Math.max(0, word.sentence.toLowerCase().indexOf(word.phrase.toLowerCase()));
  return wordsNeedingQuestions({ ...conversation, questions: [] }, entries, video)
    .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || within(a) - within(b));
}
// With fewer of the learner's own words than this under a question,
// suggested words make up the number.
export const hintsWanted = 3;
// A suggested word is marked at the start of its line, to be shown as a
// suggestion and saved with a tap.
export const suggestionMark = "+ ";
// The lines under a question, one hint to a line as "word — meaning": the
// learner's own saved words first, every one, then suggested words while
// there are fewer than three lines. A suggestion that overlaps one of their
// own phrases, either inside it or around it, is left out.
export function hintLines(saved: { phrase: string; meaning: string }[], suggestions: { phrase: string; meaning: string }[] = []): string {
  const plain = (text: string) => ` ${text.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const line = (word: { phrase: string; meaning: string }) => (word.meaning.trim() ? `${word.phrase.trim()} — ${word.meaning.trim()}` : word.phrase.trim());
  const lines = saved.map(line);
  for (const word of suggestions) {
    if (lines.length >= hintsWanted) break;
    if (!word.phrase.trim() || saved.some((mine) => plain(mine.phrase).includes(plain(word.phrase)) || plain(word.phrase).includes(plain(mine.phrase)))) continue;
    if (!lines.includes(`${suggestionMark}${line(word)}`)) lines.push(`${suggestionMark}${line(word)}`);
  }
  return lines.join("\n").slice(0, 4000);
}
// The hints under a question in a discussion: the words saved from its part
// of the video, as they stand now, so a word saved after the questions were
// written is found the same way; then its suggested words if those are few.
export function hintsFor(question: VideoQuestion, conversation: Conversation, entries: Entry[], video?: Video): string {
  const words = videoWords(conversation, entries, video);
  const all = videoQuestionsOf(conversation);
  const mine = shownHints(wordsByQuestion(all, words)[all.findIndex((item) => item.question === question.question)] ?? []);
  return hintLines(mine.map((phrase) => ({ phrase, meaning: words.find((word) => word.phrase === phrase)?.meaning ?? "" })), question.suggestions);
}
// A hint line taken apart: whether it is a suggestion, the word, and its meaning.
export function readHint(line: string) {
  const suggested = line.startsWith(suggestionMark);
  const [phrase, ...rest] = (suggested ? line.slice(suggestionMark.length) : line).split(/\s+[—–-]\s+/);
  return { suggested, phrase: phrase.trim(), meaning: rest.join(" — ").trim() };
}
// A suggested word the learner has taken as their own: its line loses the mark.
export const withHintSaved = (hints: string, phrase: string) =>
  hints.split("\n").map((line) => (line.startsWith(suggestionMark) && readHint(line).phrase === phrase ? line.slice(suggestionMark.length) : line)).join("\n");
// The line of a video a phrase comes from, for the example saved with it.
export function lineWith(video: Video | undefined, phrase: string, from = 0, to = Infinity) {
  const has = (line: VideoLine) => savedRanges(line.text, [phrase]).length > 0;
  return video?.lines.find((line) => line.start >= from - 15 && line.start <= to + 15 && has(line)) ?? video?.lines.find(has);
}

// The transcript with the learner's saved phrases marked in it [[like this]],
// for the writer of a video's questions: it sees what the learner highlighted
// where it stands, and gives those parts the most attention.
export const transcriptWithHighlights = (lines: VideoLine[], phrases: string[]) =>
  lines
    .map((line) => {
      const text = line.text.replace(/\s+/g, " ").trim();
      let marked = "", at = 0;
      for (const range of savedRanges(text, phrases)) {
        marked += `${text.slice(at, range.start)}[[${text.slice(range.start, range.end)}]]`;
        at = range.end;
      }
      return marked + text.slice(at);
    })
    .join(" ")
    .slice(0, transcriptLimit);
// A video's questions as its coach is given them: written by the question
// writer, each with its hints. Questions kept from earlier ways of doing this
// have no hints of their own and are passed over, to be written again.
export type CoachQuestion = PreparedQuestion & { hints: { phrase: string; meaning: string }[] };
export const allCoachQuestionsOf = (conversation: Conversation): CoachQuestion[] =>
  (conversation.questions ?? []).filter((item): item is CoachQuestion => Array.isArray(item.hints));
// Ten questions make a batch, taken in the order of the video, so each batch
// is about one stretch of it. A last batch of four or fewer is not worth
// sitting down to, and goes with the one before.
export const batchSize = 10;
export const sessionsFor = (questions: number) => Math.max(1, Math.floor(questions / batchSize) + (questions % batchSize > 4 && questions > batchSize ? 1 : 0));
// Which batch a discussion is on (from 0), and how many its questions make.
export function sessionOf(conversation: Conversation) {
  const sessions = sessionsFor(allCoachQuestionsOf(conversation).length);
  return { session: (conversation.session ?? 0) % sessions, sessions };
}
// The questions of the batch a discussion is on: what its coach is given.
export function coachQuestionsOf(conversation: Conversation): CoachQuestion[] {
  const { session, sessions } = sessionOf(conversation);
  const all = allCoachQuestionsOf(conversation);
  return all.slice(session * batchSize, session === sessions - 1 ? all.length : (session + 1) * batchSize);
}
// Starting the discussion again moves it on to the next batch of questions,
// and round to the first after the last; nothing counts as asked, and the
// round of recalling the last batch's phrases is over.
export function withNextSession(conversation: Conversation): Conversation {
  const { session, sessions } = sessionOf(conversation);
  const { recall: _recall, ...rest } = conversation;
  return { ...rest, session: (session + 1) % sessions, questions: conversation.questions?.map(({ times: _times, ...question }) => question) };
}
// The numbers, counting from 1, of the batch's questions the coach has asked.
export function askedNumbers(conversation: Conversation): number[] {
  return coachQuestionsOf(conversation).flatMap((item, index) => ((item.times ?? 0) > 0 ? [index + 1] : []));
}
// How far through its batch a discussion is, for the learner to see.
export function questionProgress(conversation: Conversation) {
  return { asked: askedNumbers(conversation).length, total: coachQuestionsOf(conversation).length };
}
// Whether every question of the batch has been put to the learner.
export const questionsDone = (conversation: Conversation) => {
  const { asked, total } = questionProgress(conversation);
  return total > 0 && asked === total;
};
// After a batch the learner talks about the video freely, trying to use the
// phrases that were the hints to its questions; they are shown the meanings
// only. Up to ten are chosen: the learner's own saved phrases before the
// teacher's suggestions, and shorter before longer.
export const recallLimit = 10;
export function recallWords(conversation: Conversation, saved: string[], done: string[] = []): { phrase: string; meaning: string }[] {
  const plain = (text: string) => ` ${text.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const mine = saved.map(plain).filter((phrase) => phrase.trim());
  const own = (phrase: string) => mine.some((had) => plain(phrase).includes(had) || had.includes(plain(phrase)));
  const hints = coachQuestionsOf(conversation).flatMap((question) => question.hints)
    .map((hint) => ({ phrase: hint.phrase.trim(), meaning: hint.meaning.trim() }))
    .filter((hint, index, all) => hint.phrase && hint.meaning && all.findIndex((other) => plain(other.phrase) === plain(hint.phrase)) === index)
    // A further round takes up where the last left off.
    .filter((hint) => !done.some((had) => plain(had) === plain(hint.phrase)));
  return hints
    .sort((a, b) => Number(own(b.phrase)) - Number(own(a.phrase)) || a.phrase.length - b.phrase.length)
    .slice(0, recallLimit);
}
// A further round on the same batch: the next phrases, none of them given
// before. The discussion as it is when there are no more.
export function withMoreToRecall(conversation: Conversation, saved: string[]): Conversation {
  if (!conversation.recall) return conversation;
  const done = [...(conversation.recall.done ?? []), ...conversation.recall.words.map((word) => word.phrase)];
  const words = recallWords(conversation, saved, done);
  return words.length ? { ...conversation, recall: { words, found: [], done } } : conversation;
}
// How many phrases of the batch have not been in a round yet.
export const moreToRecall = (conversation: Conversation, saved: string[]) =>
  !!conversation.recall && withMoreToRecall(conversation, saved) !== conversation;
// The phrases of a recall round the learner has yet to use.
export const recallLeft = (conversation: Conversation) =>
  (conversation.recall?.words ?? []).filter((word) => !conversation.recall!.found.includes(word.phrase));
// The discussion with one more asking of a question recorded, by its number.
export function withQuestionAsked(conversation: Conversation, number: number): Conversation {
  const mine = coachQuestionsOf(conversation);
  const asked = mine[number - 1];
  if (!asked) return conversation;
  return { ...conversation, questions: conversation.questions?.map((item) => (item === asked ? { ...item, times: (item.times ?? 0) + 1 } : item)) };
}
// The hints under a question, one to a line as "word — meaning". A hint that
// holds one of the learner's own saved phrases, or sits inside one, is theirs;
// any other is marked as a suggestion, to be saved with a tap.
export function coachHints(question: CoachQuestion, saved: string[]): string {
  const plain = (text: string) => ` ${text.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const mine = saved.map(plain).filter((phrase) => phrase.trim());
  return question.hints
    .filter((hint) => hint.phrase.trim())
    .map((hint) => {
      const own = mine.some((phrase) => plain(hint.phrase).includes(phrase) || phrase.includes(plain(hint.phrase)));
      const line = hint.meaning.trim() ? `${hint.phrase.trim()} — ${hint.meaning.trim()}` : hint.phrase.trim();
      return own ? line : `${suggestionMark}${line}`;
    })
    .join("\n")
    .slice(0, 4000);
}

// The transcript with each line's time in seconds before it, for writing
// questions: a question can then say which part of the video it is about, and
// the words saved from that part are its hints.
export const transcriptWithTimes = (lines: VideoLine[]) =>
  lines.map((line) => `[${Math.round(line.start)}] ${line.text.replace(/\s+/g, " ").trim()}`).join("\n").slice(0, transcriptLimit);

// A video found by searching YouTube, before it is saved.
export const searchResultSchema = z.object({
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{6,20}$/),
  title: z.string().max(200),
  channel: z.string().max(200),
  seconds: z.number().int().min(0).max(864000),
});
export type SearchResult = z.infer<typeof searchResultSchema>;
export const searchRequestSchema = z.object({
  query: z.string().trim().min(2).max(100),
  language,
  // Short is under four minutes, medium four to twenty.
  length: z.enum(["short", "medium", "any"]).default("medium"),
  subtitled: z.boolean().default(false),
}).strict();
export type SearchRequest = z.input<typeof searchRequestSchema>;
// A video the learner saved from a search, waiting for its transcript.
export function savedFromSearch(result: SearchResult, language: string, now = new Date()): Video {
  return videoSchema.parse({ ...result, id: result.youtubeId, language, lines: [], status: "pending", createdAt: now.toISOString() });
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) =>
    code[0] === "#" ? String.fromCodePoint(code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1))) : (entities[code.toLowerCase()] ?? whole));
// A caption track as YouTube's player receives it, as timed lines. Both of the
// shapes it comes in are read: JSON ("json3") and the older XML.
export function captionLines(body: string): VideoLine[] {
  const lines: VideoLine[] = [];
  const add = (start: number, text: string) => {
    const tidy = text.replace(/\s+/g, " ").trim();
    if (tidy && Number.isFinite(start) && start >= 0) lines.push({ start: Math.round(start * 100) / 100, text: tidy.slice(0, 600) });
  };
  const text = body.trim();
  if (text.startsWith("{")) {
    let parsed: { events?: { tStartMs?: number; segs?: { utf8?: string }[] }[] };
    try { parsed = JSON.parse(text); } catch { return []; }
    for (const event of parsed.events ?? [])
      if (typeof event.tStartMs === "number" && event.segs) add(event.tStartMs / 1000, event.segs.map((seg) => seg.utf8 ?? "").join(""));
  } else {
    // <text start="1.2" dur="3">…</text>, or <p t="1200" d="3000">…</p> with times in milliseconds.
    for (const match of text.matchAll(/<(text|p)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
      const attribute = (name: string) => match[2].match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
      const start = match[1] === "p" ? Number(attribute("t")) / 1000 : Number(attribute("start"));
      add(start, decode(decode(match[3].replace(/<[^>]+>/g, ""))));
    }
  }
  return lines.sort((a, b) => a.start - b.start).slice(0, 2000);
}
// Give each line the translation that starts at the same moment, where there is one.
export function withTranslations(lines: VideoLine[], translated: VideoLine[]): VideoLine[] {
  const byStart = new Map(translated.map((line) => [line.start, line.text]));
  return lines.map((line) => {
    const translation = byStart.get(line.start);
    return translation && translation !== line.text ? { ...line, translation: translation.slice(0, 600) } : line;
  });
}

// How many videos an account may add by link in a day.
export const linksPerDay = 10;
export const addedToday = (videos: Video[], now = new Date()) => {
  const day = now.toISOString().slice(0, 10);
  return videos.filter((video) => video.createdAt.slice(0, 10) === day).length;
};
// A video the learner added by pasting its link. Its subtitles are read the
// first time it is watched.
export function savedFromLink(youtube: string, details: { title: string; channel?: string }, language: string, now = new Date()): Video {
  return videoSchema.parse({
    id: youtube, youtubeId: youtube, language, lines: [], status: "pending", createdAt: now.toISOString(),
    title: details.title.trim().slice(0, 200) || "YouTube video",
    ...(details.channel?.trim() ? { channel: details.channel.trim().slice(0, 200) } : {}),
  });
}

// Where the meanings of the learner's saved words appear in a line's
// translation, for marking them there too. A saved meaning often lists a few
// ways of putting it ("flat, apartment"; "to understand"); each is looked for.
// Only a word-for-word appearance can be found.
export function meaningRanges(translation: string, meanings: string[]): { start: number; end: number }[] {
  const ways = meanings.flatMap((meaning) =>
    meaning
      .replace(/\([^)]*\)/g, " ")
      .split(/[,;/]|\bor\b/i)
      .map((way) => way.trim().replace(/^(to|a|an|the)\s+/i, "").replace(/[.!?]+$/, "").trim())
      .filter((way) => way.length >= 2));
  return savedRanges(translation, ways);
}

export type PreparedQuestion = NonNullable<Conversation["questions"]>[number];
// For the saved words that have no question yet: each with the sentence of
// the video it came from and where in the video that is, earliest first. The
// sentence is the example saved with the word where there is one, and
// otherwise the first line of the transcript that contains it.
export function wordsNeedingQuestions(conversation: Conversation, entries: Entry[], video?: Video) {
  const have = new Set((conversation.questions ?? []).map((item) => item.phrase.toLowerCase()));
  const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
  return entries
    .filter((entry) => entry.conversationIds.includes(conversation.id) && entry.phrase.length <= 300 && !have.has(entry.phrase.toLowerCase()))
    .flatMap((entry) => {
      const example = entry.example?.text.trim() ?? "";
      const line = (example ? video?.lines.find((item) => flat(item.text).includes(flat(example))) : undefined)
        ?? video?.lines.find((item) => savedRanges(item.text, [entry.phrase]).length);
      const sentence = example || line?.text.trim() || "";
      return sentence ? [{ phrase: entry.phrase, meaning: entry.meaning.slice(0, 300), sentence: sentence.slice(0, 600), ...(line ? { at: line.start } : {}) }] : [];
    })
    // Words not found in the transcript go last.
    .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity));
}
const stems = (text: string) =>
  (text.toLowerCase().replace(/ё/g, "е").match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => word.length >= 3).map((word) => word.slice(0, 5));
// A video's discussion has at least this many points to ask about, however few words were saved.
export const questionsWanted = 10;
// Lines of the video to ask about when the saved words do not give enough
// questions: spread evenly through it, leaving out very short lines and those
// a saved word's question is already about. They have no phrase.
export function linesNeedingQuestions(conversation: Conversation, entries: Entry[], video?: Video, wanted = questionsWanted) {
  if (!video) return [];
  const words = wordsNeedingQuestions(conversation, entries, video);
  const need = wanted - (conversation.questions ?? []).length - words.length;
  if (need <= 0) return [];
  const taken = new Set([...(conversation.questions ?? []), ...words].flatMap((item) => (item.at === undefined ? [] : [item.at])));
  const lines = video.lines.filter((line) => !taken.has(line.start) && (line.text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) >= 4);
  const picked = new Set(Array.from({ length: Math.min(need, lines.length) }, (_, index) => Math.floor(((index + 0.5) * lines.length) / Math.min(need, lines.length))));
  return lines.filter((_, index) => picked.has(index)).map((line) => ({ phrase: "", meaning: "", sentence: line.text.replace(/\s+/g, " ").trim().slice(0, 600), at: line.start }));
}
// The parts of a video to ask about in its discussion, in the order of the
// video: the sentence each saved word came from, and other lines when few
// words were saved. The partner writes the question itself, with the whole
// transcript before it; this only decides what comes next.
export type VideoPoint = { phrase: string; meaning: string; sentence: string; at?: number };
export function videoPoints(conversation: Conversation, entries: Entry[], video?: Video): VideoPoint[] {
  const fresh = { ...conversation, questions: [] };
  return [...wordsNeedingQuestions(fresh, entries, video), ...linesNeedingQuestions(fresh, entries, video)]
    .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity));
}
const samePoint = (a: { phrase: string; at?: number }, b: { phrase: string; at?: number }) => a.phrase === b.phrase && (a.phrase ? true : a.at === b.at);
// How often a point has been put, from the record kept with the discussion.
const timesPut = (conversation: Conversation, point: VideoPoint) => conversation.questions?.find((item) => samePoint(item, point))?.times ?? 0;
// The next point: the one put least often, and among those the earliest in
// the video. So the video is gone through in order, and then again.
export function nextPoint(conversation: Conversation, points: VideoPoint[]): (VideoPoint & { again: boolean }) | undefined {
  const next = [...points].sort((a, b) => timesPut(conversation, a) - timesPut(conversation, b) || (a.at ?? Infinity) - (b.at ?? Infinity))[0];
  return next && { ...next, again: timesPut(conversation, next) > 0 };
}
// Whether the partner's reply asked about the point: it asks something, and
// shares a word of some length with that part of the video, allowing for
// changed endings. A question can be about a part without sharing a word with
// it, so a point offered twice running counts as put the second time
// (`offeredBefore`); otherwise the discussion would never move past it.
export function asksAbout(reply: string, point: VideoPoint, offeredBefore = false): boolean {
  if (!/[?？]/.test(reply)) return false;
  if (offeredBefore) return true;
  const long = (text: string) => (text.toLowerCase().replace(/ё/g, "е").match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => word.length >= 5).map((word) => word.slice(0, 5));
  const said = new Set(long(reply));
  return long(point.sentence).some((stem) => said.has(stem));
}
// The discussion with one more putting of the point recorded.
export function withPointPut(conversation: Conversation, point: VideoPoint): Conversation {
  const kept = conversation.questions ?? [];
  const record = { phrase: point.phrase, meaning: point.meaning, question: "", sentence: point.sentence, ...(point.at === undefined ? {} : { at: point.at }) };
  return {
    ...conversation,
    questions: kept.some((item) => samePoint(item, point))
      ? kept.map((item) => (samePoint(item, point) ? { ...item, times: (item.times ?? 0) + 1 } : item))
      : [...kept, { ...record, times: 1 }].slice(-400),
  };
}
// Which line of a video a saved word comes from: the line its example
// sentence is, or failing that the first line the word itself is in. -1 when
// it is nowhere in the text.
export function lineOfVideo(entry: { phrase: string; example?: { text: string } }, video: Video): number {
  const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
  const example = entry.example?.text.trim() ?? "";
  const at = example ? video.lines.findIndex((line) => flat(line.text).includes(flat(example))) : -1;
  return at >= 0 ? at : video.lines.findIndex((line) => savedRanges(line.text, [entry.phrase]).length);
}
// Whether a word belongs with a video's lesson: it is in the video's text.
// A video whose text is not to hand cannot say no.
export const inVideoText = (entry: { phrase: string; example?: { text: string } }, video?: Video) =>
  !video?.lines.length || lineOfVideo(entry, video) >= 0;
// The words saved from a video in the order they come in it, whatever order
// they were saved in. Words not found in the transcript keep their order, last.
export function inVideoOrder<T extends { phrase: string; example?: { text: string } }>(entries: T[], video?: Video): T[] {
  if (!video) return entries;
  const place = (entry: T) => {
    const found = lineOfVideo(entry, video);
    return found < 0 ? Infinity : found;
  };
  return entries.map((entry, index) => ({ entry, index, at: place(entry) })).sort((a, b) => a.at - b.at || a.index - b.index).map((item) => item.entry);
}
// The next prepared question for the partner to ask: the one put least often,
// and among those the earliest in the video. So they are gone through in the
// order of the video, and then again from the start.
export function nextQuestion(conversation: Conversation): PreparedQuestion | undefined {
  return [...(conversation.questions ?? [])].sort((a, b) => (a.times ?? 0) - (b.times ?? 0) || (a.at ?? Infinity) - (b.at ?? Infinity))[0];
}
// Whether the partner's reply put the prepared question, in its own words or
// ours: enough of the question's words are in the reply, allowing for changed
// endings. A question being asked again is expected to be reworded, so less is asked of it.
export function asksQuestion(reply: string, question: string, again = false): boolean {
  const wanted = [...new Set(stems(question))];
  if (wanted.length < 2 || !/[?？]/.test(reply)) return false;
  const said = new Set(stems(reply));
  return wanted.filter((word) => said.has(word)).length / wanted.length >= (again ? 0.4 : 0.6);
}
