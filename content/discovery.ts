export const continents = [
  "Africa",
  "Antarctica",
  "Asia",
  "Europe",
  "North America",
  "Oceania",
  "South America",
] as const;
export type Continent = (typeof continents)[number];
export type MomentKind = "Event" | "Invention" | "Person" | "Artwork";
export const kindColors: Record<MomentKind, string> = {
  Event: "#b66e42",
  Invention: "#a18842",
  Person: "#77835e",
  Artwork: "#5f7d94",
};
export type HistoricalMoment = {
  slug: string;
  title: string;
  year: number;
  date: string;
  kind: MomentKind;
  country: string;
  continent: Continent;
  place: string;
  coordinates: [number, number];
  summary: string;
  detail: string;
  image: string;
  alt: string;
  imageCredit: string;
  source: { name: string; url: string };
  href?: string;
  fullStory?: boolean;
};

export const historicalMoments: HistoricalMoment[] = [
  {
    slug: "machu-picchu",
    title: "A city in the clouds",
    year: 1450,
    date: "15th century",
    kind: "Event",
    country: "PER",
    continent: "South America",
    place: "Machu Picchu, Peru",
    coordinates: [-72.545, -13.164],
    summary:
      "Inca builders shape a mountain ridge into a city of terraces and stone.",
    detail:
      "Machu Picchu was built in the fifteenth century. Its terraces, water channels and carefully fitted stonework join architecture to a dramatic Andean landscape. The year 1450 is an approximate timeline anchor, not a documented foundation date.",
    image: "/history/machu-picchu.webp",
    alt: "Machu Picchu’s stone terraces in their Andean mountain setting.",
    imageCredit: "Brian Jeffery Beggerly · CC BY 2.0 · resized",
    source: {
      name: "UNESCO · Historic Sanctuary of Machu Picchu",
      url: "https://whc.unesco.org/en/list/274/",
    },
  },
  {
    slug: "gutenberg-press",
    title: "A world in print",
    year: 1455,
    date: "c. 1455",
    kind: "Invention",
    country: "DEU",
    continent: "Europe",
    place: "Mainz, Germany",
    coordinates: [8.247, 49.99],
    summary:
      "Gutenberg’s workshop turns movable metal type into books at a new scale.",
    detail:
      "The Gutenberg Bible demonstrated a European system combining reusable metal type, suitable ink and a mechanical press. Printing and movable type already had histories in East Asia; Gutenberg did not invent printing worldwide.",
    image: "/history/gutenberg-bible.webp",
    alt: "An open Gutenberg Bible, showing two columns of Gothic type and coloured decoration.",
    imageCredit: "Library of Congress · Gutenberg Bible",
    source: {
      name: "Library of Congress · The Gutenberg Bible",
      url: "https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html",
    },
    href: "/discover/story/gutenberg-press",
    fullStory: true,
  },
  {
    slug: "newton-principia",
    href: "/people/isaac-newton",
    title: "The mathematics of motion",
    year: 1687,
    date: "1687",
    kind: "Person",
    country: "GBR",
    continent: "Europe",
    place: "London, United Kingdom",
    coordinates: [-0.12, 51.51],
    summary:
      "Newton’s Principia brings motion and gravitation into a mathematical framework.",
    detail:
      "Newton’s Principia was published in London in 1687, with Edmond Halley’s encouragement and financial support. Its mathematical account of motion and universal gravitation connected falling objects on Earth with the movements of celestial bodies.",
    image: "/illustrations/newton-flat-v2.png",
    alt: "An editorial illustration of Isaac Newton beneath an apple tree.",
    imageCredit: "Educated? · editorial illustration",
    source: {
      name: "Royal Society · Publishing Newton’s masterpiece",
      url: "https://royalsociety.org/news/2012/the-fishy-blunder-that-nearly-prevented-newtons-masterpiece-from-being-published/",
    },
  },
  {
    slug: "hokusai-wave",
    title: "The Great Wave",
    year: 1831,
    date: "c. 1830–33",
    kind: "Artwork",
    country: "JPN",
    continent: "Asia",
    place: "Edo (Tokyo), Japan",
    coordinates: [139.69, 35.68],
    summary: "Hokusai sets a towering wave against a distant Mount Fuji.",
    detail:
      "This colour woodblock print belongs to Thirty-Six Views of Mount Fuji. Its design dates to about 1830–33; 1831 is used here as an approximate sorting year. The marker indicates the artist’s Edo context, not an exact viewpoint depicted in the print.",
    image: "/artworks/the-great-wave.webp",
    alt: "Hokusai’s actual woodblock print The Great Wave.",
    imageCredit: "Art Institute of Chicago · CC0",
    source: {
      name: "Art Institute of Chicago · Under the Wave off Kanagawa",
      url: "https://www.artic.edu/artworks/24645/under-the-wave-off-kanagawa-kanagawa-oki-nami-ura",
    },
    href: "/artwork/the-great-wave",
  },
  {
    slug: "curie-elements",
    title: "Two new elements",
    year: 1898,
    date: "1898",
    kind: "Person",
    country: "FRA",
    continent: "Europe",
    place: "Paris, France",
    coordinates: [2.35, 48.85],
    summary: "Marie and Pierre Curie announce polonium and radium.",
    detail:
      "Investigating pitchblende in Paris, Marie and Pierre Curie identified polonium and radium in 1898. The discovery opened new ways to investigate radioactivity; it also preceded a full understanding of radiation’s dangers.",
    image: "/illustrations/curie-flat-v2.png",
    alt: "An editorial illustration of Marie Curie with laboratory glassware.",
    imageCredit: "Educated? · editorial illustration",
    source: {
      name: "Nobel Prize · Marie Curie facts",
      url: "https://www.nobelprize.org/prizes/physics/1903/marie-curie/facts/",
    },
    href: "/people/marie-curie",
  },
  {
    slug: "first-flight",
    title: "Twelve seconds airborne",
    year: 1903,
    date: "17 December 1903",
    kind: "Invention",
    country: "USA",
    continent: "North America",
    place: "Kill Devil Hills, United States",
    coordinates: [-75.668, 36.018],
    summary:
      "The Wright brothers make their first controlled, powered flights.",
    detail:
      "On 17 December 1903, Orville and Wilbur Wright made four flights at Kill Devil Hills, North Carolina. Orville’s first flight lasted twelve seconds. Years of gliding experiments, wind-tunnel work and control-system development made this moment possible.",
    image: "/history/first-flight.webp",
    alt: "The Wright Flyer just above the sand during the first flight, with Wilbur Wright alongside.",
    imageCredit: "Library of Congress, via National Park Service",
    source: {
      name: "National Park Service · The first flight",
      url: "https://www.nps.gov/wrbr/learn/historyculture/thefirstflight.htm",
    },
  },
  {
    slug: "life-in-the-blitz",
    title: "An ordinary evening in the Blitz",
    year: 1940,
    date: "Autumn 1940",
    kind: "Event",
    country: "GBR",
    continent: "Europe",
    place: "London, United Kingdom",
    coordinates: [-0.12, 51.51],
    summary: "Explore civilian shelter life with a fictional air-raid warden.",
    detail:
      "A source-informed illustrated scene introduces shelter routines, wireless information and rationing during the Blitz. Its guide is a fictional composite, not a witness or a survivor. This is one civilian perspective, not an account of the whole Second World War.",
    image: "/events/blitz-room-v1.webp",
    alt: "An illustrated civilian air-raid shelter, reconstructed for learning.",
    imageCredit:
      "Educated? · editorial reconstruction, not a period photograph",
    source: {
      name: "Imperial War Museums · Life on the Home Front",
      url: "https://www.iwm.org.uk/file-download/download/public/13301",
    },
    href: "/events/life-in-the-blitz",
  },
  {
    slug: "apollo-11",
    title: "A first step beyond Earth",
    year: 1969,
    date: "20 July 1969",
    kind: "Event",
    country: "USA",
    continent: "North America",
    place: "Kennedy Space Center, United States",
    coordinates: [-80.604, 28.608],
    summary: "Apollo 11 carries the first people to walk on the Moon.",
    detail:
      "Neil Armstrong and Buzz Aldrin landed on the Moon while Michael Collins remained in lunar orbit. This Earth marker identifies Apollo 11’s launch site in Florida; the landing itself took place at Tranquility Base on the Moon.",
    image: "/history/apollo-11.webp",
    alt: "Buzz Aldrin beside the United States flag on the lunar surface during Apollo 11.",
    imageCredit: "NASA · AS11-40-5875",
    source: {
      name: "NASA · Apollo 11 mission",
      url: "https://www.nasa.gov/mission/apollo-11/",
    },
    href: "/discover/story/apollo-11",
    fullStory: true,
  },
  {
    slug: "mandela-inauguration",
    title: "A new democratic chapter",
    year: 1994,
    date: "10 May 1994",
    kind: "Person",
    country: "ZAF",
    continent: "Africa",
    place: "Pretoria, South Africa",
    coordinates: [28.212, -25.74],
    summary:
      "Nelson Mandela is inaugurated as South Africa’s first democratically elected president.",
    detail:
      "Mandela’s inauguration at the Union Buildings followed South Africa’s first national democratic election in which citizens of all races could vote. It marked a major political transition after apartheid, not the end of the country’s challenges.",
    image: "/history/mandela.webp",
    alt: "Nelson Mandela at his 1994 presidential inauguration.",
    imageCredit: "Nelson Mandela Foundation · historical record",
    source: {
      name: "Nelson Mandela Foundation · 10 May 1994",
      url: "https://www.nelsonmandela.org/on-this-day/entry/nelson-mandela-is-inaugurated-in-pretoria-as-south-africas-first-democratic",
    },
  },
];

