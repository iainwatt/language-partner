// The check on a conversation's themes, version 0. A second job, run on what
// the first one made: it goes through every word in every theme and asks
// whether it belongs there, moves or drops the ones that do not, gives a
// phrase tied to the one text a more general form, and merges themes that say
// the same thing. Kept apart from the first job so that neither prompt has to
// do two things. In the prompt lab only, so far.
// A version is frozen once it has shipped: copy to the next number to change it.
export const themesCheckPromptV0 = (native: string, target: string) =>
  `A learner of ${target}, whose own language is ${native}, has had the words and phrases they saved from one text put into themes, so that words on one theme can later be practised together, along with words from other texts. You are checking that work. You are given the themes as JSON, each with its words, numbered.

Go through every word in every theme and ask: would someone talking about this theme, in any conversation and not only this text, have a use for this word? Keep it if so. Drop it if not. Move it if it plainly belongs in another of the themes instead. An everyday expression that would turn up on any subject ("to this day", "nevertheless") belongs to no subject: drop it from one, or move it to a theme for that kind of word if there is one.

Where a phrase belongs but is tied to this one text by a word in it, give in "general" the same phrase without that word, as it would be said on the theme at large: for a phrase meaning "to choose the camp wisely" in a theme on parenting, the phrase for "to choose wisely". Leave "general" null otherwise.

Then look at the themes themselves. Two that cover the same ground are merged into the one with the better name.

Return a verdict for every word of every theme ("keep", "drop" or "move", with "to" naming the theme it moves to), each with a reason of a few words in ${native}, and the merges.`;
