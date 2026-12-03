import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  act,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RecommendationsProvider,
  useRecommendations,
} from "@/components/RecommendationsProvider";
import { PersonalizedDiscoveries } from "@/components/PersonalizedDiscoveries";
import { LearningProvider, useLearning } from "@/components/LearningProvider";
import {
  RECOMMENDATIONS_KEY,
  emptyRecommendationProfile,
  readRecommendationProfile,
} from "@/lib/recommendations";
import { emptyLearningState, learningStorageKey } from "@/lib/learning";
let path = "/for-you";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
function wrap(node = <PersonalizedDiscoveries />) {
  return (
    <LearningProvider>
      <RecommendationsProvider>{node}</RecommendationsProvider>
    </LearningProvider>
  );
}
const stored = () =>
  readRecommendationProfile(localStorage.getItem(RECOMMENDATIONS_KEY));
beforeEach(() => {
  path = "/for-you";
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
  vi.useRealTimers();
});
function Controls() {
  const rec = useRecommendations(),
    learning = useLearning();
  return (
    <>
      <button onClick={() => rec.visit("person:marie-curie")}>
        Visit Curie
      </button>
      <button onClick={() => rec.setTracking(!rec.profile.tracking)}>
        Toggle tracking
      </button>
      <button
        onClick={() => {
          learning.explore("curie");
          learning.complete("curie", "quiz", [1, 0, 2]);
        }}
      >
        Finish quiz
      </button>
      <output aria-label="Recorded visits">{rec.profile.visits.length}</output>
      <output aria-label="Recorded activities">
        {rec.profile.activities.length}
      </output>
      <output aria-label="Learning completions">
        {learning.state.completions.length}
      </output>
      <output aria-label="Tracking status">
        {rec.profile.tracking ? "on" : "off"}
      </output>
    </>
  );
}
describe("personalised discovery interactions", () => {
  it("edits interests, filters all five content types and restores choices after remount", async () => {
    const view = render(wrap());
    const interests = screen.getByRole("region", { name: "Your interests" });
    const space = within(interests).getByRole("button", {
      name: /Space & exploration/,
    });
    await waitFor(() => expect(space).toBeEnabled());
    fireEvent.click(space);
    expect(space).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(
      within(
        screen.getByRole("group", { name: "Filter discoveries" }),
      ).getByRole("button", { name: "Events" }),
    );
    expect(
      within(
        screen.getByRole("region", { name: "Your next discovery." }),
      ).getAllByRole("article")[0],
    ).toHaveTextContent("First Moon Landing");
    expect(
      within(
        screen.getByRole("region", { name: "Your next discovery." }),
      ).getAllByRole("article")[0],
    ).toHaveTextContent("Matches your interest in space");
    for (const category of [
      "People",
      "Artwork",
      "Events",
      "Museums",
      "Topics",
    ]) {
      fireEvent.click(
        within(
          screen.getByRole("group", { name: "Filter discoveries" }),
        ).getByRole("button", { name: category }),
      );
      expect(
        within(
          screen.getByRole("region", { name: "Your next discovery." }),
        ).getAllByRole("article").length,
      ).toBeGreaterThan(0);
    }
    expect(stored().interests).toEqual(["space"]);
    view.unmount();
    render(wrap());
    expect(
      await screen.findByRole("button", { name: /Space & exploration/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });
  it("saves, hides, undoes hiding and keeps official museum links clearly external", async () => {
    render(wrap());
    fireEvent.click(
      within(
        screen.getByRole("group", { name: "Filter discoveries" }),
      ).getByRole("button", { name: "Museums" }),
    );
    const museum = within(
      await screen.findByRole("heading", {
        name: /^The Metropolitan Museum of Art/,
      }),
    ).getByRole("link");
    expect(museum).toHaveAttribute("target", "_blank");
    expect(museum).toHaveAttribute("rel", "noopener noreferrer");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Save The Metropolitan Museum of Art",
      }),
    );
    expect(stored().saved).toContain("museum:met");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Hide The Metropolitan Museum of Art",
      }),
    );
    expect(
      screen.queryByRole("heading", {
        name: /^The Metropolitan Museum of Art/,
      }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(
      screen.getByRole("heading", { name: /^The Metropolitan Museum of Art/ }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Saved 1/ }));
    expect(
      within(
        screen.getByRole("region", { name: "For another day." }),
      ).getAllByRole("article"),
    ).toHaveLength(1);
    expect(screen.getByText("Saved by you for another day")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Unsave The Metropolitan Museum of Art",
      }),
    );
    expect(screen.getByText("A little room for later.")).toBeVisible();
  });
  it("uses visited content and live learning completions, and pauses future activity", async () => {
    render(
      wrap(
        <>
          <Controls />
          <PersonalizedDiscoveries />
        </>,
      ),
    );
    await waitFor(() => expect(stored().baselineImported).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Visit Curie" }));
    expect(screen.getByLabelText("Recorded visits")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "Finish quiz" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Recorded activities")).toHaveTextContent(
        "1",
      ),
    );
    expect(
      screen.getAllByText("After your quiz on Marie Curie").length,
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Toggle tracking" }));
    expect(
      screen.getByText(/Activity personalisation is paused/),
    ).toBeVisible();
    expect(stored().tracking).toBe(false);
  });
  it("records visible detail routes but not gallery navigation or locked bonuses", async () => {
    vi.useFakeTimers();
    path = "/artwork/the-great-wave";
    const view = render(wrap(<Controls />));
    await act(async () => {
      vi.advanceTimersByTime(1600);
    });
    expect(stored().visits.map((v) => v.id)).toEqual([
      "artwork:the-great-wave",
    ]);
    path = "/people/isaac-newton";
    view.rerender(wrap(<Controls />));
    await act(async () => {
      vi.advanceTimersByTime(1600);
    });
    expect(stored().visits).toHaveLength(1);
    path = "/people";
    view.rerender(wrap(<Controls />));
    await act(async () => {
      vi.advanceTimersByTime(1600);
    });
    expect(stored().visits).toHaveLength(1);
  });
  it("confirms a scoped reset without deleting learning progress", async () => {
    localStorage.setItem(
      learningStorageKey,
      JSON.stringify({
        ...emptyLearningState(),
        explored: ["curie"],
        completions: [{ id: "curie:quiz", score: 3, at: 100 }],
      }),
    );
    localStorage.setItem(
      RECOMMENDATIONS_KEY,
      JSON.stringify({
        ...emptyRecommendationProfile(),
        interests: ["science"],
        saved: ["museum:science"],
      }),
    );
    render(
      wrap(
        <>
          <Controls />
          <PersonalizedDiscoveries />
        </>,
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Tune your feed" }));
    const settings = screen.getByRole("dialog", { name: "A little more you." });
    fireEvent.click(
      within(settings).getByRole("button", {
        name: "Reset personalisation",
      }),
    );
    expect(stored().saved).toHaveLength(1);
    fireEvent.click(
      within(settings).getByRole("button", {
        name: "Yes, reset personalisation",
      }),
    );
    expect(stored().interests).toHaveLength(0);
    expect(stored().visits).toHaveLength(0);
    expect(stored().activities).toHaveLength(0);
    expect(stored().saved).toHaveLength(0);
    expect(screen.getByLabelText("Learning completions")).toHaveTextContent(
      "1",
    );
    fireEvent.click(
      within(settings).getByRole("button", { name: /Keep exploring/ }),
    );
    await waitFor(() => expect(stored().activities).toHaveLength(0));
    expect(
      JSON.parse(localStorage.getItem(learningStorageKey)!).completions,
    ).toHaveLength(1);
  });
  it("survives blocked storage and syncs validated preferences from another tab", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(wrap());
    await screen.findByText(/Browser storage is unavailable/);
    fireEvent.click(
      screen.getByRole("button", { name: /Art & looking closely/ }),
    );
    expect(
      screen.getByRole("button", { name: /Art & looking closely/ }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent(
      window,
      new StorageEvent("storage", {
        key: RECOMMENDATIONS_KEY,
        newValue: JSON.stringify({
          ...emptyRecommendationProfile(),
          interests: ["history"],
          tracking: false,
        }),
      }),
    );
    expect(
      screen.getByRole("button", { name: /Everyday history/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByText(/Activity personalisation is paused/),
    ).toBeVisible();
  });
});
