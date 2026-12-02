import type { JsonSchemaFormat } from "./providers";

export const chatSchemaFormat: JsonSchemaFormat = {
  name: "chat_reply",
  schema: {
    type: "object",
    properties: {
      reply: { type: "string" },
      natural: { type: ["string", "null"] },
      corrections: {
        type: "array",
        items: {
          type: "object",
          properties: {
            said: { type: "string" },
            better: { type: "string" },
            reason: { type: ["string", "null"] },
          },
          required: ["said", "better", "reason"],
          additionalProperties: false,
        },
      },
      misheard: {
        type: "array",
        items: {
          type: "object",
          properties: {
            recognised: { type: "string" },
            meant: { type: "string" },
          },
          required: ["recognised", "meant"],
          additionalProperties: false,
        },
      },
      meant: { type: ["string", "null"] },
      speaker: { type: ["string", "null"], enum: ["male", "female", null] },
    },
    required: ["reply", "natural", "corrections", "misheard", "meant", "speaker"],
    additionalProperties: false,
  },
};

// From chat prompt v9 a reply is in two parts: what the partner says back, and
// the question that moves the conversation on. Asked for apart, the question
// is not left out, and the reply cannot be the learner's own words said back
// with nothing after them.
export const chatFollowUpSchemaFormat: JsonSchemaFormat = {
  name: "chat_reply_with_follow_up",
  schema: {
    ...chatSchemaFormat.schema,
    properties: { ...(chatSchemaFormat.schema as { properties: object }).properties, followUp: { type: ["string", "null"] } },
    required: [...(chatSchemaFormat.schema as { required: string[] }).required, "followUp"],
  },
};
// The shape of a chat reply for a version of the chat prompt.
export const chatSchemaFor = (version: string): JsonSchemaFormat => (Number(version.replace(/\D+/g, "")) >= 9 ? chatFollowUpSchemaFormat : chatSchemaFormat);

export const questionsSchemaFormat: JsonSchemaFormat = {
  name: "video_questions",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            phrase: { type: "string" },
            question: { type: "string" },
          },
          required: ["phrase", "question"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
};

export const hintsSchemaFormat: JsonSchemaFormat = {
  name: "answer_hints",
  schema: {
    type: "object",
    properties: {
      hints: {
        type: "array",
        items: { type: "string" },
      },
    },
    required: ["hints"],
    additionalProperties: false,
  },
};

export const meaningsSchemaFormat: JsonSchemaFormat = {
  name: "script_meanings",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            phrase: { type: "string" },
            meaning: { type: "string" },
          },
          required: ["phrase", "meaning"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
};

export const restsSchemaFormat: JsonSchemaFormat = {
  name: "script_rests",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            meaning: { type: "string" },
          },
          required: ["index", "meaning"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
};

export const reviewSchemaFormat: JsonSchemaFormat = {
  name: "phrase_review",
  schema: {
    type: "object",
    properties: {
      ok: { type: "boolean" },
      better: { type: ["string", "null"] },
      reason: { type: ["string", "null"] },
    },
    required: ["ok", "better", "reason"],
    additionalProperties: false,
  },
};

export const naturalTranslateSchemaFormat: JsonSchemaFormat = {
  name: "natural_translation",
  schema: {
    type: "object",
    properties: {
      natural: { type: "string" },
      literal: { type: ["string", "null"] },
    },
    required: ["natural", "literal"],
    additionalProperties: false,
  },
};

export const casesSchemaFormat: JsonSchemaFormat = {
  name: "script_cases",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            mark: { type: "string", enum: ["gen", "dat", "acc", "ins", "pre"] },
            stem: { type: "string" },
            ending: { type: "string" },
          },
          required: ["index", "mark", "stem", "ending"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
};

export const stressSchemaFormat: JsonSchemaFormat = {
  name: "script_stress",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            stressed: { type: "string" },
          },
          required: ["index", "stressed"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
};

export const videoQuestionsSchemaFormat: JsonSchemaFormat = {
  name: "video_questions_with_hints",
  schema: {
    type: "object",
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            question: { type: "string" },
            translation: { type: "string" },
            hints: {
              type: "array",
              items: {
                type: "object",
                properties: { phrase: { type: "string" }, meaning: { type: "string" } },
                required: ["phrase", "meaning"],
                additionalProperties: false,
              },
            },
          },
          required: ["question", "translation", "hints"],
          additionalProperties: false,
        },
      },
    },
    required: ["questions"],
    additionalProperties: false,
  },
};

