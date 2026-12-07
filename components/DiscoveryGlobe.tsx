"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { geoDistance, geoGraticule10, geoPath, geoProjection } from "d3-geo";
import type { FeatureCollection, Geometry } from "geojson";
import {
  continents,
  kindColors,
  type Continent,
  type HistoricalMoment,
} from "@/content/discovery";
import {
  continentViews,
  countryById,
  momentHref,
  spreadMapMarkers,
  type DiscoverySelection,
} from "@/lib/discovery";

type MapProperties = {
  id: string;
  name: string;
  continent: Continent;
  center: [number, number];
};
type World = FeatureCollection<Geometry, MapProperties>;
type Pose = {
  longitude: number;
  latitude: number;
  mix: number;
  scale: number;
  x: number;
  y: number;
};
const initialPose: Pose = {
  longitude: -25,
  latitude: -15,
  mix: 0,
  scale: 246,
  x: 420,
  y: 310,
};
const graticule = geoGraticule10();
const RAD = Math.PI / 180;
function mapPose(continent: Continent): Pose {
  const [west, south, east, north] = continentViews[continent].bounds;
  const scale = Math.min(
    690 / ((east - west) * RAD),
    435 / ((north - south) * RAD),
  );
  return {
    longitude: -(west + east) / 2,
    latitude: 0,
    mix: 1,
    scale,
    x: 420,
    y: 310 + scale * ((north + south) / 2) * RAD,
  };
}
function longitudeNear(value: number, reference: number) {
  return reference + (((((value - reference + 180) % 360) + 360) % 360) - 180);
}

