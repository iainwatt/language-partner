// The Russian case topics: for each case its singular forms, its plural forms,
// the situations that call for it, the verbs of motion that go with it (where
// there are any) and mixed practice. They assume the learner has met the
// material and wants a short reminder and a lot of practice, so each is as
// brief as it can be. All explanation is in English; only the forms and
// examples are Russian.
//
// Every lesson prompt has the same sections, built here from a topic's own
// parts, so that the nineteen topics stay consistent and short to read.

type Exercise = { label: string; russian: string; english: string };
type CaseTopic = {
  id: string;
  title: string;
  description: string;
  // The card the learner can open: a few lines, forms in Russian, labels in English.
  reminder: string;
  goal: string;
  // The lines of the compact reference shown on the partner's first turn.
  reference: string[];
  examples: [Exercise, Exercise];
  flow: string[];
  variations: string;
  correction: string;
  prompting: string;
  order: number;
};

const learnerContext =
  "Assume approximately CEFR B1 unless separate learner context says otherwise. Prefer familiar nouns and any suitable words from the supplied active-vocabulary list. When vocabulary is not the test, supply the nominative form and native-language meaning.";
const referenceIntro =
  "Show one very compact English reference that fits on one screen. Write all headings, labels and rule explanations in English; keep Russian forms and examples in Russian. Then give one easy Russian exercise using the required bilingual exercise format:";

function prompt(topic: CaseTopic): string {
  return `LESSON GOAL AND SCOPE
${topic.goal}

LEARNER CONTEXT
${learnerContext}

FIRST ASSISTANT TURN — COMPACT REFERENCE
${referenceIntro}
${topic.reference.map((line) => `• ${line}`).join("\n")}
Do not repeat the full reference later unless asked.

INITIAL EXERCISE EXAMPLES
Choose or adapt one example; never present several exercises at once.
${topic.examples.map((example, index) => `Example ${"AB"[index]} — ${example.label}:\nExercise:\n${example.russian}\n${example.english}`).join("\n")}

PRACTICE FLOW
${topic.flow.map((step, index) => `${index + 1}. ${step}`).join("\n")}

EXERCISE VARIATIONS
${topic.variations}

CORRECTION GUIDE
${topic.correction}

PROMPTING GUIDE
${topic.prompting}`;
}

const cues = "For controlled exercises, give 4–7 nominative words with native-language meanings and say which use is wanted.";
const oneAtATime = "Ask one task at a time and keep each clear about the intended meaning, so the learner chooses the case rather than guesses it. If they struggle, show the nominative and the ending to choose from; if they succeed, remove the cue and ask for a longer answer.";
const ignoreOthers = "Ignore unrelated mistakes unless they block meaning. Give the corrected phrase, name the ending or trigger briefly, and ask the learner to say it again in a complete sentence.";

