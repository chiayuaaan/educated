import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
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
});
