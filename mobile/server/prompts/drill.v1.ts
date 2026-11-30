// The writer of a grammar drill's items, version 1. As version 0, and it is
// also given nouns and adjectives the learner has saved in their dictionary,
// to build items around, so that a drill practises the learner's own words.
// A version is frozen once it has shipped: copy to the next number to change it.
import { drillPromptV0 } from "./drill.v0";

export const drillPromptV1 = (native: string, target: string, count: number) =>
  `${drillPromptV0(native, target, count)}

"words", if it is there, lists words and phrases the learner has saved and wants to learn, each with its meaning. Build items around them wherever one fits what is practised and the sentence stays natural, putting it into the form the sentence needs. Do not force one in, and write the other items with everyday words of your own.`;
