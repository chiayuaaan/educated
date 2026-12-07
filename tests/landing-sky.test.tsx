import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LandingSky, curiosityImages } from "@/components/LandingSky";

vi.mock("@/lib/landing-ink", () => ({
  createLandingInk: vi.fn(async () => ({
    resize: vi.fn(),
    setVisible: vi.fn(),
    setScene: vi.fn(),
    dispose: vi.fn(),
  })),
}));
beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("the end of Your first steps", () => {
  it("shows the lessons before offering exploration, with no extra subtitle", () => {
    const props = {
      chapter: 2,
      active: true,
      onBack: vi.fn(),
    };
    const { rerender } = render(<LandingSky {...props} tutorialStep={0} />);
    expect(
      screen.getByRole("heading", { name: "Your first steps." }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Find a spark." }),
    ).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "Start exploring" }),
    ).toBeNull();
    rerender(<LandingSky {...props} tutorialStep={2} />);
    expect(
      screen.getByRole("heading", { name: "Keep a little of it." }),
    ).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "Start exploring" }),
    ).toBeNull();
    rerender(<LandingSky {...props} tutorialStep={3} />);
    const explore = screen.getByRole("navigation", { name: "Start exploring" });
    expect(
      within(explore).getByRole("link", { name: "Explore people" }),
    ).toHaveAttribute("href", "/people");
    expect(
      within(explore)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/people", "/artwork", "/events"]);
    expect(explore.querySelector("p,h3,small")).toBeNull();
    expect(
      screen.queryByText("The road opens into rooms of remarkable lives."),
    ).toBeNull();
  });
  it("lets a visitor select the final page or return to a lesson", () => {
    render(<LandingSky chapter={2} active tutorialStep={0} onBack={vi.fn()} />);
    const steps = screen.getByRole("group", { name: "Tutorial steps" });
    fireEvent.click(within(steps).getByRole("button", { name: /Explore/ }));
    expect(
      screen.getByRole("navigation", { name: "Start exploring" }),
    ).toBeVisible();
    fireEvent.click(within(steps).getByRole("button", { name: /Ask/ }));
    expect(
      screen.getByRole("heading", { name: "Ask what comes to mind." }),
    ).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "Start exploring" }),
    ).toBeNull();
  });
});

describe("stationary sky introductions", () => {
  it("does not show the old chapter menu and returns to the road explicitly", () => {
    const onBack = vi.fn();
    render(<LandingSky chapter={0} active settled onBack={onBack} />);
    expect(
      screen.queryByRole("navigation", { name: "Platform introduction" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Find your way in" }));
    expect(onBack).toHaveBeenCalledOnce();
  });
  it("gives each guidance step its own supplied image or isolated portrait", () => {
    const { container } = render(
      <LandingSky chapter={2} active onBack={vi.fn()} />,
    );
    const source = () =>
      container
        .querySelector('.landing-memory__card[data-position="0"] img')
        ?.getAttribute("src");
    expect(source()).toBe("/landing/mandela-cutout.webp");
    fireEvent.click(screen.getByRole("button", { name: "Next guidance step" }));
    expect(source()).toBe("/landing/timeline.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Next guidance step" }));
    expect(source()).toBe("/landing/talking-people.jpg");
    expect(
      screen.getByRole("img", { name: "Talking People, original painting" }),
    ).toBeVisible();
    expect(container.querySelector(".landing-memory canvas")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next guidance step" }));
    expect(source()).toBe("/landing/explore.jpg");
    expect(
      screen.getByRole("navigation", { name: "Start exploring" }),
    ).toBeVisible();
  });
  it("keeps the guide independent of road scrolling and supports keyboard navigation", () => {
    const onBack = vi.fn();
    render(<LandingSky chapter={2} active onBack={onBack} />);
    const sky = screen.getByRole("region", { name: "Discover Educated" });
    fireEvent.keyDown(sky, { key: "ArrowRight" });
    expect(
      screen.getByRole("heading", { name: "Ask what comes to mind." }),
    ).toBeVisible();
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.keyDown(sky, { key: "Escape" });
    expect(onBack).toHaveBeenCalledOnce();
  });
  it("loops photographs and artworks only after the camera arrives, with a pause control", () => {
    vi.useFakeTimers();
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const props = { chapter: 1, active: true, onBack: vi.fn() };
    const { container, rerender } = render(
      <LandingSky {...props} settled={false} />,
    );
    const source = () =>
      container
        .querySelector('.landing-sky__loop img[data-current="true"]')
        ?.getAttribute("src");
    expect(curiosityImages).toHaveLength(9);
    vi.advanceTimersByTime(5000);
    expect(source()).toBe("/landing/marie-curie.webp");
    rerender(<LandingSky {...props} settled />);
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(source()).toBe("/artworks/the-great-wave.webp");
    fireEvent.click(screen.getByRole("button", { name: "Pause images" }));
    vi.advanceTimersByTime(10000);
    expect(source()).toBe("/artworks/the-great-wave.webp");
  });
});
