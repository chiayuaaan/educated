import { ROAD_TRAVEL_DISTANCE } from "./road-walk";
import { portfolioSmooth } from "./landing-camera";

const clamp = (n: number) => Math.min(1, Math.max(0, n));
// Zero velocity and acceleration at each end, so walking and looking join gently.
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const SKY_TILT_SCREENS = 1.7;
export const SKY_CHAPTER_SCREENS = 3.2;
export const landingStops = [
  { after: "curie", distance: 20 },
  { after: "moon", distance: 50 },
  { after: "iwo", distance: ROAD_TRAVEL_DISTANCE },
] as const;
export const SKY_TOTAL_SCREENS = SKY_TILT_SCREENS * 5 + SKY_CHAPTER_SCREENS * 3;
export const landingSkyReveal = (look: number) =>
  portfolioSmooth(0.72, 1, look);
export const SKY_CAMERA_SECONDS = 4.2 / 1.5;

type Segment = {
  kind: "path" | "look-up" | "profile" | "look-down";
  start: number;
  end: number;
  from: number;
  to: number;
  chapter: number;
};

/** Virtual camera track: only the path accepts native scroll; sky moves play automatically. */
export function landingSegments(roadScreens: number): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0,
    road = 0;
  function add(
    kind: Segment["kind"],
    duration: number,
    from: number,
    to: number,
    chapter: number,
  ) {
    segments.push({
      kind,
      start: cursor,
      end: cursor + duration,
      from,
      to,
      chapter,
    });
    cursor += duration;
  }
  landingStops.forEach((stop, chapter) => {
    const at = stop.distance / ROAD_TRAVEL_DISTANCE;
    add("path", (at - road) * roadScreens, road, at, chapter);
    add("look-up", SKY_TILT_SCREENS, at, at, chapter);
    add("profile", SKY_CHAPTER_SCREENS, at, at, chapter);
    if (chapter < landingStops.length - 1)
      add("look-down", SKY_TILT_SCREENS, at, at, chapter);
    road = at;
  });
  return segments;
}

export function landingJourney(progress: number, roadScreens: number) {
  const distance = clamp(progress) * (roadScreens + SKY_TOTAL_SCREENS);
  const segments = landingSegments(roadScreens);
  const segment =
    segments.find((s) => distance < s.end) ?? segments[segments.length - 1];
  const progressInSegment = clamp(
    (distance - segment.start) / (segment.end - segment.start),
  );
  const u = smooth(progressInSegment);
  const look =
    segment.kind === "path"
      ? 0
      : segment.kind === "look-up"
        ? progressInSegment
        : segment.kind === "look-down"
          ? 1 - progressInSegment
          : 1;
  return {
    road: segment.from + (segment.to - segment.from) * u,
    look,
    reveal: landingSkyReveal(look),
    chapter: segment.chapter,
  };
}

export function landingChapterPosition(index: number, roadScreens: number) {
  const chapter = Math.min(2, Math.max(0, index));
  const hold = landingSegments(roadScreens).find(
    (s) => s.kind === "profile" && s.chapter === chapter,
  )!;
  return (
    (hold.start + (hold.end - hold.start) * 0.25) /
    (roadScreens + SKY_TOTAL_SCREENS)
  );
}

/** Return to the next walking leg; the last profile returns just before its own look-up. */
export function landingPathPosition(index: number, roadScreens: number) {
  const chapter = Math.min(2, Math.max(0, index));
  const segments = landingSegments(roadScreens);
  const next = segments.find(
    (s) => s.kind === "path" && s.chapter === chapter + 1,
  );
  if (next) return (next.start + 0.1) / (roadScreens + SKY_TOTAL_SCREENS);
  const previous = segments.find(
    (s) => s.kind === "path" && s.chapter === chapter,
  )!;
  return (previous.end - 0.1) / (roadScreens + SKY_TOTAL_SCREENS);
}

export function landingTutorialStep(progress: number, roadScreens: number) {
  const hold = landingSegments(roadScreens).find(
    (s) => s.kind === "profile" && s.chapter === 2,
  )!;
  const read = clamp(
    (clamp(progress) * (roadScreens + SKY_TOTAL_SCREENS) - hold.start) /
      (hold.end - hold.start),
  );
  return Math.min(3, Math.floor(read * 4));
}

/** Close starts at the end of the current hold, so the camera moves immediately. */
export function landingCloseTrack(index: number, roadScreens: number) {
  const chapter = Math.min(2, Math.max(0, index));
  const segments = landingSegments(roadScreens);
  const down = segments.find(
    (s) => s.kind === "look-down" && s.chapter === chapter,
  );
  const up = segments.find(
    (s) => s.kind === "look-up" && s.chapter === chapter,
  )!;
  const total = roadScreens + SKY_TOTAL_SCREENS;
  return down
    ? { from: down.start / total, to: down.end / total }
    : { from: up.end / total, to: up.start / total };
}

/** Scroll only selects a waypoint. Its camera move is then played in seconds. */
export function landingOpeningTrack(index: number, roadScreens: number) {
  const chapter = Math.min(2, Math.max(0, index));
  const up = landingSegments(roadScreens).find(
    (s) => s.kind === "look-up" && s.chapter === chapter,
  )!;
  const total = roadScreens + SKY_TOTAL_SCREENS;
  return { from: up.start / total, to: (up.end + 0.01) / total };
}

/** Catch the first crossed stop even when a trackpad fling skips several frames. */
export function landingAutoEntry(
  previous: number,
  next: number,
  roadScreens: number,
) {
  if (previous === next) return null;
  const segments = landingSegments(roadScreens);
  const total = roadScreens + SKY_TOTAL_SCREENS;
  if (next > previous) {
    const stop = segments.find(
      (s) =>
        s.kind === "look-up" &&
        previous < s.start / total &&
        next >= s.start / total,
    );
    return stop
      ? { chapter: stop.chapter, position: stop.start / total }
      : null;
  }
  const stop = [...segments]
    .reverse()
    .find(
      (s) =>
        s.kind === "look-down" &&
        previous > s.end / total &&
        next <= s.end / total,
    );
  return stop ? { chapter: stop.chapter, position: stop.end / total } : null;
}
