// Which phrases a learner used, version 0. After a batch of a video's
// questions the learner talks about the video freely and tries to bring in the
// phrases that were the hints to those questions. This says which of them are
// in what the learner just said, so the app can take them off the list.
// A version is frozen once it has shipped: copy to the next number to change it.
export const recallPromptV0 = (target: string) =>
  `You are given, as JSON, something a learner of ${target} said ("said") and a numbered list of phrases ("phrases"). Say which of the phrases the learner used.

A phrase counts as used when its words are there, in any grammatical form and in any order, with or without other words between them. What the learner said comes from a speech recogniser, so a word that is plainly the phrase's word misheard counts too. A phrase does not count when only its idea is there in other words. When it is a close call, count it: the learner is better served by credit for a near miss than by having to say it again.

Return the numbers of the phrases used in "used", or [] when there are none.`;
