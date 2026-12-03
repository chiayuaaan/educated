import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnswerEvidence } from "@/components/AnswerEvidence";
import { LearningPathRoom } from "@/components/LearningPaths";
import { PracticeProvider } from "@/components/PracticeProvider";
import { LearningProvider } from "@/components/LearningProvider";
import { NotesRevision, RevisionPractice } from "@/components/RevisionPractice";
import { DiscussionComparison } from "@/components/DiscussionComparison";
import { learningPaths } from "@/content/learning-paths";
import { PRACTICE_KEY, readPractice } from "@/lib/practice";
import { preparedNoteContent, getNoteRecord } from "@/lib/notes-grounding";
import type { NoteDeck } from "@/lib/notes";
import type { DiscussionConfig } from "@/lib/discussion";

beforeEach(() => {
  localStorage.clear();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const wrap = (node: React.ReactNode) => (
  <LearningProvider>
    <PracticeProvider>{node}</PracticeProvider>
  </LearningProvider>
);
describe("connected learning upgrades", () => {
  it("opens the evidence record and explains the limit of a documented label", () => {
    render(
      <AnswerEvidence
        kind="documented"
        sources={[
          {
            id: "a",
            label: "An approved record",
            href: "https://example.org/record",
            notes: "The supplied historical note.",
          },
        ]}
        reconstructed
      />,
    );
    fireEvent.click(screen.getByText("Documented fact"));
    expect(screen.getByText(/not an independent fact-check/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "An approved record" }),
    ).toHaveAttribute("href", "https://example.org/record");
    expect(screen.getByText("The supplied historical note.")).toBeVisible();
  });
  it("requires deliberate exploration before marking a step, persists it and restores the resume point", async () => {
    const view = render(wrap(<LearningPathRoom path={learningPaths[0]} />));
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "I explored this step" })[0],
      ).toBeDisabled(),
    );
    fireEvent.click(screen.getAllByRole("link", { name: "Open this stop" })[0]);
    fireEvent.click(
      screen.getAllByRole("button", { name: "I explored this step" })[0],
    );
    expect(
      screen.getByRole("progressbar", { name: "Learning path progress" }),
    ).toHaveAttribute("value", "1");
    expect(
      readPractice(localStorage.getItem(PRACTICE_KEY)).paths[
        learningPaths[0].id
      ].done,
    ).toEqual(["setting"]);
    view.unmount();
    render(wrap(<LearningPathRoom path={learningPaths[0]} />));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Next: Meet Marie Curie",
      ),
    );
  });
  it("converts selected slides into a saved deck and supports a complete self-check round", async () => {
    const request = {
      topicIds: ["artwork:the-great-wave"],
      conversations: [],
      focus: "",
      format: "slides" as const,
    };
    const record = getNoteRecord(request.topicIds[0]);
    const deck: NoteDeck = {
      ...preparedNoteContent(request),
      id: "notes-test",
      topicIds: request.topicIds,
      sources: record.sources,
      mode: "demo",
      format: "slides",
      focus: "",
      conversationTitles: [],
      createdAt: 1,
      edited: false,
    };
    const view = render(wrap(<NotesRevision deck={deck} />));
    fireEvent.click(screen.getByText("Make revision cards & questions"));
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    fireEvent.click(
      screen.getByRole("button", { name: "Create my revision deck" }),
    );
    await screen.findByRole("link", { name: "Practise this deck" });
    const saved = readPractice(localStorage.getItem(PRACTICE_KEY)).decks[0];
    expect(saved.cards).toHaveLength(deck.slides[0].blocks.length);
    view.unmount();
    render(wrap(<RevisionPractice initialId={saved.id} />));
    await screen.findByRole("button", { name: "Answer practice questions" });
    fireEvent.click(
      screen.getByRole("button", { name: "Answer practice questions" }),
    );
    for (let i = 0; i < saved.cards.length; i++) {
      fireEvent.change(screen.getByRole("textbox", { name: "Your answer" }), {
        target: { value: "My recollection." },
      });
      fireEvent.click(
        screen.getByRole("button", { name: "Reveal suggested answer" }),
      );
      fireEvent.click(
        screen.getByRole("button", { name: "I recalled the key ideas" }),
      );
    }
    expect(screen.getByRole("status")).toHaveTextContent(
      `${saved.cards.length} of ${saved.cards.length} recalled`,
    );
    expect(
      readPractice(localStorage.getItem(PRACTICE_KEY)).decks[0].remembered,
    ).toHaveLength(saved.cards.length);
  });
  it("compares real excerpts without fabricating agreement, and disables comparison until two guests speak", () => {
    const config: DiscussionConfig = {
      version: 1,
      members: ["marie-curie", "albert-einstein"],
      topicId: "ideas",
      topic: "How do ideas begin?",
    };
    const view = render(
      <DiscussionComparison config={config} history={[]} busy={false} />,
    );
    expect(
      screen.getByRole("button", { name: "Compare perspectives" }),
    ).toBeDisabled();
    view.rerender(
      <DiscussionComparison
        config={config}
        history={[
          { speaker: "marie-curie", content: "Observe and measure carefully." },
          {
            speaker: "albert-einstein",
            content: "Observe an assumption, then question it.",
          },
        ]}
        busy={false}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Compare perspectives" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "Different minds. Shared questions.",
    });
    expect(
      within(dialog).getByText("Observe and measure carefully."),
    ).toBeVisible();
    expect(within(dialog).getByText("Observation")).toBeVisible();
    expect(
      within(dialog).getAllByText(/None explicitly detected/),
    ).toHaveLength(2);
  });
});
