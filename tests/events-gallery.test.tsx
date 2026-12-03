import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventGallery } from "@/components/EventGallery";
import { historyEvents } from "@/content/events";

const { enter } = vi.hoisted(() => ({ enter: vi.fn() }));
vi.mock("@/components/EventNavigation", () => ({
  useEventNavigation: () => enter,
}));
beforeEach(() => {
  enter.mockReset();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
    setTimeout(() => callback(performance.now()), 0),
  );
  vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("event gallery presentation", () => {
  it.each(historyEvents)(
    "clearly names $title, keeps its description and uses a separate flat cover",
    (event) => {
      render(<EventGallery initialSlug={event.slug} />);
      const heading = screen.getByRole("heading", { level: 2 });
      expect(heading).toHaveTextContent(event.title);
      expect(heading).toHaveTextContent(event.subtitle);
      expect(heading.querySelector("em")).toBeNull();
      expect(screen.getByText(event.intro)).toBeVisible();
      const link = screen.getByRole("link", {
        name: `Enter ${event.title} ${event.category}`,
      });
      expect(link.querySelector("img")).toHaveAttribute(
        "src",
        event.galleryImage,
      );
      fireEvent.click(link);
      expect(enter).toHaveBeenCalledWith(event, expect.any(HTMLElement));
    },
  );
  it("retains category and keyboard navigation after the layout revision", async () => {
    render(<EventGallery />);
    fireEvent.click(screen.getByRole("button", { name: "New frontiers" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
        "First Moon Landing",
      ),
    );
    fireEvent.keyDown(screen.getByRole("region", { name: /Event carousel/ }), {
      key: "ArrowRight",
    });
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
        "The Printing Press",
      ),
    );
  });
  it("lets the menu scroll natively while blocking background event navigation", async () => {
    vi.useFakeTimers();
    render(<EventGallery />);
    const carousel = screen.getByRole("region", { name: /Event carousel/ });
    const initialPortal = document
      .querySelector(".event-portal.is-active")!
      .getAttribute("style");
    fireEvent.click(
      screen.getByRole("button", { name: "Open navigation menu" }),
    );
    const menu = screen.getByRole("dialog", { name: "Explore Educated" });
    const experiences = within(menu).getByRole("navigation", {
      name: "All experiences",
    });
    expect(within(experiences).getAllByRole("link")).toHaveLength(13);
    expect(
      within(experiences).getByRole("link", { name: "Historical role-play" }),
    ).toHaveAttribute("href", "/roleplay");
    expect(within(menu).getByRole("region", { name: "Explore" })).toBeVisible();
    expect(
      within(menu).getByRole("region", { name: "Learn & discuss" }),
    ).toBeVisible();
    expect(
      within(menu).getByRole("region", { name: "Your space" }),
    ).toBeVisible();
    expect(document.body.style.overflow).toBe("hidden");
    const allowed = fireEvent.wheel(
      within(menu).getByRole("link", { name: /Field notes/ }),
      {
        deltaY: 500,
        bubbles: true,
        cancelable: true,
      },
    );
    expect(allowed).toBe(true);
    // Even direct background events must not advance the carousel behind a modal.
    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("button", { name: "Next event" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(
      screen.getByRole("heading", { level: 2, name: /World War II/ }),
    ).toHaveTextContent("World War II");
    expect(
      document.querySelector(".event-portal.is-active")!.getAttribute("style"),
    ).toBe(initialPortal);

    fireEvent.click(
      within(menu).getByRole("button", { name: "Close navigation menu" }),
    );
    expect(document.body.style.overflow).toBe("");
    expect(
      fireEvent.wheel(carousel, {
        deltaY: 500,
        bubbles: true,
        cancelable: true,
      }),
    ).toBe(false);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "First Moon Landing",
    );
  });
  it("pauses queued motion and wheel settling until the menu closes", async () => {
    vi.useFakeTimers();
    render(<EventGallery />);
    const carousel = screen.getByRole("region", { name: /Event carousel/ });
    fireEvent.wheel(carousel, { deltaY: 100, bubbles: true, cancelable: true });
    fireEvent.click(screen.getByRole("button", { name: "Next event" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Open navigation menu" }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(
      screen.getByRole("heading", { level: 2, name: /World War II/ }),
    ).toHaveTextContent("World War II");
    fireEvent.click(
      screen.getByRole("button", { name: "Close navigation menu" }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "First Moon Landing",
    );
  });
});
