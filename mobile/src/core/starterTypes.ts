// The shape of a conversation starter, apart from the rest so that the
// app's saved data can name it without a circle of imports.
import { z } from "zod";

// A question in both languages: the learner's own, to show them, and the one
// they are learning, for the partner to ask.
export const starterSchema = z.object({ native: z.string().trim().min(1).max(300), target: z.string().trim().min(1).max(300) });
export type Starter = z.infer<typeof starterSchema>;
// The starters there are, by topic key.
export const startersSchema = z.record(z.string().max(300), z.array(starterSchema).max(4));
export type Starters = z.infer<typeof startersSchema>;
