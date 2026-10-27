export type RelatedObject = {
  id: string;
  name: string;
  eyebrow: string;
  description: string;
  accent: "blue" | "rust" | "sage";
};

export type Person = {
  slug: string;
  name: string;
  years: string;
  role: string;
  shortDescription: string;
  biography: string;
  contributions: string[];
  quote: string;
  objects: RelatedObject[];
  sources: { label: string; href: string }[];
};

export const people: Person[] = [
  {
    slug: "marie-curie",
    name: "Marie Curie",
    years: "1867–1934",
    role: "Physicist · Chemist · Relentless investigator",
    shortDescription:
      "A scientist whose patient experiments changed how the world understood radioactivity.",
    biography:
      "Born Maria Skłodowska in Warsaw, Marie Curie moved to Paris to study physics and mathematics. Working with Pierre Curie, she investigated the strange energy emitted by uranium and helped establish the science of radioactivity. Her laboratory work led to the discovery of polonium and radium.",
    contributions: [
      "Coined and developed the scientific study of radioactivity",
      "Discovered the elements polonium and radium with Pierre Curie",
      "Won Nobel Prizes in two different scientific fields",
      "Helped bring mobile X-ray units to wounded soldiers during World War I",
    ],
    quote:
      "Nothing in life is to be feared; it is only to be understood.",
    objects: [
      {
        id: "flask",
        name: "Pitchblende flask",
        eyebrow: "Tap to examine",
        description:
          "Curie's team processed tonnes of pitchblende residue to isolate minute quantities of radioactive material. The work was slow, physical and extraordinarily precise.",
        accent: "blue",
      },
      {
        id: "notebook",
        name: "Laboratory notebook",
        eyebrow: "Handle with care",
        description:
          "Her notebooks remain radioactive today. They record measurements, working hypotheses and the everyday discipline behind landmark discoveries.",
        accent: "rust",
      },
      {
        id: "xray",
        name: "Mobile X-ray unit",
        eyebrow: "A tool in motion",
        description:
          "During World War I, Curie helped equip vehicles with X-ray apparatus and trained operators so surgeons could locate bullets and fractures more accurately.",
        accent: "sage",
      },
    ],
    sources: [
      {
        label: "Nobel Prize — Marie Curie facts",
        href: "https://www.nobelprize.org/prizes/physics/1903/marie-curie/facts/",
      },
      {
        label: "Musée Curie — Marie Curie biography",
        href: "https://musee.curie.fr/decouvrir/la-famille-curie/biographie-de-marie-curie",
      },
    ],
  },
];

export function getPerson(slug: string) {
  return people.find((person) => person.slug === slug);
}
