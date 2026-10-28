// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  continents,
  historicalMoments,
  storyChapters,
} from "@/content/discovery";
import {
  countries,
  discoveryQuery,
  filterMoments,
  MAX_YEAR,
  MIN_YEAR,
  momentHref,
  normalizeYears,
  parseDiscovery,
  selectedPlace,
  spreadMapMarkers,
} from "@/lib/discovery";

describe("time and place discovery", () => {
  it("ships nine attributed markers, exactly two field studies, and every displayed asset", () => {
    expect(historicalMoments).toHaveLength(9);
    expect(historicalMoments.filter((moment) => moment.fullStory)).toHaveLength(
      2,
    );
    expect(new Set(historicalMoments.map((moment) => moment.slug)).size).toBe(
      9,
    );
    for (const moment of historicalMoments) {
      expect(existsSync(join(process.cwd(), "public", moment.image))).toBe(
        true,
      );
      expect(moment.source.url).toMatch(/^https:\/\//);
      expect(moment.imageCredit.length).toBeGreaterThan(5);
      expect(
        countries.find((country) => country.id === moment.country)?.continent,
      ).toBe(moment.continent);
      expect(moment.coordinates[0]).toBeGreaterThanOrEqual(-180);
      expect(moment.coordinates[0]).toBeLessThanOrEqual(180);
      if (moment.fullStory)
        expect(
          storyChapters[moment.slug as keyof typeof storyChapters],
        ).toHaveLength(3);
    }
  });
  it("keeps the country index alphabetical, includes small states and provides real map features", () => {
    expect(countries.length).toBeGreaterThan(230);
    expect(countries.map((country) => country.name)).toEqual(
      [...countries]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((country) => country.name),
    );
    for (const id of ["MYS", "SGP", "MLT", "MDV", "MUS"])
      expect(countries.find((country) => country.id === id)).toBeDefined();
    const map = JSON.parse(
      readFileSync(join(process.cwd(), "public/maps/world.json"), "utf8"),
    );
    expect(map.features.length).toBeGreaterThan(230);
    expect(
      new Set(
        map.features.map(
          (feature: { properties: { continent: string } }) =>
            feature.properties.continent,
        ),
      ),
    ).toEqual(new Set(continents));
  });
  it("normalizes missing, invalid, crossed and out-of-range years", () => {
    expect(normalizeYears(undefined, undefined)).toEqual([1400, 2000]);
    expect(normalizeYears("1900", "1455")).toEqual([1455, 1900]);
    expect(normalizeYears("not-a-year", "Infinity")).toEqual([1400, 2000]);
    expect(normalizeYears(-9000, 9000)).toEqual([MIN_YEAR, MAX_YEAR]);
    expect(normalizeYears(1455.4, 1455.4)).toEqual([1455, 1455]);
  });
  it("filters inclusively by time, continent, country and content type", () => {
    const whole = parseDiscovery({});
    expect(filterMoments(whole)).toHaveLength(9);
    expect(
      filterMoments({ ...whole, start: 1455, end: 1455 }).map(
        (moment) => moment.slug,
      ),
    ).toEqual(["gutenberg-press"]);
    expect(filterMoments({ ...whole, continent: "Europe" })).toHaveLength(4);
    expect(
      filterMoments(parseDiscovery({ start: "1939", end: "1945" })).map(
        (moment) => moment.slug,
      ),
    ).toEqual(["life-in-the-blitz"]);
    expect(filterMoments(parseDiscovery({ country: "USA" }))).toHaveLength(2);
    expect(
      filterMoments(whole, "Artwork").map((moment) => moment.slug),
    ).toEqual(["hokusai-wave"]);
    expect(filterMoments(parseDiscovery({ country: "MYS" }))).toEqual([]);
    expect(filterMoments(whole).map((moment) => moment.year)).toEqual(
      [...filterMoments(whole)]
        .map((moment) => moment.year)
        .sort((a, b) => a - b),
    );
  });
  it("rejects unknown places, derives the correct continent and round-trips safe links", () => {
    const germany = parseDiscovery({
      country: "DEU",
      continent: "Asia",
      start: "1455",
      end: "1700",
    });
    expect(germany.continent).toBe("Europe");
    expect(selectedPlace(germany)).toBe("Germany");
    const query = new URLSearchParams(discoveryQuery(germany));
    expect(parseDiscovery(Object.fromEntries(query))).toEqual(germany);
    expect(
      parseDiscovery({ country: "<script>", continent: "javascript:alert(1)" })
        .continent,
    ).toBeNull();
    expect(momentHref("gutenberg-press", germany)).toContain(
      "/discover/story/gutenberg-press?start=1455&end=1700",
    );
    expect(momentHref("hokusai-wave", germany)).toBe("/artwork/the-great-wave");
    expect(momentHref("life-in-the-blitz", germany)).toBe(
      "/events/life-in-the-blitz",
    );
    expect(momentHref("newton-principia", germany)).toBe("/people/isaac-newton");
  });
  it("separates close pins while preserving the original anchors and data", () => {
    const points = [
      { x: 50, y: 50, slug: "a" },
      { x: 51, y: 50, slug: "b" },
      { x: 51, y: 51, slug: "c" },
    ];
    const positions = spreadMapMarkers(points);
    expect(positions[0]).toEqual(points[0]);
    expect(positions.map((point) => point.slug)).toEqual(["a", "b", "c"]);
    for (let i = 0; i < positions.length; i++)
      for (let j = i + 1; j < positions.length; j++)
        expect(
          Math.hypot(
            positions[i].x - positions[j].x,
            positions[i].y - positions[j].y,
          ),
        ).toBeGreaterThanOrEqual(23.99);
    expect(points[1].x).toBe(51);
  });
});