export function DiscoveryGlobe({
  selection,
  moments,
  onPlace,
}: {
  selection: DiscoverySelection;
  moments: HistoricalMoment[];
  onPlace: (continent: Continent | null, country?: string | null) => void;
}) {
  const [world, setWorld] = useState<World | null>(null);
  const [error, setError] = useState(false);
  const [pose, setPose] = useState<Pose>(initialPose);
  const poseRef = useRef(pose);
  const [hover, setHover] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [viewport, setViewport] = useState({ width: 840, height: 620 });
  const canvas = useRef<SVGSVGElement>(null);
  const frame = useRef(0);
  const motion = useRef(false);
  const pointer = useRef<{
    x: number;
    y: number;
    longitude: number;
    latitude: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    fetch("/maps/world.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error("Map unavailable");
        return r.json();
      })
      .then((data: World) => setWorld(data))
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setViewport({ width: node.clientWidth, height: node.clientHeight }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      motion.current = media.matches;
    };
    update();
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
      cancelAnimationFrame(frame.current);
      clearTimeout(closeTimer.current);
    };
  }, []);

  function paint(next: Pose) {
    poseRef.current = next;
    setPose(next);
  }
  function animate(target: Pose, duration = 1050) {
    cancelAnimationFrame(frame.current);
    const from = poseRef.current;
    target = {
      ...target,
      longitude: longitudeNear(target.longitude, from.longitude),
    };
    if (motion.current) {
      paint(target);
      return;
    }
    const start = performance.now();
    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const next = { ...from };
      for (const key of Object.keys(from) as (keyof Pose)[])
        next[key] = from[key] + (target[key] - from[key]) * ease;
      paint(next);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }
  useEffect(() => {
    setPreview(null);
    setHover(null);
    animate(
      selection.continent
        ? mapPose(selection.continent)
        : { ...initialPose, longitude: poseRef.current.longitude },
    );
    // The place change, not pointer rotation, owns this camera transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection.continent]);
  useEffect(() => {
    if (!moments.some((moment) => moment.slug === preview)) setPreview(null);
  }, [moments, preview]);
  useEffect(() => {
    const node = canvas.current;
    if (!node || selection.continent) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaY) + Math.abs(event.deltaX) < 1)
        return;
      // Let vertical touch-page travel remain native on small screens.
      if (window.innerWidth < 760) return;
      event.preventDefault();
      cancelAnimationFrame(frame.current);
      setPreview(null);
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      paint({
        ...poseRef.current,
        longitude:
          poseRef.current.longitude - Math.max(-15, Math.min(15, delta * 0.13)),
      });
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [selection.continent]);

  const projection = useMemo(() => {
    const mix = pose.mix;
    return geoProjection((lambda, phi) => [
      (1 - mix) * Math.cos(phi) * Math.sin(lambda) + mix * lambda,
      (1 - mix) * Math.sin(phi) + mix * phi,
    ])
      .rotate([pose.longitude, pose.latitude])
      .scale(pose.scale)
      .translate([pose.x, pose.y])
      .clipAngle(90 + mix * 89.999)
      .clipExtent([
        [25, 45],
        [815, 570],
      ])
      .precision(0.5);
  }, [pose]);
  const path = useMemo(() => geoPath(projection), [projection]);
  const countryGroups = useMemo(
    () =>
      continents.map((continent) => ({
        continent,
        features:
          world?.features.filter(
            (feature) => feature.properties.continent === continent,
          ) ?? [],
      })),
    [world],
  );
  function visible(coordinates: [number, number]) {
    return (
      geoDistance([-pose.longitude, -pose.latitude], coordinates) <
      (90 + pose.mix * 89.9) * RAD
    );
  }
  function choose(continent: Continent, country?: string) {
    if (!suppressClick.current) onPlace(continent, country);
  }
  function showPreview(slug: string) {
    clearTimeout(closeTimer.current);
    setPreview(slug);
  }
  function hidePreview() {
    closeTimer.current = setTimeout(() => setPreview(null), 220);
  }
  const markerPositions = spreadMapMarkers(
    moments.flatMap((moment) => {
      const point = projection(moment.coordinates);
      return point &&
        visible(moment.coordinates) &&
        point[0] >= 25 &&
        point[0] <= 815 &&
        point[1] >= 45 &&
        point[1] <= 570
        ? [{ moment, x: point[0], y: point[1], anchor: point }]
        : [];
    }),
    viewport.width < 500 ? 60 : 24,
  );
  const previewPin = markerPositions.find((pin) => pin.moment.slug === preview);
  const previewMoment = previewPin?.moment;
  const svgScale = Math.min(viewport.width / 840, viewport.height / 620);
  const previewPosition = previewPin
    ? [
        (viewport.width - 840 * svgScale) / 2 + previewPin.x * svgScale,
        (viewport.height - 620 * svgScale) / 2 + previewPin.y * svgScale,
      ]
    : null;
  const globe = !selection.continent;

  return (
    <div
      className={`atlas-stage ${globe ? "is-globe" : "is-map"} ${dragging ? "is-dragging" : ""}`}
    >
      <div className="atlas-stage__topline">
        <span>
          {selection.country
            ? countryById(selection.country)?.name
            : (selection.continent ?? "The world, connected")}
        </span>
        <span>{globe ? "01 / THE GLOBE" : "02 / THE MAP"}</span>
      </div>
      <svg
        ref={canvas}
        viewBox="0 0 840 620"
        className="atlas-svg"
        aria-label={
          globe
            ? "Interactive Earth. Drag or scroll to rotate, then select a continent."
            : `${selection.continent} map. Select a country.`
        }
        onPointerDown={(event) => {
          if (!globe || event.button !== 0) return;
          cancelAnimationFrame(frame.current);
          suppressClick.current = false;
          pointer.current = {
            x: event.clientX,
            y: event.clientY,
            longitude: poseRef.current.longitude,
            latitude: poseRef.current.latitude,
            moved: false,
          };
        }}
        onPointerMove={(event) => {
          const drag = pointer.current;
          if (!drag || !globe) return;
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (Math.hypot(dx, dy) > 5) {
            if (!drag.moved) canvas.current?.setPointerCapture(event.pointerId);
            drag.moved = true;
            suppressClick.current = true;
            setDragging(true);
            setPreview(null);
          }
          if (drag.moved)
            paint({
              ...initialPose,
              longitude: drag.longitude + dx * 0.36,
              latitude: Math.max(-65, Math.min(65, drag.latitude - dy * 0.2)),
            });
        }}
        onPointerUp={() => {
          pointer.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          pointer.current = null;
          suppressClick.current = true;
          setDragging(false);
        }}
      >
        <defs>
          <radialGradient id="atlas-ocean" cx="36%" cy="30%" r="78%">
            <stop offset="0" stopColor="#fffefa" />
            <stop offset=".72" stopColor="#f3f4ef" />
            <stop offset="1" stopColor="#e7e9e1" />
          </radialGradient>
          <radialGradient id="atlas-shadow">
            <stop offset="0" stopColor="#4c5540" stopOpacity=".14" />
            <stop offset="1" stopColor="#4c5540" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse
          cx="420"
          cy="581"
          rx="193"
          ry="17"
          fill="url(#atlas-shadow)"
          opacity={1 - pose.mix}
        />
        <circle
          cx="420"
          cy="310"
          r="263"
          fill="none"
          stroke="#dcded4"
          strokeWidth=".6"
          strokeDasharray="1 8"
          opacity={1 - pose.mix}
        />
        <circle
          cx="420"
          cy="310"
          r="246"
          fill="url(#atlas-ocean)"
          stroke="#c9cdbf"
          strokeWidth=".8"
          opacity={1 - pose.mix}
        />
        <path
          d={path(graticule) ?? ""}
          className="atlas-graticule"
          opacity={(1 - pose.mix) * 0.7}
        />
        {countryGroups.map(({ continent, features }) => (
          <g
            key={continent}
            className={globe ? "atlas-continent" : ""}
            role={globe ? "button" : undefined}
            tabIndex={globe ? 0 : undefined}
            aria-label={globe ? `Explore ${continent}` : undefined}
            onClick={() => globe && choose(continent)}
            onKeyDown={(event) => {
              if (globe && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                onPlace(continent);
              }
            }}
            onPointerEnter={() => globe && setHover(continent)}
            onPointerLeave={() => setHover(null)}
            aria-hidden={
              selection.continent && selection.continent !== continent
                ? true
                : undefined
            }
            opacity={
              selection.continent && selection.continent !== continent
                ? 1 - pose.mix
                : 1
            }
            style={{
              pointerEvents:
                selection.continent && selection.continent !== continent
                  ? "none"
                  : undefined,
            }}
          >
            {features.map((feature) => (
              <path
                key={feature.properties.id}
                d={path(feature) ?? ""}
                className={`atlas-country ${(hover === continent && globe) || selection.country === feature.properties.id ? "is-highlighted" : ""}`}
                role={
                  !globe && continent === selection.continent
                    ? "button"
                    : undefined
                }
                tabIndex={
                  !globe && continent === selection.continent ? 0 : undefined
                }
                aria-label={
                  !globe ? `Select ${feature.properties.name}` : undefined
                }
                aria-pressed={
                  !globe
                    ? selection.country === feature.properties.id
                    : undefined
                }
                onPointerEnter={() => !globe && setHover(feature.properties.id)}
                onPointerLeave={() => !globe && setHover(null)}
                onClick={(event) => {
                  if (!globe) {
                    event.stopPropagation();
                    choose(continent, feature.properties.id);
                  }
                }}
                onKeyDown={(event) => {
                  if (!globe && (event.key === "Enter" || event.key === " ")) {
                    event.preventDefault();
                    onPlace(continent, feature.properties.id);
                  }
                }}
              >
                <title>{feature.properties.name}</title>
              </path>
            ))}
          </g>
        ))}
        {globe &&
          continents.map((continent) => {
            const point = continentViews[continent].center;
            const xy = projection(point);
            return xy && visible(point) ? (
              <g
                className="atlas-continent-label"
                key={continent}
                transform={`translate(${xy[0]},${xy[1]})`}
                onClick={() => choose(continent)}
                aria-hidden="true"
              >
                <text textAnchor="middle">{continent.toUpperCase()}</text>
              </g>
            ) : null;
          })}
        {markerPositions.map(({ moment, x, y, anchor }) => {
          return (
            <g
              key={moment.slug}
              transform={`translate(${x},${y})`}
              className={`atlas-marker ${preview === moment.slug ? "is-active" : ""}`}
              style={
                {
                  "--marker-color": kindColors[moment.kind],
                } as React.CSSProperties
              }
              role="button"
              tabIndex={0}
              aria-label={`${moment.title}, ${moment.year}. Preview ${moment.kind.toLowerCase()}.`}
              aria-expanded={preview === moment.slug}
              onPointerDown={(event) => event.stopPropagation()}
              onPointerEnter={() => showPreview(moment.slug)}
              onPointerLeave={hidePreview}
              onFocus={() => showPreview(moment.slug)}
              onBlur={hidePreview}
              onClick={(event) => {
                event.stopPropagation();
                showPreview(moment.slug);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  showPreview(moment.slug);
                }
                if (event.key === "Escape") setPreview(null);
              }}
            >
              {Math.hypot(x - anchor[0], y - anchor[1]) > 1 && (
                <line
                  x1={anchor[0] - x}
                  y1={anchor[1] - y}
                  x2="0"
                  y2="0"
                  stroke="#8c967d"
                  strokeWidth=".8"
                />
              )}
              <circle className="atlas-marker__hit" r="12" />
              <circle className="atlas-marker__halo" r="9" />
              <circle className="atlas-marker__dot" r="4.5" />
              <circle r="1.1" fill="#fbfbfb" />
            </g>
          );
        })}
        <g className="atlas-compass" transform="translate(773,535)">
          <path d="M0 -17V17M-7 9L0 -17L7 9" />
          <text x="0" y="-26" textAnchor="middle">
            N
          </text>
        </g>
      </svg>
      {!world && (
        <div className="atlas-loading" role="status">
          {error ? (
            <>
              <span>The map couldn’t load.</span>
              <button onClick={() => setAttempt((n) => n + 1)}>
                Try again ↻
              </button>
            </>
          ) : (
            "Unfolding the atlas…"
          )}
        </div>
      )}
      {previewMoment && previewPosition && (
        <article
          className="atlas-preview"
          style={{
            left: `clamp(12px, ${previewPosition[0] - 116}px, calc(100% - 248px))`,
            top: `clamp(50px, ${previewPosition[1] - 210}px, calc(100% - 260px))`,
          }}
          onPointerEnter={() => clearTimeout(closeTimer.current)}
          onPointerLeave={hidePreview}
          onFocusCapture={() => clearTimeout(closeTimer.current)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node))
              hidePreview();
          }}
        >
          <button
            className="atlas-preview__close"
            onClick={() => setPreview(null)}
            aria-label="Close marker preview"
          >
            ×
          </button>
          <div className="atlas-preview__image">
            <Image
              src={previewMoment.image}
              alt={previewMoment.alt}
              fill
              sizes="230px"
            />
          </div>
          <div className="atlas-preview__body">
            <span className="atlas-eyebrow">
              {previewMoment.date} · {previewMoment.kind}
            </span>
            <h3>{previewMoment.title}</h3>
            <p>{previewMoment.summary}</p>
            <Link href={momentHref(previewMoment.slug, selection)}>
              {previewMoment.fullStory
                ? "Enter the story"
                : previewMoment.href
                  ? "Explore"
                  : "See on the timeline"}{" "}
              <span>↗</span>
            </Link>
          </div>
        </article>
      )}
      <div className="atlas-stage__bottomline">
        <span>
          {globe
            ? "Drag to turn · Scroll to wander"
            : hover && countryById(hover)
              ? countryById(hover)?.name
              : "Choose a country, or explore the whole continent"}
        </span>
        <div>
          {globe ? (
            <>
              <button
                aria-label="Rotate Earth west"
                onClick={() => {
                  suppressClick.current = false;
                  animate(
                    {
                      ...poseRef.current,
                      longitude: poseRef.current.longitude + 60,
                    },
                    550,
                  );
                }}
              >
                ←
              </button>
              <button
                aria-label="Rotate Earth east"
                onClick={() => {
                  suppressClick.current = false;
                  animate(
                    {
                      ...poseRef.current,
                      longitude: poseRef.current.longitude - 60,
                    },
                    550,
                  );
                }}
              >
                →
              </button>
            </>
          ) : (
            <button className="atlas-return" onClick={() => onPlace(null)}>
              ↶ Back to Earth
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