// A chat reply in a video's discussion also says which of the prepared
// questions it asked, so the app can show that question's hints under it.
export const videoChatSchemaFormat: JsonSchemaFormat = {
  name: "video_chat_reply",
  schema: {
    ...chatFollowUpSchemaFormat.schema,
    properties: { ...(chatFollowUpSchemaFormat.schema as { properties: object }).properties, question: { type: ["integer", "null"] } },
    required: [...(chatFollowUpSchemaFormat.schema as { required: string[] }).required, "question"],
  },
};

// Tags for a batch of saved words. The tags allowed are named by the caller,
// which has the list.
export const wordTagsSchemaFormat = (tags: readonly string[]): JsonSchemaFormat => ({
  name: "word_tags",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            number: { type: "integer" },
            tags: { type: "array", items: { type: "string", enum: [...tags] } },
          },
          required: ["number", "tags"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
});

// A reply in a grammar lesson: the chat reply without the whole-sentence
// rewrite and without the note of what the learner meant.
export const grammarChatSchemaFormat: JsonSchemaFormat = {
  name: "grammar_reply",
  schema: {
    ...chatSchemaFormat.schema,
    properties: Object.fromEntries(Object.entries((chatSchemaFormat.schema as { properties: Record<string, unknown> }).properties).filter(([name]) => name !== "natural" && name !== "meant")),
    required: (chatSchemaFormat.schema as { required: string[] }).required.filter((name) => name !== "natural" && name !== "meant"),
  },
};

// The items of a grammar drill, as their writer returns them.
export const drillItemsSchemaFormat: JsonSchemaFormat = {
  name: "drill_items",
  schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            use: { type: "string" },
            sentence: { type: "string" },
            answer: { type: "string" },
            said: { type: "string" },
            translation: { type: "string" },
          },
          required: ["use", "sentence", "answer", "said", "translation"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
};

// A reply in a drill whose items are written already also says which item the
// learner should have next, and the server puts that item under the reply.
export const drillChatSchemaFormat: JsonSchemaFormat = {
  name: "drill_reply",
  schema: {
    ...grammarChatSchemaFormat.schema,
    properties: { ...(grammarChatSchemaFormat.schema as { properties: object }).properties, question: { type: ["integer", "null"] } },
    required: [...(grammarChatSchemaFormat.schema as { required: string[] }).required, "question"],
  },
};

// Which of a numbered list of phrases a learner used.
export const recalledSchemaFormat: JsonSchemaFormat = {
  name: "phrases_used",
  schema: {
    type: "object",
    properties: { used: { type: "array", items: { type: "integer" } } },
    required: ["used"],
    additionalProperties: false,
  },
};

// The themes a conversation's saved words belong to: each with the numbers of its words.
export const themesSchemaFormat: JsonSchemaFormat = {
  name: "word_themes",
  schema: {
    type: "object",
    properties: {
      themes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            theme: { type: "string" },
            new: { type: "boolean" },
            words: { type: "array", items: { type: "integer" } },
          },
          required: ["theme", "new", "words"],
          additionalProperties: false,
        },
      },
    },
    required: ["themes"],
    additionalProperties: false,
  },
};

// The check on a conversation's themes: a verdict on every word of every theme, and themes to merge.
export const themesCheckSchemaFormat: JsonSchemaFormat = {
  name: "themes_check",
  schema: {
    type: "object",
    properties: {
      verdicts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            theme: { type: "string" },
            number: { type: "integer" },
            verdict: { type: "string", enum: ["keep", "drop", "move"] },
            to: { type: ["string", "null"] },
            general: { type: ["string", "null"] },
            reason: { type: "string" },
          },
          required: ["theme", "number", "verdict", "to", "general", "reason"],
          additionalProperties: false,
        },
      },
      merges: {
        type: "array",
        items: {
          type: "object",
          properties: { from: { type: "string" }, into: { type: "string" }, reason: { type: "string" } },
          required: ["from", "into", "reason"],
          additionalProperties: false,
        },
      },
    },
    required: ["verdicts", "merges"],
    additionalProperties: false,
  },
};

// Conversation starters: for each topic, in order, its questions in both languages.
export const startersSchemaFormat: JsonSchemaFormat = {
  name: "conversation_starters",
  schema: {
    type: "object",
    properties: {
      topics: {
        type: "array",
        items: {
          type: "object",
          properties: {
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: { native: { type: "string" }, target: { type: "string" } },
                required: ["native", "target"],
                additionalProperties: false,
              },
            },
          },
          required: ["questions"],
          additionalProperties: false,
        },
      },
    },
    required: ["topics"],
    additionalProperties: false,
  },
};
