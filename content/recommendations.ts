import { assistantEntries } from "./assistant";
import { artworks } from "./artworks";
import { discussionParticipants } from "./discussion";

export const recommendationInterests = [
  { id: "science", label: "Science & invention", icon: "flask", tone: "lilac" },
  { id: "art", label: "Art & looking closely", icon: "eye", tone: "pink" },
  { id: "history", label: "Everyday history", icon: "book", tone: "yellow" },
  { id: "space", label: "Space & exploration", icon: "compass", tone: "sky" },
  { id: "ideas", label: "Big ideas & questions", icon: "spark", tone: "lilac" },
  { id: "society", label: "Leadership & society", icon: "cards", tone: "pink" },
] as const;
export type InterestId = (typeof recommendationInterests)[number]["id"];
export const recommendationCategories = [
  "People",
  "Artwork",
  "Events",
  "Museums",
  "Topics",
] as const;
export type RecommendationCategory = (typeof recommendationCategories)[number];
export type RecommendationEntry = {
  id: string;
  title: string;
  category: RecommendationCategory;
  subtitle: string;
  description: string;
  href: string;
  action: string;
  interests: InterestId[];
  related: string[];
  image?: string;
  personId?: string;
  external?: boolean;
  icon?: string;
  tone: "lilac" | "pink" | "yellow" | "sky";
};
const details: Record<
  string,
  { interests: InterestId[]; description: string }
> = {
  "person:marie-curie": {
    interests: ["science", "ideas"],
    description:
      "Follow a question from careful measurements to two new elements.",
  },
  "person:albert-einstein": {
    interests: ["science", "space", "ideas"],
    description:
      "Bring a thought experiment to a conversation about curiosity.",
  },
  "person:isaac-newton": {
    interests: ["science", "space", "ideas"],
    description: "Connect falling objects with the motion of the heavens.",
  },
  "person:nelson-mandela": {
    interests: ["history", "society"],
    description:
      "Explore listening, cooperation and leadership in historical context.",
  },
  "person:donald-trump": {
    interests: ["society", "history"],
    description:
      "An educational recreation at the beginning of his first presidency, in 2017.",
  },
  "person:confucius": {
    interests: ["ideas", "society"],
    description:
      "Make room for questions about learning and working with others.",
  },
  "person:hypatia": {
    interests: ["science", "ideas"],
    description:
      "Explore reasoning and education, while recognising the limits of the historical record.",
  },
  "person:rumi": {
    interests: ["ideas", "art"],
    description:
      "Consider imagination and different ways of understanding an idea.",
  },
  "person:vincent-van-gogh": {
    interests: ["art", "ideas"],
    description:
      "Look at ordinary places through colour, observation and practice.",
  },
  "person:frida-kahlo": {
    interests: ["art", "ideas"],
    description:
      "Bring questions about art and personal expression to the table.",
  },
  "person:leonardo-da-vinci": {
    interests: ["art", "science", "ideas"],
    description:
      "Find the meeting point between drawing, observation and invention.",
  },
  "event:life-in-the-blitz": {
    interests: ["history", "society"],
    description:
      "Step into a civilian shelter and notice the objects of everyday life.",
  },
  "event:apollo-11": {
    interests: ["space", "science", "history"],
    description:
      "Step onto the Moon and ask a fictional mission guide about the landing.",
  },
  "event:gutenberg-workshop": {
    interests: ["science", "history", "ideas"],
    description: "Explore how a workshop helped books reach more readers.",
  },
  "study:principia": {
    interests: ["science", "space", "history"],
    description:
      "Discover the people and practical decisions behind a scientific book.",
  },
};
const tones = ["lilac", "pink", "yellow", "sky"] as const;
const collection: RecommendationEntry[] = assistantEntries
  .filter(
    (e) => e.category !== "Learning space" && e.id !== "person:adolf-hitler",
  )
  .map((e, i) => {
    const work = artworks.find((w) => `artwork:${w.slug}` === e.id);
    const data = details[e.id];
    const interests: InterestId[] = data?.interests ?? ["art", "ideas"];
    const related = work
      ? [
          ...discussionParticipants
            .filter((p) => work.artist === p.name)
            .map((p) => `person:${p.id}`),
          `museum:${work.museum}`,
        ]
      : e.id === "person:marie-curie"
        ? ["museum:science"]
        : e.id === "person:isaac-newton"
          ? ["study:principia", "museum:science"]
          : e.id === "study:principia"
            ? ["person:isaac-newton"]
            : [];
    return {
      ...e,
      category: e.category as RecommendationCategory,
      interests,
      related,
      description: data?.description ?? work?.summary ?? e.subtitle,
      tone: tones[i % tones.length],
    };
  });

