import { artworks } from "./artworks";
import { historyEvents } from "./events";
import { discussionParticipants } from "./discussion";

export type NoteTopic = {
  id: string;
  title: string;
  category: "People" | "Artwork" | "Events";
  subtitle: string;
  href: string;
  image?: string;
  personId?: string;
};

export const noteTopics: NoteTopic[] = [
  ...discussionParticipants.map((p) => ({
    id: `person:${p.id}`,
    title: p.name,
    category: "People" as const,
    subtitle: p.years,
    href: `/people/${p.id}`,
    personId: p.id,
  })),
  ...artworks.map((w) => ({
    id: `artwork:${w.slug}`,
    title: w.title,
    category: "Artwork" as const,
    subtitle: `${w.artist} · ${w.date}`,
    href: `/artwork/${w.slug}`,
    image: w.presentation.image,
  })),
  ...historyEvents.map((e) => ({
    id: `event:${e.slug}`,
    title: e.title,
    category: "Events" as const,
    subtitle: `${e.date} · ${e.place}`,
    href: `/events/${e.slug}`,
    image: e.galleryImage,
  })),
  {
    id: "study:principia",
    title: "Publishing the Principia",
    category: "Events",
    subtitle: "London · 1687",
    href: "/events/newton-principia",
    image: "/illustrations/newton-flat-v2.png",
  },
];

export function getNoteTopic(id: string) {
  return noteTopics.find((topic) => topic.id === id);
}
