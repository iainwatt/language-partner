// Write the words an account saved from one video, and that video's
// transcript, to the files the video eval reads, so the eval runs on a
// learner's real lexicon and the very video they watched.
//   npm run export:video-words -- PROJECT_ID USER_UID "https://youtu.be/VIDEO" sabrina
// writes evals/fixtures/sabrina.words.json and evals/fixtures/sabrina.ru.json.
// The video can also be named by some words of its title, and `list` in its
// place shows the videos the account has saved words from:
//   npm run export:video-words -- PROJECT_ID USER_UID "Пионерские" camps
//   npm run export:video-words -- PROJECT_ID USER_UID list
// and `all` writes every word the account has saved, for the prompt lab:
//   npm run export:video-words -- PROJECT_ID USER_UID all dictionary
// and `every` writes every text the account has saved words from, each under
// a name of its own: its videos, with their transcripts, and its saved
// conversations, with their summaries. A video already exported is left alone:
//   npm run export:video-words -- PROJECT_ID USER_UID every
// The User UID is under Authentication > Users in the Firebase console. Any
// video exported this way can be chosen in the prompt lab, and named to the
// video eval with --case.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { videoContextId, youtubeId } from "../src/core/videos";

const [projectId, uid, link, name] = process.argv.slice(2);
const listing = link === "list";
// "all" in place of a video: every word the account has saved, with no transcript.
const everything = link === "all";
// "every" in its place: each text the account has saved words from, one after another.
const everyText = link === "every";
// A text with fewer saved words than this is not worth looking for themes in.
const fewest = 5;
if (!projectId || !uid || !link || (!listing && !everyText && !/^[a-z0-9-]+$/.test(name ?? "")))
  throw new Error('Usage: npm run export:video-words -- PROJECT_ID USER_UID "YOUTUBE_LINK, ID OR PART OF THE TITLE" name\n       npm run export:video-words -- PROJECT_ID USER_UID list');

