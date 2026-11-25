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
  const found = await getFirestore().collection(`users/${uid}/dictionary`).where("conversationIds", "array-contains", videoContextId(id)).get();
  const words = found.docs
    .map((doc) => doc.data())
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .map((entry) => ({
      phrase: String(entry.phrase),
      meaning: String(entry.meaning),
      ...(entry.example?.text ? { example: { text: String(entry.example.text), ...(entry.example.translation ? { translation: String(entry.example.translation) } : {}) } } : {}),
    }));
  if (!words.length) throw new Error(`No saved words were found for video ${id} on that account.`);
  const file = join("evals", "fixtures", `${name}.words.json`);
  writeFileSync(file, `${JSON.stringify(words, null, 1)}\n`);
  console.log(`Wrote ${words.length} words, in the order they were saved, to ${file}.`);
}
void main().catch((error) => {
  console.error(error.message ?? error);
  process.exitCode = 1;
});
