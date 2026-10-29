import { noteTopics } from "./notes";

export type AssistantEntry = {
  id: string;
  title: string;
  category: "People" | "Artwork" | "Events" | "Learning space";
  subtitle: string;
  href: string;
  action: string;
  topicId?: string;
  image?: string;
  personId?: string;
};
const individualPeople = new Set([
  "marie-curie",
  "donald-trump",
  "isaac-newton",
]);
export const assistantEntries: AssistantEntry[] = [
  ...noteTopics.map((topic) => {
    const groupOnly =
      topic.category === "People" &&
      !individualPeople.has(topic.personId || "");
    return {
      ...topic,
      topicId: topic.id,
      href: groupOnly ? "/people?group=1" : topic.href,
      action: groupOnly
        ? "Find in group discussion"
        : topic.category === "People"
          ? "Meet this person"
          : topic.category === "Artwork"
            ? "Look closer"
            : "Step into the scene",
    };
  }),
  {
    id: "space:people",
    title: "The People rooms",
    category: "Learning space",
    subtitle: "Meet scientists, artists and thinkers",
    href: "/people",
    action: "Explore the rooms",
  },
  {
    id: "space:map",
    title: "Time & place",
    category: "Learning space",
    subtitle: "Follow a place or a historical period",
    href: "/discover",
    action: "Open the globe",
  },
  {
    id: "space:learn",
    title: "Learning playground",
    category: "Learning space",
    subtitle: "Short quizzes, flashcards and discoveries",
    href: "/learn",
    action: "Practise what you learned",
  },
  {
    id: "space:discussion",
    title: "Around the table",
    category: "Learning space",
    subtitle: "Bring 2–4 historical perspectives together",
    href: "/people?group=1",
    action: "Choose your guests",
  },
];
export const getAssistantEntry = (id: string) =>
  assistantEntries.find((entry) => entry.id === id);
export const assistantStarters = [
  {
    label: "Meet a curious mind",
    question: "Why is Marie Curie’s work important?",
    icon: "flask",
    tone: "lilac",
    topicId: "person:marie-curie",
  },
  {
    label: "Look a little closer",
    question: "What should I notice in The Great Wave?",
    icon: "eye",
    tone: "pink",
    topicId: "artwork:the-great-wave",
  },
  {
    label: "Step into history",
    question: "What was everyday life like during World War II?",
    icon: "compass",
    tone: "yellow",
    topicId: "event:life-in-the-blitz",
  },
  {
    label: "Follow an idea",
    question: "How did the printing press change learning?",
    icon: "book",
    tone: "sky",
    topicId: "event:gutenberg-workshop",
  },
] as const;
