import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RoleplayExperience } from "@/components/RoleplayExperience";
import { RoleplayDebrief } from "@/components/RoleplayDebrief";
import {
  choose,
  emptyProgress,
  initialRun,
  readProgress,
  availableChoices,
  roleplayStorageKey,
} from "@/lib/roleplay";
import { dunkirkStory as story } from "@/content/roleplay";
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
beforeEach(() => {
  localStorage.clear();
  push.mockClear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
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
  vi.unstubAllGlobals();
});
function reachDecision() {
  for (
    let i = 0;
    i < 20 && !screen.queryByRole("group", { name: "Choose your next action" });
    i++
  ) {
    fireEvent.click(screen.getByRole("button", { name: "Next dialogue" }));
  }
  expect(
    screen.getByRole("group", { name: "Choose your next action" }),
  ).toBeVisible();
}
describe("historical role-play interactions", () => {
  it("records optional discoveries and resumes the chosen scene after remounting", async () => {
    const view = render(<RoleplayExperience />);
    await screen.findByRole("heading", { name: "The road north" });
    fireEvent.click(
      screen.getByRole("button", { name: "Inspect The folded orders" }),
    );
    expect(await screen.findByRole("dialog")).toBeVisible();
    expect(
      readProgress(story, localStorage.getItem(roleplayStorageKey)).inspections,
    ).toContain("orders:map");
    fireEvent.click(
      screen.getByRole("button", { name: "Back to the scene →" }),
    );
    reachDecision();
    fireEvent.click(
      screen.getByRole("button", { name: /Offer to check the next turning/ }),
    );
    await screen.findByRole("heading", {
      name: "A place to put down your pack",
    });
    view.unmount();
    render(<RoleplayExperience />);
    expect(
      await screen.findByRole("heading", {
        name: "A place to put down your pack",
      }),
    ).toBeVisible();
    expect(
      readProgress(story, localStorage.getItem(roleplayStorageKey)).decisions,
    ).toHaveLength(1);
  });
  it("offers authored NPC conversations and remembers repeated topics", async () => {
    render(<RoleplayExperience />);
    await screen.findByRole("heading", { name: "The road north" });
    fireEvent.click(screen.getByRole("button", { name: /Ask Arthur Harris/ }));
    fireEvent.click(
      screen.getByRole("button", { name: /Will everyone get away/ }),
    );
    expect(screen.getByText(/I can’t promise that/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Ask Arthur Harris/ }));
    fireEvent.click(
      screen.getByRole("button", { name: /Will everyone get away/ }),
    );
    expect(screen.getByText(/You have spoken about this before/)).toBeVisible();
    expect(
      readProgress(story, localStorage.getItem(roleplayStorageKey)).talks,
    ).toHaveLength(2);
  });
  it("preserves decisions while observing the environment and opening settings", async () => {
    render(<RoleplayExperience />);
    await screen.findByRole("heading", { name: "The road north" });
    fireEvent.click(screen.getByRole("button", { name: /Just look/ }));
    expect(
      screen.queryByRole("button", { name: "Continue dialogue" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Return to the story/ }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Experience settings" }),
    );
    fireEvent.change(screen.getByLabelText("Text size"), {
      target: { value: "130" },
    });
    expect(screen.getByLabelText("Text size")).toHaveValue("130");
    fireEvent.click(screen.getByRole("button", { name: "Close panel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue dialogue" }),
    ).toBeVisible();
  });

  it("advances one dialogue at a time, saves the line, and requires a deliberate choice", async () => {
    const view = render(<RoleplayExperience />);
    await screen.findByRole("heading", { name: "The road north" });
    const line = screen.getByText(/Your boots have rubbed through/).textContent;
    expect(
      screen.queryByRole("group", { name: "Choose your next action" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue dialogue" }));
    expect(
      screen.getByText(
        /Somewhere ahead|You are Private|Nobody has told|Your boots/,
      ).textContent,
    ).not.toEqual(line);
    expect(
      readProgress(story, localStorage.getItem(roleplayStorageKey)).decisions,
    ).toHaveLength(0);
    const saved = readProgress(
      story,
      localStorage.getItem(roleplayStorageKey),
    ).playback;
    view.unmount();
    render(<RoleplayExperience />);
    await screen.findByRole("heading", { name: "The road north" });
    expect(
      readProgress(story, localStorage.getItem(roleplayStorageKey)).playback,
    ).toEqual(saved);
    reachDecision();
    expect(
      screen.getByRole("button", { name: "Continue dialogue" }),
    ).toBeDisabled();
    expect(
      readProgress(story, localStorage.getItem(roleplayStorageKey)).decisions,
    ).toHaveLength(0);
  });
  it("moves through a scene with no decision by clicking through its dialogue", async () => {
    let run = initialRun(story);
    for (let i = 0; i < 40 && run.scene !== "channel"; i++)
      run = choose(story, run, availableChoices(story, run)[0].id);
    expect(run.scene).toBe("channel");
    localStorage.setItem(
      roleplayStorageKey,
      JSON.stringify({ ...emptyProgress(story), decisions: run.decisions }),
    );
    render(<RoleplayExperience />);
    await screen.findByRole("heading", { name: "Between two shores" });
    for (
      let i = 0;
      i < 12 &&
      !readProgress(
        story,
        localStorage.getItem(roleplayStorageKey),
      ).decisions.some((d) => d.scene === "channel");
      i++
    ) {
      fireEvent.click(screen.getByRole("button", { name: "Next dialogue" }));
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    await waitFor(() =>
      expect(
        readProgress(
          story,
          localStorage.getItem(roleplayStorageKey),
        ).decisions.some((d) => d.scene === "channel"),
      ).toBe(true),
    );
    expect(
      screen.queryByRole("group", { name: "Choose your next action" }),
    ).not.toBeInTheDocument();
  });
  it("replays a decision point without retaining its future decisions", async () => {
    const run = choose(story, initialRun(story), "scout");
    localStorage.setItem(
      roleplayStorageKey,
      JSON.stringify({ ...emptyProgress(story), decisions: run.decisions }),
    );
    render(<RoleplayDebrief />);
    await screen.findByRole("heading", { name: "Your journey, so far." });
    fireEvent.click(
      screen.getByRole("button", { name: "Other possibilities +" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Replay from this moment/ }),
    );
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/roleplay/dunkirk/play"),
    );
    expect(
      readProgress(story, localStorage.getItem(roleplayStorageKey)).decisions,
    ).toEqual([]);
  });
});
