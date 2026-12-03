export const heritageExhibit = {
  id: "apollo-lunar-module",
  title: "Apollo lunar module",
  model: "/models/apollo-lunar-module.glb",
  poster: "/models/apollo-lunar-module-poster.webp",
  credit: "NASA / Michael D. Carbajal",
  source: "https://science.nasa.gov/3d-resources/apollo-lunar-module/",
  historySource:
    "https://www.nasa.gov/history/apollos-lunar-module-bridged-technological-leap-to-the-moon/",
  landingSource: "https://science.nasa.gov/resource/apollo-landing-sites/",
  summary:
    "Two stages. One journey to the surface. Explore the spacecraft that took astronauts down to the Moon—and brought them back to lunar orbit.",
  discovery:
    "The ascent stage carried the astronauts back to lunar orbit. The descent stage, including the landing gear, stayed on the Moon and served as the launch platform.",
  parts: [
    {
      id: "ascent",
      title: "Ascent stage",
      label: "The journey back",
      description:
        "The upper cabin held two astronauts. Its own engine lifted them from the Moon to rendezvous with the command module in lunar orbit.",
      position: "0m 0.216m 0.084m",
      normal: "0m 0m 1m",
      orbit: "0deg 76deg 0.95m",
      target: "0m 0.15m 0m",
      source: "historySource",
    },
    {
      id: "descent",
      title: "Descent stage",
      label: "A launchpad left behind",
      description:
        "The lower stage provided the engine for landing and carried supplies. It stayed on the surface when the ascent stage launched back to orbit.",
      position: "0.080m 0.105m 0.084m",
      normal: "0m 0m 1m",
      orbit: "32deg 76deg 0.95m",
      target: "0m 0.15m 0m",
      source: "landingSource",
    },
    {
      id: "gear",
      title: "Landing gear",
      label: "Four feet on the Moon",
      description:
        "Four legs supported the spacecraft on the surface. They belonged to the descent stage, which also became the platform for the astronauts’ departure.",
      position: "0.182m 0.012m 0m",
      normal: "1m 0m 0m",
      orbit: "70deg 76deg 0.95m",
      target: "0m 0.15m 0m",
      source: "historySource",
    },
  ],
} as const;

export type HeritagePartId = string;
export type HeritageCategory = "sculpture" | "space";
export type HeritageSource = { label: string; href: string };
export type HeritageExhibit = {
  id: string;
  title: string;
  category: HeritageCategory;
  kicker: string;
  model: string;
  poster: string;
  credit: string;
  source: string;
  summary: string;
  provenance: string;
  metadata: { label: string; value: string }[];
  alt: string;
  tabletop: string;
  camera: { orbit: string; target: string };
  parts: {
    id: HeritagePartId;
    title: string;
    label: string;
    description: string;
    position: string;
    normal: string;
    orbit: string;
    target: string;
    evidence: HeritageSource;
  }[];
  investigation: {
    question: string;
    choices: { id: string; title: string }[];
    correct: string;
    hint: string;
    heading: string;
    discovery: string;
    evidence: HeritageSource;
  };
  related: { href: string; label: string };
};

export const heritageCategories = [
  {
    id: "sculpture",
    label: "Sculpture",
    description: "Art you can walk around.",
  },
  {
    id: "space",
    label: "Space exploration",
    description: "Engineering beyond Earth.",
  },
] as const;

const doryphorosSource: HeritageSource = {
  label: "SMK · Doryphoros, KAS11",
  href: "https://open.smk.dk/en/artwork/image/KAS11",
};
const venusSource: HeritageSource = {
  label: "SMK · Venus de Milo, KAS434",
  href: "https://open.smk.dk/en/artwork/image/KAS434",
};