async function main() {
  if (!getApps().length) initializeApp({ projectId });
  const db = getFirestore();
  const all = (await db.collection(`users/${uid}/dictionary`).get()).docs.map((doc) => doc.data());
  if (!all.length)
    throw new Error(`Account ${uid} has no saved words at all in ${projectId}. Check the User UID: it is the long code under Authentication > Users, not the email address.`);
  // The videos the account has words for, each with its title.
  const languages = [...new Set(all.map((entry) => String(entry.target)))];
  const counts = new Map<string, number>();
  for (const entry of all)
    for (const linked of Array.isArray(entry.conversationIds) ? entry.conversationIds : [])
      if (String(linked).startsWith("video-")) counts.set(String(linked).slice(6), (counts.get(String(linked).slice(6)) ?? 0) + 1);
  const titleOf = async (video: string) => {
    for (const path of languages.map((language) => `videos/${language}/items/${video}`).concat(`users/${uid}/videos/${video}`)) {
      const title = (await db.doc(path).get()).get("title");
      if (typeof title === "string" && title) return title;
    }
    return "(title not found)";
  };
  const mine = async () => Promise.all([...counts].sort((a, b) => b[1] - a[1]).map(async ([video, count]) => ({ video, count, title: await titleOf(video) })));
  const show = (videos: { video: string; count: number; title: string }[]) => videos.map((item) => `  ${item.video}  ${String(item.count).padStart(4)} words  ${item.title}`).join("\n");
  if (listing) {
    console.log(`Videos this account has saved words from:\n${show(await mine())}`);
    return;
  }
  const plain = (entry: FirebaseFirestore.DocumentData) => ({
    phrase: String(entry.phrase),
    meaning: String(entry.meaning),
    ...(entry.example?.text ? { example: { text: String(entry.example.text), ...(entry.example.translation ? { translation: String(entry.example.translation) } : {}) } } : {}),
    // What the word is and the form it is in, once the dictionary has been tagged.
    ...(Array.isArray(entry.tags) && entry.tags.length ? { tags: entry.tags.map(String) } : {}),
  });
  if (everything) {
    const file = join("evals", "fixtures", `${name}.words.json`);
    writeFileSync(file, `${JSON.stringify(all.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).map(plain), null, 1)}\n`);
    console.log(`Wrote all ${all.length} saved words, in the order they were saved, to ${file}.`);
    return;
  }
  if (everyText) {
    const folder = join("evals", "fixtures");
    const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "x";
    const wordsOf = (context: string) => all
      .filter((entry) => Array.isArray(entry.conversationIds) && entry.conversationIds.includes(context))
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
      .map(plain);
    // Videos exported before, under names of their own, are not written again under another.
    const have = new Set(readdirSync(folder).filter((file) => file.endsWith(".ru.json")).flatMap((file) => {
      try { return [String(JSON.parse(readFileSync(join(folder, file), "utf8")).youtubeId)]; } catch { return []; }
    }));
    let wrote = 0;
    for (const item of await mine()) {
      if (item.count < fewest || have.has(item.video)) continue;
      for (const path of languages.map((language) => `videos/${language}/items/${item.video}`).concat(`users/${uid}/videos/${item.video}`)) {
        const found = (await db.doc(path).get()).data();
        if (!Array.isArray(found?.lines) || !found.lines.length) continue;
        const file = `video-${slug(item.video)}`;
        writeFileSync(join(folder, `${file}.ru.json`), `${JSON.stringify({
          youtubeId: item.video, title: String(found.title ?? item.video), language: String(found.language ?? "ru-RU"),
          lines: found.lines.map((line: { start: number; text: string; translation?: string }) => ({ start: Number(line.start), text: String(line.text), ...(line.translation ? { translation: String(line.translation) } : {}) })),
        }, null, 1)}\n`);
        writeFileSync(join(folder, `${file}.words.json`), `${JSON.stringify(wordsOf(videoContextId(item.video)), null, 1)}\n`);
        console.log(`Video: ${item.count} words, "${item.title}" → ${file}`);
        wrote++;
        break;
      }
    }
    // Saved conversations that are not a video's: what was said in them stands in for a text.
    for (const doc of (await db.collection(`users/${uid}/savedConversations`).get()).docs) {
      const saved = doc.data();
      if (doc.id.startsWith("video-")) continue;
      const words = wordsOf(doc.id);
      // The script is in the language being learned; failing that, the outline or summary of what was said.
      const text = [saved.script, saved.outline, saved.summary, saved.description].map((part) => (typeof part === "string" ? part.trim() : "")).find(Boolean) ?? "";
      if (words.length < fewest || !text) continue;
      const file = `talk-${slug(doc.id).slice(0, 40)}`;
      writeFileSync(join(folder, `${file}.talk.json`), `${JSON.stringify({ id: doc.id, title: String(saved.title ?? doc.id), text, words }, null, 1)}\n`);
      console.log(`Conversation: ${words.length} words, "${String(saved.title ?? doc.id)}" → ${file}`);
      wrote++;
    }
    console.log(wrote ? `Wrote ${wrote} texts to ${folder}. Start the prompt lab again to see them.` : `Nothing new to write: every text with ${fewest} or more saved words is already there.`);
    return;
  }
  // The video is named by its link or ID, or by some words of its title.
  let id = youtubeId(link) ?? "";
  if (!id) {
    const found = (await mine()).filter((item) => item.title.toLowerCase().includes(link.trim().toLowerCase()));
    if (found.length !== 1)
      throw new Error(found.length ? `More than one video's title has "${link}" in it:\n${show(found)}\nGive more of the title, or the ID.` : `No video with "${link}" in its title. The account has words from:\n${show(await mine())}`);
    id = found[0].video;
    console.log(`Found "${found[0].title}" (${id}).`);
  }
  const context = videoContextId(id);
  let linked = all.filter((entry) => Array.isArray(entry.conversationIds) && entry.conversationIds.includes(context));
  let how = "linked to the video";
  if (!linked.length) {
    // Words saved before saving recorded which video: found by their example
    // sentence being one of the video's lines, as the app links them.
    const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
    for (const path of [...new Set(all.map((entry) => String(entry.target)))].map((language) => `videos/${language}/items/${id}`).concat(`users/${uid}/videos/${id}`)) {
      const lines = ((await db.doc(path).get()).get("lines") as { text: string }[] | undefined)?.map((line) => flat(String(line.text)));
      if (!lines?.length) continue;
      linked = all.filter((entry) => {
        const example = entry.example?.text ? flat(String(entry.example.text)) : "";
        return example.length >= 4 && lines.some((line) => line.includes(example));
      });
      how = "matched by their example sentence";
      break;
    }
  }
  if (!linked.length) {
    const others = show(await mine());
    throw new Error(`The account has ${all.length} saved words, but none for video ${id}.\n` +
      (others ? `Videos it has words for:\n${others}` : "None of its words are linked to any video."));
  }
  const words = linked
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .map((entry) => ({
      phrase: String(entry.phrase),
      meaning: String(entry.meaning),
      ...(entry.example?.text ? { example: { text: String(entry.example.text), ...(entry.example.translation ? { translation: String(entry.example.translation) } : {}) } } : {}),
    // What the word is and the form it is in, once the dictionary has been tagged.
    ...(Array.isArray(entry.tags) && entry.tags.length ? { tags: entry.tags.map(String) } : {}),
    }));
  const file = join("evals", "fixtures", `${name}.words.json`);
  writeFileSync(file, `${JSON.stringify(words, null, 1)}\n`);
  console.log(`Wrote ${words.length} words (${how}), in the order they were saved, to ${file}.`);
  // The transcript the words were saved from, so the eval is about the same video.
  for (const path of [...new Set(all.map((entry) => String(entry.target)))].map((language) => `videos/${language}/items/${id}`).concat(`users/${uid}/videos/${id}`)) {
    const found = (await db.doc(path).get()).data();
    if (!Array.isArray(found?.lines) || !found.lines.length) continue;
    const video = {
      youtubeId: id,
      title: String(found.title ?? id),
      language: String(found.language ?? "ru-RU"),
      lines: found.lines.map((line: { start: number; text: string; translation?: string }) => ({ start: Number(line.start), text: String(line.text), ...(line.translation ? { translation: String(line.translation) } : {}) })),
    };
    const videoFile = join("evals", "fixtures", `${name}.ru.json`);
    writeFileSync(videoFile, `${JSON.stringify(video, null, 1)}\n`);
    console.log(`Wrote the transcript of "${video.title}" (${video.lines.length} lines) to ${videoFile}.`);
    return;
  }
  console.log(`The transcript of video ${id} was not found, so ${name}.ru.json was left as it is. The eval will only be right if that file is this video.`);
}
void main().catch((error) => {
  console.error(error.message ?? error);
  process.exitCode = 1;
});
