import type { ParticipantId } from "./discussion";

export const personalityAxes = [
  {
    id: "discovery",
    name: "How you explore",
    left: "Imaginative",
    right: "Practical",
    color: "#4059d8",
    pale: "#e7ebff",
    leftInsight:
      "You enjoy asking what could be possible before narrowing things down.",
    rightInsight: "You like an idea you can observe, try out or put to use.",
    balancedInsight:
      "You leave room for both possibilities and practical evidence.",
  },
  {
    id: "connection",
    name: "What draws your attention",
    left: "People-first",
    right: "Idea-first",
    color: "#8953bb",
    pale: "#f0e5fa",
    leftInsight: "You often notice the human side of a question first.",
    rightInsight:
      "You enjoy following an interesting idea closely, even on your own.",
    balancedInsight: "People and ideas both draw your attention.",
  },
  {
    id: "rhythm",
    name: "How you work",
    left: "Deliberate",
    right: "Spontaneous",
    color: "#ae7419",
    pale: "#fff0bd",
    leftInsight:
      "You appreciate a clear plan and time to work through the details.",
    rightInsight:
      "You like being able to follow a new direction as it appears.",
    balancedInsight:
      "You mix a little structure with room to change direction.",
  },
  {
    id: "expression",
    name: "How you express yourself",
    left: "Reflective",
    right: "Expressive",
    color: "#376caa",
    pale: "#e2f0ff",
    leftInsight:
      "You often prefer time to think before sharing your point of view.",
    rightInsight:
      "You often develop your point of view by sharing and expressing it.",
    balancedInsight:
      "You make room for both quiet thought and outward expression.",
  },
] as const;
export type PersonalityAxisId = (typeof personalityAxes)[number]["id"];
export type PersonalityQuestion = {
  id: string;
  axis: PersonalityAxisId;
  direction: 1 | -1;
  statement: string;
};

// Four questions per axis, two in each direction. Neither pole is a better answer.
export const personalityQuestions: PersonalityQuestion[] = [
  {
    id: "possibilities",
    axis: "discovery",
    direction: 1,
    statement:
      "A strange new idea makes me curious, even before I know whether it is useful.",
  },
  {
    id: "human-side",
    axis: "connection",
    direction: 1,
    statement:
      "When a group gets stuck, I first notice how the people in it are feeling.",
  },
  {
    id: "clear-plan",
    axis: "rhythm",
    direction: 1,
    statement: "I enjoy turning a big task into a clear, step-by-step plan.",
  },
  {
    id: "talk-it-through",
    axis: "expression",
    direction: -1,
    statement: "Talking an idea through helps me understand what I think.",
  },
  {
    id: "useful-method",
    axis: "discovery",
    direction: -1,
    statement:
      "I would rather improve a useful method than invent an entirely new one.",
  },
  {
    id: "untangle",
    axis: "connection",
    direction: -1,
    statement:
      "Untangling a difficult idea can hold my attention, even when nobody else is interested.",
  },
  {
    id: "change-course",
    axis: "rhythm",
    direction: -1,
    statement: "I like leaving enough room to change direction while I work.",
  },
  {
    id: "think-first",
    axis: "expression",
    direction: 1,
    statement:
      "Before sharing an opinion, I usually want some time to think it through on my own.",
  },
  {
    id: "what-if",
    axis: "discovery",
    direction: 1,
    statement:
      "I often find myself asking “what if?” about things other people take for granted.",
  },
  {
    id: "understand-people",
    axis: "connection",
    direction: 1,
    statement:
      "Understanding someone else’s experience interests me as much as finding an answer.",
  },
  {
    id: "small-details",
    axis: "rhythm",
    direction: 1,
    statement:
      "Small details are worth checking carefully, even when the main idea already works.",
  },
  {
    id: "quiet-start",
    axis: "expression",
    direction: 1,
    statement:
      "My best ideas often begin with a quiet moment, a notebook or a little time alone.",
  },
  {
    id: "concrete-example",
    axis: "discovery",
    direction: -1,
    statement:
      "A concrete example usually interests me more than a far-off possibility.",
  },
  {
    id: "problem-first",
    axis: "connection",
    direction: -1,
    statement:
      "When choosing what to learn, I am usually drawn to the problem itself rather than the people involved.",
  },
  {
    id: "follow-a-spark",
    axis: "rhythm",
    direction: -1,
    statement:
      "An unexpected discovery is a good reason to set my original plan aside.",
  },
  {
    id: "show-a-view",
    axis: "expression",
    direction: -1,
    statement:
      "I am comfortable showing an unfinished idea so others can respond to it.",
  },
];

