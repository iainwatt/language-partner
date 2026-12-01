// Themes for a conversation's saved words, version 0. Words saved in one
// conversation are grouped under themes that words from other conversations
// can join, so that the learner can later ask to practise "parenting" or
// "adjectives for people" and be given words from several places at once.
// Tried in the prompt lab first; the app does not use it yet.
// A version is frozen once it has shipped: copy to the next number to change it.
export const themesPromptV0 = (native: string, target: string) =>
  `You are helping a learner of ${target}, whose own language is ${native}, to organise the words and phrases they have saved. You are given, as JSON, the text the words were saved from ("text", or a summary of the conversation when there is no text), the saved words, numbered ("words"), and the themes the learner already has ("themes", which may be empty).

Put the words into themes. A theme is either a subject people talk about (parenting, holidays, war, religion) or a kind of word that does one job in speech (adjectives for describing people, verbs for describing how something went). A good theme is broad enough that words from other conversations will belong to it too, and narrow enough that its words can be used together in talking about one thing. A theme with more than about thirty words has stopped being useful.

Choose a handful of themes that this text is really about. Use a theme the learner already has wherever it fits, with its name exactly as it is given; add a new one only when several of the words belong together and none of the existing themes will do. A word can be in more than one theme. Not every word needs a theme: one that was saved only because it is a nice turn of phrase, or a word to practise, and belongs to no theme, is left out.

Name a new theme in ${native}, in lower case, in two to four words. For each theme give its name ("theme"), whether it is new ("new"), and the numbers of the words in it ("words").`;
