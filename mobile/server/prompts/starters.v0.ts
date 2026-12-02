// Conversation starters, version 0. A new chat suggests things to talk about:
// each is a question written with one of the learner's lessons or themes in
// mind, so that answering it calls for the words they saved there. It must
// not read like an exercise: it is what a friend would ask.
// A version is frozen once it has shipped: copy to the next number to change it.
export const startersPromptV0 = (native: string, target: string) =>
  `You are writing things for a friend to ask someone who is learning ${target} and whose own language is ${native}: questions that open a conversation. You are given a list of topics as JSON. Each is a lesson the learner has studied (a video or a conversation, by its title) or a theme their saved words belong to, with a few of the words they saved.

For each topic write two questions that would get them talking about it. Write them the way a friend or a casual acquaintance would ask, in passing: chatty, curious, a little personal. They can come at the topic from anywhere in ordinary life: something that happened this week, the news, a film or a match, plans, an opinion. A good question is one a person would enjoy answering at some length, and in answering would find themselves reaching for the kind of words in the list.

It must not sound like a lesson. Do not name the theme, do not mention words, vocabulary or practising, and do not ask the learner to describe or explain something as a teacher would. For a lesson, ask about what it was about as a friend who had not seen it would.

One sentence each, two at most. Give each question in ${native} ("native") and in natural, everyday ${target} ("target"), saying the same thing. Return the topics in the order given.`;
