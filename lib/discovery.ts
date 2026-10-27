import countries from "@/content/countries.json";
import {
  continents,
  historicalMoments,
  type Continent,
  type MomentKind,
} from "@/content/discovery";

export const MIN_YEAR = 1;
export const MAX_YEAR = 2026;
export const defaultPeriod: [number, number] = [1400, 2000];
export type DiscoverySelection = {
  continent: Continent | null;
  country: string | null;
  start: number;
  end: number;
};
export type Country = (typeof countries)[number];
export { countries };
export function countryById(id: string | null | undefined) {
  return countries.find((country) => country.id === id);
}
export function normalizeYears(start: unknown, end: unknown): [number, number] {
  const year = (v: unknown, fallback: number) =>
    v === "" || v == null || !Number.isFinite(Number(v))
      ? fallback
      : Math.round(Math.max(MIN_YEAR, Math.min(MAX_YEAR, Number(v))));
  const a = year(start, defaultPeriod[0]);
  const b = year(end, defaultPeriod[1]);
  return a <= b ? [a, b] : [b, a];
}
export function parseDiscovery(params: {
  continent?: string;
  country?: string;
  start?: string;
  end?: string;
}): DiscoverySelection {
  const [start, end] = normalizeYears(params.start, params.end);
  const country = countryById(params.country);
  const continent =
    continents.find((value) => value === params.continent) ?? null;
  return {
    start,
    end,
    country: country?.id ?? null,
    continent: country ? (country.continent as Continent) : continent,
  };
}
export function discoveryQuery(selection: DiscoverySelection) {
  const params = new URLSearchParams({
    start: String(selection.start),
    end: String(selection.end),
  });
  if (selection.continent) params.set("continent", selection.continent);
  if (selection.country) params.set("country", selection.country);
  return params.toString();
}
export function selectedPlace(selection: DiscoverySelection) {
  return (
    countryById(selection.country)?.name ?? selection.continent ?? "Worldwide"
  );
}
export function filterMoments(
  selection: DiscoverySelection,
  kind?: MomentKind,
) {
  return historicalMoments
    .filter(
      (moment) =>
        moment.year >= selection.start &&
        moment.year <= selection.end &&
        (!selection.country
          ? !selection.continent || moment.continent === selection.continent
          : moment.country === selection.country) &&
        (!kind || moment.kind === kind),
    )
    .sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));
}
export function momentHref(slug: string, selection: DiscoverySelection) {
  const moment = historicalMoments.find((item) => item.slug === slug);
  return moment?.href
    ? `${moment.href}${moment.fullStory ? `?${discoveryQuery(selection)}` : ""}`
    : `/discover/results?${discoveryQuery(selection)}#${slug}`;
}

// Separate closely grouped pins without changing their geographic anchors.
// The caller draws a leader line when a displayed pin is offset.
export function spreadMapMarkers<T extends { x: number; y: number }>(
  points: T[],
  gap = 24,
): T[] {
  const placed: T[] = [];
  for (const point of points) {
    let next = { ...point };
    for (let step = 0; step < 80; step++) {
      if (
        placed.every(
          (other) => Math.hypot(next.x - other.x, next.y - other.y) >= gap,
        )
      )
        break;
      const angle = step * 2.399963;
      const distance = gap * (1 + Math.floor(step / 12) * 0.5);
      next = {
        ...point,
        x: point.x + Math.cos(angle) * distance,
        y: point.y + Math.sin(angle) * distance,
      };
    }
    placed.push(next);
  }
  return placed;
}

// Fixed geographic windows keep overseas territories from pulling the selected
// continent's camera across an ocean. Borders are modern, not historical claims.
export const continentViews: Record<
  Continent,
  { center: [number, number]; bounds: [number, number, number, number] }
> = {
  Africa: { center: [18, 0], bounds: [-20, -36, 55, 38] },
  Antarctica: { center: [0, -77], bounds: [-180, -90, 180, -58] },
  Asia: { center: [95, 35], bounds: [25, -12, 180, 80] },
  Europe: { center: [18, 52], bounds: [-25, 34, 60, 73] },
  "North America": { center: [-105, 38], bounds: [-170, 5, -50, 80] },
  Oceania: { center: [145, -23], bounds: [110, -50, 190, 5] },
  "South America": { center: [-60, -20], bounds: [-85, -58, -30, 15] },
};
