export type LearningQuestion = {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};
export type LearningTopic = {
  id: string;
  title: string;
  category: "People" | "Events" | "Artwork";
  subtitle: string;
  href: string;
  image: string;
  color: string;
  reward?: string;
  source: { label: string; href: string };
  questions: LearningQuestion[];
  cards: { id: string; front: string; back: string }[];
};
export const learningTopics: LearningTopic[] = [
  {
    id: "curie",
    title: "Marie Curie",
    category: "People",
    subtitle: "A little evidence goes a long way.",
    href: "/people/marie-curie",
    image: "/illustrations/curie-flat-v2.png",
    color: "lilac",
    source: {
      label: "Nobel Prize · Marie Curie",
      href: "https://www.nobelprize.org/prizes/physics/1903/marie-curie/facts/",
    },
    questions: [
      {
        prompt: "Which two elements did Marie and Pierre Curie discover?",
        options: [
          "Oxygen and hydrogen",
          "Polonium and radium",
          "Iron and copper",
        ],
        answer: 1,
        explanation:
          "Their research identified polonium and radium in 1898. These were discoveries of elements, not the invention of radioactivity.",
      },
      {
        prompt: "What kind of evidence was central to Curie’s laboratory work?",
        options: [
          "Careful measurements and experiments",
          "Guessing from a material’s colour",
          "An apple falling from a tree",
        ],
        answer: 0,
        explanation:
          "Curie investigated materials through repeated measurements and experiments. A substance’s appearance alone is not evidence of radioactivity.",
      },
      {
        prompt: "How did Curie help medical care during World War I?",
        options: [
          "She invented antibiotics",
          "She built the first space telescope",
          "She helped equip and operate mobile X-ray services",
        ],
        answer: 2,
        explanation:
          "Curie helped bring X-ray equipment and trained operators closer to wounded soldiers. X-rays helped locate injuries and foreign objects.",
      },
    ],
    cards: [
      {
        id: "elements",
        front: "Two discoveries, one laboratory. Which elements?",
        back: "Polonium and radium, identified by Marie and Pierre Curie in 1898.",
      },
      {
        id: "method",
        front: "What turns a puzzling observation into evidence?",
        back: "Careful measurement, experiments and checking results—not appearance or a guess.",
      },
      {
        id: "xray",
        front: "Curie’s wartime work brought which tool closer to patients?",
        back: "Mobile X-ray equipment and trained operators, supporting the treatment of wounded soldiers.",
      },
    ],
  },
  {
    id: "blitz",
    title: "World War II: life in the Blitz",
    category: "Events",
    subtitle: "History through everyday things.",
    href: "/events/life-in-the-blitz",
    image: "/events/blitz-gallery-v2.webp",
    color: "peach",
    source: {
      label: "Imperial War Museums · The Blitz",
      href: "https://www.iwm.org.uk/history/the-blitz-around-britain",
    },
    questions: [
      {
        prompt: "Why did civilians use air-raid shelters during the Blitz?",
        options: [
          "To take cover during bombing",
          "To train for a Moon landing",
          "To manufacture printing type",
        ],
        answer: 0,
        explanation:
          "Shelters provided places to take cover during air raids. They reduced some dangers but did not guarantee safety.",
      },
      {
        prompt: "What did a ration book help organise?",
        options: [
          "Election results",
          "Access to limited supplies",
          "School examination scores",
        ],
        answer: 1,
        explanation:
          "Rationing controlled access to scarce goods. A ration book was not a guarantee that everything was available.",
      },
      {
        prompt: "Ada, the guide in this scene, is…",
        options: [
          "A recording of a real person in 1940",
          "An eyewitness whose words are quoted exactly",
          "A fictional composite used to explain civilian life",
        ],
        answer: 2,
        explanation:
          "Ada is clearly labelled as a fictional composite. The scene teaches documented context without presenting invented dialogue as an eyewitness quotation.",
      },
    ],
    cards: [
      {
        id: "shelter",
        front: "Why is the shelter central to this scene?",
        back: "It represents civilians taking cover during bombing, and the routines of waiting together.",
      },
      {
        id: "ration",
        front: "What does the ration book tell us about daily life?",
        back: "Some supplies were limited and access was controlled; everyday planning mattered.",
      },
      {
        id: "guide",
        front: "Is Ada an actual recorded eyewitness?",
        back: "No. She is a fictional educational composite, not a source of authentic personal quotations.",
      },
    ],
  },
  {
    id: "wave",
    title: "The Great Wave",
    category: "Artwork",
    subtitle: "Look closely. There is more than a wave.",
    href: "/artwork/the-great-wave",
    image: "/artworks/the-great-wave.webp",
    color: "yellow",
    source: {
      label: "Art Institute of Chicago · Hokusai",
      href: "https://www.artic.edu/artworks/24645",
    },
    questions: [
      {
        prompt: "How was Hokusai’s Great Wave made?",
        options: [
          "Oil paint on canvas",
          "A colour woodblock print",
          "Carved marble",
        ],
        answer: 1,
        explanation:
          "The Great Wave is a colour woodblock print, not an oil painting. Blocks allowed multiple impressions of the design.",
      },
      {
        prompt: "Which mountain appears beneath the curling wave?",
        options: ["Mount Fuji", "Mount Everest", "Mount Kilimanjaro"],
        answer: 0,
        explanation:
          "The small, stable outline of Mount Fuji contrasts with the wave’s enormous, moving crest.",
      },
      {
        prompt: "The Great Wave belongs to which series?",
        options: [
          "Water Lilies",
          "The Four Seasons",
          "Thirty-Six Views of Mount Fuji",
        ],
        answer: 2,
        explanation:
          "Hokusai explored the mountain from different viewpoints in Thirty-Six Views of Mount Fuji, around 1830–33.",
      },
    ],
    cards: [
      {
        id: "medium",
        front: "Painting, sculpture or print?",
        back: "A colour woodblock print by Katsushika Hokusai.",
      },
      {
        id: "fuji",
        front: "Look beneath the crest. Which mountain is there?",
        back: "Mount Fuji. Its small, steady shape contrasts with the immense wave.",
      },
      {
        id: "series",
        front: "Which larger project contains this design?",
        back: "Thirty-Six Views of Mount Fuji. The design dates to about 1830–33.",
      },
    ],
  },
  {
    id: "newton",
    title: "Isaac Newton’s study",
    category: "People",
    subtitle: "Follow a question from Earth to the sky.",
    href: "/people/isaac-newton",
    image: "/illustrations/newton-flat-v2.png",
    color: "lilac",
    reward: "newton-study",
    source: {
      label: "Royal Society · Newton’s Principia",
      href: "https://royalsociety.org/news/2012/the-fishy-blunder-that-nearly-prevented-newtons-masterpiece-from-being-published/",
    },
    questions: [
      {
        prompt: "What does universal gravitation connect?",
        options: [
          "Only objects in a laboratory",
          "Falling objects and the motion of celestial bodies",
          "Only the colour of light",
        ],
        answer: 1,
        explanation:
          "Newton’s mathematical framework linked motion on Earth with motion in the heavens.",
      },
      {
        prompt:
          "Which title belongs to Newton’s work on motion and gravitation?",
        options: [
          "Principia",
          "Thirty-Six Views of Mount Fuji",
          "Water Lilies",
        ],
        answer: 0,
        explanation:
          "The Principia was published in 1687 and set out a mathematical account of motion and gravitation.",
      },
      {
        prompt:
          "How should we treat an illustration of an apple hitting Newton?",
        options: [
          "As photographic proof",
          "As the complete explanation of his research",
          "As an illustrative story, not proof of the exact incident",
        ],
        answer: 2,
        explanation:
          "An editorial apple scene is not evidence that an apple struck Newton’s head. Scientific work involved much more than a single moment.",
      },
    ],
    cards: [
      {
        id: "gravity",
        front: "One framework, Earth and sky. Which idea connects them?",
        back: "Universal gravitation: the same gravitational framework applies to falling objects and celestial motion.",
      },
      {
        id: "book",
        front: "Name Newton’s 1687 book about motion and gravitation.",
        back: "The Principia, short for Philosophiæ Naturalis Principia Mathematica.",
      },
      {
        id: "story",
        front: "Does our apple illustration prove an apple hit his head?",
        back: "No. It is an editorial illustration of a familiar story, not a historical record of that exact incident.",
      },
    ],
  },
  {
    id: "principia",
    title: "Publishing the Principia",
    category: "Events",
    subtitle: "A great idea still needs a way into print.",
    href: "/events/newton-principia",
    image: "/illustrations/newton-flat-v2.png",
    color: "peach",
    reward: "principia-story",
    source: {
      label: "Royal Society · The story of publication",
      href: "https://royalsociety.org/news/2012/the-fishy-blunder-that-nearly-prevented-newtons-masterpiece-from-being-published/",
    },
    questions: [
      {
        prompt: "When was the Principia first published?",
        options: ["1969", "1687", "1889"],
        answer: 1,
        explanation:
          "Newton’s Principia appeared in 1687, with Halley’s help in bringing it to publication.",
      },
      {
        prompt: "Who helped finance its publication?",
        options: ["Edmond Halley", "Vincent van Gogh", "Marie Curie"],
        answer: 0,
        explanation:
          "Halley encouraged the work and supplied much of the money after the Royal Society’s funds were depleted.",
      },
      {
        prompt:
          "Which earlier publication had strained the Royal Society’s finances?",
        options: [
          "A book about spaceflight",
          "A collection of paintings",
          "An illustrated history of fishes",
        ],
        answer: 2,
        explanation:
          "The costly Historia Piscium had drained funds. Publishing scientific knowledge also depended on practical support.",
      },
    ],
    cards: [
      { id: "year", front: "The publication year?", back: "1687." },
      {
        id: "halley",
        front: "Whose support helped the book reach print?",
        back: "Edmond Halley’s encouragement and financial support were crucial.",
      },
      {
        id: "fish",
        front: "What unexpected subject nearly stood in its way?",
        back: "Fish. An expensive illustrated history of fishes had depleted the Royal Society’s funds.",
      },
    ],
  },
  {
    id: "cypresses",
    title: "Wheat Field with Cypresses",
    category: "Artwork",
    subtitle: "A summer landscape with a restless rhythm.",
    href: "/artwork/wheat-field-with-cypresses",
    image: "/artworks/wheat-field-with-cypresses.webp",
    color: "yellow",
    reward: "cypresses-painting",
    source: {
      label: "The Met · Wheat Field with Cypresses",
      href: "https://www.metmuseum.org/art/collection/search/436535",
    },
    questions: [
      {
        prompt: "Who made this 1889 landscape?",
        options: ["Claude Monet", "Katsushika Hokusai", "Vincent van Gogh"],
        answer: 2,
        explanation:
          "Vincent van Gogh painted this landscape in 1889, during his time at Saint-Rémy.",
      },
      {
        prompt: "What is the medium?",
        options: ["Oil on canvas", "Colour woodblock print", "Bronze"],
        answer: 0,
        explanation:
          "It is an oil painting. Thick, visible paint contributes to its energetic surface.",
      },
      {
        prompt:
          "Which feature makes a strong vertical contrast with the wheat field?",
        options: ["A skyscraper", "The cypress trees", "A flagpole"],
        answer: 1,
        explanation:
          "The tall, dark cypresses contrast with the broad field and rolling sky. That is an observation of the composition, not a fixed hidden meaning.",
      },
    ],
    cards: [
      {
        id: "artist",
        front: "Who painted it, and when?",
        back: "Vincent van Gogh, 1889.",
      },
      {
        id: "paint",
        front: "What creates the raised, energetic surface?",
        back: "Thick applications of oil paint, often called impasto.",
      },
      {
        id: "trees",
        front: "What anchors the right side of the landscape?",
        back: "Tall cypress trees, set against the wheat field and swirling sky.",
      },
    ],
  },
];
export const learningRewards = [
  {
    id: "newton-study",
    kind: "People",
    title: "Isaac Newton’s study",
    description:
      "Open his illustrated study and invite him to your roundtable.",
    cost: 25,
    href: "/people/isaac-newton",
    image: "/illustrations/newton-flat-v2.png",
    person: "isaac-newton",
    color: "lilac",
  },
  {
    id: "principia-story",
    kind: "Events",
    title: "Publishing the Principia",
    description: "Uncover the unexpected story behind a scientific milestone.",
    cost: 25,
    href: "/events/newton-principia",
    image: "/illustrations/newton-flat-v2.png",
    color: "peach",
  },
  {
    id: "cypresses-painting",
    kind: "Artwork",
    title: "Wheat Field with Cypresses",
    description: "Add Van Gogh’s original painting to the cylindrical gallery.",
    cost: 25,
    href: "/artwork/wheat-field-with-cypresses",
    image: "/artworks/wheat-field-with-cypresses.webp",
    color: "yellow",
  },
] as const;
export type LearningRewardId = (typeof learningRewards)[number]["id"];
export const getLearningTopic = (id: string) =>
  learningTopics.find((t) => t.id === id);
