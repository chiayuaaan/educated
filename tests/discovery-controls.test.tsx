import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiscoveryExperience } from "@/components/DiscoveryExperience";
import { parseDiscovery } from "@/lib/discovery";
import type { HistoricalMoment } from "@/content/discovery";

vi.mock("@/components/DiscoveryGlobe", () => ({
  DiscoveryGlobe: ({ moments }: { moments: HistoricalMoment[] }) => (
    <div data-testid="map-markers">
      {moments.map((moment) => (
        <span key={moment.slug}>{moment.title}</span>
      ))}
    </div>
  ),
}));
afterEach(cleanup);
describe("discovery controls", () => {
  it("filters both map markers and the resulting journey when the range changes", () => {
    render(<DiscoveryExperience initial={parseDiscovery({})} />);
    expect(screen.getByTestId("map-markers").children).toHaveLength(8);
    fireEvent.change(screen.getByLabelText("Slide ending year"), {
      target: { value: "1700" },
    });
    expect(screen.getByTestId("map-markers").children).toHaveLength(3);
    expect(
      screen.getByRole("link", { name: /Discover this journey/ }),
    ).toHaveAttribute("href", "/discover/results?start=1400&end=1700");
    fireEvent.change(screen.getByLabelText("Slide starting year"), {
      target: { value: "2000" },
    });
    expect(screen.getByLabelText("Slide starting year")).toHaveValue("1700");
    expect(screen.getByLabelText("Slide ending year")).toHaveValue("1700");
  });
  it("searches a country, derives its continent and provides a Worldwide escape", () => {
    render(<DiscoveryExperience initial={parseDiscovery({})} />);
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search countries" }),
      { target: { value: "Germany" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Select Germany, Europe" }),
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Germany",
    );
    expect(screen.getByTestId("map-markers").children).toHaveLength(1);
    expect(
      screen
        .getByRole("link", { name: /Discover this journey/ })
        .getAttribute("href"),
    ).toContain("country=DEU");
    fireEvent.change(screen.getByLabelText("OR FIND IT IN THE INDEX"), {
      target: { value: "world" },
    });
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Worldwide",
    );
    expect(screen.getByTestId("map-markers").children).toHaveLength(8);
  });
  it("allows intermediate blank/year edits, commits on blur, and clamps crossed handles", () => {
    render(<DiscoveryExperience initial={parseDiscovery({})} />);
    const end = screen.getByRole("spinbutton", { name: "Ending year" });
    fireEvent.change(end, { target: { value: "" } });
    expect(end).toHaveValue(null);
    fireEvent.change(end, { target: { value: "1600" } });
    fireEvent.blur(end);
    expect(screen.getByLabelText("Slide ending year")).toHaveValue("1600");
    fireEvent.change(end, { target: { value: "1200" } });
    fireEvent.blur(end);
    expect(end).toHaveValue(1400);
  });
});
