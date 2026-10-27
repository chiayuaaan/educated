"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  continents,
  historicalMoments,
  kindColors,
  type Continent,
} from "@/content/discovery";
import {
  countries,
  countryById,
  discoveryQuery,
  filterMoments,
  MAX_YEAR,
  MIN_YEAR,
  selectedPlace,
  type DiscoverySelection,
} from "@/lib/discovery";
import { DiscoveryGlobe } from "./DiscoveryGlobe";
import { WorldNav } from "./WorldNav";

function YearField({
  label,
  value,
  min,
  max,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (year: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  function commit() {
    const parsed = draft.trim() ? Number(draft) : value;
    const next = Number.isFinite(parsed)
      ? Math.max(min, Math.min(max, Math.round(parsed)))
      : value;
    setDraft(String(next));
    onCommit(next);
  }
  return (
    <input
      type="number"
      min={min}
      max={max}
      step="1"
      aria-label={label}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          event.preventDefault();
          setDraft(String(value));
        }
      }}
    />
  );
}

export function DiscoveryExperience({
  initial,
}: {
  initial: DiscoverySelection;
}) {
  const [selection, setSelection] = useState(initial);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const moments = useMemo(() => filterMoments(selection), [selection]);
  const countryMatches = useMemo(
    () =>
      countries.filter((country) =>
        country.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [search],
  );
  const grouped = continents.map((continent) => ({
    continent,
    countries: countries.filter((country) => country.continent === continent),
  }));
  function onPlace(continent: Continent | null, country: string | null = null) {
    setSelection((current) => ({ ...current, continent, country }));
    setSearch("");
    setSearching(false);
  }
  function pickCountry(id: string) {
    const country = countryById(id);
    if (country) onPlace(country.continent as Continent, country.id);
  }
  const startPercent = (selection.start / MAX_YEAR) * 100;
  const endPercent = (selection.end / MAX_YEAR) * 100;
  const activeCountries = new Set(moments.map((moment) => moment.country)).size;

  return (
    <main className="atlas-discovery">
      <WorldNav current="discover" />
      <div className="atlas-heading">
        <div>
          <p className="atlas-eyebrow">AN ATLAS OF HUMAN CURIOSITY</p>
          <h1>
            A place. A time.
            <br />
            <em>A new perspective.</em>
          </h1>
        </div>
        <p>
          Follow an idea across the world.
          <br />
          Find the moment it changed.
        </p>
      </div>
      <div className="atlas-workspace">
        <DiscoveryGlobe
          selection={selection}
          moments={moments}
          onPlace={onPlace}
        />
        <aside className="atlas-controls" aria-label="Choose a place">
          <div className="atlas-controls__heading">
            <span className="atlas-eyebrow">01 / CHOOSE YOUR PLACE</span>
            <span className="atlas-small-globe" aria-hidden="true">
              ◎
            </span>
          </div>
          <h2>
            {selectedPlace(selection)}
            <span className="atlas-heading-dot">.</span>
          </h2>
          <div className="atlas-breadcrumb">
            <button
              onClick={() => onPlace(null)}
              aria-pressed={!selection.continent}
            >
              Earth
            </button>
            {selection.continent && (
              <>
                <span>/</span>
                <button onClick={() => onPlace(selection.continent)}>
                  {selection.continent}
                </button>
              </>
            )}
            {selection.country && (
              <>
                <span>/</span>
                <span>{countryById(selection.country)?.name}</span>
              </>
            )}
          </div>
          <div className="atlas-search-wrap">
            <label className="atlas-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Find a country…"
                aria-label="Search countries"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSearching(true);
                }}
                onFocus={() => setSearching(true)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearching(false);
                  if (event.key === "Enter" && countryMatches.length) {
                    event.preventDefault();
                    pickCountry(countryMatches[0].id);
                  }
                }}
                aria-expanded={searching && !!search}
                aria-controls="atlas-country-results"
                autoComplete="off"
              />
              <kbd>↵</kbd>
            </label>
            {searching && search && (
              <div
                className="atlas-search-results"
                id="atlas-country-results"
                role="region"
                aria-label="Country search results"
              >
                <div className="atlas-search-results__label">
                  {countryMatches.length}{" "}
                  {countryMatches.length === 1 ? "match" : "matches"}
                  <button
                    aria-label="Close country search results"
                    onClick={() => setSearching(false)}
                  >
                    ×
                  </button>
                </div>
                {countryMatches.length ? (
                  countryMatches.slice(0, 12).map((country) => (
                    <button
                      key={country.id}
                      aria-label={`Select ${country.name}, ${country.continent}`}
                      onClick={() => pickCountry(country.id)}
                    >
                      <span>{country.name}</span>
                      <small>{country.continent}</small>
                    </button>
                  ))
                ) : (
                  <p>No country found. Try a shorter name.</p>
                )}
              </div>
            )}
          </div>
          <label className="atlas-country-label" htmlFor="atlas-country">
            OR FIND IT IN THE INDEX
          </label>
          <select
            id="atlas-country"
            value={
              selection.country ??
              (selection.continent
                ? `continent:${selection.continent}`
                : "world")
            }
            onChange={(event) => {
              const id = event.target.value;
              if (id === "world") onPlace(null);
              else if (id.startsWith("continent:"))
                onPlace(id.slice(10) as Continent);
              else pickCountry(id);
            }}
          >
            <option value="world">Worldwide — all places</option>
            {grouped.map(({ continent, countries: list }) => (
              <optgroup key={continent} label={continent}>
                <option value={`continent:${continent}`}>
                  All of {continent}
                </option>
                {list.map((country) => (
                  <option key={country.id} value={country.id}>
                    {country.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <div
            className="atlas-continent-index"
            aria-label="Choose a continent"
          >
            {continents
              .filter((continent) => continent !== "Antarctica")
              .map((continent) => (
                <button
                  key={continent}
                  aria-pressed={selection.continent === continent}
                  onClick={() => onPlace(continent)}
                >
                  {continent}
                  <span>↗</span>
                </button>
              ))}
          </div>
          <div className="atlas-selection-summary" aria-live="polite">
            <span className="atlas-selection-summary__number">
              {String(moments.length).padStart(2, "0")}
            </span>
            <p>
              {moments.length === 1
                ? "moment to discover"
                : "moments to discover"}
              <small>
                {activeCountries
                  ? `Across ${activeCountries} ${activeCountries === 1 ? "country" : "countries"}`
                  : "Try a wider time or place"}
              </small>
            </p>
          </div>
          <Link
            className="atlas-discover-button"
            href={`/discover/results?${discoveryQuery(selection)}`}
          >
            <span>Discover this journey</span>
            <span>↗</span>
          </Link>
          <p className="atlas-prototype-note">
            A growing collection. Eight moments, two complete stories.
          </p>
        </aside>
      </div>
      <section className="atlas-time" aria-label="Choose a historical period">
        <div className="atlas-time__heading">
          <span className="atlas-eyebrow">02 / CHOOSE YOUR TIME</span>
          <div className="atlas-presets">
            {(
              [
                { label: "All time", years: [MIN_YEAR, MAX_YEAR] },
                { label: "1450–1700", years: [1450, 1700] },
                { label: "1900–2000", years: [1900, 2000] },
              ] as const
            ).map(({ label, years }) => (
              <button
                key={label}
                aria-pressed={
                  selection.start === years[0] && selection.end === years[1]
                }
                onClick={() =>
                  setSelection((current) => ({
                    ...current,
                    start: years[0],
                    end: years[1],
                  }))
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="atlas-time__body">
          <label className="atlas-year">
            <span>FROM</span>
            <YearField
              label="Starting year"
              value={selection.start}
              min={MIN_YEAR}
              max={selection.end}
              onCommit={(start) =>
                setSelection((current) => ({ ...current, start }))
              }
            />
            <small>CE</small>
          </label>
          <div className="atlas-range">
            <div className="atlas-range__marks" aria-hidden="true">
              {historicalMoments.map((moment, index) => (
                <span
                  key={moment.slug}
                  style={{
                    left: `${(moment.year / MAX_YEAR) * 100}%`,
                    height: `${10 + (index % 3) * 8}px`,
                    background: kindColors[moment.kind],
                    opacity:
                      moment.year >= selection.start &&
                      moment.year <= selection.end
                        ? 0.8
                        : 0.16,
                  }}
                />
              ))}
            </div>
            <div className="atlas-range__rail" />
            <div
              className="atlas-range__selection"
              style={{
                left: `${startPercent}%`,
                width: `${endPercent - startPercent}%`,
              }}
            />
            <input
              type="range"
              className="atlas-range__input atlas-range__input--start"
              min={MIN_YEAR}
              max={MAX_YEAR}
              step="1"
              aria-label="Slide starting year"
              aria-valuetext={`${selection.start} CE`}
              value={selection.start}
              onChange={(event) =>
                setSelection((current) => ({
                  ...current,
                  start: Math.min(Number(event.target.value), current.end),
                }))
              }
              style={{ zIndex: selection.start > MAX_YEAR - 100 ? 4 : 2 }}
            />
            <input
              type="range"
              className="atlas-range__input atlas-range__input--end"
              min={MIN_YEAR}
              max={MAX_YEAR}
              step="1"
              aria-label="Slide ending year"
              aria-valuetext={`${selection.end} CE`}
              value={selection.end}
              onChange={(event) =>
                setSelection((current) => ({
                  ...current,
                  end: Math.max(Number(event.target.value), current.start),
                }))
              }
            />
            <div className="atlas-range__ticks" aria-hidden="true">
              {[0, 500, 1000, 1500, 2026].map((year) => (
                <span
                  key={year}
                  style={{ left: `${(year / MAX_YEAR) * 100}%` }}
                >
                  {year === 0 ? "1 CE" : year}
                </span>
              ))}
            </div>
          </div>
          <label className="atlas-year">
            <span>TO</span>
            <YearField
              label="Ending year"
              value={selection.end}
              min={selection.start}
              max={MAX_YEAR}
              onCommit={(end) =>
                setSelection((current) => ({ ...current, end }))
              }
            />
            <small>CE</small>
          </label>
        </div>
        <div className="atlas-time__footer">
          <p>Slide both handles. Only moments within your years appear.</p>
          <div className="atlas-legend">
            {Object.entries(kindColors).map(([kind, color]) => (
              <span key={kind}>
                <i style={{ background: color }} />
                {kind === "Person" ? "People" : `${kind}s`}
              </span>
            ))}
          </div>
        </div>
      </section>
      <Link
        className="atlas-discover-button atlas-mobile-discover"
        href={`/discover/results?${discoveryQuery(selection)}`}
      >
        <span>
          Discover {moments.length}{" "}
          {moments.length === 1 ? "moment" : "moments"}
        </span>
        <span>↗</span>
      </Link>
      <footer className="atlas-footnote">
        <span>
          Modern borders are used for navigation, not as historical boundaries.
        </span>
        <span>LOOK CLOSER. CONNECT THE DOTS.</span>
      </footer>
    </main>
  );
}
