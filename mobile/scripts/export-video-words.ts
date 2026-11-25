// Write the words an account saved from one video to a file the video eval
// reads, so the eval runs on a learner's real lexicon.
//   npm run export:video-words -- PROJECT_ID USER_UID "https://youtu.be/VIDEO" sabrina
// writes evals/fixtures/sabrina.words.json. The User UID is under
// Authentication > Users in the Firebase console.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { videoContextId, youtubeId } from "../src/core/videos";

const [projectId, uid, link, name] = process.argv.slice(2);
if (!projectId || !uid || !link || !/^[a-z0-9-]+$/.test(name ?? ""))
  throw new Error('Usage: npm run export:video-words -- PROJECT_ID USER_UID "YOUTUBE_LINK_OR_ID" name');
const id = youtubeId(link) ?? link;

async function main() {
  if (!getApps().length) initializeApp({ projectId });
  const db = getFirestore();
  const all = (await db.collection(`users/${uid}/dictionary`).get()).docs.map((doc) => doc.data());
  if (!all.length)
    throw new Error(`Account ${uid} has no saved words at all in ${projectId}. Check the User UID: it is the long code under Authentication > Users, not the email address.`);
  const context = videoContextId(id);
  let mine = all.filter((entry) => Array.isArray(entry.conversationIds) && entry.conversationIds.includes(context));
  let how = "linked to the video";
  if (!mine.length) {
    // Words saved before saving recorded which video: found by their example
    // sentence being one of the video's lines, as the app links them.
    const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
    for (const path of [...new Set(all.map((entry) => String(entry.target)))].map((language) => `videos/${language}/items/${id}`).concat(`users/${uid}/videos/${id}`)) {
      const lines = ((await db.doc(path).get()).get("lines") as { text: string }[] | undefined)?.map((line) => flat(String(line.text)));
      if (!lines?.length) continue;
      mine = all.filter((entry) => {
        const example = entry.example?.text ? flat(String(entry.example.text)) : "";
        return example.length >= 4 && lines.some((line) => line.includes(example));
      });
      how = "matched by their example sentence";
      break;
    }
  }
  if (!mine.length) {
    const counts = new Map<string, number>();
    for (const entry of all)
      for (const linked of Array.isArray(entry.conversationIds) ? entry.conversationIds : [])
        if (String(linked).startsWith("video-")) counts.set(String(linked).slice(6), (counts.get(String(linked).slice(6)) ?? 0) + 1);
    const others = [...counts].sort((a, b) => b[1] - a[1]).map(([video, count]) => `  ${video}: ${count} words`).join("\n");
    throw new Error(`The account has ${all.length} saved words, but none for video ${id}.\n` +
      (others ? `Videos it has words for:\n${others}` : "None of its words are linked to any video."));
  }
  const words = mine
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .map((entry) => ({
      phrase: String(entry.phrase),
      meaning: String(entry.meaning),
      ...(entry.example?.text ? { example: { text: String(entry.example.text), ...(entry.example.translation ? { translation: String(entry.example.translation) } : {}) } } : {}),
    }));
  const file = join("evals", "fixtures", `${name}.words.json`);
  writeFileSync(file, `${JSON.stringify(words, null, 1)}\n`);
  console.log(`Wrote ${words.length} words (${how}), in the order they were saved, to ${file}.`);
}
void main().catch((error) => {
  console.error(error.message ?? error);
  process.exitCode = 1;
});
