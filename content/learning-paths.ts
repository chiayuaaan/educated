import type { InterestId } from "./recommendations";

export type PathStep = {
  id: string;
  title: string;
  task: string;
  href: string;
  minutes: number;
  quiz?: string;
};
export type LearningPath = {
  id: string;
  title: string;
  goal: string;
  interests: InterestId[];
  tone: string;
  visual: "curie" | "wave" | "shelter";
  steps: PathStep[];
};
export const learningPaths: LearningPath[] = [
  {
    id: "follow-the-evidence",
    title: "Follow the evidence",
    goal: "Connect a historical setting, a scientist and an object, then check what you understood.",
    interests: ["science", "ideas", "history"],
    tone: "lilac",
    visual: "curie",
    steps: [
      {
        id: "setting",
        title: "Enter everyday history",
        task: "Look around the Blitz shelter. Notice how objects help explain daily life.",
        href: "/events/life-in-the-blitz",
        minutes: 3,
      },
      {
        id: "conversation",
        title: "Meet Marie Curie",
        task: "Ask Marie how measurements helped her research. Prepared mode offers a small set of source-based examples.",
        href: "/people/marie-curie?ask=What%20role%20did%20measurement%20play%20in%20your%20research%3F",
        minutes: 4,
      },
      {
        id: "object",
        title: "Inspect a laboratory object",
        task: "Select the flask or notebook and read its record. Separate the object’s history from the illustrated reconstruction.",
        href: "/people/marie-curie#objects-title",
        minutes: 3,
      },
      {
        id: "check",
        title: "Check the connection",
        task: "Complete Marie’s quick quiz with at least 2 of 3 answers correct.",
        href: "/learn/curie",
        minutes: 3,
        quiz: "curie",
      },
    ],
  },
  {
    id: "look-then-explain",
    title: "Look, then explain",
    goal: "Distinguish an artwork’s visible features, documented history and possible interpretations.",
    interests: ["art", "ideas"],
    tone: "pink",
    visual: "wave",
    steps: [
      {
        id: "look",
        title: "Look closely at The Great Wave",
        task: "Spend a moment with the print before reading the interpretation. What can you actually see?",
        href: "/artwork/the-great-wave",
        minutes: 3,
      },
      {
        id: "ask",
        title: "Question the gallery guide",
        task: "Ask about its technique or possible meaning, then open the supporting record.",
        href: "/artwork/the-great-wave?ask=What%20is%20documented%20about%20the%20technique%2C%20and%20what%20is%20interpretation%3F",
        minutes: 3,
      },
      {
        id: "notes",
        title: "Keep a visual note",
        task: "Make a short set of notes for this artwork. Review the sources before treating an interpretation as fact.",
        href: "/field-notes?topic=artwork%3Athe-great-wave",
        minutes: 2,
      },
      {
        id: "check",
        title: "Try the artwork quiz",
        task: "Complete the quick quiz with at least 2 of 3 answers correct.",
        href: "/learn/wave",
        minutes: 3,
        quiz: "wave",
      },
    ],
  },
  {
    id: "everyday-history",
    title: "History through everyday things",
    goal: "Use objects and a guide’s limited viewpoint to investigate civilian life, without mistaking a reconstruction for testimony.",
    interests: ["history", "society"],
    tone: "sky",
    visual: "shelter",
    steps: [
      {
        id: "enter",
        title: "Step inside the shelter",
        task: "Explore the setting and inspect one of the nearby clues.",
        href: "/events/life-in-the-blitz",
        minutes: 3,
      },
      {
        id: "ask",
        title: "Ask about a ration book",
        task: "Ask the guide what a ration book organised. Open the evidence behind the reply.",
        href: "/events/life-in-the-blitz?ask=What%20did%20a%20ration%20book%20help%20organise%3F",
        minutes: 3,
      },
      {
        id: "reflect",
        title: "Separate evidence and reconstruction",
        task: "Create event notes and identify which details come from records and which belong to the fictional guide.",
        href: "/field-notes?topic=event%3Alife-in-the-blitz",
        minutes: 2,
      },
      {
        id: "check",
        title: "Check your understanding",
        task: "Complete the Blitz quick quiz with at least 2 of 3 answers correct.",
        href: "/learn/blitz",
        minutes: 3,
        quiz: "blitz",
      },
    ],
  },
];
export const getLearningPath = (id: string) =>
  learningPaths.find((p) => p.id === id);