export const heritageExhibits: readonly HeritageExhibit[] = [
  {
    id: "doryphoros",
    title: "Doryphoros",
    category: "sculpture",
    kicker: "SCULPTURE · THE SPEAR BEARER",
    model: "/models/doryphoros.glb",
    poster: "/models/doryphoros-poster.webp",
    credit: "SMK — National Gallery of Denmark · Public domain",
    source: doryphorosSource.href,
    summary:
      "A figure at rest, with a body full of movement. Walk around the Spear Bearer and discover how a shift in weight brings a standing pose to life.",
    provenance:
      "Scan of SMK’s plaster cast, KAS11, after a Roman marble copy of the ancient design associated with Polykleitos. The cast was acquired in 1896; it is not the lost Greek bronze.",
    metadata: [
      { label: "DESIGN", value: "After Polykleitos" },
      { label: "ANCIENT DESIGN", value: "c. 450 BCE" },
      { label: "SCANNED OBJECT", value: "SMK plaster cast" },
    ],
    alt: "Three-dimensional scan of SMK’s full-length plaster cast of Doryphoros, a standing male figure with shifted weight and a bent arm. Drag to rotate; pinch or scroll to zoom.",
    tabletop: "Tabletop reproduction · 40 cm tall at its starting scale",
    camera: { orbit: "-12deg 82deg 1m", target: "0m 0.20m 0m" },
    parts: [
      {
        id: "weight",
        title: "Weight & balance",
        label: "One leg carries the weight",
        description:
          "The figure balances its weight unevenly between the legs. This weight shift is part of contrapposto: a standing body can appear relaxed without being symmetrical.",
        position: "-0.027m 0.13m 0.025m",
        normal: "0m 0m 1m",
        orbit: "-12deg 82deg 1m",
        target: "0m 0.20m 0m",
        evidence: doryphorosSource,
      },
      {
        id: "shoulders",
        title: "Shoulders & hips",
        label: "A quiet counterbalance",
        description:
          "Look at the line across the shoulders, then the line across the hips. Their opposing slopes help create the movement that SMK’s catalogue describes in the pose.",
        position: "0m 0.30m 0.025m",
        normal: "0m 0m 1m",
        orbit: "15deg 82deg 1m",
        target: "0m 0.20m 0m",
        evidence: doryphorosSource,
      },
      {
        id: "cast",
        title: "A cast of a copy",
        label: "An artwork travels through copies",
        description:
          "This digital object records a plaster cast. SMK identifies the marble work it copies in Naples, itself a Roman copy of the ancient design. A cast preserves a form without being the original material.",
        position: "0.035m 0.025m 0.025m",
        normal: "0m 0m 1m",
        orbit: "35deg 82deg 1m",
        target: "0m 0.20m 0m",
        evidence: doryphorosSource,
      },
    ],
    investigation: {
      question: "What gives this standing figure its sense of movement?",
      choices: [
        { id: "symmetry", title: "Perfectly level shoulders and hips" },
        {
          id: "contrapposto",
          title: "Shifted weight and opposing body angles",
        },
        { id: "material", title: "The white surface alone" },
      ],
      correct: "contrapposto",
      hint: "Compare the supporting leg, the hips and the shoulders. Their balance is not perfectly symmetrical.",
      heading: "A weight shift creates movement.",
      discovery:
        "Doryphoros uses contrapposto: weight shifts to one leg while the shoulders and hips counterbalance. The pose can feel alive even when the figure stands still.",
      evidence: doryphorosSource,
    },
    related: { href: "/artwork", label: "Explore the artwork collection" },
  },
  {
    id: "venus-de-milo",
    title: "Venus de Milo",
    category: "sculpture",
    kicker: "SCULPTURE · APHRODITE OF MELOS",
    model: "/models/venus-de-milo.glb",
    poster: "/models/venus-de-milo-poster.webp",
    credit: "SMK — National Gallery of Denmark · Public domain",
    source: venusSource.href,
    summary:
      "A turn of the torso. A fall of drapery. Explore the form of Venus de Milo from every side, and look at how a museum cast carries an ancient sculpture into another place.",
    provenance:
      "Untextured scan of SMK’s plaster cast, KAS434, displayed with a neutral material. It copies the ancient marble in the Louvre; it is not a scan of the Louvre original. Missing arms have not been reconstructed.",
    metadata: [
      { label: "ANCIENT WORK", value: "2nd century BCE" },
      { label: "SCANNED OBJECT", value: "SMK plaster cast" },
      { label: "MARBLE ORIGINAL", value: "Louvre, Paris" },
    ],
    alt: "Three-dimensional scan of SMK’s plaster cast after Venus de Milo: an armless standing female figure with drapery around the lower body. Drag to rotate; pinch or scroll to zoom.",
    tabletop: "Tabletop reproduction · 40 cm tall at its starting scale",
    camera: { orbit: "-10deg 82deg 1m", target: "0m 0.20m 0m" },
    parts: [
      {
        id: "torso",
        title: "Turned torso",
        label: "Read the figure from every side",
        description:
          "Turn the model to compare the chest, waist and hips. The changing direction of the body gives the pose depth that a single frontal photograph cannot fully show.",
        position: "0m 0.27m 0.035m",
        normal: "0m 0m 1m",
        orbit: "-15deg 82deg 1m",
        target: "0m 0.20m 0m",
        evidence: venusSource,
      },
      {
        id: "drapery",
        title: "Drapery",
        label: "Stone made to suggest cloth",
        description:
          "The folds around the lower body contrast with the smoother torso. On this plaster cast, they preserve the form of drapery carved in the ancient marble.",
        position: "0m 0.13m 0.04m",
        normal: "0m 0m 1m",
        orbit: "25deg 82deg 1m",
        target: "0m 0.20m 0m",
        evidence: venusSource,
      },
      {
        id: "material",
        title: "Cast & original",
        label: "Same form, different material",
        description:
          "SMK records its object as plaster and identifies the original as marble in the Louvre. This scan lets you explore the cast’s shape; it cannot reproduce the original marble’s material or history of touch.",
        position: "0.035m 0.33m 0.02m",
        normal: "1m 0m 0m",
        orbit: "-38deg 82deg 1m",
        target: "0m 0.20m 0m",
        evidence: venusSource,
      },
    ],
    investigation: {
      question: "Which object does this 3D scan actually record?",
      choices: [
        { id: "louvre", title: "The original marble in the Louvre" },
        { id: "plaster", title: "SMK’s plaster cast after the marble" },
        {
          id: "reconstruction",
          title: "A new reconstruction with restored arms",
        },
      ],
      correct: "plaster",
      hint: "Check “Cast & original”. A similar shape does not mean it is the same physical object or material.",
      heading: "A cast carries the form, not the original material.",
      discovery:
        "This model records SMK’s plaster cast after Venus de Milo. The ancient original is marble and is held by the Louvre. Distinguishing the cast, the original and the digital scan helps us read museum objects accurately.",
      evidence: venusSource,
    },
    related: { href: "/artwork", label: "Explore the artwork collection" },
  },
  {
    ...heritageExhibit,
    category: "space",
    kicker: "SPACE EXPLORATION · 1969",
    provenance:
      "A digital model of the lunar-module design, rather than a scan of a flown artifact.",
    metadata: [
      { label: "MISSION", value: "Apollo lunar landings" },
      { label: "MODEL BY", value: "NASA" },
      { label: "YOUR VIEW", value: "3D & real-world AR" },
    ],
    alt: "Three-dimensional Apollo lunar module with upper cabin, descent stage and four landing legs. Drag to rotate; pinch or scroll to zoom.",
    tabletop: "Tabletop model · about 39 cm wide at its starting scale",
    camera: { orbit: "-28deg 76deg 0.88m", target: "0m 0.15m 0m" },
    parts: heritageExhibit.parts.map(({ source, ...part }) => ({
      ...part,
      evidence: { label: "NASA source", href: heritageExhibit[source] },
    })),
    investigation: {
      question: "What carried the astronauts back to lunar orbit?",
      choices: [
        { id: "descent", title: "The descent stage" },
        { id: "ascent", title: "The ascent stage" },
        { id: "both", title: "Both stages together" },
      ],
      correct: "ascent",
      hint: "Look again at the upper cabin. The landing stage stayed on the surface—what could lift off from it?",
      heading: "The ascent stage returned to orbit.",
      discovery: heritageExhibit.discovery,
      evidence: {
        label: "NASA’s Apollo landing sites",
        href: heritageExhibit.landingSource,
      },
    },
    related: {
      href: "/events/apollo-11",
      label: "Continue to the Moon landing",
    },
  },
];

export function getHeritageExhibit(id: string) {
  return heritageExhibits.find((exhibit) => exhibit.id === id);
}
export function heritageExhibitHref(id: string) {
  return `/heritage/${encodeURIComponent(id)}`;
}
export const defaultHeritageExhibit = heritageExhibits.find(
  (exhibit) => exhibit.id === heritageExhibit.id,
)!;
