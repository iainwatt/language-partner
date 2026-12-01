// The Russian case topics: for each case its singular forms, its plural forms,
// the situations that call for it, the verbs of motion that go with it (where
// there are any) and mixed practice. They assume the learner has met the
// material and needs many quick repetitions of it, so each is a drill: it
// names the exact thing being practised and the kinds of item to drill it
// with, easiest first. All explanation is in English; only the forms and
// examples are Russian.
//
// Every topic has the same parts, and its lesson data is built from them here,
// so that the nineteen stay consistent and short to read.

type Drill = { name: string; how: string; item: string; answer: string };
type CaseTopic = {
  id: string;
  title: string;
  description: string;
  // The card the learner can open: a few lines, forms in Russian, labels in English.
  reminder: string;
  // The exact thing the session drills, in a sentence.
  point: string;
  // The lines of the compact reference shown on the first turn.
  reference: string[];
  // The kinds of item, easiest first, each with one example and its answer.
  drills: Drill[];
  // The only kind of mistake to correct in this session.
  mistake: string;
  order: number;
  // For a lesson that is not on a case: the forms it opens with in place of a
  // case's endings, under their own heading, and the heading of what follows.
  forms?: { heading: string; lines: string[] };
  usesHeading?: string;
  // What the learner is asked to do with each item, in a line. A lesson on a
  // case is asked to put the words into that case.
  instruction?: string;
  // What the items should vary between them, for their writer. A lesson on a
  // case mixes genders, number and adjectives.
  mix?: string;
  // What a written item looks like. A lesson on a case has its case's examples.
  examples?: string[];
};

// The endings of each case, a line each for masculine and neuter, feminine,
// plural and the pronouns: the noun's ending, then the adjective's. A session
// on the endings themselves has them as its reference already; the others
// (uses, motion, mixed practice) open with these.
const endings: Record<string, string[]> = {
  instrumental: ["m/n: -ом/-ем, -ым/-им", "f: -ой/-ей, -ой/-ей", "pl: -ами/-ями, -ыми/-ими", "pron: (с/со) мной, тобой, ним/ней, нами, вами, ними"],
  dative: ["m/n: -у/-ю, -ому/-ему", "f: -е, -ой/-ей", "pl: -ам/-ям, -ым/-им", "pron: мне, тебе, ему/ей, нам, вам, им"],
  genitive: ["m/n: -а/-я, -ого/-его", "f: -ы/-и, -ой/-ей", "pl: -ов/-ев, -ей or none, -ых/-их", "pron: меня, тебя, его/её, нас, вас, их"],
  prepositional: ["m/n: -е, -ом/-ем", "f: -е (-ия → -ии), -ой/-ей", "pl: -ах/-ях, -ых/-их", "pron: (обо) мне, тебе, нём/ней, нас, вас, них"],
  accusative: ["m/n: -а/-я, -ого/-его (animate only)", "f: -у/-ю, -ую/-юю", "pl: -ов/-ев, -ей, -ых/-их (animate only)", "pron: меня, тебя, его/её, нас, вас, их"],
};
export function endingsFor(id: string): string[] | undefined {
  return endings[id.split("-")[0]];
}

// The opening of a session, laid out as the learner sees it: the endings, a
// line of space, then the uses or points of the session, a line each.
function reminder(topic: CaseTopic): string {
  // Every lesson opens the same way: the forms of the grammar point, a line of
  // space, then where it is used, with examples.
  if (topic.forms) return [topic.forms.heading, ...topic.forms.lines, "", topic.usesHeading ?? "Use Cases", ...topic.reference].join("\n");
  const forms = endingsFor(topic.id);
  if (!forms) return ["Case Endings", ...topic.reference].join("\n");
  // Every session of a case opens with the same table; one on the singular or
  // plural forms follows it with the finer points of those forms.
  const heading = /-motion$/.test(topic.id) ? "With Verbs of Motion" : /-(singular|plural)$/.test(topic.id) ? "Notes" : "Use Cases";
  return ["Case Endings (noun, adjective)", ...forms, "", heading, ...topic.reference].join("\n");
}

// What a written item looks like, for the writer of a session's items: a
// sentence with the words to change in brackets, and the sentence as it is said.
const examples: Record<string, string[]> = {
  instrumental: [
    "Я хожу в кино с (старый друг). → Я хожу в кино со старым другом.",
    "Ты учился с (эти ребята). → Ты учился с этими ребятами.",
    "Я ходил в школу с (отличные ребята). → Я ходил в школу с отличными ребятами.",
    "Важно общаться с (местное население). → Важно общаться с местным населением.",
    "Я работаю с (абсолютный гений). → Я работаю с абсолютным гением.",
  ],
  dative: [
    "Я позвонил (старый друг). → Я позвонил старому другу.",
    "Она помогает (младшая сестра). → Она помогает младшей сестре.",
    "Мы написали (новые соседи). → Мы написали новым соседям.",
  ],
  genitive: [
    "У меня нет (свободное время). → У меня нет свободного времени.",
    "Это машина (моя старшая сестра). → Это машина моей старшей сестры.",
    "В городе много (красивые парки). → В городе много красивых парков.",
  ],
  accusative: [
    "Я читаю (интересная книга). → Я читаю интересную книгу.",
    "Мы встретили (старый друг). → Мы встретили старого друга.",
    "Я хорошо знаю (эти люди). → Я хорошо знаю этих людей.",
  ],
  prepositional: [
    "Мы живём в (большой город). → Мы живём в большом городе.",
    "Он рассказал о (новая работа). → Он рассказал о новой работе.",
    "Они говорят о (старые друзья). → Они говорят о старых друзьях.",
  ],
};

