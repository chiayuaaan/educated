import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LearningProvider, useLearning } from "@/components/LearningProvider";
import { LearningActivity } from "@/components/LearningActivity";
import { LearningCollection } from "@/components/LearningCollection";
import { GroupDiscussionPicker } from "@/components/GroupDiscussionPicker";
import { WorldNav } from "@/components/WorldNav";
import { FieldNotes } from "@/components/FieldNotes";
import { learningTopics } from "@/content/learning";
import {
  completeLearning,
  emptyLearningState,
  learningStorageKey,
} from "@/lib/learning";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
beforeEach(() => {
  localStorage.clear();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function seed() {
  localStorage.setItem(
    learningStorageKey,
    JSON.stringify({ ...emptyLearningState(), explored: ["curie"] }),
  );
}
function Probe() {
  const { state } = useLearning();
  return (
    <output aria-label="Completed activities">
      {state.completions.length}
    </output>
  );
}
describe("learning interactions", () => {
  it("keeps learning in memory when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw Error("blocked");
    });
    function MemoryPlay() {
      const { explore, complete, storageAvailable } = useLearning();
      return (
        <>
          <button onClick={() => explore("curie")}>Visit topic</button>
          <button onClick={() => complete("curie", "quiz", [1, 0, 2])}>
            Complete quiz
          </button>
          <output aria-label="Storage status">
            {storageAvailable ? "Saved" : "Memory only"}
          </output>
          <Probe />
        </>
      );
    }
    render(
      <LearningProvider>
        <MemoryPlay />
      </LearningProvider>,
    );
    expect(await screen.findByLabelText("Storage status")).toHaveTextContent(
      "Memory only",
    );
    fireEvent.click(screen.getByRole("button", { name: "Visit topic" }));
    fireEvent.click(screen.getByRole("button", { name: "Complete quiz" }));
    expect(screen.getByLabelText("Completed activities")).toHaveTextContent(
      "1",
    );
  });
  it("updates mounted consumers from another tab without duplicating rewards", async () => {
    seed();
    render(
      <LearningProvider>
        <Probe />
      </LearningProvider>,
    );
    const remote = completeLearning(
      { ...emptyLearningState(), explored: ["curie"] },
      "curie",
      "quiz",
      [1, 0, 2],
      1,
    ).state;
    fireEvent(
      window,
      new StorageEvent("storage", {
        key: learningStorageKey,
        newValue: JSON.stringify(remote),
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Completed activities")).toHaveTextContent(
        "1",
      ),
    );
    fireEvent(
      window,
      new StorageEvent("storage", {
        key: learningStorageKey,
        newValue: JSON.stringify(remote),
      }),
    );
    expect(screen.getByLabelText("Completed activities")).toHaveTextContent(
      "1",
    );
  });
  it("saves editable field notes as plain text without sending them to a server", async () => {
    seed();
    render(
      <LearningProvider>
        <FieldNotes />
      </LearningProvider>,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: /Write a note/ }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Your note" }), {
      target: { value: "I noticed <script> is just text here." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save note/ }));
    expect(
      screen.getByText("I noticed <script> is just text here."),
    ).toBeVisible();
    expect(
      JSON.parse(localStorage.getItem(learningStorageKey)!).notes.curie,
    ).toContain("<script>");
    expect(document.querySelector("script")).toBeNull();
  });
  it("checks each answer, explains errors and saves a first quiz reward exactly once", async () => {
    seed();
    render(
      <LearningProvider>
        <LearningActivity topic={learningTopics[0]} />
        <Probe />
      </LearningProvider>,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: /A quick quiz/ }),
    );
    expect(
      screen.getByRole("button", { name: /Check my answer/ }),
    ).toBeDisabled();
    for (const [i, choice] of [0, 0, 2].entries()) {
      fireEvent.click(screen.getAllByRole("radio")[choice]);
      fireEvent.click(screen.getByRole("button", { name: /Check my answer/ }));
      expect(
        screen.getByRole("status", { name: "Answer feedback" }),
      ).toHaveTextContent(i === 0 ? "Not quite" : "Exactly");
      fireEvent.click(
        screen.getByRole("button", {
          name: i === 2 ? /See my result/ : /Next question/,
        }),
      );
    }
    expect(screen.getByText(/2 \/ 3 correct/)).toBeVisible();
    expect(screen.getByText("+15")).toBeVisible();
    expect(screen.getByLabelText("Completed activities")).toHaveTextContent(
      "1",
    );
    cleanup();
    render(
      <LearningProvider>
        <LearningActivity topic={learningTopics[0]} />
      </LearningProvider>,
    );
    expect(
      await screen.findByRole("button", { name: /A quick quiz/ }),
    ).toHaveTextContent("COMPLETED");
  });
  it("returns a missed flashcard to the queue and rewards only after all three are remembered", async () => {
    seed();
    render(
      <LearningProvider>
        <LearningActivity topic={learningTopics[0]} />
        <Probe />
      </LearningProvider>,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: /Flip a few cards/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
    fireEvent.click(screen.getByRole("button", { name: /Review again/ }));
    expect(screen.getByLabelText("Completed activities")).toHaveTextContent(
      "0",
    );
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
      fireEvent.click(screen.getByRole("button", { name: /I remembered/ }));
    }
    expect(screen.getByText(/3 \/ 3 cards remembered/)).toBeVisible();
    expect(screen.getByText("+10")).toBeVisible();
    expect(screen.getByLabelText("Completed activities")).toHaveTextContent(
      "1",
    );
  });
  it("opens the shared menu, keeps secondary experiences out of the primary navbar and links its logo home", () => {
    render(
      <LearningProvider>
        <WorldNav />
      </LearningProvider>,
    );
    const primary = screen.getByRole("navigation", {
      name: "Main learning areas",
    });
    expect(
      within(primary)
        .getAllByRole("link")
        .map((a) => a.getAttribute("href")),
    ).toEqual(["/people", "/artwork", "/events", "/field-notes"]);
    expect(screen.getByRole("link", { name: "Educated home" })).toHaveAttribute(
      "href",
      "/",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Open navigation menu" }),
    );
    const menu = screen.getByRole("dialog", { name: "Explore Educated" });
    expect(
      within(menu).getByRole("link", { name: /Learning playground/ }),
    ).toHaveAttribute("href", "/learn");
    expect(
      within(menu).getByRole("link", { name: /Time & place/ }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Close navigation menu" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("confirms a diamond spend once and immediately unlocks Newton in other consumers", async () => {
    let state = { ...emptyLearningState(), explored: ["curie"] };
    state = completeLearning(state, "curie", "quiz", [1, 0, 2]).state;
    state = completeLearning(state, "curie", "cards", [
      "elements",
      "method",
      "xray",
    ]).state;
    localStorage.setItem(learningStorageKey, JSON.stringify(state));
    render(
      <LearningProvider>
        <LearningCollection />
        <GroupDiscussionPicker onClose={() => {}} />
      </LearningProvider>,
    );
    expect(await screen.findByText("Locked · Collection ◇25")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Unlock Isaac Newton’s study for 25 diamonds",
      }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "Unlock Isaac Newton’s study?",
    });
    expect(within(dialog).getByText("Available: 25 ◇")).toBeVisible();
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Spend 25 diamonds/ }),
    );
    await waitFor(() =>
      expect(
        screen.queryByText("Locked · Collection ◇25"),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("0 diamonds available")).toBeVisible();
    expect(screen.getByText(/Isaac Newton’s study unlocked/)).toBeVisible();
    expect(
      JSON.parse(localStorage.getItem(learningStorageKey)!).purchases,
    ).toHaveLength(1);
  });
});