// Official online collections, not travel advice or live exhibition listings.
export const recommendedMuseums: RecommendationEntry[] = [
  {
    id: "museum:aic",
    title: "Art Institute of Chicago",
    subtitle: "Chicago, United States · Online collection",
    description:
      "Keep looking beyond the gallery with original museum collection records.",
    category: "Museums",
    href: "https://www.artic.edu/collection",
    action: "Explore the official collection",
    interests: ["art", "ideas"],
    related: artworks
      .filter((w) => w.museum === "aic")
      .map((w) => `artwork:${w.slug}`),
    external: true,
    icon: "museum",
    tone: "pink",
  },
  {
    id: "museum:met",
    title: "The Metropolitan Museum of Art",
    subtitle: "New York, United States · Online collection",
    description:
      "Follow paintings, sculpture and objects across time and cultures.",
    category: "Museums",
    href: "https://www.metmuseum.org/art/collection",
    action: "Explore the official collection",
    interests: ["art", "history"],
    related: artworks
      .filter((w) => w.museum === "met")
      .map((w) => `artwork:${w.slug}`),
    external: true,
    icon: "museum",
    tone: "lilac",
  },
  {
    id: "museum:science",
    title: "Science Museum",
    subtitle: "London, United Kingdom · Objects & stories",
    description:
      "Discover the histories of scientific objects, inventions and the people behind them.",
    category: "Museums",
    href: "https://www.sciencemuseum.org.uk/objects-and-stories",
    action: "Explore objects & stories",
    interests: ["science", "space", "history"],
    related: ["person:marie-curie", "person:isaac-newton", "event:apollo-11"],
    external: true,
    icon: "flask",
    tone: "sky",
  },
  {
    id: "museum:vgm",
    title: "Van Gogh Museum",
    subtitle: "Amsterdam, Netherlands · Art & stories",
    description:
      "Follow your interest in Van Gogh to the museum’s art and learning resources.",
    category: "Museums",
    href: "https://www.vangoghmuseum.nl/en",
    action: "Explore the official museum",
    interests: ["art", "ideas"],
    related: [
      "person:vincent-van-gogh",
      "artwork:the-bedroom",
      "artwork:wheat-field-with-cypresses",
    ],
    external: true,
    icon: "museum",
    tone: "yellow",
  },
];
const topics: RecommendationEntry[] = [
  {
    id: "topic:evidence",
    title: "How do we know?",
    subtitle: "Evidence & experiments",
    description:
      "Turn observations into evidence with a short Curie quiz or flashcard session.",
    href: "/learn/curie",
    action: "Explore the learning activity",
    category: "Topics",
    interests: ["science", "ideas"],
    related: ["person:marie-curie"],
    icon: "flask",
    tone: "lilac",
  },
  {
    id: "topic:print",
    title: "The spread of ideas",
    subtitle: "Books, printing & knowledge",
    description:
      "Follow movable type from the workshop to a wider world of readers.",
    href: "/discover/story/gutenberg-press",
    action: "Follow the story",
    category: "Topics",
    interests: ["history", "science", "ideas"],
    related: ["event:gutenberg-workshop"],
    image: "/history/gutenberg-bible.webp",
    tone: "yellow",
  },
  {
    id: "topic:space",
    title: "A journey beyond Earth",
    subtitle: "Space & exploration",
    description: "Trace the Apollo 11 mission on the historical timeline.",
    href: "/discover/story/apollo-11",
    action: "Follow the story",
    category: "Topics",
    interests: ["science", "space"],
    related: ["event:apollo-11", "person:isaac-newton"],
    image: "/history/apollo-11.webp",
    tone: "sky",
  },
  {
    id: "topic:looking",
    title: "Learn to look closely",
    subtitle: "Art, details & interpretation",
    description:
      "Notice the mountain, boats and scale before testing what you remember about The Great Wave.",
    href: "/learn/wave",
    action: "Explore the learning activity",
    category: "Topics",
    interests: ["art", "ideas"],
    related: ["artwork:the-great-wave"],
    icon: "eye",
    tone: "pink",
  },
  {
    id: "topic:connections",
    title: "Art meets science",
    subtitle: "A conversation across disciplines",
    description:
      "Choose 2–4 minds and compare different ways of approaching an idea.",
    href: "/people?group=1",
    action: "Choose a discussion group",
    category: "Topics",
    interests: ["art", "science", "ideas"],
    related: ["person:leonardo-da-vinci", "person:albert-einstein"],
    icon: "spark",
    tone: "yellow",
  },
  {
    id: "topic:places",
    title: "History has a place",
    subtitle: "Maps, moments & connections",
    description:
      "Choose a place and a period to find people, artworks and inventions on the same timeline.",
    href: "/discover",
    action: "Open time & place",
    category: "Topics",
    interests: ["history", "space", "society"],
    related: ["event:life-in-the-blitz", "person:nelson-mandela"],
    icon: "compass",
    tone: "sky",
  },
];
export const recommendationEntries = [
  ...collection,
  ...recommendedMuseums,
  ...topics,
];
export const getRecommendationEntry = (id: string) =>
  recommendationEntries.find((e) => e.id === id);
export const learningRecommendationIds: Record<string, string> = {
  curie: "person:marie-curie",
  blitz: "event:life-in-the-blitz",
  wave: "artwork:the-great-wave",
  newton: "person:isaac-newton",
  principia: "study:principia",
  cypresses: "artwork:wheat-field-with-cypresses",
};
export function recommendationForPath(path: string) {
  return (
    recommendationEntries.find(
      (e) =>
        !e.external &&
        e.href === path &&
        !e.href.includes("?") &&
        e.category !== "Topics",
    ) ??
    topics.find((e) => e.href === path && path.startsWith("/discover/story/"))
  );
}
