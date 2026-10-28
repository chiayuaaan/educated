export const eventCategories = [
  "Everyday lives",
  "New frontiers",
  "Ideas & inventions",
] as const;
export type EventCategory = (typeof eventCategories)[number];
export type EventClue = {
  id: string;
  title: string;
  x: number;
  y: number;
  fact: string;
  question: string;
  answer: string;
  source: string;
};
export type HistoryEvent = {
  slug: string;
  title: string;
  subtitle: string;
  category: EventCategory;
  date: string;
  year: number;
  place: string;
  accent: string;
  image: string;
  galleryImage: string;
  intro: string;
  contentNote?: string;
  npc: {
    id: string;
    name: string;
    role: string;
    column: number;
    x: number;
    feet: number;
    height: number;
    voice: string;
    greeting: string;
  };
  clues: EventClue[];
  sources: { id: string; label: string; href: string }[];
  quiz: {
    question: string;
    options: string[];
    answer: number;
    explanation: string;
  };
  related: { label: string; href: string }[];
  context: string;
};
export const historyEvents: HistoryEvent[] = [
  {
    slug: "life-in-the-blitz",
    title: "World War II",
    subtitle: "Life in the Blitz",
    category: "Everyday lives",
    date: "Autumn 1940",
    year: 1940,
    place: "London, Britain",
    accent: "#8b7957",
    image: "/events/blitz-room-v1.webp",
    galleryImage: "/events/blitz-gallery-v2.webp",
    intro:
      "Step into a representative civilian shelter. Notice the small things that helped people carry on.",
    contentNote:
      "WWII civilian history · no combat, graphic imagery or sudden sound effects.",
    npc: {
      id: "ada-warden",
      name: "Ada",
      role: "Civilian air-raid warden · fictional composite",
      column: 0,
      x: 46,
      feet: 89,
      height: 58,
      voice:
        "A calm, practical adult civilian warden. Warm and matter-of-fact, not a military commander. No comic wartime slang or invented family trauma.",
      greeting:
        "Come in. You can ask me about daily life, or look around first. The radio, the shelter and that little ration book each tell a different part of the story.",
    },
    clues: [
      {
        id: "shelter",
        title: "A place to shelter",
        x: 20,
        y: 57,
        fact: "During the Blitz, shelters and civil-defence volunteers were part of civilian protection. No shelter could make every risk disappear.",
        question: "What did an air-raid warden do?",
        answer:
          "Wardens helped with blackout precautions and guided people towards shelters. During raids they also reported damage and coordinated help. I represent that civilian role, rather than one documented individual.",
        source: "iwm-shelters",
      },
      {
        id: "radio",
        title: "A familiar voice",
        x: 90,
        y: 37,
        fact: "Wireless sets connected households with news and official broadcasts. This illustrated receiver represents a period object, not one particular surviving radio.",
        question: "Why was the wireless important?",
        answer:
          "A wireless could bring news and official information into the home. It was one way people stayed connected; not every household had exactly the same experience.",
        source: "iwm-shelters",
      },
      {
        id: "ration-book",
        title: "The little book",
        x: 78,
        y: 85,
        fact: "Britain introduced food rationing in January 1940. Coupons controlled access to certain scarce foods; they were not a substitute for paying.",
        question: "What was a ration book for?",
        answer:
          "Coupons helped share some scarce foods more fairly. You still needed money to buy them. Different foods had different rules, and those rules changed as the war continued.",
        source: "iwm-rations",
      },
    ],
    sources: [
      {
        id: "iwm-shelters",
        label: "Imperial War Museums · Civil defence and shelters",
        href: "https://www.iwm.org.uk/file-download/download/public/13301",
      },
      {
        id: "iwm-rations",
        label: "Imperial War Museums · Food rationing resource",
        href: "https://www.iwm.org.uk/sites/default/files/fies/2021-07/connecting_sharing_learning_second_world_war.pdf",
      },
    ],
    quiz: {
      question: "What did ration coupons do?",
      options: [
        "Made every food free",
        "Controlled access to some scarce foods",
        "Replaced ordinary money",
      ],
      answer: 1,
      explanation:
        "Coupons regulated particular purchases. People still paid for food; not every food was rationed.",
    },
    related: [
      {
        label: "Place this moment on a timeline",
        href: "/discover?start=1939&end=1945&continent=Europe",
      },
      {
        label: "Compare perspectives around a table",
        href: "/people/discussion",
      },
    ],
    context:
      "Representative London civilian shelter, autumn 1940, during the Blitz and World War II (1939–1945). It is a learning reconstruction, not an exact shelter or testimony. Rationing of some food began January 1940. Wardens were civilian helpers, not necessarily soldiers. A 1940 character cannot claim to have witnessed later events or know the war's outcome. Critical factual discussion is allowed; never glorify war, Nazism or persecution. Do not invent real victims, memories or exact incidents. This room cannot stand in for the global history of WWII or experiences of all its victims.",
  },
  {
    slug: "apollo-11",
    title: "First Moon Landing",
    subtitle: "Apollo 11",
    category: "New frontiers",
    date: "20–21 July 1969",
    year: 1969,
    place: "Sea of Tranquility, Moon",
    accent: "#8d794d",
    image: "/events/apollo-room-v1.webp",
    galleryImage: "/events/apollo-gallery-v2.webp",
    intro:
      "Look beyond the famous first step. Follow the clues left by a scientific mission.",
    npc: {
      id: "lunar-guide",
      name: "Alex",
      role: "Lunar reconstruction guide · not an Apollo crew member",
      column: 1,
      x: 45,
      feet: 87,
      height: 56,
      voice:
        "An approachable, precise fictional educational guide in an Apollo-style suit. Explain simply; do not impersonate Armstrong, Aldrin or claim to be a third lunar crew member.",
      greeting:
        "Welcome to the reconstruction. I’m a guide, not one of the Apollo crew. Look at the lander, the instrument and the footprints. What would you like to understand?",
    },
    clues: [
      {
        id: "lander",
        title: "Eagle",
        x: 77,
        y: 40,
        fact: "Eagle carried Neil Armstrong and Buzz Aldrin to the surface. Michael Collins stayed in lunar orbit aboard Columbia.",
        question: "Who stayed in lunar orbit?",
        answer:
          "Michael Collins piloted Columbia in lunar orbit while Neil Armstrong and Buzz Aldrin descended in Eagle. Only Armstrong and Aldrin walked on the Moon on Apollo 11; I’m an illustrated guide, not another astronaut from that mission.",
        source: "nasa-apollo",
      },
      {
        id: "reflector",
        title: "A scientific errand",
        x: 19,
        y: 73,
        fact: "The crew deployed scientific instruments, including a laser-ranging retroreflector. The mission was much more than planting a flag.",
        question: "What is that instrument for?",
        answer:
          "The retroreflector returns laser light towards Earth. Measuring the light’s travel time allows very precise studies of the Earth–Moon distance. It is one of Apollo 11’s scientific legacies.",
        source: "nasa-apollo",
      },
      {
        id: "footprints",
        title: "No wind to erase them",
        x: 63,
        y: 83,
        fact: "The Moon has no substantial atmosphere or wind like Earth's. Its surface can preserve disturbances, though it is not an unchanging museum.",
        question: "Why do the footprints remain?",
        answer:
          "There is no Earth-like wind or rain to quickly smooth them away. Impacts and other surface processes still change the Moon over long periods. Notice that this illustration is an interpretation, not a photograph of a particular footprint.",
        source: "nasa-apollo",
      },
    ],
    sources: [
      {
        id: "nasa-apollo",
        label: "NASA · Apollo 11 mission record",
        href: "https://www.nasa.gov/mission/apollo-11/",
      },
    ],
    quiz: {
      question: "Who remained in Columbia during the lunar landing?",
      options: ["Buzz Aldrin", "Neil Armstrong", "Michael Collins"],
      answer: 2,
      explanation:
        "Collins remained in lunar orbit. Armstrong and Aldrin descended to the surface in Eagle.",
    },
    related: [
      {
        label: "Explore the Apollo field study",
        href: "/discover/story/apollo-11",
      },
      { label: "Explore more scientific minds", href: "/people" },
    ],
    context:
      "Apollo 11 launched 16 July and returned 24 July 1969. Eagle landed on 20 July UTC; Armstrong's first surface step occurred on 21 July UTC (20 July in the United States). Armstrong and Aldrin walked on the Moon, Collins orbited in Columbia. The crew collected samples and deployed scientific instruments including a retroreflector. There was no Apollo 11 lunar rover. The flag was supported by a horizontal rod, not wind. The scene guide is explicitly fictional and not a crew member or real witness. No outdoor lunar sound, atmospheric sky glow or technology after this mission presented as present.",
  },
  {
    slug: "gutenberg-workshop",
    title: "The Printing Press",
    subtitle: "Gutenberg’s workshop",
    category: "Ideas & inventions",
    date: "c. 1455",
    year: 1455,
    place: "Mainz, Europe",
    accent: "#a16d48",
    image: "/events/print-room-v1.webp",
    galleryImage: "/events/print-gallery-v2.webp",
    intro:
      "A page starts with many small decisions. Meet an apprentice and follow the work from type to paper.",
    npc: {
      id: "johann-apprentice",
      name: "Johann",
      role: "Printer’s apprentice · fictional composite",
      column: 2,
      x: 49,
      feet: 90,
      height: 60,
      voice:
        "A curious, practical young adult apprentice, proud of careful handwork. Clear ordinary language, no exaggerated medieval dialect. Not Johannes Gutenberg himself.",
      greeting:
        "Mind the ink! I’m Johann, an imagined apprentice—not Gutenberg himself. Shall we look at the letters, the ink or the press? Each has a job to do.",
    },
    clues: [
      {
        id: "press",
        title: "Pressure, evenly applied",
        x: 24,
        y: 53,
        fact: "A mechanical press helped transfer ink from arranged type onto a sheet. This workshop is a representative reconstruction.",
        question: "What does the press do?",
        answer:
          "The press applies pressure so the inked type leaves its impression on the sheet. The type, the ink and the pressure must work together. This illustrated press represents the process, not a proven reconstruction of Gutenberg’s exact machine.",
        source: "loc-print",
      },
      {
        id: "type",
        title: "Letters, to use again",
        x: 87,
        y: 55,
        fact: "Reusable metal sorts could be arranged into lines, printed, taken apart and used for another page.",
        question: "Why reuse the letters?",
        answer:
          "Once a page is finished, the individual metal sorts can be returned to their cases and arranged again. Reusable type made repeated page production practical; it did not remove the need for skilled labour.",
        source: "loc-print",
      },
      {
        id: "sheet",
        title: "Printed, then finished",
        x: 92,
        y: 80,
        fact: "The Gutenberg Bible combined printed text with hand-added colour and decoration. Printing did not instantly replace handwork.",
        question: "Was every part of a page printed?",
        answer:
          "No. The Gutenberg Bible’s text was printed, but coloured capitals and decoration could be added by hand. Printing and handwork existed together. Nor did Gutenberg invent printing worldwide: printing and movable type had earlier histories in East Asia.",
        source: "loc-print",
      },
    ],
    sources: [
      {
        id: "loc-print",
        label: "Library of Congress · The Gutenberg Bible",
        href: "https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html",
      },
      {
        id: "mainz-print",
        label: "Gutenberg Museum · Historical chronology",
        href: "https://www.gutenberg.de/en/microsite/gutenberg/zeit/zeitleiste_gutenberg",
      },
    ],
    quiz: {
      question: "What made movable type reusable?",
      options: [
        "Each letter sort could be rearranged",
        "Every page was a single carved block",
        "The paper could never be marked",
      ],
      answer: 0,
      explanation:
        "Individual sorts could be redistributed and set again. The workshop still required careful manual work.",
    },
    related: [
      {
        label: "Try the printing field study",
        href: "/discover/story/gutenberg-press",
      },
      { label: "From workshop to artworks", href: "/artwork" },
    ],
    context:
      "A representative Mainz workshop c.1455. Gutenberg's European movable-metal-type printing system combined type, suitable ink and a mechanical press. The Gutenberg Bible is conventionally dated c.1455; precise production dates are debated. Some decoration was added by hand. Printing and movable type existed earlier in East Asia; do not call Gutenberg the inventor of printing worldwide. Johann is a fictional apprentice, not Gutenberg or a documented worker, and cannot claim real memories, biographies or later historical foreknowledge.",
  },
];
export function getHistoryEvent(slug: string) {
  return historyEvents.find((event) => event.slug === slug);
}