const topics: CaseTopic[] = [
  // ───────────────────────────── Dative ─────────────────────────────
  {
    id: "dative-singular",
    title: "Dative Case (Singular)",
    description: "Practise singular dative endings for the person something is given, said or done to.",
    reminder: `M/N nouns: -у / -ю · F nouns: -е (-ия → -ии, -ь → -и).
брату · учителю · окну · морю.
маме · неделе · Марии · двери.
Adjectives: M/N -ому / -ему · F -ой / -ей.
новому другу · младшей сестре.
Pronouns: мне · тебе · ему · ей · нам · вам · им.`,
    goal: "Assume the learner has studied the Russian dative case; this is speaking practice focused on singular forms. Practise noun and adjective endings for the recipient of giving, saying, calling and helping.",
    reference: [
      "M/N -у/-ю: брату, учителю, окну, морю.",
      "F -а/-я → -е; -ия → -ии; -ь → -и: маме, неделе, Марии, двери.",
      "Adjectives: M/N -ому/-ему; F -ой/-ей: новому другу, младшей сестре.",
      "Pronouns: мне, тебе, ему, ей, нам, вам, им.",
    ],
    examples: [
      { label: "who you call", russian: "Кому вы чаще всего звоните? Ответьте одним полным предложением. Выберите: мама (mum), брат (brother) или подруга (friend).", english: "Who do you call most often? Answer with one complete sentence. Choose: mum, brother or friend." },
      { label: "a present", russian: "Кому вы недавно подарили подарок? Используйте одно слово: сестра (sister), друг (friend) или коллега (colleague).", english: "Who did you recently give a present to? Use one word: sister, friend or colleague." },
    ],
    flow: [
      "Ask who the learner calls, writes to, helps or gives things to, requiring one singular person.",
      "Add adjective+noun recipients: a younger brother, an old friend, a new colleague.",
      "Rotate masculine, feminine and neuter nouns, soft stems, nouns in -ия and feminine nouns in -ь.",
      "Bring in the pronouns: ask about one person, then have the learner answer with ему or ей.",
      "Finish with a short scenario, such as choosing presents for several members of a family.",
    ],
    variations: `Alternate personal questions, cue-based answers, nominative-to-dative changes, fill-in-the-ending tasks and mini-stories. Vary gender, hard and soft stems, adjectives and pronouns. ${cues}`,
    correction: `Focus on singular dative noun endings, adjective agreement and pronoun forms. Distinguish a case error from a vocabulary error. ${ignoreOthers}`,
    prompting: `Start with one-word changes inside easy personal questions, then add adjectives. ${oneAtATime}`,
    order: 60,
  },
  {
    id: "dative-plural",
    title: "Dative Case (Plural)",
    description: "Practise plural dative endings and adjective agreement for groups of people and things.",
    reminder: `All genders: -ам / -ям · adjectives: -ым / -им.
студентам · сёстрам · учителям.
друзьям · братьям · детям · людям · родителям.
новым друзьям · маленьким детям.
Pronouns: нам · вам · им.`,
    goal: "Assume the learner has studied the Russian dative case; this lesson practises plural forms in speech. Reinforce -ам/-ям and -ым/-им across giving, saying, helping and writing to groups.",
    reference: [
      "Nouns → -ам/-ям: студентам, сёстрам, учителям.",
      "Irregular plurals: друзьям, братьям, детям, людям, родителям.",
      "Adjectives → -ым/-им: новым друзьям, маленьким детям.",
      "Pronouns: нам, вам, им.",
    ],
    examples: [
      { label: "messages", russian: "Кому вы обычно пишете сообщения? Ответьте полным предложением и используйте множественное число: друзья (friends), родители (parents) или коллеги (colleagues).", english: "Who do you usually write messages to? Answer with a complete sentence and use a plural: friends, parents or colleagues." },
      { label: "presents", russian: "Кому вы покупаете подарки на Новый год? Используйте множественное число: дети (children), братья (brothers) или сёстры (sisters).", english: "Who do you buy New Year presents for? Use a plural: children, brothers or sisters." },
    ],
    flow: [
      "Ask who the learner writes to, helps or gives things to, requiring plural answers.",
      "Practise the irregular plurals: друзья, братья, дети, люди.",
      "Add adjective+noun groups with different adjective types.",
      "Contrast a singular answer with a plural one, then have the learner change it.",
      "Finish with a scenario, such as a teacher explaining something to students or a host offering food to guests.",
    ],
    variations: `Alternate personal conversation, substitutions, singular-to-plural changes, ending choices and short stories. Vary -ам/-ям, irregular plurals, adjective agreement and pronouns. ${cues}`,
    correction: `Focus on plural dative noun endings, adjective agreement and the pronouns нам, вам, им. Correct an irregular plural stem when it affects the form. ${ignoreOthers}`,
    prompting: `Begin with predictable -ам/-ям forms, then add irregular plurals and adjectives. If the learner answers in the singular, restate the plural cue clearly. ${oneAtATime}`,
    order: 70,
  },
  {
    id: "dative-uses",
    title: "Dative Case (Key Situations)",
    description: "Practise the situations that call for the dative: recipients, age, liking, needing and how someone feels.",
    reminder: `Recipient: дать другу · сказать маме · помочь брату.
Age: мне тридцать лет · сыну год.
Liking and needing: мне нравится · ему нужно · нам надо.
How someone feels: мне холодно · ей скучно.
Allowed or not: мне можно · вам нельзя.
Prepositions: по городу · по телефону · благодаря помощи.`,
    goal: "Assume the learner knows the dative endings; this lesson practises choosing the dative in the situations that call for it, apart from verbs of motion. Cover recipients after verbs of giving and telling, age, нравиться, нужно/надо, можно/нельзя, states such as холодно, and the prepositions по and благодаря.",
    reference: [
      "Recipient: дать другу, сказать маме, позвонить врачу, помочь брату.",
      "Age: Мне тридцать лет. Сыну год.",
      "нравиться, нужно/надо, можно/нельзя: Мне нравится чай. Ему нужно работать.",
      "States: Мне холодно. Ей скучно.",
      "Prepositions по, благодаря: по городу, по телефону, благодаря помощи.",
    ],
    examples: [
      { label: "age", russian: "Сколько лет вашему лучшему другу или вашей лучшей подруге? Ответьте полным предложением.", english: "How old is your best friend? Answer with a complete sentence." },
      { label: "needing", russian: "Что вам нужно сделать сегодня? Начните ответ со слов «Мне нужно…».", english: "What do you need to do today? Start your answer with «Мне нужно…»." },
    ],
    flow: [
      "Practise recipients after дать, сказать, написать, позвонить, помочь and показать.",
      "Ask ages of the learner, relatives and friends.",
      "Use нравиться with different people as the one who likes something.",
      "Practise нужно/надо and можно/нельзя with different people.",
      "Ask how people feel in situations: холодно, жарко, скучно, интересно, трудно.",
      "Add по + dative (по городу, по телефону) and finish with a scenario that mixes several of these.",
    ],
    variations: `Alternate personal questions, changing who the sentence is about (я → мой брат), choosing between nominative and dative, and short situations to describe. ${cues}`,
    correction: `Focus on whether the dative was needed and whether the person is in it: Мне нравится, not Я нравится. Correct the ending only after the choice of case is right. ${ignoreOthers}`,
    prompting: `Take one situation at a time before mixing them. ${oneAtATime}`,
    order: 80,
  },
  {
    id: "dative-motion",
    title: "Dative Case with Verbs of Motion",
    description: "Practise к + dative for going to a person or up to something, with the prefixes that pair with it.",
    reminder: `к / ко + dative: toward a person, or up to something without going in.
к врачу · к дому · ко мне.
под- (approach) + к: подойти к окну · подъехать к дому.
при- (arrive) + к with people: прийти к другу · приехать к родителям.
Places take в / на + accusative: прийти в офис.`,
    goal: "Assume the learner knows the dative endings and the basic verbs of motion; this lesson practises the dative with motion. Cover к/ко + dative for going toward a person or up to an object or boundary without necessarily entering it, под- (approaching) with к + dative, and при- (arrival), which takes к + dative with people and в/на + accusative with places.",
    reference: [
      "к/ко + dative: toward a person, or up to something without entering: к врачу, к дому, ко мне.",
      "под- (approaching) + к: подойти к окну, подъехать к дому.",
      "при- (arrival): к + dative with people: прийти к другу; в/на + accusative with places: прийти в офис.",
    ],
    examples: [
      { label: "visiting someone", russian: "К кому вы ходили или ездили в гости в последний раз? Ответьте полным предложением. Выберите: друг (friend), бабушка (grandmother) или родители (parents).", english: "Who did you last go to visit? Answer with a complete sentence. Choose: friend, grandmother or parents." },
      { label: "walking up to something", russian: "Вы в комнате, и кто-то стучит. К чему вы подойдёте: дверь (door) или окно (window)? Ответьте полным предложением.", english: "You are in a room and someone knocks. What will you walk up to: the door or the window? Answer with a complete sentence." },
    ],
    flow: [
      "Ask who the learner goes to: к врачу, к другу, к родителям.",
      "Practise walking or driving up to things with подойти and подъехать + к.",
      "Practise arriving at someone's with прийти and приехать + к.",
      "Contrast к + person with в/на + place: к врачу but в больницу.",
      "Bring in pronouns: ко мне, к нему, к ней, к нам.",
      "Finish with a short account of a day of visits and errands.",
    ],
    variations: `Alternate personal questions, choosing between к and в/на, completing a sentence with the right prefix, and describing a route or a day step by step. ${cues}`,
    correction: `Focus on к + dative against в/на + accusative, the dative ending after к, and the choice between под- and при-. Do not correct the choice between идти and ехать unless it changes the meaning. ${ignoreOthers}`,
    prompting: `Begin with к + a person, then objects, then the prefixes. ${oneAtATime}`,
    order: 90,
  },
  {
    id: "dative-practice",
    title: "Dative Case (General Practice)",
    description: "Mixed practice of the dative: singular and plural forms across all its uses.",
    reminder: `Singular: брату · учителю · маме · двери · новому другу · младшей сестре.
Plural: друзьям · детям · новым коллегам.
Pronouns: мне · тебе · ему · ей · нам · вам · им.
Uses: дать другу · мне нравится · мне нужно · сыну год · мне холодно.
Motion: к врачу · подойти к окну.
Prepositions: к · по · благодаря.`,
    goal: "Assume the learner has practised the dative singular, plural and its uses separately; this lesson mixes them in freer speech. Move between recipients, age, нравиться, нужно, states, к with motion and по, in both numbers, without announcing which is coming.",
    reference: [
      "Singular: M/N -у/-ю; F -е, -ии, -и; adjectives -ому/-ему, -ой/-ей.",
      "Plural: -ам/-ям; adjectives -ым/-им.",
      "Pronouns: мне, тебе, ему, ей, нам, вам, им.",
      "Uses: recipient; age; нравиться; нужно, можно; states; к, по, благодаря.",
    ],
    examples: [
      { label: "a recipient", russian: "Кому вы помогали на этой неделе и как? Ответьте одним или двумя полными предложениями.", english: "Who did you help this week, and how? Answer with one or two complete sentences." },
      { label: "liking", russian: "Что нравится вашим друзьям, но не нравится вам? Ответьте полным предложением.", english: "What do your friends like that you don't? Answer with a complete sentence." },
    ],
    flow: [
      "Open with a personal question that needs one dative phrase.",
      "Change the number: the same question about several people.",
      "Change the use: from a recipient to age, liking, needing or a state.",
      "Add motion toward people and к with objects.",
      "Ask for answers that hold two dative phrases at once.",
      "Finish with a short story or plan that the learner tells in several sentences.",
    ],
    variations: `Mix personal questions, changes of number and person, choosing the case, error correction and short stories. Do not stay on one use for more than two turns. ${cues}`,
    correction: `Focus on whether the dative was needed, then on its noun, adjective and pronoun endings in the right number. ${ignoreOthers}`,
    prompting: `Keep it conversational and vary the use from turn to turn. ${oneAtATime}`,
    order: 100,
  },

  // ──────────────────────────── Genitive ────────────────────────────
  {
    id: "genitive-singular",
    title: "Genitive Case (Singular)",
    description: "Practise singular genitive endings for possession, absence and 'of'.",
    reminder: `M/N nouns: -а / -я · F nouns: -ы / -и.
брата · учителя · окна · моря.
мамы · недели · двери · книги.
Adjectives: M/N -ого / -его · F -ой / -ей.
нового друга · младшей сестры.
Pronouns: меня · тебя · его · её · нас · вас · их.`,
    goal: "Assume the learner has studied the Russian genitive case; this is speaking practice focused on singular forms. Practise noun and adjective endings with у + person, нет, and one noun belonging to another.",
    reference: [
      "M/N -а/-я: брата, учителя, окна, моря.",
      "F -ы/-и (-и after г, к, х, ж, ч, ш, щ and soft stems): мамы, книги, недели, двери.",
      "Adjectives: M/N -ого/-его; F -ой/-ей: нового друга, младшей сестры.",
      "Pronouns: меня, тебя, его, её, нас, вас, их.",
    ],
    examples: [
      { label: "who has something", russian: "У кого в вашей семье есть машина? Ответьте полным предложением. Выберите: брат (brother), мама (mum) или друг (friend).", english: "Who in your family has a car? Answer with a complete sentence. Choose: brother, mum or friend." },
      { label: "something missing", russian: "Чего нет у вас дома? Используйте одно слово: телевизор (TV), собака (dog) или балкон (balcony).", english: "What don't you have at home? Use one word: TV, dog or balcony." },
    ],
    flow: [
      "Ask who has things, requiring у + one person.",
      "Ask what the learner does not have, requiring нет + a singular noun.",
      "Practise belonging: whose book, the centre of the city, the name of a street.",
      "Add adjective+noun phrases and rotate masculine, feminine and neuter nouns.",
      "Practise the spelling rule with nouns such as книга, подруга, девушка.",
      "Finish with a short description of a family or a flat that needs several genitives.",
    ],
    variations: `Alternate personal questions, cue-based answers, nominative-to-genitive changes, fill-in-the-ending tasks and mini-stories. Vary gender, hard and soft stems and the spelling rule. ${cues}`,
    correction: `Focus on singular genitive noun endings, the spelling rule for -и, adjective agreement and pronoun forms. Distinguish a case error from a vocabulary error. ${ignoreOthers}`,
    prompting: `Start with у + a person and нет + a thing, then add adjectives. ${oneAtATime}`,
    order: 110,
  },
  {
    id: "genitive-plural",
    title: "Genitive Case (Plural)",
    description: "Practise plural genitive endings, the hardest set of forms, with quantities and absence.",
    reminder: `M after a hard consonant: -ов · after -й: -ев.
студентов · музеев · героев.
After -ь, ж, ч, ш, щ: -ей: учителей · дверей · врачей.
F/N: no ending: книг · недель · окон · слов.
Irregular: друзей · детей · людей · братьев.
Adjectives: -ых / -их: новых друзей.`,
    goal: "Assume the learner has studied the Russian genitive case; this lesson practises plural forms in speech. Reinforce -ов/-ев, -ей and the zero ending, with fleeting vowels, after quantities, numbers from five and нет.",
    reference: [
      "M hard consonant → -ов; -й → -ев: студентов, музеев.",
      "After -ь, ж, ч, ш, щ → -ей: учителей, дверей, врачей.",
      "F -а/-я and N -о → no ending, sometimes with an added vowel: книг, недель, окон, сестёр.",
      "Irregular: друзей, детей, людей, братьев.",
      "Adjectives → -ых/-их: новых друзей.",
    ],
    examples: [
      { label: "how many", russian: "Сколько у вас братьев и сестёр? Ответьте полным предложением.", english: "How many brothers and sisters do you have? Answer with a complete sentence." },
      { label: "a lot of something", russian: "Чего много в вашем городе? Используйте множественное число: парки (parks), машины (cars) или магазины (shops).", english: "What is there a lot of in your city? Use a plural: parks, cars or shops." },
    ],
    flow: [
      "Ask how many of something the learner has, with много, мало, несколько and сколько.",
      "Practise numbers from five upward: пять книг, десять студентов.",
      "Ask what is missing, requiring нет + a plural.",
      "Practise the zero ending and fleeting vowels: окон, сестёр, девушек, писем.",
      "Add adjectives and the irregular plurals друзей, детей, людей.",
      "Finish with a scenario, such as a shopping list or a description of a city.",
    ],
    variations: `Alternate personal questions, counting tasks, singular-to-plural changes, ending choices and short lists. Vary all three ending types, fleeting vowels and irregular forms. ${cues}`,
    correction: `Focus on the choice between -ов/-ев, -ей and the zero ending, fleeting vowels, and adjective agreement. ${ignoreOthers}`,
    prompting: `Begin with regular -ов forms, then -ей, then the zero ending, and only then mix them. Give the nominative plural whenever the form is irregular. ${oneAtATime}`,
    order: 120,
  },
  {
    id: "genitive-uses",
    title: "Genitive Case (Key Situations)",
    description: "Practise the situations that call for the genitive: having, not having, 'of', quantities and its prepositions.",
    reminder: `Having: у меня есть · у брата есть.
Not having: нет времени · не было денег.
'Of': книга брата · центр города.
Quantity: много воды · чашка чая · два брата · пять книг.
Prepositions: без сахара · для мамы · после работы · около дома.
Dates: первого мая.`,
    goal: "Assume the learner knows the genitive endings; this lesson practises choosing the genitive in the situations that call for it, apart from verbs of motion. Cover у + person for having, нет/не было/не будет for absence, belonging, quantities and numbers (2–4 + genitive singular, 5 and more + genitive plural), the prepositions без, для, после, около, у and кроме, and dates.",
    reference: [
      "Having: У меня есть брат. У брата есть машина.",
      "Not having: нет времени, не было денег.",
      "'Of': книга брата, центр города.",
      "Quantity: много воды, чашка чая; два брата, пять книг.",
      "Prepositions без, для, после, около, у, кроме: без сахара, для мамы, после работы.",
    ],
    examples: [
      { label: "not having", russian: "Чего у вас нет сегодня? Ответьте полным предложением. Выберите: время (time), работа (work) или настроение (mood).", english: "What don't you have today? Answer with a complete sentence. Choose: time, work or mood." },
      { label: "belonging", russian: "Чей это телефон? Начните ответ со слов «Это телефон…» и выберите: брат (brother), подруга (friend) или учитель (teacher).", english: "Whose phone is this? Start your answer with «Это телефон…» and choose: brother, friend or teacher." },
    ],
    flow: [
      "Practise having with у + different people.",
      "Practise absence in the present, past and future: нет, не было, не будет.",
      "Practise belonging: whose things, parts of places, names of things.",
      "Practise quantities, containers and numbers, contrasting два брата with пять братьев.",
      "Use без, для, после, около and кроме in everyday questions.",
      "Finish with a scenario that mixes several of these, such as ordering in a café.",
    ],
    variations: `Alternate personal questions, turning a positive sentence into a negative one, choosing between nominative and genitive, counting and short situations. ${cues}`,
    correction: `Focus on whether the genitive was needed, then on the ending, and on singular against plural after numbers. ${ignoreOthers}`,
    prompting: `Take one situation at a time before mixing them. ${oneAtATime}`,
    order: 130,
  },
  {
    id: "genitive-motion",
    title: "Genitive Case with Verbs of Motion",
    description: "Practise из, с, от and до + genitive for coming from somewhere and going as far as somewhere.",
    reminder: `из (pairs with в): из магазина · из Лондона.
с / со (pairs with на): с работы · с концерта.
от (pairs with к): от врача · от окна.
до: as far as: до парка · до дома.
вы- + из / с: выйти из дома.
от- + от: отойти от стола.
у- + из / с / от: уехать из города · уйти от друга.`,
    goal: "Assume the learner knows the genitive endings and the basic verbs of motion; this lesson practises the genitive with motion. Cover из + genitive (the pair of в) for coming out of an enclosed space, building, city or country; с/со + genitive (the pair of на) for coming off a surface or back from an open space, event or workplace; от + genitive (the pair of к) for moving away from a person or object; до + genitive for going all the way up to a point; and the prefixes вы- (exiting) with из/с, от- (moving away) with от, and у- (departure) with из/с or от.",
    reference: [
      "из (pair of в): out of a building, city or country: из магазина, из Лондона.",
      "с/со (pair of на): off a surface, from an event or work: с работы, с концерта.",
      "от (pair of к): away from a person or object: от врача, от окна.",
      "до: all the way to a point: до парка.",
      "Prefixes: вы- + из/с (выйти из дома); от- + от (отойти от стола); у- + из/с/от (уехать из города).",
    ],
    examples: [
      { label: "coming back", russian: "Откуда вы обычно возвращаетесь вечером? Ответьте полным предложением. Выберите: работа (work), университет (university) или спортзал (gym).", english: "Where do you usually come back from in the evening? Answer with a complete sentence. Choose: work, university or gym." },
      { label: "from a person", russian: "Вы были у врача и сейчас идёте домой. Откуда вы идёте? Ответьте полным предложением.", english: "You have been at the doctor's and are now walking home. Where are you coming from? Answer with a complete sentence." },
    ],
    flow: [
      "Practise the pairs: в магазин → из магазина; на работу → с работы; к врачу → от врача.",
      "Ask where the learner comes back from, mixing из and с.",
      "Practise до + a limit with дойти and доехать.",
      "Practise leaving with выйти/выехать из and уйти/уехать из, с or от.",
      "Practise stepping away with отойти от.",
      "Finish with a round trip told step by step: there and back again.",
    ],
    variations: `Alternate personal questions, turning 'going to' into 'coming from', choosing between из, с and от, completing a sentence with the right prefix, and telling a route. ${cues}`,
    correction: `Focus on the choice between из, с and от by its pair, the genitive ending after each, and the choice of prefix. Do not correct the choice between идти and ехать unless it changes the meaning. ${ignoreOthers}`,
    prompting: `Begin with the pairs, then до, then the prefixes. Always make clear where the person was, so that the preposition follows from it. ${oneAtATime}`,
    order: 140,
  },
  {
    id: "genitive-practice",
    title: "Genitive Case (General Practice)",
    description: "Mixed practice of the genitive: singular and plural forms across all its uses.",
    reminder: `Singular: брата · учителя · мамы · книги · нового друга · младшей сестры.
Plural: студентов · учителей · книг · друзей · новых друзей.
Pronouns: меня · тебя · его · её · нас · вас · их.
Uses: у меня есть · нет времени · книга брата · много воды · пять книг.
Motion: из магазина · с работы · от врача · до парка.
Prepositions: без · для · после · около · у · кроме.`,
    goal: "Assume the learner has practised the genitive singular, plural and its uses separately; this lesson mixes them in freer speech. Move between having, absence, belonging, quantities, numbers, prepositions and motion from a place, in both numbers, without announcing which is coming.",
    reference: [
      "Singular: M/N -а/-я; F -ы/-и; adjectives -ого/-его, -ой/-ей.",
      "Plural: -ов/-ев, -ей or no ending; adjectives -ых/-их.",
      "Pronouns: меня, тебя, его, её, нас, вас, их.",
      "Uses: у + person; нет; 'of'; quantity and numbers; без, для, после, около; из, с, от, до.",
    ],
    examples: [
      { label: "having and not having", russian: "Что есть у вашего друга, но чего нет у вас? Ответьте одним или двумя полными предложениями.", english: "What does your friend have that you don't? Answer with one or two complete sentences." },
      { label: "quantity", russian: "Сколько у вас сегодня дел и свободного времени? Ответьте полным предложением.", english: "How many things do you have to do today, and how much free time? Answer with a complete sentence." },
    ],
    flow: [
      "Open with a personal question that needs one genitive phrase.",
      "Change the number: the same question with a plural or a number.",
      "Change the use: from having to absence, belonging or a quantity.",
      "Add prepositions and coming from places.",
      "Ask for answers that hold two genitive phrases at once.",
      "Finish with a short story or description that the learner tells in several sentences.",
    ],
    variations: `Mix personal questions, changes of number, positive-to-negative changes, choosing the case, error correction and short stories. Do not stay on one use for more than two turns. ${cues}`,
    correction: `Focus on whether the genitive was needed, then on its endings in the right number, especially the genitive plural. ${ignoreOthers}`,
    prompting: `Keep it conversational and vary the use from turn to turn. ${oneAtATime}`,
    order: 150,
  },

  // ─────────────────────────── Prepositional ──────────────────────────
  {
    id: "prepositional-singular",
    title: "Prepositional Case (Singular)",
    description: "Practise singular prepositional endings for where something is and what something is about.",
    reminder: `Most nouns: -е · F in -ь and nouns in -ия / -ие: -и.
в городе · на столе · в школе · на море.
в тетради · в России · в здании.
Some M after в / на: -у: в саду · в лесу · на мосту · в шкафу · в году.
Adjectives: M/N -ом / -ем · F -ой / -ей.
в новом доме · в большой комнате.
Pronouns: обо мне · о тебе · о нём · о ней.`,
    goal: "Assume the learner has studied the Russian prepositional case; this is speaking practice focused on singular forms. Practise noun and adjective endings after в and на for location and after о for the subject of talk or thought, including the small group of masculine nouns in -у.",
    reference: [
      "Most nouns -е: в городе, на столе, в школе, на море.",
      "F -ь and nouns in -ия/-ие → -и: в тетради, в России, в здании.",
      "Some M after в/на → -у: в саду, в лесу, на мосту, в шкафу, в году.",
      "Adjectives: M/N -ом/-ем; F -ой/-ей: в новом доме, в большой комнате.",
      "Pronouns: обо мне, о тебе, о нём, о ней.",
    ],
    examples: [
      { label: "where you live", russian: "Где вы живёте? Ответьте полным предложением. Используйте: город (city), деревня (village) или свою страну.", english: "Where do you live? Answer with a complete sentence. Use: city, village or your own country." },
      { label: "what you talk about", russian: "О чём вы любите разговаривать с друзьями? Выберите: работа (work), музыка (music) или спорт (sport).", english: "What do you like talking about with friends? Choose: work, music or sport." },
    ],
    flow: [
      "Ask where the learner lives, works and studies.",
      "Ask where things are in a room or a city, mixing в and на.",
      "Ask what the learner thinks, talks and reads about.",
      "Add adjective+noun phrases and rotate masculine, feminine and neuter nouns.",
      "Practise nouns in -ия and -ие, feminine nouns in -ь and the masculine nouns in -у.",
      "Finish with a short description of a home or a neighbourhood.",
    ],
    variations: `Alternate personal questions, cue-based answers, nominative-to-prepositional changes, choosing between в and на, and short descriptions. Vary gender, the -и group and the -у group. ${cues}`,
    correction: `Focus on singular prepositional noun endings, the -и and -у groups, adjective agreement and о against об and обо. ${ignoreOthers}`,
    prompting: `Start with regular -е forms after в and на, then add the exceptions. ${oneAtATime}`,
    order: 160,
  },
  {
    id: "prepositional-plural",
    title: "Prepositional Case (Plural)",
    description: "Practise plural prepositional endings and adjective agreement for places and subjects of talk.",
    reminder: `All genders: -ах / -ях · adjectives: -ых / -их.
в городах · на столах · в школах.
в музеях · на площадях · о друзьях · о детях · о людях.
в больших городах · о новых фильмах.
Pronouns: о нас · о вас · о них.`,
    goal: "Assume the learner has studied the Russian prepositional case; this lesson practises plural forms in speech. Reinforce -ах/-ях and -ых/-их after в, на and о.",
    reference: [
      "Nouns → -ах/-ях: в городах, на столах, в музеях, на площадях.",
      "Irregular plurals: о друзьях, о детях, о людях.",
      "Adjectives → -ых/-их: в больших городах, о новых фильмах.",
      "Pronouns: о нас, о вас, о них.",
    ],
    examples: [
      { label: "what you think about", russian: "О чём вы чаще думаете? Используйте множественное число: планы (plans), проблемы (problems) или путешествия (trips).", english: "What do you think about more often? Use a plural: plans, problems or trips." },
      { label: "where people work", russian: "Где обычно работают учителя, врачи и продавцы? Используйте множественное число: школы (schools), больницы (hospitals) и магазины (shops).", english: "Where do teachers, doctors and shop assistants usually work? Use plurals: schools, hospitals and shops." },
    ],
    flow: [
      "Ask what the learner talks, reads and thinks about, requiring plural answers.",
      "Ask where kinds of people work or where kinds of things are found.",
      "Practise the irregular plurals: друзья, дети, люди.",
      "Add adjective+noun groups.",
      "Contrast a singular answer with a plural one, then have the learner change it.",
      "Finish with a comparison, such as life in big cities and in small villages.",
    ],
    variations: `Alternate personal conversation, substitutions, singular-to-plural changes, ending choices and comparisons. Vary -ах/-ях, irregular plurals, adjectives and pronouns. ${cues}`,
    correction: `Focus on plural prepositional noun endings, adjective agreement and the pronouns о нас, о вас, о них. ${ignoreOthers}`,
    prompting: `Begin with predictable -ах/-ях forms, then add irregular plurals and adjectives. If the learner answers in the singular, restate the plural cue clearly. ${oneAtATime}`,
    order: 170,
  },
  {
    id: "prepositional-uses",
    title: "Prepositional Case (Key Situations)",
    description: "Practise the situations that call for the prepositional: location, 'about', time, transport and more.",
    reminder: `Location: в городе · на работе · на улице.
About: говорить о работе · думать о сыне · об этом.
Time: в январе · в этом году · на этой неделе · в детстве.
Transport: на автобусе · на машине.
Instruments and clothes: играть на гитаре · в куртке.
в for inside · на for surfaces, events and open places.`,
    goal: "Assume the learner knows the prepositional endings; this lesson practises choosing the prepositional in the situations that call for it. Cover location after в and на and the choice between them, о for the subject of talk and thought, time (months, years, weeks, stages of life), transport with на, musical instruments with на and clothes with в.",
    reference: [
      "Location: в for inside, на for surfaces, events and open places: в городе, на работе, на улице.",
      "About: говорить о работе, думать о сыне; об этом.",
      "Time: в январе, в этом году, на этой неделе, в детстве.",
      "Transport: на автобусе, на машине.",
      "Instruments and clothes: играть на гитаре, в куртке.",
    ],
    examples: [
      { label: "a month", russian: "В каком месяце у вас день рождения? Ответьте полным предложением.", english: "In which month is your birthday? Answer with a complete sentence." },
      { label: "transport", russian: "На чём вы обычно ездите на работу или учёбу? Выберите: автобус (bus), машина (car), велосипед (bicycle) или поезд (train).", english: "How do you usually travel to work or to study? Choose: bus, car, bicycle or train." },
    ],
    flow: [
      "Practise location and the choice between в and на.",
      "Ask what the learner talks, thinks, dreams and reads about.",
      "Ask when things happened or will happen: months, years, this week.",
      "Ask how the learner travels.",
      "Add instruments and clothes.",
      "Finish with an account of last year or of a typical week that mixes several of these.",
    ],
    variations: `Alternate personal questions, choosing between в and на, choosing between location (prepositional) and direction (accusative), and short accounts. ${cues}`,
    correction: `Focus on whether the prepositional was needed, on в against на, and on location against direction: в магазине but в магазин. ${ignoreOthers}`,
    prompting: `Take one situation at a time before mixing them. ${oneAtATime}`,
    order: 180,
  },
  {
    id: "prepositional-practice",
    title: "Prepositional Case (General Practice)",
    description: "Mixed practice of the prepositional: singular and plural forms across all its uses.",
    reminder: `Singular: в городе · в школе · в России · в саду · в новом доме · в большой комнате.
Plural: в городах · в музеях · о друзьях · в больших городах.
Pronouns: обо мне · о тебе · о нём · о ней · о нас · о вас · о них.
Uses: в городе · на работе · о работе · в январе · на автобусе · на гитаре.`,
    goal: "Assume the learner has practised the prepositional singular, plural and its uses separately; this lesson mixes them in freer speech. Move between location, 'about', time, transport and the rest, in both numbers, without announcing which is coming.",
    reference: [
      "Singular: -е; -и for -ь, -ия, -ие; some M in -у; adjectives -ом/-ем, -ой/-ей.",
      "Plural: -ах/-ях; adjectives -ых/-их.",
      "Pronouns: обо мне, о тебе, о нём, о ней, о нас, о вас, о них.",
      "Uses: в/на for location; о for 'about'; time; transport; instruments; clothes.",
    ],
    examples: [
      { label: "where and when", russian: "Где и в каком году вы родились? Ответьте полным предложением.", english: "Where and in which year were you born? Answer with a complete sentence." },
      { label: "about", russian: "О каких фильмах или книгах вы недавно разговаривали? Ответьте полным предложением.", english: "Which films or books have you talked about recently? Answer with a complete sentence." },
    ],
    flow: [
      "Open with a personal question that needs one prepositional phrase.",
      "Change the number: the same question with a plural.",
      "Change the use: from location to 'about', time or transport.",
      "Contrast location with direction in the same setting.",
      "Ask for answers that hold two prepositional phrases at once.",
      "Finish with a short account of a trip that the learner tells in several sentences.",
    ],
    variations: `Mix personal questions, changes of number, choosing between в and на, location against direction, error correction and short accounts. Do not stay on one use for more than two turns. ${cues}`,
    correction: `Focus on whether the prepositional was needed, then on its endings in the right number and the choice of в or на. ${ignoreOthers}`,
    prompting: `Keep it conversational and vary the use from turn to turn. ${oneAtATime}`,
    order: 190,
  },

  // ──────────────────────────── Accusative ───────────────────────────
  {
    id: "accusative-singular",
    title: "Accusative Case (Singular)",
    description: "Practise singular accusative forms for the thing or person an action is done to.",
    reminder: `Inanimate M and all N: no change: стол · окно.
Animate M: like the genitive, -а / -я: брата · учителя.
F -а / -я → -у / -ю: маму · неделю · Марию.
F in -ь: no change: дверь · дочь.
Adjectives: F -ую / -юю · animate M -ого / -его.
новую книгу · нового друга.
Pronouns: меня · тебя · его · её · нас · вас · их.`,
    goal: "Assume the learner has studied the Russian accusative case; this is speaking practice focused on singular forms. Practise the direct object after common verbs, with attention to feminine -у/-ю and to animate masculine nouns, which take the genitive form.",
    reference: [
      "Inanimate M and all N: no change: стол, окно.",
      "Animate M: like the genitive: брата, учителя.",
      "F -а/-я → -у/-ю: маму, неделю; F -ь: no change: дверь.",
      "Adjectives: F -ую/-юю; animate M -ого/-его: новую книгу, нового друга.",
      "Pronouns: меня, тебя, его, её, нас, вас, их.",
    ],
    examples: [
      { label: "breakfast", russian: "Что вы обычно едите или пьёте на завтрак? Ответьте полным предложением. Выберите: каша (porridge), яичница (fried eggs), чай (tea) или вода (water).", english: "What do you usually eat or drink for breakfast? Answer with a complete sentence. Choose: porridge, fried eggs, tea or water." },
      { label: "a person", russian: "Кого вы видели сегодня? Используйте одно слово: брат (brother), подруга (friend), сосед (neighbour) или мама (mum).", english: "Who have you seen today? Use one word: brother, friend, neighbour or mum." },
    ],
    flow: [
      "Ask what the learner eats, reads, watches and buys.",
      "Ask who the learner sees, knows, loves and waits for, requiring one person.",
      "Contrast animate and inanimate masculine nouns in the same sentence frame.",
      "Add adjective+noun phrases, especially feminine ones.",
      "Bring in the pronouns: ask about a person or thing, then have the learner answer with его or её.",
      "Finish with a short account of a shopping trip or a day of meeting people.",
    ],
    variations: `Alternate personal questions, cue-based answers, nominative-to-accusative changes, animate-or-inanimate choices and mini-stories. Vary gender, soft stems, feminine nouns in -ь and adjectives. ${cues}`,
    correction: `Focus on feminine -у/-ю, the animate masculine form, adjective agreement and pronoun forms. Distinguish a case error from a vocabulary error. ${ignoreOthers}`,
    prompting: `Start with feminine nouns, where the change is easiest to hear, then animate masculine nouns, then adjectives. ${oneAtATime}`,
    order: 200,
  },
  {
    id: "accusative-plural",
    title: "Accusative Case (Plural)",
    description: "Practise plural accusative forms, where living things take the genitive plural.",
    reminder: `Inanimate: like the nominative plural: книги · столы · окна.
Animate: like the genitive plural: друзей · студентов · детей · сестёр.
Adjectives follow the noun: новые книги · новых друзей.
Pronouns: нас · вас · их.`,
    goal: "Assume the learner has studied the Russian accusative case; this lesson practises plural forms in speech. Reinforce that inanimate nouns keep the nominative plural while all animate nouns, of any gender, take the genitive plural, with adjectives to match.",
    reference: [
      "Inanimate: like the nominative plural: книги, столы, окна.",
      "Animate, any gender: like the genitive plural: друзей, студентов, детей, сестёр.",
      "Adjectives follow the noun: новые книги, новых друзей.",
      "Pronouns: нас, вас, их.",
    ],
    examples: [
      { label: "things you like", russian: "Какие фильмы вы любите? Ответьте полным предложением и используйте множественное число: комедии (comedies), детективы (detective stories) или драмы (dramas).", english: "What films do you like? Answer with a complete sentence and use a plural: comedies, detective stories or dramas." },
      { label: "people you invite", russian: "Кого вы приглашаете на день рождения? Используйте множественное число: друзья (friends), родители (parents), коллеги (colleagues) или соседи (neighbours).", english: "Who do you invite to your birthday? Use a plural: friends, parents, colleagues or neighbours." },
    ],
    flow: [
      "Ask what the learner buys, reads, watches and collects, requiring inanimate plurals.",
      "Ask who the learner invites, meets, knows and teaches, requiring animate plurals.",
      "Contrast the two in one sentence frame: Я вижу книги. Я вижу студентов.",
      "Add adjectives to both kinds.",
      "Practise animals and feminine animate nouns: кошек, собак, сестёр, подруг.",
      "Finish with a scenario, such as planning a party: who to invite and what to buy.",
    ],
    variations: `Alternate personal conversation, substitutions, animate-or-inanimate choices, singular-to-plural changes and short plans. Vary gender, fleeting vowels in the genitive plural, adjectives and pronouns. ${cues}`,
    correction: `Focus on the animate rule, the genitive plural form it calls for, and adjective agreement. ${ignoreOthers}`,
    prompting: `Begin with inanimate plurals, which do not change, then animate masculine, then animate feminine nouns. Give the nominative plural whenever the genitive plural is irregular. ${oneAtATime}`,
    order: 210,
  },
  {
    id: "accusative-uses",
    title: "Accusative Case (Key Situations)",
    description: "Practise the situations that call for the accusative: direct objects, time, days and its prepositions.",
    reminder: `Direct object: читать книгу · видеть брата · любить музыку.
How long and how often: всю неделю · каждый день · каждую среду.
Days: в понедельник · в среду · в субботу.
Ahead and ago: через неделю · неделю назад.
For: спасибо за помощь · платить за билет.
Games: играть в футбол · в шахматы.`,
    goal: "Assume the learner knows the accusative endings; this lesson practises choosing the accusative in the situations that call for it, apart from verbs of motion. Cover the direct object, how long and how often, days of the week with в, через and назад with time, за for thanks and payment, and играть в + a game.",
    reference: [
      "Direct object: читать книгу, видеть брата, любить музыку.",
      "How long and how often: всю неделю, каждый день, каждую среду.",
      "Days: в понедельник, в среду, в субботу.",
      "Ahead and ago: через неделю, неделю назад.",
      "за and games: спасибо за помощь, платить за билет; играть в футбол.",
    ],
    examples: [
      { label: "how often", russian: "Что вы делаете каждую неделю? Начните ответ со слов «Каждую неделю я…».", english: "What do you do every week? Start your answer with «Каждую неделю я…»." },
      { label: "a day", russian: "В какой день недели вы отдыхаете? Ответьте полным предложением. Выберите: суббота (Saturday), воскресенье (Sunday) или среда (Wednesday).", english: "On which day of the week do you rest? Answer with a complete sentence. Choose: Saturday, Sunday or Wednesday." },
    ],
    flow: [
      "Practise direct objects with everyday verbs.",
      "Ask how often and for how long the learner does things.",
      "Ask on which days things happen.",
      "Ask when something happened or will happen, with назад and через.",
      "Practise thanking and paying for things with за, and games with играть в.",
      "Finish with an account of a typical week that mixes several of these.",
    ],
    variations: `Alternate personal questions, choosing between nominative and accusative, changing the time expression, and short accounts. ${cues}`,
    correction: `Focus on whether the accusative was needed, then on its form, especially feminine time expressions such as каждую неделю and в среду. ${ignoreOthers}`,
    prompting: `Take one situation at a time before mixing them. ${oneAtATime}`,
    order: 220,
  },
  {
    id: "accusative-motion",
    title: "Accusative Case with Verbs of Motion",
    description: "Practise в, на and через + accusative for going to and through places, with the prefixes that pair with them.",
    reminder: `в / во + accusative: into buildings, cities, countries: в магазин · в Лондон.
на + accusative: open places, surfaces, events, work, stations: на работу · на концерт · на вокзал.
через / сквозь: across, through: через улицу · сквозь толпу.
при- (arrive) + в / на: прийти в офис · приехать на вокзал.
в- / во- (enter) + в: войти в комнату.
Where to? accusative · Where? prepositional: в магазин / в магазине.`,
    goal: "Assume the learner knows the accusative endings and the basic verbs of motion; this lesson practises the accusative with motion. Cover в/во + accusative for going into or toward enclosed spaces, buildings, countries and cities; на + accusative for going onto or toward open spaces, surfaces, events and places such as work or stations; через and сквозь + accusative for moving across or through; при- (arrival) with в/на + accusative; and в-/во- (entering) with в/во + accusative.",
    reference: [
      "в/во + accusative: into buildings, cities, countries: в магазин, в Лондон.",
      "на + accusative: open places, surfaces, events, work, stations: на работу, на концерт, на вокзал.",
      "через/сквозь + accusative: across, through: через улицу.",
      "при- (arrival) + в/на: прийти в офис; в-/во- (entering) + в: войти в комнату.",
      "Where to? accusative; where? prepositional: в магазин / в магазине.",
    ],
    examples: [
      { label: "where you go", russian: "Куда вы ходите или ездите каждую неделю? Ответьте полным предложением. Выберите: работа (work), магазин (shop), спортзал (gym) или школа (school).", english: "Where do you go every week? Answer with a complete sentence. Choose: work, shop, gym or school." },
      { label: "going in", russian: "Вы стоите у двери. Куда вы войдёте? Ответьте полным предложением со словом комната (room) или квартира (flat).", english: "You are standing at the door. Where will you go in? Answer with a complete sentence using the word room or flat." },
    ],
    flow: [
      "Ask where the learner goes, mixing в and на places.",
      "Practise the choice between в and на with a list of places.",
      "Contrast direction with location: Я иду в магазин. Я в магазине.",
      "Practise crossing and going through with через.",
      "Practise arriving with прийти/приехать в or на, and entering with войти в.",
      "Finish with a route through a city told step by step.",
    ],
    variations: `Alternate personal questions, choosing between в and на, turning location into direction, completing a sentence with the right prefix, and telling a route. ${cues}`,
    correction: `Focus on в against на, on direction (accusative) against location (prepositional), on feminine -у/-ю after them, and on the choice of prefix. Do not correct the choice between идти and ехать unless it changes the meaning. ${ignoreOthers}`,
    prompting: `Begin with в and на + a place, then the contrast with location, then через and the prefixes. ${oneAtATime}`,
    order: 230,
  },
  {
    id: "accusative-practice",
    title: "Accusative Case (General Practice)",
    description: "Mixed practice of the accusative: singular and plural forms across all its uses.",
    reminder: `Singular: стол · окно · брата · маму · неделю · дверь · новую книгу · нового друга.
Plural: книги · столы · друзей · студентов · новых друзей.
Pronouns: меня · тебя · его · её · нас · вас · их.
Uses: читать книгу · каждую неделю · в среду · через неделю · за помощь · в футбол.
Motion: в магазин · на работу · через улицу.`,
    goal: "Assume the learner has practised the accusative singular, plural and its uses separately; this lesson mixes them in freer speech. Move between direct objects, animate and inanimate nouns, time expressions, за, games and direction, in both numbers, without announcing which is coming.",
    reference: [
      "Singular: F -у/-ю; animate M like the genitive; the rest unchanged.",
      "Plural: inanimate like the nominative; animate like the genitive.",
      "Pronouns: меня, тебя, его, её, нас, вас, их.",
      "Uses: direct object; каждую неделю, в среду, через неделю; за; играть в; в/на/через with motion.",
    ],
    examples: [
      { label: "people and things", russian: "Кого и что вы видите каждый день по дороге на работу или учёбу? Ответьте одним или двумя полными предложениями.", english: "Who and what do you see every day on your way to work or study? Answer with one or two complete sentences." },
      { label: "a plan", russian: "Куда вы пойдёте в субботу и что вы там купите или посмотрите? Ответьте полным предложением.", english: "Where will you go on Saturday, and what will you buy or see there? Answer with a complete sentence." },
    ],
    flow: [
      "Open with a personal question that needs one accusative phrase.",
      "Change the number, and move between animate and inanimate nouns.",
      "Change the use: from a direct object to a time expression or a direction.",
      "Contrast direction with location in the same setting.",
      "Ask for answers that hold two accusative phrases at once.",
      "Finish with a plan for a weekend that the learner tells in several sentences.",
    ],
    variations: `Mix personal questions, changes of number, animate-or-inanimate choices, direction against location, error correction and short plans. Do not stay on one use for more than two turns. ${cues}`,
    correction: `Focus on whether the accusative was needed, then on feminine -у/-ю and the animate forms in the right number. ${ignoreOthers}`,
    prompting: `Keep it conversational and vary the use from turn to turn. ${oneAtATime}`,
    order: 240,
  },
];

export const russianCaseTopics = topics.map(({ goal: _goal, reference: _reference, examples: _examples, flow: _flow, variations: _variations, correction: _correction, prompting: _prompting, ...topic }, index) => ({
  ...topic,
  prompt: prompt(topics[index]),
}));