export const rewardForHref = (href: string) =>
  learningRewards.find((r) => r.href === href.split(/[?#]/)[0]);
export const activityId = (topic: string, kind: "quiz" | "cards") =>
  `${topic}:${kind}`;
export const activityValue = (id: string) => (id.endsWith(":quiz") ? 15 : 10);
export const learningBadges = [
  {
    id: "first",
    name: "First spark",
    detail: "Complete your first activity.",
    icon: "spark",
    color: "yellow",
  },
  {
    id: "curie",
    name: "Lab partner",
    detail: "Complete both Marie Curie activities.",
    icon: "flask",
    color: "lilac",
  },
  {
    id: "blitz",
    name: "History listener",
    detail: "Complete both Blitz activities.",
    icon: "book",
    color: "peach",
  },
  {
    id: "wave",
    name: "Close observer",
    detail: "Complete both Great Wave activities.",
    icon: "eye",
    color: "yellow",
  },
  {
    id: "perfect",
    name: "Sharp eye",
    detail: "Get all three quiz questions right in one attempt.",
    icon: "star",
    color: "peach",
  },
  {
    id: "cards",
    name: "Memory maker",
    detail: "Master three different flashcard decks.",
    icon: "cards",
    color: "lilac",
  },
  {
    id: "explorer",
    name: "Across the worlds",
    detail: "Finish all six starter activities.",
    icon: "compass",
    color: "yellow",
  },
  {
    id: "collector",
    name: "Door opener",
    detail: "Unlock all three bonus discoveries.",
    icon: "key",
    color: "lilac",
  },
] as const;
