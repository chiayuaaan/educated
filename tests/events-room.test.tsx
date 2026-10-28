import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventRoom } from "@/components/EventRoom";
import { historyEvents } from "@/content/events";
beforeEach(() => {
  sessionStorage.clear();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ mode: "demo" }) }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("immersive event room", () => {
  it("clears the foreground for exploration and restores the question bar from the guide", () => {
    render(<EventRoom event={historyEvents[0]} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Explore without the question bar" }),
    );
    expect(
      screen.queryByRole("textbox", { name: "Your question for Ada" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show the question bar" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Talk with Ada/ }));
    expect(
      screen.getByRole("textbox", { name: "Your question for Ada" }),
    ).toBeVisible();
  });
  it("records three distinct discoveries, evaluates a quiz and saves a learning stamp", async () => {
    const event = historyEvents[0];
    render(<EventRoom event={event} />);
    for (const clue of event.clues) {
      fireEvent.click(
        screen.getByRole("button", { name: `Inspect ${clue.title}` }),
      );
      expect(
        screen.getByLabelText(`Discovery: ${clue.title}`),
      ).toHaveTextContent(clue.fact);
    }
    fireEvent.click(
      screen.getByRole("button", { name: /Field notebook 3\/3/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Quick challenge" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /Controlled access to some scarce foods/,
      }),
    );
    expect(screen.getByText(/That’s the connection/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Discoveries/ }));
    expect(
      screen.getByRole("heading", { name: "Thoughtful observer." }),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        sessionStorage.getItem(`educated:event:${event.slug}:v1`),
      ).toContain('"quizPassed":true'),
    );
  });
  it("renders replies inside the first-person scene, not a side conversation panel", async () => {
    const event = historyEvents[0];
    const reply =
      "Coupons regulated some purchases. People still paid for their food.";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, options?: RequestInit) => ({
        ok: true,
        json: async () =>
          options
            ? {
                mode: "demo",
                reply,
                emotion: "thinking",
                sourceIds: ["iwm-rations"],
              }
            : { mode: "demo" },
      })),
    );
    render(<EventRoom event={event} />);
    const scene = screen.getByRole("region", { name: /first-person scene/ });
    fireEvent.change(screen.getByLabelText("Your question for Ada"), {
      target: { value: "What was a ration book for?" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Ask the event guide" }),
    );
    await waitFor(() => expect(within(scene).getByText(reply)).toBeVisible());
    expect(screen.getByLabelText("Your question for Ada")).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "Dismiss guide reply" }),
    ).toBeVisible();
  });
});
