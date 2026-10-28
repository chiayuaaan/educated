import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PersonalityQuiz } from "@/components/PersonalityQuiz";
import { PersonalityResults } from "@/components/PersonalityResults";
import { PersonalityProvider } from "@/components/PersonalityProvider";
import { personalityDraftKey, personalityResultKey } from "@/lib/personality";
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
beforeEach(() => {
  sessionStorage.clear();
  push.mockReset();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const quiz = () =>
  render(
    <PersonalityProvider>
      <PersonalityQuiz />
    </PersonalityProvider>,
  );
describe("personality quiz and results", () => {
  it("shows a real progress bar, permits back/edit, and opens results only after all sixteen answers", async () => {
    quiz();
    fireEvent.click(
      await screen.findByRole("button", { name: /Find my match/ }),
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    expect(
      screen.getByRole("button", { name: /Next question/ }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "Very like me" }));
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
    fireEvent.click(screen.getByRole("button", { name: /Next question/ }));
    fireEvent.click(screen.getByRole("button", { name: /Previous/ }));
    expect(screen.getByRole("radio", { name: "Very like me" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Not like me" }));
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
    for (let i = 0; i < 16; i++) {
      fireEvent.click(
        screen.getByRole("radio", { name: "Somewhere in between" }),
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: i === 15 ? /Reveal my match/ : /Next question/,
        }),
      );
    }
    expect(push).toHaveBeenCalledExactlyOnceWith("/personality/results");
    await waitFor(() =>
      expect(
        JSON.parse(sessionStorage.getItem(personalityResultKey)!).bins,
      ).toEqual([8, 8, 8, 8]),
    );
  });
  it("restores answers and question position when the quiz remounts", async () => {
    const view = quiz();
    fireEvent.click(
      await screen.findByRole("button", { name: /Find my match/ }),
    );
    fireEvent.click(screen.getByRole("radio", { name: "Quite like me" }));
    fireEvent.click(screen.getByRole("button", { name: /Next question/ }));
    await waitFor(() =>
      expect(
        JSON.parse(sessionStorage.getItem(personalityDraftKey)!).step,
      ).toBe(1),
    );
    view.unmount();
    quiz();
    expect(await screen.findByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "When a group gets stuck",
    );
  });
  it("still works in memory when browser storage is unavailable", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw Error("Blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw Error("Blocked");
    });
    quiz();
    fireEvent.click(
      await screen.findByRole("button", { name: /Find my match/ }),
    );
    fireEvent.click(screen.getByRole("radio", { name: "Very like me" }));
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
  });
  it("renders a match, four complete percentage pairs, explanations, recommendations and a share link", async () => {
    render(
      <PersonalityProvider>
        <PersonalityResults sharedBins={[5, 3, 14, 14]} />
      </PersonalityProvider>,
    );
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
      "Marie Curie",
    );
    expect(
      screen.getByRole("heading", { name: "Why this match fits." }),
    ).toBeVisible();
    expect(
      screen.getAllByRole("img", { name: /How you|What draws/ }),
    ).toHaveLength(4);
    expect(
      screen.getByRole("link", { name: /Inside Curie’s laboratory/ }),
    ).toHaveAttribute("href", "/people/marie-curie");
    fireEvent.click(screen.getByRole("button", { name: /Share this result/ }));
    expect(
      screen.getByRole("textbox", { name: "Your result link" }),
    ).toHaveValue(
      `${window.location.origin}/personality/results?v=1&p=5.3.14.14`,
    );
    expect(sessionStorage.getItem(personalityResultKey)).toBeNull();
  });
  it("does not replace invalid or missing result links with an unrelated stored result", async () => {
    sessionStorage.setItem(
      personalityResultKey,
      JSON.stringify({ version: 1, bins: [5, 3, 14, 14] }),
    );
    render(
      <PersonalityProvider>
        <PersonalityResults invalidShared />
      </PersonalityProvider>,
    );
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
      "This result link isn’t valid.",
    );
    expect(
      screen.queryByRole("heading", { name: /Marie Curie/ }),
    ).not.toBeInTheDocument();
    cleanup();
    sessionStorage.clear();
    render(
      <PersonalityProvider>
        <PersonalityResults />
      </PersonalityProvider>,
    );
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
      "Your match is waiting.",
    );
  });
});
