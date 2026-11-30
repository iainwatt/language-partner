import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const fixture = (name: string) => JSON.parse(readFileSync(join("evals", "fixtures", name), "utf8"));
// The learner's real saved words, if they have been exported with
// `npm run export:video-words`; otherwise the stand-ins listed with the case.
function exported(name: string, standIns: VideoCase["saved"]): VideoCase["saved"] {
  try {
    const words = fixture(name) as VideoCase["saved"];
    return words.length ? words : standIns;
  } catch {
    return standIns;
  }
}

// Videos to hold a discussion about, with the words a learner might have
// saved from each. The transcript is the one in the library.
export type VideoCase = {
  id: string;
  about: string;
  video: { youtubeId: string; title: string; language: string; lines: { start: number; text: string }[] };
  saved: { phrase: string; meaning: string; example?: { text: string; translation?: string } }[];
};

export const russianVideoCases: VideoCase[] = [
  {
    id: "sabrina",
    about:
      "The video a discussion once went wrong on: parents talking about their small daughter, " +
      "where the partner took its questions to be about the learner's own children.",
    video: fixture("sabrina.ru.json"),
    saved: exported("sabrina.words.json", [
      { phrase: "сознательный", meaning: "aware, conscious" },
      { phrase: "договариваться", meaning: "to come to an agreement" },
      { phrase: "в очереди", meaning: "in a queue" },
      { phrase: "заранее", meaning: "in advance" },
      { phrase: "детский садик", meaning: "nursery, kindergarten" },
      { phrase: "нагрузка", meaning: "load, burden" },
      { phrase: "истерика", meaning: "tantrum" },
      { phrase: "справляться с эмоциями", meaning: "to cope with emotions" },
      { phrase: "поощрять", meaning: "to encourage" },
      { phrase: "застёгивать молнию", meaning: "to do up a zip" },
      { phrase: "благодарит", meaning: "thanks, says thank you" },
      { phrase: "наушников", meaning: "headphones" },
    ]),
  },
];

// Every video that has been exported with `npm run export:video-words`, each
// with the words saved from it: the one above, and any others found in
// evals/fixtures. The eval runs only the one above unless a case is named;
// the prompt lab offers them all.
export const allVideoCases: VideoCase[] = [
  ...russianVideoCases,
  ...readdirSync(join("evals", "fixtures"))
    .filter((file) => file.endsWith(".ru.json") && !russianVideoCases.some((item) => file === `${item.id}.ru.json`))
    .sort()
    .map((file) => {
      const id = file.slice(0, -".ru.json".length);
      return { id, about: "Exported from your library, with the words you saved from it.", video: fixture(file), saved: exported(`${id}.words.json`, []) };
    }),
];
