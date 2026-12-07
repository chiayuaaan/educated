import { describe, expect, it } from "vitest";
import { ROAD_TRAVEL_DISTANCE, roadMoments, roadFrame } from "@/lib/road-walk";
import { landingRoadFrame } from "@/lib/landing-camera";
import {
  landingChapterPosition,
  landingOpeningTrack,
  landingAutoEntry,
  SKY_CAMERA_SECONDS,
  landingPathPosition,
  landingJourney,
  landingCloseTrack,
  landingTutorialStep,
  landingSegments,
  landingStops,
  SKY_TOTAL_SCREENS,
} from "@/lib/landing-journey";

describe("the interleaved road and sky journey", () => {
  it("returns to the path between three individual sky profiles", () => {
    expect(landingSegments(13).map((s) => s.kind)).toEqual([
      "path",
      "look-up",
      "profile",
      "look-down",
      "path",
      "look-up",
      "profile",
      "look-down",
      "path",
      "look-up",
      "profile",
    ]);
    for (const stop of landingStops) {
      const illustration = roadMoments.find((m) => m.id === stop.after)!;
      expect(stop.distance).toBeGreaterThan(illustration.distance + 1);
    }
  });
  it("preserves the full road and gives each profile a comfortable stationary hold", () => {
    for (const roadScreens of [11, 13]) {
      const segments = landingSegments(roadScreens);
      const paths = segments.filter((s) => s.kind === "path");
      expect(paths[0].from).toBe(0);
      expect(paths[paths.length - 1].to).toBe(1);
      expect(paths.reduce((n, s) => n + s.end - s.start, 0)).toBeCloseTo(
        roadScreens,
      );
      expect(segments[segments.length - 1].end).toBeCloseTo(
        roadScreens + SKY_TOTAL_SCREENS,
      );
      for (const hold of segments.filter((s) => s.kind === "profile")) {
        expect(hold.end - hold.start).toBeGreaterThanOrEqual(3);
        for (const amount of [0.01, 0.4, 0.99]) {
          const frame = landingJourney(
            (hold.start + amount * (hold.end - hold.start)) /
              (roadScreens + SKY_TOTAL_SCREENS),
            roadScreens,
          );
          expect(frame).toEqual({
            road: landingStops[hold.chapter].distance / ROAD_TRAVEL_DISTANCE,
            look: 1,
            reveal: 1,
            chapter: hold.chapter,
          });
        }
      }
    }
  });
  it("seeks each profile and returns to the appropriate part of the pathway", () => {
    for (const roadScreens of [11, 13]) {
      for (let i = 0; i < 3; i++) {
        const profile = landingJourney(
          landingChapterPosition(i, roadScreens),
          roadScreens,
        );
        expect(profile.look).toBe(1);
        expect(profile.chapter).toBe(i);
        expect(profile.road).toBe(
          landingStops[i].distance / ROAD_TRAVEL_DISTANCE,
        );
        const path = landingJourney(
          landingPathPosition(i, roadScreens),
          roadScreens,
        );
        expect(path.look).toBe(0);
        expect(path.reveal).toBe(0);
        if (i < 2) expect(path.road).toBeGreaterThanOrEqual(profile.road);
      }
    }
  });
  it("is continuous at every walk, tilt and hold boundary", () => {
    for (const roadScreens of [11, 13]) {
      const total = roadScreens + SKY_TOTAL_SCREENS;
      for (const segment of landingSegments(roadScreens)) {
        const before = landingJourney(
          (segment.end - 0.0001) / total,
          roadScreens,
        );
        const after = landingJourney(
          (segment.end + 0.0001) / total,
          roadScreens,
        );
        expect(Math.abs(before.road - after.road)).toBeLessThan(0.00001);
        expect(Math.abs(before.look - after.look)).toBeLessThan(0.001);
        expect(Math.abs(before.reveal - after.reveal)).toBeLessThan(0.00001);
      }
    }
  });
  it("retraces exactly the same camera states backwards without zooming the scene", () => {
    const forward = Array.from({ length: 1001 }, (_, i) =>
      landingJourney(i / 1000, 13),
    );
    for (let i = 1000; i >= 0; i--) {
      const frame = landingJourney(i / 1000, 13);
      expect(frame).toEqual(forward[i]);
      expect(
        landingRoadFrame(frame.road, frame.look, { width: 390, height: 844 })
          .road.surface,
      ).not.toMatch(/NaN|Infinity/);
      if (i)
        expect(Math.abs(frame.road - forward[i - 1].road)).toBeLessThan(0.01);
    }
    expect(landingJourney(-1, 13)).toEqual(landingJourney(0, 13));
    expect(landingJourney(2, 13)).toEqual(landingJourney(1, 13));
  });
  it("uses the reference camera glide and horizon lift, keeping the resting road exact", () => {
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
    ]) {
      for (const progress of [0.1, 0.4, 0.9]) {
        const baseline = roadFrame(progress, viewport);
        expect(landingRoadFrame(progress, 0, viewport)).toEqual(baseline);
        let previousHorizon = baseline.camera.horizon;
        for (const look of [0.1, 0.4, 0.7, 1]) {
          const sky = landingRoadFrame(progress, look, viewport);
          expect(sky.camera.horizon).toBeGreaterThanOrEqual(previousHorizon);
          expect(sky.camera.distance).toBeGreaterThanOrEqual(
            baseline.camera.distance,
          );
          expect(sky.road.surface).not.toMatch(/NaN|Infinity/);
          previousHorizon = sky.camera.horizon;
        }
        const overhead = landingRoadFrame(progress, 1, viewport);
        expect(overhead.camera.horizon).toBeGreaterThan(viewport.height * 10);
        expect(overhead.moments.every((moment) => !moment.visible)).toBe(true);
      }
    }
  });
  it("starts a close at the downward camera motion rather than replaying the reading hold", () => {
    for (const roadScreens of [11, 13])
      for (let i = 0; i < 3; i++) {
        const close = landingCloseTrack(i, roadScreens);
        expect(landingJourney(close.from, roadScreens).look).toBeCloseTo(1);
        expect(landingJourney(close.to, roadScreens).look).toBeCloseTo(0);
        const halfway = landingJourney(
          (close.from + close.to) / 2,
          roadScreens,
        );
        expect(halfway.look).toBeCloseTo(0.5);
        expect(halfway.chapter).toBe(i);
      }
  });
  it("reaches the exploration buttons only after the three first-steps lessons", () => {
    const screens = 13,
      total = screens + SKY_TOTAL_SCREENS;
    const hold = landingSegments(screens).find(
      (s) => s.chapter === 2 && s.kind === "profile",
    )!;
    for (let i = 0; i < 4; i++) {
      const at =
        (hold.start + ((i + 0.5) / 4) * (hold.end - hold.start)) / total;
      expect(landingTutorialStep(at, screens)).toBe(i);
    }
  });
});

describe("automatic sky waypoints", () => {
  it("catches the first waypoint during a large scroll rather than skipping introductions", () => {
    for (const screens of [11, 13]) {
      const entry = landingAutoEntry(0, 1, screens)!;
      expect(entry.chapter).toBe(0);
      const track = landingOpeningTrack(entry.chapter, screens);
      expect(entry.position).toBe(track.from);
      expect(landingJourney(track.from, screens).look).toBe(0);
      expect(landingJourney(track.to, screens).look).toBe(1);
      expect(SKY_CAMERA_SECONDS).toBeCloseTo(2.8);
    }
  });
  it("can reopen an earlier stop when walking backwards and stays idle without movement", () => {
    const screens = 13;
    expect(landingAutoEntry(0, 0, screens)).toBeNull();
    const paths = landingSegments(screens).filter(
      (segment) => segment.kind === "path",
    );
    const position = (paths[2].start + 0.1) / (screens + SKY_TOTAL_SCREENS);
    expect(landingAutoEntry(position, 0, screens)?.chapter).toBe(1);
  });
});
