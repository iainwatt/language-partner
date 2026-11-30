import { itemStart } from "./drills";
import { writingSystem } from "./domain";

// Prepare a separate spoken copy. Displayed messages, selections and saved words
// retain their original text, including punctuation and formatting.
// Remove Markdown emphasis markers and keep the words. Repeated to handle
// nesting. Requires word boundaries and nonblank content so multiplication,
// identifiers and ordinary underscores survive.
export function stripEmphasis(text: string): string {
  for (let pass = 0; pass < 3; pass++)
    text = text.replace(
      /(^|[\s([{<«‹“„"‘])(\*\*|__|\*|_)(\S(?:[^\n]*?\S)?)\2(?=$|[\s.,!?;:)\]}>»›”‟"’])/gm,
      "$1$3",
    );
  return text;
}
export function prepareSpeechText(text: string): string {
  let spoken = text
    .replace(/\r\n?/g, "\n")
    // Strip common Markdown presentation while retaining its readable content.
    .replace(/^[ \t]*(`{3,}|~{3,})[^\n]*$/gm, "")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*(?:\*[ \t]*){3,}$/gm, "")
    .replace(/^[ \t]*(?:-[ \t]*){3,}$/gm, "")
    .replace(/^[ \t]*(?:_[ \t]*){3,}$/gm, "")
    .replace(/^[ \t]*[-*•][ \t]+/gm, "");

  return stripEmphasis(spoken)
    // Emoji and arrows are for the eye; a voice would name them aloud.
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F\u20E3]/gu, " ")
    .replace(/[ \t]*[→⇒➜➔][ \t]*/g, ", ")
    // Strip quote wrappers after emphasis, including **«quoted words»**.
    // Keep single < and > signs: they can express comparisons.
    .replace(/<<([\s\S]*?)>>/g, " $1 ")
    .replace(/[«»‹›“”„‟]/g, " ")
    .replace(/(^|[\s([{])"([^"\n]+)"/g, "$1$2")
    .replace(/(^|[\s([{])‘([^‘’\n]+)’/g, "$1$2")
    .replace(/[ \t]+/g, " ")
    .replace(/ +([,.;:!?…\)\]}])/g, "$1")
    .replace(/([([{]) +/g, "$1")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const lettersOf: Record<string, RegExp> = {
  cyrillic: /\p{Script=Cyrillic}/gu,
  japanese: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu,
  latin: /\p{Script=Latin}/gu,
};
// What is said aloud of a message that carries the learner's own language as
// well as the one they are learning: only the language being learned. A line
// written mostly in the learner's script is a translation or an aside and is
// left out, as is anything in brackets that is wholly in it. A name or a
// borrowed word inside a line of the language being learned stays. This can
// only be told apart where the two languages are written differently; where
// they share a script the text is spoken as it is.
// With `only`, a line with any words of the learner's language in it is left
// out whole, however much of the other it holds: a line that mixes the two,
// read by one voice, is the thing to avoid.
export function spokenInTarget(text: string, target: string, native: string, only = false): string {
  const wanted = lettersOf[writingSystem(target)], own = lettersOf[writingSystem(native)];
  if (!wanted || !own || writingSystem(target) === writingSystem(native)) return text;
  const count = (part: string, letters: RegExp) => part.match(letters)?.length ?? 0;
  return text
    .split("\n")
    .map((line) => {
      const kept = line.replace(/\s*[(（][^()（）]*[)）]/g, (aside) => (count(aside, own) > 0 && count(aside, wanted) === 0 ? "" : aside));
      return count(kept, own) > count(kept, wanted) || (only && count(kept, own) >= 2) ? "" : kept;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Only the partner's reply is spoken aloud; corrections and translations stay on screen only.
// A grammar lesson explains in the learner's language with examples in the
// other, so there a line that mixes the two is not read at all, and of the
// lesson's opening, which is a reference to look at, only the exercise is read.
export function spokenMessage(text: string, conversation: { target: string; native: string; grammar?: unknown }, opening = false): string {
  const lesson = !!conversation.grammar;
  // A drill item is followed by its answer in brackets, to look at: it is not read out.
  if (lesson) text = text.replace(/^(Exercise\s*:[ \t]*\n[^\n]*?)[ \t]*\([^()\n]*\)[ \t]*$/gim, "$1");
  // An item written ahead for a drill has no label: it is the last block of the opening.
  const labelled = lesson && opening ? text.search(/^Exercise\s*:/im) : -1;
  const exercise = labelled < 0 && lesson && opening && (conversation.grammar as { point?: string }).point ? itemStart(text) : labelled;
  return spokenInTarget(exercise >= 0 ? text.slice(exercise) : text, conversation.target, conversation.native, lesson);
}