export const personalityChoices = [
  { value: -2, label: "Not like me", short: "Not at all" },
  { value: -1, label: "A little unlike me", short: "Not really" },
  { value: 0, label: "Somewhere in between", short: "It depends" },
  { value: 1, label: "Quite like me", short: "Quite like me" },
  { value: 2, label: "Very like me", short: "Very like me" },
] as const;
export type PersonalityAnswer = (typeof personalityChoices)[number]["value"];
export type PersonalityProfile = {
  id: ParticipantId;
  archetype: string;
  color: "blue" | "lilac" | "yellow";
  targets: Record<PersonalityAxisId, number>;
  summary: string;
  fact: string;
  challenge: string;
  connections: Record<PersonalityAxisId, string>;
  source: { label: string; href: string };
  recommendations: {
    label: string;
    detail: string;
    href: string;
    kind: string;
  }[];
};

// Editorial learning archetypes inspired by public work, NOT measured personalities or MBTI types.
export const personalityProfiles: PersonalityProfile[] = [
  {
    id: "marie-curie",
    archetype: "The patient investigator",
    color: "blue",
    targets: { discovery: 30, connection: 20, rhythm: 90, expression: 85 },
    summary:
      "You are drawn to patient questions, useful evidence and the satisfaction of understanding something properly.",
    fact: "Curie’s investigations of radioactivity included the work that identified polonium and radium with Pierre Curie.",
    challenge:
      "Choose one everyday mystery. Write down what you notice before deciding what explains it.",
    connections: {
      discovery:
        "Curie’s research offers a connection between a puzzling observation and a practical experiment.",
      connection:
        "Her laboratory work is an invitation to follow a scientific question beyond its first answer.",
      rhythm:
        "The sustained experimental work behind her discoveries gives this match its patient, methodical theme.",
      expression:
        "Her research notebooks offer a useful connection to working ideas out through careful records.",
    },
    source: {
      label: "Nobel Prize · Curie’s discoveries",
      href: "https://www.nobelprize.org/prizes/lists/marie-and-pierre-curie-and-the-discovery-of-polonium-and-radium/",
    },
    recommendations: [
      {
        label: "Inside Curie’s laboratory",
        detail: "Inspect the objects, then ask a question.",
        href: "/people/marie-curie",
        kind: "A PERSON TO MEET",
      },
      {
        label: "A first step on the Moon",
        detail: "See how a scientific question becomes an experiment.",
        href: "/events/apollo-11",
        kind: "A SCENE TO ENTER",
      },
    ],
  },
  {
    id: "albert-einstein",
    archetype: "The imaginative questioner",
    color: "lilac",
    targets: { discovery: 95, connection: 25, rhythm: 35, expression: 75 },
    summary:
      "You like an interesting “what if?” and are happy to question the assumptions hiding inside a familiar idea.",
    fact: "Einstein’s work transformed theoretical physics, including his explanation of the photoelectric effect.",
    challenge:
      "Take a rule you usually accept. Imagine a world where it works differently, then ask what would change.",
    connections: {
      discovery:
        "Thought experiments in Einstein’s work make a useful starting point for exploring unfamiliar possibilities.",
      connection:
        "His work invites attention to the assumptions inside an idea, rather than only its familiar conclusion.",
      rhythm:
        "Reconsidering an assumption can open another route through a problem; that is the theme of this match.",
      expression:
        "Imagining a situation before explaining it offers a connection to your own way of working through thoughts.",
    },
    source: {
      label: "Max Planck Society · Einstein’s work",
      href: "https://www.nobel.mpg.de/en/albert-einstein",
    },
    recommendations: [
      {
        label: "Questions beyond Earth",
        detail: "Explore the Apollo 11 scene and its scientific clues.",
        href: "/events/apollo-11",
        kind: "A SCENE TO ENTER",
      },
      {
        label: "Meet another investigator",
        detail: "Visit Marie Curie’s laboratory and compare approaches.",
        href: "/people/marie-curie",
        kind: "A NEW PERSPECTIVE",
      },
    ],
  },
  {
    id: "isaac-newton",
    archetype: "The pattern finder",
    color: "yellow",
    targets: { discovery: 55, connection: 10, rhythm: 95, expression: 95 },
    summary:
      "You enjoy finding the structure beneath a complicated question and following a line of reasoning carefully.",
    fact: "Newton’s Principia presented mathematical accounts of motion and universal gravitation in 1687.",
    challenge:
      "Look for a repeating pattern around you. Sketch it, then explain the relationship in one clear sentence.",
    connections: {
      discovery:
        "Newton’s mathematical work connects observations with a wider explanation of how things move.",
      connection:
        "The Principia offers a learning path centred on relationships, arguments and difficult questions.",
      rhythm:
        "Following the steps of a mathematical argument is the deliberate, detail-focused theme of this match.",
      expression:
        "Working through a relationship before presenting it connects this archetype to reflective reasoning.",
    },
    source: {
      label: "Royal Society · Newton’s Principia",
      href: "https://royalsociety.org/news/2012/the-fishy-blunder-that-nearly-prevented-newtons-masterpiece-from-being-published/",
    },
    recommendations: [
      {
        label: "Place the Principia in time",
        detail: "Find Newton’s work in its seventeenth-century context.",
        href: "/discover/results?start=1687&end=1687&country=GBR",
        kind: "A TIMELINE TO FOLLOW",
      },
      {
        label: "From letters to ideas",
        detail: "Explore the printing process that helped knowledge travel.",
        href: "/events/gutenberg-workshop",
        kind: "A SCENE TO ENTER",
      },
    ],
  },
  {
    id: "nelson-mandela",
    archetype: "The bridge builder",
    color: "blue",
    targets: { discovery: 55, connection: 95, rhythm: 75, expression: 25 },
    summary:
      "You pay attention to people, shared aims and the work of finding a way forward together.",
    fact: "Mandela took part in negotiations toward South Africa’s democratic transition and became president in 1994.",
    challenge:
      "Ask someone how they reached a view different from yours. Try to summarise it fairly before responding.",
    connections: {
      discovery:
        "Negotiation involves considering routes that more than one person can help shape.",
      connection:
        "Mandela’s documented work in negotiation and reconciliation is the people-centred connection in this quiz.",
      rhythm:
        "A long process of discussion and negotiation gives this match its theme of sustained effort.",
      expression:
        "Making space for a conversation connects this learning archetype with sharing a point of view.",
    },
    source: {
      label: "Nelson Mandela Foundation · Biography",
      href: "https://www.nelsonmandela.org/biography",
    },
    recommendations: [
      {
        label: "A new democratic chapter",
        detail: "Explore the timeline around Mandela’s 1994 inauguration.",
        href: "/discover/results?start=1990&end=2000&country=ZAF",
        kind: "A TIMELINE TO FOLLOW",
      },
      {
        label: "Make room for another view",
        detail: "Choose guests for a discussion in the People rooms.",
        href: "/people",
        kind: "PEOPLE TO MEET",
      },
    ],
  },
  {
    id: "frida-kahlo",
    archetype: "The original voice",
    color: "lilac",
    targets: { discovery: 85, connection: 75, rhythm: 25, expression: 15 },
    summary:
      "You value a personal point of view and the freedom to make something that feels genuinely your own.",
    fact: "Kahlo made self-portraits and still lifes using bright colour and forms associated with Mexican folk art.",
    challenge:
      "Choose three objects that say something about your day. Arrange them as a tiny self-portrait, without drawing a face.",
    connections: {
      discovery:
        "Kahlo’s constructed imagery offers a connection to exploring beyond a literal representation.",
      connection:
        "Her self-portraits invite attention to a person’s experience and point of view.",
      rhythm:
        "Making choices that serve an individual image is the independent, open-ended theme of this archetype.",
      expression:
        "Visual storytelling in her paintings provides a direct connection to outward expression.",
    },
    source: {
      label: "NMWA · Frida Kahlo",
      href: "https://nmwa.org/art/artists/frida-kahlo/",
    },
    recommendations: [
      {
        label: "Find your way into an artwork",
        detail: "Explore how artists communicate through images.",
        href: "/artwork",
        kind: "A GALLERY TO EXPLORE",
      },
      {
        label: "Meet the creative minds",
        detail: "Browse the People rooms and compare perspectives.",
        href: "/people",
        kind: "PEOPLE TO MEET",
      },
    ],
  },
  {
    id: "vincent-van-gogh",
    archetype: "The attentive observer",
    color: "yellow",
    targets: { discovery: 75, connection: 45, rhythm: 30, expression: 85 },
    summary:
      "You notice the small details of ordinary life and like giving yourself time to see them in a different way.",
    fact: "Van Gogh explored landscapes, portraits and everyday interiors through expressive colour and brushwork.",
    challenge:
      "Look at a familiar room for one quiet minute. Pick three colours you had not noticed before.",
    connections: {
      discovery:
        "Van Gogh’s colour choices make a familiar subject feel newly visible.",
      connection:
        "His everyday subjects offer room to consider both people’s lives and the visual ideas in a painting.",
      rhythm:
        "Trying different studies and ways of seeing is the exploratory theme of this match.",
      expression:
        "Close looking and the record of his letters provide a learning connection to reflection.",
    },
    source: {
      label: "Van Gogh Museum · Vincent’s life",
      href: "https://www.vangoghmuseum.nl/en/art-and-stories/vincents-life-1853-1890",
    },
    recommendations: [
      {
        label: "Step into The Bedroom",
        detail: "Look closely at Van Gogh’s colour and familiar objects.",
        href: "/artwork/the-bedroom",
        kind: "AN ARTWORK TO EXPLORE",
      },
      {
        label: "See another everyday scene",
        detail: "Compare observation and composition across the gallery.",
        href: "/artwork/paris-street-rainy-day",
        kind: "A NEW PERSPECTIVE",
      },
    ],
  },
  {
    id: "leonardo-da-vinci",
    archetype: "The connecting mind",
    color: "blue",
    targets: { discovery: 90, connection: 35, rhythm: 20, expression: 45 },
    summary:
      "You like following connections between subjects and seeing what one kind of knowledge can reveal about another.",
    fact: "Leonardo’s drawings investigate painting, anatomy, plants and mechanisms through close observation.",
    challenge:
      "Sketch an everyday object. Add one question about its shape, one about how it works and one about how it could change.",
    connections: {
      discovery:
        "Leonardo’s drawings connect artistic imagination with questions about the natural world.",
      connection:
        "His studies offer a path through mechanisms, structures and the ideas behind what we see.",
      rhythm:
        "Moving between subjects is the cross-disciplinary, exploratory theme of this match.",
      expression:
        "Drawing as a way of investigating offers room for both private thought and visible expression.",
    },
    source: {
      label: "The Met · Leonardo’s drawings",
      href: "https://www.metmuseum.org/exhibitions/listings/2003/leonardo-da-vinci",
    },
    recommendations: [
      {
        label: "Art meets observation",
        detail: "Look for how artists turn observation into a composition.",
        href: "/artwork",
        kind: "A GALLERY TO EXPLORE",
      },
      {
        label: "Inside a working invention",
        detail: "Inspect the parts of a printing workshop.",
        href: "/events/gutenberg-workshop",
        kind: "A SCENE TO ENTER",
      },
    ],
  },
  {
    id: "hypatia",
    archetype: "The clear thinker",
    color: "lilac",
    targets: { discovery: 45, connection: 75, rhythm: 85, expression: 65 },
    summary:
      "You appreciate a question that becomes clearer through patient reasoning and the exchange of ideas.",
    fact: "Hypatia taught mathematics and philosophy in Alexandria. The surviving record of her writings is limited.",
    challenge:
      "Explain one idea to a friend using an everyday example. Ask which part still needs a clearer explanation.",
    connections: {
      discovery:
        "Mathematical examples offer a way to connect an abstract idea with something that can be examined.",
      connection:
        "Hypatia’s documented teaching provides a connection to helping other people understand an idea.",
      rhythm:
        "Examining each step of an argument gives this learning archetype its careful, deliberate theme.",
      expression:
        "The exchange between a teacher and a learner leaves room for reflection as well as explanation.",
    },
    source: {
      label: "University of St Andrews · Hypatia",
      href: "https://mathshistory.st-andrews.ac.uk/Biographies/Hypatia/",
    },
    recommendations: [
      {
        label: "Ideas around a table",
        detail: "Browse the People rooms, then choose discussion guests.",
        href: "/people",
        kind: "PEOPLE TO MEET",
      },
      {
        label: "How knowledge travels",
        detail: "Explore a workshop that helped ideas reach new readers.",
        href: "/events/gutenberg-workshop",
        kind: "A SCENE TO ENTER",
      },
    ],
  },
];
