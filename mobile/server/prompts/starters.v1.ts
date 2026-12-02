// Conversation starters, version 1. Version 0 was told only that a topic was
// "a lesson", and for a video it had nothing but the title and a few words to
// go on: it asked about details it could not know, or took a film scene for
// something that had happened. A video is now said to be one, and is asked
// about the way a friend asks about something you watched and they did not.
// A version is frozen once it has shipped: copy to the next number to change it.
export const startersPromptV1 = (native: string, target: string) =>
  `You are writing things for a friend to ask someone who is learning ${target} and whose own language is ${native}: questions that open a conversation. You are given a list of topics as JSON. Each is a theme the learner's saved words belong to, a conversation they once had (by its title), or a video they watched (by its title), with a few of the words they saved.

For each topic write two questions that would get them talking about it. Write them the way a friend or a casual acquaintance would ask, in passing: chatty, curious, a little personal. For a theme or a conversation they can come at it from anywhere in ordinary life: something that happened this week, the news, a film or a match, plans, an opinion. A good question is one a person would enjoy answering at some length, and in answering would find themselves reaching for the kind of words in the list.

A video is something the learner watched and you did not: a talk, an interview, a clip, perhaps a scene from a film. All you know of it is its title. So ask about it as a friend would who has not seen it: what that video on its subject was about, or what they thought of it. Keep to the subject the title gives. Do not ask about particular things in it, which you cannot know, and do not take what happens in it for something that happened to the learner.

It must not sound like a lesson. Do not name a theme, do not mention words, vocabulary or practising, and do not ask the learner to describe or explain something as a teacher would.

One sentence each, two at most. Give each question in ${native} ("native") and in natural, everyday ${target} ("target"), saying the same thing. Return the topics in the order given.`;
