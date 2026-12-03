"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  heritageCategories,
  heritageExhibits,
  heritageExhibitHref,
  type HeritageCategory,
} from "@/content/heritage";
import { heritageStorageKey, readHeritageProgress } from "@/lib/heritage";
import { WorldNav } from "./WorldNav";
import { ARIcon } from "./HeritageModel";

export function HeritageCollection({
  initialCategory = "all",
}: {
  initialCategory?: "all" | HeritageCategory;
}) {
  const [category, setCategory] = useState(initialCategory);
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    const read = () => {
      try {
        setSaved(
          heritageExhibits
            .filter(
              (exhibit) =>
                readHeritageProgress(
                  localStorage.getItem(heritageStorageKey(exhibit.id)),
                  exhibit,
                ).savedAt,
            )
            .map((exhibit) => exhibit.id),
        );
      } catch {
        setSaved([]);
      }
    };
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  const exhibits = heritageExhibits.filter(
    (exhibit) => category === "all" || exhibit.category === category,
  );
  return (
    <div className="heritage-page heritage-collection">
      <WorldNav inline />
      <main className="heritage-main">
        <header className="heritage-collection__heading">
          <div>
            <p className="heritage-kicker">ART · OBJECTS · DISCOVERY</p>
            <h1>
              The AR collection<span>.</span>
            </h1>
          </div>
          <p>
            A sculpture on your table.
            <br />A spacecraft in your room.
            <br />
            <span>Turn it. Walk around it. Find its story.</span>
          </p>
        </header>
        <nav
          className="heritage-categories"
          aria-label="Filter AR exhibits by category"
        >
          {[{ id: "all", label: "All exhibits" }, ...heritageCategories].map(
            (item) => (
              <button
                key={item.id}
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id as "all" | HeritageCategory)}
              >
                {item.label}{" "}
                <span aria-hidden="true">
                  {item.id === "all"
                    ? heritageExhibits.length
                    : heritageExhibits.filter(
                        (exhibit) => exhibit.category === item.id,
                      ).length}
                </span>
              </button>
            ),
          )}
        </nav>
        <div className="heritage-collection__status" role="status">
          {exhibits.length} {exhibits.length === 1 ? "exhibit" : "exhibits"} ·{" "}
          {category === "all"
            ? "3D & real-world AR"
            : heritageCategories.find((item) => item.id === category)
                ?.description}
        </div>
        <section className="heritage-collection__grid" aria-label="AR exhibits">
          {exhibits.map((exhibit) => (
            <article
              className={`heritage-card heritage-card--${exhibit.category}`}
              key={exhibit.id}
            >
              <Link
                href={heritageExhibitHref(exhibit.id)}
                className="heritage-card__link"
                aria-label={`Explore ${exhibit.title} in 3D and AR`}
              >
                <div className="heritage-card__image">
                  <img
                    src={exhibit.poster}
                    alt={exhibit.title}
                    loading="lazy"
                  />
                  <span className="heritage-card__ar">
                    <ARIcon />
                    <span>3D / AR</span>
                  </span>
                </div>
                <div className="heritage-card__caption">
                  <div>
                    <p className="heritage-kicker">
                      {exhibit.category === "sculpture"
                        ? "SCULPTURE"
                        : "SPACE EXPLORATION"}
                    </p>
                    <h2>{exhibit.title}</h2>
                  </div>
                  <span className="heritage-card__open">Explore</span>
                </div>
              </Link>
              <p className="heritage-card__meta">
                {exhibit.category === "sculpture"
                  ? "SMK plaster cast · 3 discovery points"
                  : "NASA model · 3 discovery points"}
              </p>
              {saved.includes(exhibit.id) && (
                <span className="heritage-card__saved">Discovery saved ✓</span>
              )}
            </article>
          ))}
        </section>
        <footer className="heritage-collection__footer">
          <ARIcon />
          <p>
            <strong>See it in your space.</strong> Open an exhibit on your
            iPhone, then tap “View in your space”.
            <br />
            <span>
              Explore in 3D on desktop, or use the exhibit’s QR code to continue
              on your phone.
            </span>
          </p>
          <span className="heritage-collection__footnote">
            Museum scans & official models.
            <br />
            Sources credited in every exhibit.
          </span>
        </footer>
      </main>
    </div>
  );
}
