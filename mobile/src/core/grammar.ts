import { languageStarterTopics } from "./grammarCurricula";
import { russianCaseTopics } from "./grammarRussianCases";
import { z } from "zod";
import {
  documentIdSchema,
  languageName,
  languages,
  makeConversation,
  type Conversation,
} from "./domain";

const languageCodeSchema = z.enum(languages.map(({ code }) => code));

export const grammarTopicSchema = z.object({
  id: documentIdSchema,
  language: languageCodeSchema,
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(2000),
  reminder: z.string().trim().min(1).max(2000),
  prompt: z.string().trim().min(1).max(10000),
  // For a lesson run as a drill: the exact thing it drills, in a sentence.
  point: z.string().trim().min(1).max(600).optional(),
  openingPrompt: z.string().trim().min(1).max(240).optional(),
  openingTranslation: z.string().trim().min(1).max(240).optional(),
  sources: z.array(z.string().url()).max(8).optional(),
  order: z.number().int().min(0).max(10000).default(0),
});
export type GrammarTopic = z.infer<typeof grammarTopicSchema>;

export const grammarPracticeSchema = grammarTopicSchema.pick({
  id: true,
  title: true,
  description: true,
  reminder: true,
  prompt: true,
  point: true,
  openingPrompt: true,
  openingTranslation: true,
});
export type GrammarPractice = z.infer<typeof grammarPracticeSchema>;

export function makeGrammarConversation(
  topic: GrammarTopic,
  native: string,
  target: string,
): Conversation {
  if (topic.language !== target)
    throw new Error(
      `Choose a grammar topic for ${languageName(target)} before starting.`,
    );
  return {
    ...makeConversation(native, target, false),
    title: topic.title,
    grammar: grammarPracticeSchema.parse(topic),
  };
}

const starterTopics = [
  {
    id: "past-events",
    title: "Talking about the past",
    description:
      "Practise describing things that happened earlier today, yesterday and further in the past.",
    reminder:
      "Past forms describe completed events, repeated actions or background activity.\nKeep the verb consistent with the subject and the intended time.\nUse a clear past-time expression when the context is not obvious.",
    prompt:
      "Prompt the learner to talk about this morning, yesterday, last week, last year and a long time ago. Gradually ask about second and third person subjects. Keep corrections focused on past-tense formation, time expressions and the correct person. Ask one short question at a time.",
    order: 10,
  },
  {
    id: "questions",
    title: "Asking questions",
    description:
      "Build natural questions and use follow-ups to keep a conversation moving.",
    reminder:
      "Yes/no question — ask for confirmation.\nOpen question — use who, what, where, when, why or how.\nFollow-up — ask for one relevant detail from the answer.",
    prompt:
      "Give the learner everyday situations that require a question. Practise yes-no questions, open questions and one relevant follow-up. Focus corrections on word order, question words and natural intonation. Ask one short question at a time.",
    order: 20,
  },
  {
    id: "plans-intentions",
    title: "Plans and intentions",
    description:
      "Talk about plans for later today, the weekend and the longer term.",
    reminder:
      "Choose the natural future form for a plan, intention or prediction.\nKeep the verb consistent with the subject.\nAdd a time expression when it makes the plan clearer.",
    prompt:
      "Prompt the learner to discuss plans at several future time horizons and to ask another person about their plans. Focus corrections on the natural future forms, time expressions and person. Ask one short question at a time.",
    order: 30,
  },
] as const;

// Every Russian lesson follows one formula: a brief reminder of the grammar
// point, where it is used with examples, then a drill of written items.
const russianStarterTopics = [
  ...russianCaseTopics,
] as const;

// The drills are part of the app: the copy that came with it is used whatever
// the cloud holds, so that a change to one never waits on the cloud's copy
// being brought up to date.
export function withBundledDrills(cloud: GrammarTopic[], bundled: GrammarTopic[]): GrammarTopic[] {
  const drills = bundled.filter((topic) => topic.point);
  return [...cloud.filter((topic) => !drills.some((drill) => drill.id === topic.id)), ...drills].sort((a, b) => a.order - b.order);
}
export function bundledGrammarTopics(language: string): GrammarTopic[] {
  const topics = language === "ru-RU"
    ? russianStarterTopics
    : languageStarterTopics[language as keyof typeof languageStarterTopics] ?? starterTopics;
  return topics.map((topic) =>
    grammarTopicSchema.parse({ ...topic, language }),
  );
}