export const storyChapters = {
  "gutenberg-press": [
    {
      date: "01 / COMPOSE",
      title: "One letter at a time.",
      text: "Individual metal letters could be arranged into lines, locked into a page, then reused. A carefully prepared page became the starting point for many impressions.",
    },
    {
      date: "02 / PRINT",
      title: "Ink. Paper. Pressure.",
      text: "A mechanical press transferred ink from the assembled type to a sheet. The printed text could be repeated, but the work still depended on skilled hands.",
    },
    {
      date: "03 / FINISH",
      title: "Not quite identical.",
      text: "Gutenberg’s Bible combined printed text with hand-added colour and decoration. Buyers could have their copies embellished and bound individually, so surviving copies are not all the same.",
    },
  ],
  "apollo-11": [
    {
      date: "16 JULY 1969",
      title: "Leave the familiar.",
      text: "A Saturn V launched Armstrong, Aldrin and Collins from Kennedy Space Center in Florida. The spacecraft carried them from Earth toward lunar orbit.",
    },
    {
      date: "20 JULY 1969",
      title: "Touch another world.",
      text: "Armstrong and Aldrin descended in Eagle and landed in the Sea of Tranquility. Collins continued orbiting the Moon in Columbia. Armstrong’s first step followed at 02:56 UTC on 21 July—still 20 July in the United States.",
    },
    {
      date: "24 JULY 1969",
      title: "Bring the journey home.",
      text: "The crew returned to Earth and splashed down in the Pacific. Photographs, observations and lunar samples made the mission a scientific journey as well as a human milestone.",
    },
  ],
};