// What the learner is asked to do with each item, and what the items vary.
const caseOf = (topic: CaseTopic) => topic.id.split("-")[0];
export const instructionFor = (topic: CaseTopic) => topic.instruction ?? `Put the words in brackets into the ${caseOf(topic)} case.`;
const mixFor = (topic: CaseTopic) => topic.mix ?? "a mixture of masculine, feminine, neuter and plural nouns, most of them with an adjective, and some pronouns";

function prompt(topic: CaseTopic): string {
  return `WHAT THIS SESSION DRILLS
${topic.point}

WHAT THE LEARNER IS ASKED TO DO
${instructionFor(topic)}

REMINDER, TO SHOW AS IT IS WRITTEN
${reminder(topic)}

DRILLS, EASIEST FIRST
${topic.drills.map((drill, index) => `${index + 1}. ${drill.name}. ${drill.how}\nItem: ${drill.item}\nAnswer: ${drill.answer}`).join("\n")}

MIX OF ITEMS
${mixFor(topic)}

EXAMPLES OF AN ITEM
${(topic.examples ?? examples[caseOf(topic)]).join("\n")}

THE ONLY MISTAKE TO CORRECT
${topic.mistake}`;
}

const topics: CaseTopic[] = [
  {
    id: "past-events",
    title: "Past Tense",
    description: "Practise forming the past tense and making it agree with the gender and number of its subject.",
    reminder: "",
    point: "Forming the past tense: the right ending for the gender and number of the subject, on ordinary, reflexive and irregular verbs.",
    forms: { heading: "Past Tense Endings (stem + ending)", lines: ["m: -л: работал", "f: -ла: работала", "n: -ло: работало", "pl: -ли: работали", "reflexive: -лся, -лась, -лось, -лись"] },
    reference: [
      "Agrees with the subject, not the person: я работал, я работала (I worked: a man, a woman)",
      "вы is always plural: вы работали (you worked)",
      "Reflexive verbs: она училась (she studied)",
      "No -л in the masculine: мог, могла (could)",
      "идти: шёл, шла, шли (went)",
    ],
    drills: [
      { name: "Masculine and feminine", how: "Give a verb and a person.", item: "Работать, она. Что она делала вчера?", answer: "Вчера она работала." },
      { name: "Neuter and plural", how: "Give a verb and a neuter or plural subject.", item: "Начаться, собрание. Когда началось собрание?", answer: "Собрание началось в девять." },
      { name: "Reflexive verbs", how: "Give a reflexive verb and a person.", item: "Встретиться, мы. Где вы встретились?", answer: "Мы встретились в центре." },
      { name: "Irregular stems", how: "мочь, нести, идти and their like.", item: "Мочь, он. Почему он не пришёл?", answer: "Он не мог прийти." },
    ],
    mistake: "A past-tense form that does not agree with its subject in gender or number, or a wrong past stem.",
    instruction: "Put the verb in brackets into the past tense.",
    mix: "a mixture of masculine, feminine, neuter and plural subjects, some with я or ты where the sentence makes plain whether a man or a woman is meant, with reflexive verbs and a few verbs whose past stem is irregular",
    examples: [
      "Вчера моя сестра (работать) до вечера. → Вчера моя сестра работала до вечера.",
      "Мы (встретиться) в центре города. → Мы встретились в центре города.",
      "Он не (мочь) прийти на собрание. → Он не мог прийти на собрание.",
    ],
    order: 10,
  },
  {
    id: "plans-intentions",
    title: "Future Tense",
    description: "Practise both ways of forming the future: буду with an infinitive, and the perfective verb on its own.",
    reminder: "",
    point: "Forming the future: буду + infinitive for an imperfective verb, and the conjugated verb alone for a perfective one.",
    forms: { heading: "Future Tense Forms", lines: ["imperfective: буду, будешь, будет, будем, будете, будут + infinitive", "perfective: прочитаю, прочитаешь, прочитает, прочитаем, прочитаете, прочитают", "perfective, -ить verbs: позвоню, позвонишь, позвонит, позвоним, позвоните, позвонят"] },
    reference: [
      "Ongoing or repeated: Завтра я буду работать весь день (I'll be working all day tomorrow)",
      "One finished result: Завтра я напишу письмо (I'll write the letter tomorrow)",
      "Never буду with a perfective verb: буду читать, but прочитаю",
      "Irregular: дам, дашь, даст (will give); смогу, сможешь (will be able)",
    ],
    drills: [
      { name: "буду + infinitive", how: "Give an imperfective verb and a person.", item: "Работать, я. Что вы будете делать завтра?", answer: "Завтра я буду работать." },
      { name: "Perfective, я and ты", how: "Give a perfective verb.", item: "Написать, я. Когда вы напишете письмо?", answer: "Я напишу письмо завтра." },
      { name: "Perfective, other persons", how: "Give a perfective verb and a person.", item: "Позвонить, они. Когда они позвонят?", answer: "Они позвонят вечером." },
      { name: "Both kinds", how: "Give a verb of either kind.", item: "Прочитать, она. Когда она прочитает книгу?", answer: "Она прочитает книгу на этой неделе." },
    ],
    mistake: "буду with a perfective verb, a wrong form of быть, or a wrong ending on a perfective future.",
    instruction: "Put the verb in brackets into the future.",
    mix: "a mixture of all six persons, about half the verbs imperfective (so буду + infinitive) and half perfective (so the verb alone), each verb given in the brackets as the infinitive of the aspect the sentence needs",
    examples: [
      "Завтра я (работать) весь день. → Завтра я буду работать весь день.",
      "Мы (позвонить) тебе вечером. → Мы позвоним тебе вечером.",
      "Она (написать) отчёт к пятнице. → Она напишет отчёт к пятнице.",
    ],
    order: 20,
  },
  {
    id: "verb-aspects",
    title: "Verb Aspects (Perfective/Imperfective)",
    description: "Practise choosing between the imperfective and the perfective verb of a pair, by what the sentence says.",
    reminder: "",
    point: "Choosing the aspect a sentence needs: imperfective for a process or something repeated, perfective for one finished action.",
    forms: { heading: "The Two Aspects", lines: ["imperfective: a process, or something repeated: читать, делать, решать", "perfective: one finished action, with its result: прочитать, сделать, решить", "pairs: писать/написать, говорить/сказать, брать/взять, покупать/купить"] },
    reference: [
      "For how long: Я читал два часа (I read for two hours)",
      "How often: Я часто плаваю (I often swim)",
      "One finished action: Я прочитал книгу (I finished the book)",
      "One after another: Он встал, оделся и ушёл (he got up, dressed and left)",
      "After начать, кончить, продолжать: начал читать (began to read)",
      "A perfective verb has no present: прочитаю (I will read it)",
    ],
    drills: [
      { name: "For how long, and how often", how: "Give a pair of verbs and a length of time or a frequency.", item: "Читать, прочитать: два часа. Что вы делали вчера вечером?", answer: "Вчера вечером я два часа читал." },
      { name: "One finished action", how: "Give a pair of verbs and a result.", item: "Писать, написать: письмо, уже. Что вы сделали?", answer: "Я уже написал письмо." },
      { name: "One after another", how: "Give two or three pairs for a sequence of actions.", item: "Вставать, встать; уходить, уйти. Что он сделал утром?", answer: "Он встал и ушёл." },
      { name: "Past and future together", how: "Give a pair and a time.", item: "Покупать, купить: завтра. Когда вы купите билеты?", answer: "Я куплю билеты завтра." },
    ],
    mistake: "The wrong aspect for what the sentence says, or a wrong form of the verb chosen.",
    instruction: "Choose the right verb of the pair and put it in the right form.",
    mix: "the two verbs of an aspect pair in the brackets each time, the imperfective first with a space between them, in a mixture of past and future, with a word in the sentence (часто, каждый день, два часа, уже, вчера, наконец) that makes the choice plain; some sentences have two verbs to choose",
    examples: [
      "Я (плавать поплавать) сегодня утром, но я нечасто (плавать поплавать). → Я поплавал сегодня утром, но я нечасто плаваю.",
      "Вчера она два часа (писать написать) письмо. → Вчера она два часа писала письмо.",
      "Он наконец (решать решить) эту задачу. → Он наконец решил эту задачу.",
    ],
    order: 30,
  },
  {
    id: "instrumental-singular",
    title: "Instrumental Case (Singular)",
    description: "Practise singular instrumental endings on nouns and the adjectives with them.",
    reminder: "",
    point: "Putting one person or thing into the instrumental singular: the ending of the noun, and of the adjective with it.",
    reference: [
      "M/N hard → -ом; soft, or unstressed after ж, ч, ш, щ, ц → -ем: братом, музеем, учителем.",
      "F -а → -ой; -я → -ей; -ь → -ью: мамой, неделей, дверью.",
      "Adjectives: M/N -ым/-им; F -ой/-ей: с новым другом, с русской подругой.",
      "Pronouns after a preposition: с ним, с ней.",
    ],
    drills: [
      { name: "Hard masculine and neuter", how: "Name a person or thing after с.", item: "Брат. С кем вы живёте?", answer: "Я живу с братом." },
      { name: "Soft masculine and neuter", how: "Name a person or thing ending in a soft sign or -й.", item: "Учитель. С кем вы говорили?", answer: "Я говорил с учителем." },
      { name: "Feminine", how: "Name a feminine noun in -а, -я or a soft sign.", item: "Ручка. Чем вы пишете?", answer: "Я пишу ручкой." },
      { name: "Adjective and noun", how: "Name an adjective and a noun.", item: "Новый друг. С кем вы ходили в кино?", answer: "Я ходил в кино с новым другом." },
    ],
    mistake: "A wrong instrumental singular ending on a noun or adjective.",
    mix: "a mixture of masculine, feminine and neuter nouns, hard and soft, all singular, most of them with an adjective, and some pronouns",
    order: 40,
  },
  {
    id: "instrumental-plural",
    title: "Instrumental Case (Plural)",
    description: "Practise plural instrumental endings on nouns and the adjectives with them.",
    reminder: "",
    point: "Putting people or things into the instrumental plural: -ами or -ями on the noun, -ыми or -ими on the adjective.",
    reference: [
      "Nouns → -ами; soft → -ями: столами, книгами, музеями, неделями.",
      "Irregular: людьми, детьми, друзьями, братьями.",
      "Adjectives → -ыми/-ими: с новыми друзьями, с русскими книгами.",
      "Pronouns after a preposition: с нами, с вами, с ними.",
    ],
    drills: [
      { name: "-ами", how: "Name a hard plural noun after с.", item: "Студенты. С кем вы работаете?", answer: "Я работаю со студентами." },
      { name: "-ями", how: "Name a soft plural noun.", item: "Учителя. С кем вы говорили?", answer: "Я говорил с учителями." },
      { name: "Irregular plurals", how: "люди, дети, друзья, братья.", item: "Дети. С кем вы гуляете?", answer: "Я гуляю с детьми." },
      { name: "Adjective and noun", how: "Name an adjective and a plural noun.", item: "Новые друзья. С кем вы ездили на море?", answer: "Я ездил на море с новыми друзьями." },
    ],
    mistake: "A wrong instrumental plural ending on a noun or adjective.",
    mix: "plural nouns of all three genders, hard and soft, with the irregular plurals among them, most with an adjective, and some pronouns",
    order: 50,
  },
  {
    id: "instrumental-uses",
    title: "Instrumental Case (Key Situations)",
    description: "Practise the situations that call for the instrumental: with someone, tools, jobs, its verbs and its prepositions.",
    reminder: `With: с другом · чай с молоком.
Tool or means: писать ручкой · есть ложкой.
Being and becoming: работать врачом · стать учителем.
Verbs: заниматься спортом · интересоваться музыкой.
Place: над столом · под мостом · перед домом · за домом · между домами · рядом с парком.
Time: утром · вечером · летом · зимой.`,
    point: "Choosing the instrumental where Russian needs it: together with someone or something, the tool something is done with, what someone is or becomes, after its verbs, and after над, под, перед, за, между, рядом с.",
    reference: [
      "With: с другом (with a friend)",
      "Tool/means: писать ручкой (write with a pen)",
      "Being/becoming: работать врачом (work as a doctor)",
      "Verbs заниматься, интересоваться, пользоваться, гордиться: заниматься спортом (do sport)",
      "Place, with над, под, перед, за, между, рядом с: перед домом (in front of the house)",
      "Time: утром (in the morning)",
      "By whom: написан Пушкиным (written by Pushkin)",
    ],
    drills: [
      { name: "With someone", how: "Name a person and ask who the learner does something with.", item: "Друг. С кем вы ходите в кино?", answer: "Я хожу в кино с другом." },
      { name: "Tool", how: "Name a tool and ask what something is done with.", item: "Ручка. Чем вы пишете?", answer: "Я пишу ручкой." },
      { name: "Being and becoming", how: "Name a job after работать, быть or стать.", item: "Врач. Кем работает ваша сестра?", answer: "Моя сестра работает врачом." },
      { name: "Verbs", how: "заниматься, интересоваться, пользоваться with a named noun.", item: "Музыка. Чем вы интересуетесь?", answer: "Я интересуюсь музыкой." },
      { name: "Place", how: "над, под, перед, за, между, рядом с with a named place.", item: "Дом, перед. Где стоит машина?", answer: "Машина стоит перед домом." },
    ],
    mistake: "Another case where the instrumental is needed, or a wrong instrumental form.",
    order: 55,
  },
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
    point: "Putting one person or thing into the dative singular: the ending of the noun, and of the adjective with it.",
    reference: [
      "M/N -у/-ю: брату, учителю, окну, морю.",
      "F -а/-я → -е; -ия → -ии; -ь → -и: маме, неделе, Марии, двери.",
      "Adjectives: M/N -ому/-ему; F -ой/-ей: новому другу, младшей сестре.",
      "Pronouns: мне, тебе, ему, ей, нам, вам, им.",
    ],
    drills: [
      { name: "Noun alone", how: "Name one person in the nominative and ask who something is given, said or written to.", item: "Брат. Кому вы звоните?", answer: "Я звоню брату." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Новый друг. Кому вы пишете?", answer: "Я пишу новому другу." },
      { name: "Soft stems, -ия and feminine -ь", how: "Nouns whose ending is not the usual -у or -е.", item: "Мария. Кому вы помогаете?", answer: "Я помогаю Марии." },
      { name: "Pronoun", how: "Ask about a named person and have the answer use a pronoun.", item: "Вы звоните брату?", answer: "Да, я звоню ему." },
    ],
    mistake: "A wrong dative singular ending on a noun, adjective or pronoun.",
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
    point: "Putting several people or things into the dative plural: -ам/-ям on the noun and -ым/-им on the adjective.",
    reference: [
      "Nouns → -ам/-ям: студентам, сёстрам, учителям.",
      "Irregular plurals: друзьям, братьям, детям, людям, родителям.",
      "Adjectives → -ым/-им: новым друзьям, маленьким детям.",
      "Pronouns: нам, вам, им.",
    ],
    drills: [
      { name: "Noun alone", how: "Name people in the nominative plural and ask who something is given, said or written to.", item: "Студенты. Кому вы объясняете урок?", answer: "Я объясняю урок студентам." },
      { name: "Irregular plurals", how: "друзья, братья, дети, люди, родители.", item: "Дети. Кому вы читаете?", answer: "Я читаю детям." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Новые коллеги. Кому вы пишете?", answer: "Я пишу новым коллегам." },
      { name: "Singular to plural", how: "Give a sentence with a dative singular and ask for it in the plural.", item: "Я помогаю другу. А если их много?", answer: "Я помогаю друзьям." },
    ],
    mistake: "A wrong dative plural ending on a noun, adjective or pronoun.",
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
    point: "Choosing the dative where Russian needs it: the person who receives, the person whose age it is, who likes, needs or may do something, and who feels something.",
    reference: [
      "Recipient: сказать маме (tell mum)",
      "Age: мне тридцать лет (I am thirty)",
      "Liking: мне нравится чай (I like tea)",
      "Needing/allowed, with нужно, надо, можно, нельзя: ему нужно работать (he needs to work)",
      "Feeling: мне холодно (I am cold)",
      "Prepositions к, по, благодаря: к врачу (to the doctor)",
    ],
    drills: [
      { name: "The person who receives", how: "After дать, сказать, написать, позвонить, помочь, показать.", item: "Мама. Кому вы звоните каждый день?", answer: "Я звоню маме." },
      { name: "Age", how: "Give a person and an age.", item: "Брат, двадцать лет. Сколько лет брату?", answer: "Брату двадцать лет." },
      { name: "нравиться", how: "Give a sentence with любить and ask for it with нравиться.", item: "Сестра любит чай. Что нравится сестре?", answer: "Сестре нравится чай." },
      { name: "нужно, надо, можно, нельзя", how: "Give a sentence with должен or может and ask for it this way.", item: "Друг должен работать. Что нужно другу?", answer: "Другу нужно работать." },
      { name: "How someone feels", how: "Give a person and a state.", item: "Мама, холодно. Как маме?", answer: "Маме холодно." },
    ],
    mistake: "Another case where the dative is needed (Я нравится for Мне нравится), or a wrong dative form of the person.",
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
    point: "Going to people and up to things: к + dative after a verb of motion, with the prefixes под- (approaching) and при- (arriving), and the dative of the noun and its adjective after к.",
    reference: [
      "к/ко + dative: toward a person, or up to something without entering: к врачу, к дому, ко мне.",
      "под- (approaching) + к: подойти к окну, подъехать к дому.",
      "при- (arrival): к + dative with people: прийти к другу; в/на + accusative with places: прийти в офис.",
    ],
    drills: [
      { name: "к + a person", how: "Name a person and ask who the learner is going to.", item: "Врач. К кому вы идёте?", answer: "Я иду к врачу." },
      { name: "под- + к + a thing", how: "Name a thing and ask what the learner walked or drove up to.", item: "Окно. К чему вы подошли?", answer: "Я подошёл к окну." },
      { name: "A person or a place", how: "After при-, a person takes к + dative and a place takes в or на + accusative; mix the two.", item: "Друг. Куда вы приехали?", answer: "Я приехал к другу." },
      { name: "Adjectives and plurals", how: "The same with an adjective, then in the plural.", item: "Старые друзья. К кому вы едете?", answer: "Я еду к старым друзьям." },
    ],
    mistake: "A wrong preposition where к is needed, or a wrong dative ending after к.",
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
    point: "The dative in all its forms and uses, mixed: singular and plural, nouns, adjectives and pronouns, after verbs, with age, нравиться and нужно, and after к.",
    reference: [
      "recipient; age; нравиться; нужно, можно; states; к, по, благодаря.",
    ],
    drills: [
      { name: "A form", how: "A singular or plural noun, with or without an adjective.", item: "Младшая сестра. Кому вы помогаете?", answer: "Я помогаю младшей сестре." },
      { name: "A use", how: "Age, нравиться, нужно or a state.", item: "Родители любят театр. Что нравится родителям?", answer: "Родителям нравится театр." },
      { name: "Motion", how: "к with a person or a thing.", item: "Бабушка. К кому вы едете?", answer: "Я еду к бабушке." },
      { name: "Mixed", how: "Move between these without saying which is coming, changing number and person from item to item.", item: "Коллеги, нужно отдыхать. Что нужно коллегам?", answer: "Коллегам нужно отдыхать." },
    ],
    mistake: "A wrong dative form, or another case where the dative is needed.",
    order: 100,
  },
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
    point: "Putting one person or thing into the genitive singular: the ending of the noun, and of the adjective with it.",
    reference: [
      "M/N -а/-я: брата, учителя, окна, моря.",
      "F -ы/-и (-и after г, к, х, ж, ч, ш, щ and soft stems): мамы, книги, недели, двери.",
      "Adjectives: M/N -ого/-его; F -ой/-ей: нового друга, младшей сестры.",
      "Pronouns: меня, тебя, его, её, нас, вас, их.",
    ],
    drills: [
      { name: "у + a person", how: "Name one person and ask who has something.", item: "Брат. У кого есть машина?", answer: "У брата есть машина." },
      { name: "нет + a thing", how: "Name a thing and ask what is missing.", item: "Телевизор. Чего у вас нет?", answer: "У меня нет телевизора." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Новая книга. Чего нет в магазине?", answer: "В магазине нет новой книги." },
      { name: "The spelling rule and soft stems", how: "Nouns that take -и, not -ы.", item: "Подруга. У кого сегодня день рождения?", answer: "У подруги сегодня день рождения." },
    ],
    mistake: "A wrong genitive singular ending on a noun, adjective or pronoun.",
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
    point: "The genitive plural: choosing between -ов/-ев, -ей and no ending at all, and -ых/-их on the adjective.",
    reference: [
      "M hard consonant → -ов; -й → -ев: студентов, музеев.",
      "After -ь, ж, ч, ш, щ → -ей: учителей, дверей, врачей.",
      "F -а/-я and N -о → no ending, sometimes with an added vowel: книг, недель, окон, сестёр.",
      "Irregular: друзей, детей, людей, братьев.",
      "Adjectives → -ых/-их: новых друзей.",
    ],
    drills: [
      { name: "-ов and -ев", how: "Masculine nouns ending in a hard consonant or -й, after много or нет.", item: "Студенты. Кого много в университете?", answer: "В университете много студентов." },
      { name: "-ей", how: "Nouns in -ь and in ж, ч, ш, щ.", item: "Учителя. Кого сегодня нет в школе?", answer: "В школе сегодня нет учителей." },
      { name: "No ending", how: "Feminine and neuter nouns, some with an added vowel.", item: "Окна. Чего много в этом доме?", answer: "В этом доме много окон." },
      { name: "Numbers from five, and irregular plurals", how: "Give a noun and a number.", item: "Друзья, пять. Сколько у вас друзей?", answer: "У меня пять друзей." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Новые книги. Чего у вас много?", answer: "У меня много новых книг." },
    ],
    mistake: "A wrong genitive plural ending on a noun or adjective.",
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
    point: "Choosing the genitive where Russian needs it: having and not having, one thing belonging to another, quantities and numbers, and after без, для, после, около.",
    reference: [
      "Belonging: книга Анны (Anna's book)",
      "Part of a whole: стакан воды (a glass of water)",
      "Not having: нет времени (no time)",
      "Quantity words много, мало, несколько: много воды (a lot of water)",
      "Numbers, 2–4 singular, 5+ plural: два брата, пять братьев (two, five brothers)",
      "Prepositions у, без, для, до, из, от, после, около, кроме, вместо: без сахара (without sugar)",
      "Verbs/adjectives бояться, избегать, полный: бояться собак (be afraid of dogs)",
    ],
    drills: [
      { name: "Belonging", how: "Give a thing and its owner.", item: "Телефон, брат. Чей это телефон?", answer: "Это телефон брата." },
      { name: "Not having", how: "Give a sentence with есть and ask for it with нет.", item: "У меня есть время. А если его нет?", answer: "У меня нет времени." },
      { name: "Quantity words", how: "много, мало, несколько or a container with a named noun.", item: "Вода. Чего вы пьёте много?", answer: "Я пью много воды." },
      { name: "Numbers", how: "Two to four take the genitive singular, five and more the genitive plural; give a noun and a number.", item: "Брат, два. Сколько у вас братьев?", answer: "У меня два брата." },
      { name: "Prepositions", how: "без, для, после, около with a named noun.", item: "Сахар. Какой чай вы пьёте — с сахаром?", answer: "Нет, я пью чай без сахара." },
    ],
    mistake: "Another case where the genitive is needed, the wrong number after a numeral, or a wrong genitive form.",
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
    point: "Coming from places and going as far as them: choosing из, с, от or до after a verb of motion, then putting the noun, and its adjective, into the genitive singular or plural.",
    reference: [
      "из (pair of в): out of a building, city or country: из магазина, из Лондона.",
      "с/со (pair of на): off a surface, from an event or work: с работы, с концерта.",
      "от (pair of к): away from a person or object: от врача, от окна.",
      "до: all the way to a point: до парка.",
      "Prefixes: вы- + из/с (выйти из дома); от- + от (отойти от стола); у- + из/с/от (уехать из города).",
    ],
    drills: [
      { name: "Decline after the preposition", how: "Name a place and ask where the learner is coming from; the place itself shows the preposition.", item: "Большой магазин. Откуда вы идёте?", answer: "Я иду из большого магазина." },
      { name: "Choose the preposition", how: "Say where the learner was, with в, на or у, and ask where they are coming from: в gives из, на gives с, у or к gives от.", item: "Вы были на работе. Откуда вы возвращаетесь?", answer: "Я возвращаюсь с работы." },
      { name: "до + a limit", how: "Name a point and ask how far the learner went.", item: "Парк. До чего вы дошли?", answer: "Я дошёл до парка." },
      { name: "Choose the prefix", how: "Describe a movement and ask what the learner did: вы- with из or с, от- with от, у- with из, с or от.", item: "Вы были в комнате, а теперь вы на улице. Что вы сделали?", answer: "Я вышел из комнаты." },
      { name: "Adjectives and plurals", how: "The same with an adjective, then in the plural.", item: "Старые друзья. От кого вы едете?", answer: "Я еду от старых друзей." },
    ],
    mistake: "The wrong one of из, с, от and до, or a wrong genitive ending after it.",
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
    point: "The genitive in all its forms and uses, mixed: singular and plural, having and not having, belonging, quantities and numbers, prepositions, and coming from places.",
    reference: [
      "у + person; нет; 'of'; quantity and numbers; без, для, после, около; из, с, от, до.",
    ],
    drills: [
      { name: "A form", how: "A singular or plural noun, with or without an adjective, after нет or много.", item: "Свободное время. Чего у вас мало?", answer: "У меня мало свободного времени." },
      { name: "A use", how: "Belonging, a number or a preposition.", item: "Сестра, три. Сколько у вас сестёр?", answer: "У меня три сестры." },
      { name: "Motion", how: "из, с, от or до with a place or a person.", item: "Вы были на концерте. Откуда вы идёте?", answer: "Я иду с концерта." },
      { name: "Mixed", how: "Move between these without saying which is coming, changing number from item to item.", item: "Хорошие учителя. Кого нет в этой школе?", answer: "В этой школе нет хороших учителей." },
    ],
    mistake: "A wrong genitive form, or another case where the genitive is needed.",
    order: 150,
  },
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
    point: "Putting one place or subject into the prepositional singular after в, на and о: the ending of the noun, and of the adjective with it.",
    reference: [
      "Most nouns -е: в городе, на столе, в школе, на море.",
      "F -ь and nouns in -ия/-ие → -и: в тетради, в России, в здании.",
      "Some M after в/на → -у: в саду, в лесу, на мосту, в шкафу, в году.",
      "Adjectives: M/N -ом/-ем; F -ой/-ей: в новом доме, в большой комнате.",
      "Pronouns: обо мне, о тебе, о нём, о ней.",
    ],
    drills: [
      { name: "Where", how: "Name a place and ask where someone lives, works or is.", item: "Город. Где вы живёте?", answer: "Я живу в городе." },
      { name: "About", how: "Name a subject and ask what someone talks or thinks about.", item: "Работа. О чём вы говорите?", answer: "Я говорю о работе." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Большая комната. Где стоит стол?", answer: "Стол стоит в большой комнате." },
      { name: "The -и and -у groups", how: "Nouns in -ия, -ие and feminine -ь, and the masculine nouns that take -у after в and на.", item: "Сад. Где играют дети?", answer: "Дети играют в саду." },
    ],
    mistake: "A wrong prepositional singular ending on a noun, adjective or pronoun.",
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
    point: "Putting several places or subjects into the prepositional plural after в, на and о: -ах/-ях on the noun and -ых/-их on the adjective.",
    reference: [
      "Nouns → -ах/-ях: в городах, на столах, в музеях, на площадях.",
      "Irregular plurals: о друзьях, о детях, о людях.",
      "Adjectives → -ых/-их: в больших городах, о новых фильмах.",
      "Pronouns: о нас, о вас, о них.",
    ],
    drills: [
      { name: "Where", how: "Name places in the nominative plural and ask where.", item: "Города. Где живут люди?", answer: "Люди живут в городах." },
      { name: "About", how: "Name people or things in the plural and ask what someone thinks or talks about.", item: "Друзья. О ком вы думаете?", answer: "Я думаю о друзьях." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Большие города. Где много машин?", answer: "В больших городах много машин." },
      { name: "Singular to plural", how: "Give a sentence with a prepositional singular and ask for it in the plural.", item: "Я работаю в школе. А если школ много?", answer: "Я работаю в школах." },
    ],
    mistake: "A wrong prepositional plural ending on a noun, adjective or pronoun.",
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
    point: "Choosing the prepositional where Russian needs it, and в or на with it: where something is, what something is about, when (months, years, weeks) and how one travels.",
    reference: [
      "Location, в inside, на surfaces and events: на работе (at work)",
      "About: говорить о работе (talk about work)",
      "Time: в январе (in January)",
      "Transport: на автобусе (by bus)",
      "Instruments: играть на гитаре (play the guitar)",
      "Clothes: в куртке (in a jacket)",
    ],
    drills: [
      { name: "в or на", how: "Name a place and ask where the learner is.", item: "Работа. Где вы сейчас?", answer: "Я на работе." },
      { name: "When", how: "Name a month, a year or a week.", item: "Январь. Когда у вас отпуск?", answer: "У меня отпуск в январе." },
      { name: "Transport", how: "Name a vehicle.", item: "Автобус. На чём вы едете на работу?", answer: "Я еду на работу на автобусе." },
      { name: "Where, not where to", how: "Say where someone is going and ask where they will be.", item: "Вы идёте в магазин. Где вы будете через час?", answer: "Я буду в магазине." },
    ],
    mistake: "Another case where the prepositional is needed, в for на or на for в, or a wrong prepositional form.",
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
    point: "The prepositional in all its forms and uses, mixed: singular and plural, location with в and на, 'about' with о, time and transport.",
    reference: [
      "в/на for location; о for 'about'; time; transport; instruments; clothes.",
    ],
    drills: [
      { name: "A form", how: "A singular or plural noun, with or without an adjective, after в, на or о.", item: "Новый дом. Где вы живёте?", answer: "Я живу в новом доме." },
      { name: "A use", how: "Time or transport.", item: "Этот год. Когда вы были в Москве?", answer: "Я был в Москве в этом году." },
      { name: "в or на", how: "Places that take one or the other.", item: "Концерт. Где вы были вчера?", answer: "Я был на концерте." },
      { name: "Mixed", how: "Move between these without saying which is coming, changing number from item to item.", item: "Маленькие деревни. Где тихо?", answer: "В маленьких деревнях тихо." },
    ],
    mistake: "A wrong prepositional form, the wrong one of в and на, or another case where the prepositional is needed.",
    order: 190,
  },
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
    point: "Putting one thing or person into the accusative singular: feminine -у/-ю, masculine people and animals in the genitive form, and the adjective with them.",
    reference: [
      "Inanimate M and all N: no change: стол, окно.",
      "Animate M: like the genitive: брата, учителя.",
      "F -а/-я → -у/-ю: маму, неделю; F -ь: no change: дверь.",
      "Adjectives: F -ую/-юю; animate M -ого/-его: новую книгу, нового друга.",
      "Pronouns: меня, тебя, его, её, нас, вас, их.",
    ],
    drills: [
      { name: "Feminine nouns", how: "Name a feminine thing and ask what the learner reads, buys or sees.", item: "Книга. Что вы читаете?", answer: "Я читаю книгу." },
      { name: "Masculine people and animals", how: "Name a male person or an animal.", item: "Брат. Кого вы видите?", answer: "Я вижу брата." },
      { name: "Living or not", how: "Mix masculine nouns that change with those that do not.", item: "Учитель. Кого вы ждёте?", answer: "Я жду учителя." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Новая подруга. Кого вы ждёте?", answer: "Я жду новую подругу." },
      { name: "Pronoun", how: "Ask about a named person or thing and have the answer use a pronoun.", item: "Вы знаете Марию?", answer: "Да, я знаю её." },
    ],
    mistake: "A wrong accusative singular form of a noun, adjective or pronoun.",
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
    point: "Putting several things or people into the accusative plural: things as in the nominative plural, people and animals as in the genitive plural, and the adjective with them.",
    reference: [
      "Inanimate: like the nominative plural: книги, столы, окна.",
      "Animate, any gender: like the genitive plural: друзей, студентов, детей, сестёр.",
      "Adjectives follow the noun: новые книги, новых друзей.",
      "Pronouns: нас, вас, их.",
    ],
    drills: [
      { name: "Things", how: "Name things in the plural and ask what the learner buys, reads or sees.", item: "Книги. Что вы покупаете?", answer: "Я покупаю книги." },
      { name: "People", how: "Name people in the plural.", item: "Студенты. Кого вы видите?", answer: "Я вижу студентов." },
      { name: "People with no ending or an added vowel", how: "Feminine people and animals.", item: "Сёстры. Кого вы любите?", answer: "Я люблю сестёр." },
      { name: "Adjective and noun", how: "The same with an adjective.", item: "Новые друзья. Кого вы приглашаете?", answer: "Я приглашаю новых друзей." },
    ],
    mistake: "A wrong accusative plural form: the nominative for people, the genitive for things, or a wrong ending.",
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
    point: "Choosing the accusative where Russian needs it: the thing or person an action is done to, how often and how long, days of the week, через and назад with time, and за.",
    reference: [
      "Direct object: читать книгу (read a book)",
      "How long/often: каждую среду (every Wednesday)",
      "Days: в среду (on Wednesday)",
      "Ahead/ago, with через, назад: через неделю (in a week)",
      "Going to, with в, на: на работу (to work)",
      "за: спасибо за помощь (thanks for the help)",
      "Games: играть в футбол (play football)",
    ],
    drills: [
      { name: "What the action is done to", how: "Name a thing and ask what the learner likes, reads or wants.", item: "Музыка. Что вы любите?", answer: "Я люблю музыку." },
      { name: "How often", how: "Give a period with каждый.", item: "Неделя. Как часто вы ходите в спортзал?", answer: "Я хожу в спортзал каждую неделю." },
      { name: "A day", how: "Name a day of the week.", item: "Среда. Когда у вас урок?", answer: "У меня урок в среду." },
      { name: "через and назад", how: "Give a length of time.", item: "Неделя. Когда вы приедете?", answer: "Я приеду через неделю." },
      { name: "за", how: "Name what someone is thanked or paid for.", item: "Помощь. За что вы говорите спасибо?", answer: "Спасибо за помощь." },
    ],
    mistake: "Another case where the accusative is needed, or a wrong accusative form in one of these.",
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
    point: "Going to and through places: choosing в, на or через after a verb of motion, then putting the noun, and its adjective, into the accusative; with the prefixes при- (arriving) and в- (entering).",
    reference: [
      "в/во + accusative: into buildings, cities, countries: в магазин, в Лондон.",
      "на + accusative: open places, surfaces, events, work, stations: на работу, на концерт, на вокзал.",
      "через/сквозь + accusative: across, through: через улицу.",
      "при- (arrival) + в/на: прийти в офис; в-/во- (entering) + в: войти в комнату.",
      "Where to? accusative; where? prepositional: в магазин / в магазине.",
    ],
    drills: [
      { name: "Decline after the preposition", how: "Name a place and ask where the learner is going.", item: "Школа. Куда вы идёте?", answer: "Я иду в школу." },
      { name: "Choose в or на", how: "Places that take one or the other.", item: "Работа. Куда вы едете?", answer: "Я еду на работу." },
      { name: "Where to, not where", how: "Say where someone is and ask where they came to.", item: "Он сейчас в офисе. Куда он пришёл?", answer: "Он пришёл в офис." },
      { name: "через", how: "Name what is crossed.", item: "Улица. Через что вы переходите?", answer: "Я перехожу через улицу." },
      { name: "The prefixes при- and в-", how: "Describe a movement and ask what the learner did.", item: "Вы были на улице, а теперь вы в комнате. Что вы сделали?", answer: "Я вошёл в комнату." },
    ],
    mistake: "The wrong one of в, на and через, the prepositional where the accusative is needed, or a wrong accusative ending.",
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
    point: "The accusative in all its forms and uses, mixed: singular and plural, things and people, time expressions, за, and going to places.",
    reference: [
      "direct object; каждую неделю, в среду, через неделю; за; играть в; в/на/через with motion.",
    ],
    drills: [
      { name: "A form", how: "A singular or plural noun, a thing or a person, with or without an adjective.", item: "Старый друг. Кого вы встретили?", answer: "Я встретил старого друга." },
      { name: "A use", how: "How often, a day, через, назад or за.", item: "Суббота. Когда вы отдыхаете?", answer: "Я отдыхаю в субботу." },
      { name: "Motion", how: "в, на or через with a place.", item: "Вокзал. Куда вы едете?", answer: "Я еду на вокзал." },
      { name: "Mixed", how: "Move between these without saying which is coming, changing number from item to item.", item: "Новые соседи. Кого вы пригласили?", answer: "Я пригласил новых соседей." },
    ],
    mistake: "A wrong accusative form, or another case where the accusative is needed.",
    order: 240,
  },
];

export const russianCaseTopics = topics.map(({ reference: _reference, drills: _drills, mistake: _mistake, ...topic }, index) => ({
  ...topic,
  // The card the learner can open during a session is what the session opened
  // with: the case's endings first, then its uses or points.
  reminder: reminder(topics[index]),
  prompt: prompt(topics[index]),
}));
