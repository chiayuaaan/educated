import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  ROAD_LOOK_DISTANCE,
  ROAD_SPRITE_HEIGHT,
  ROAD_SPRITE_WIDTH,
  ROAD_TRAVEL_DISTANCE,
  projectRoadPoint,
  roadCamera,
  roadCentre,
  roadFrame,
  roadGeometry,
  roadMomentPose,
  roadMoments,
  roadTangent,
  roadWorldPoint,
} from "@/lib/road-walk";

const desktop = { width: 1280, height: 720 };
const viewports = [
  desktop,
  { width: 1969, height: 1040 },
  { width: 390, height: 844 },
  { width: 320, height: 740 },
];
describe("first-person history road", () => {
  it("moves a camera through a longer world without changing its lens or zoom", () => {
    const start = roadCamera(0, desktop),
      end = roadCamera(1, desktop);
    expect(ROAD_TRAVEL_DISTANCE).toBeGreaterThan(60);
    expect(end.distance - start.distance).toBe(ROAD_TRAVEL_DISTANCE);
    expect(end.focal).toBe(start.focal);
    expect(end.eyeHeight).toBe(start.eyeHeight);
    expect(end.halfWidth).toBe(start.halfWidth);
    expect(roadCamera(-1, desktop).distance).toBe(0);
    expect(roadCamera(2, desktop).distance).toBe(ROAD_TRAVEL_DISTANCE);
    expect(end.x).toBe(roadCentre(ROAD_TRAVEL_DISTANCE));
    expect(ROAD_LOOK_DISTANCE).toBeGreaterThan(ROAD_TRAVEL_DISTANCE * 2);
  });
  it("has smooth bends and a continuous look-ahead heading, including beyond the journey", () => {
    let previous = roadCamera(0, desktop);
    const headings: number[] = [];
    for (let i = 1; i <= 1000; i++) {
      const camera = roadCamera(i / 1000, desktop);
      expect(Math.abs(camera.yaw - previous.yaw)).toBeLessThan(0.004);
      expect(Math.abs(camera.x - previous.x)).toBeLessThan(0.04);
      expect(Math.abs(camera.yaw)).toBeLessThan(0.5);
      headings.push(camera.yaw);
      previous = camera;
    }
    expect(Math.max(...headings) - Math.min(...headings)).toBeGreaterThan(0.5);
    for (const z of [0, 5, 30, 78, 180, 300]) {
      const numerical = (roadCentre(z + 0.001) - roadCentre(z - 0.001)) / 0.002;
      expect(roadTangent(z)).toBeCloseTo(numerical, 7);
      expect(Number.isFinite(roadCentre(z))).toBe(true);
    }
  });
  it("projects near and far objects with the same pinhole perspective", () => {
    const camera = roadCamera(0.3, desktop);
    const at = (x: number, z: number) => ({
      x: camera.x + x * Math.cos(camera.yaw) + z * Math.sin(camera.yaw),
      z: camera.distance - x * Math.sin(camera.yaw) + z * Math.cos(camera.yaw),
    });
    const near = projectRoadPoint(camera, at(2, 10));
    const far = projectRoadPoint(camera, at(2, 20));
    expect(near.depth).toBeCloseTo(10);
    expect(far.depth).toBeCloseTo(20);
    expect(
      (near.x - camera.principalX) / (far.x - camera.principalX),
    ).toBeCloseTo(2);
    expect((near.y - camera.horizon) / (far.y - camera.horizon)).toBeCloseTo(2);
    expect(projectRoadPoint(camera, at(2, 10), 2).y).toBeLessThan(near.y);
  });
  it("has two open road verges and a fully invisible, non-pointed far cap at every step", () => {
    for (const viewport of viewports)
      for (let i = 0; i <= 100; i++) {
        const frame = roadFrame(i / 100, viewport),
          road = frame.road;
        expect(road.edges.match(/M/g)).toHaveLength(2);
        expect(road.edges).not.toContain("Z");
        expect(road.farWidth).toBeGreaterThan(1);
        expect(road.farY).toBeLessThan(road.fadeStart);
        expect(road.fadeStart).toBeLessThan(road.fadeEnd);
        expect(road.fadeEnd).toBeLessThan(viewport.height);
        expect(road.surface).not.toMatch(/NaN|Infinity/);
        expect(road.centre).not.toMatch(/NaN|Infinity/);
        expect(road.surface.endsWith("Z")).toBe(true);
      }
  });
  it("keeps every original vignette present from the start and preserves its aspect ratio", () => {
    for (const viewport of viewports) {
      const frame = roadFrame(0, viewport);
      expect(frame.moments.map((p) => p.id)).toEqual([
        "newton",
        "curie",
        "moon",
        "iwo",
      ]);
      expect(frame.moments.every((p) => p.visible)).toBe(true);
      for (const pose of frame.moments) {
        expect(pose.width / pose.height).toBeCloseTo(1.08);
        expect(pose.width / ROAD_SPRITE_WIDTH).toBeCloseTo(
          pose.height / ROAD_SPRITE_HEIGHT,
        );
      }
    }
  });
  it("scales each vignette by its own changing distance, not a shared enlargement tween", () => {
    const start = roadFrame(0, desktop),
      next = roadFrame(0.02, desktop);
    const ratios = start.moments.map((p, i) => {
      expect(next.moments[i].height / p.height).toBeCloseTo(
        p.depth / next.moments[i].depth,
        8,
      );
      return next.moments[i].height / p.height;
    });
    expect(ratios[0]).toBeGreaterThan(ratios[1]);
    expect(ratios[1]).toBeGreaterThan(ratios[2]);
    // The two distant scenes sit on different sides of a bend: heading changes
    // can swap their tiny apparent rates. Both remain slower than nearby Curie.
    expect(ratios[1]).toBeGreaterThan(ratios[3]);
  });
  it("lets the existing artwork approach and leave the frame without fading it away", () => {
    for (const moment of roadMoments) {
      let maximumHeight = 0;
      for (let i = 0; i <= 1000; i++) {
        const pose = roadMomentPose(roadCamera(i / 1000, desktop), moment);
        if (pose.visible) maximumHeight = Math.max(maximumHeight, pose.height);
        expect(Number.isFinite(pose.x + pose.y + pose.scale)).toBe(true);
        if (!pose.visible && pose.depth > 0.65)
          expect(
            pose.x + pose.width <= -16 ||
              pose.x >= desktop.width + 16 ||
              pose.y + pose.height <= 0 ||
              pose.y >= desktop.height + 32,
          ).toBe(true);
      }
      expect(maximumHeight).toBeGreaterThan(200);
      expect(roadMomentPose(roadCamera(1, desktop), moment).visible).toBe(
        false,
      );
    }
    expect(roadMoments[3].distance).toBeGreaterThan(ROAD_TRAVEL_DISTANCE * 0.8);
  });
  it("moves world-space road markings with perspective rather than sliding a dashed flat image", () => {
    const before = roadGeometry(roadCamera(0.2, desktop));
    const after = roadGeometry(roadCamera(0.205, desktop));
    expect(before.centre.match(/M/g)!.length).toBeGreaterThan(50);
    expect(after.centre).not.toEqual(before.centre);
    expect(after.surface).not.toEqual(before.surface);
    const camera = roadCamera(0.5, desktop);
    const point = roadWorldPoint(camera.distance, 0);
    expect(point.x).toBeCloseTo(camera.x);
    expect(point.z).toBeCloseTo(camera.distance);
  });
  it("is deterministic when scrolling backwards and changes framing without changing travel distance", () => {
    const a = roadFrame(0.43, desktop);
    roadFrame(0.9, desktop);
    expect(roadFrame(0.43, desktop)).toEqual(a);
    const portrait = roadFrame(0.43, viewports[2]);
    expect(portrait.camera.distance).toBe(a.camera.distance);
    expect(portrait.camera.halfWidth).toBeLessThan(a.camera.halfWidth);
    expect(portrait.road.surface).not.toMatch(/NaN|Infinity/);
  });
  it("leaves the original illustration files byte-for-byte unchanged", () => {
    const hashes = {
      "newton-flat-v2.png":
        "211f75fe8180fbd1a20b3095ee3eeeb86eedd94a27c2dd1faf515426a9c50525",
      "curie-flat-v2.png":
        "18fe57e688f93c3c8fad0a9cc63de1974baa0c6c8412a0ad53d36105a7bccf66",
      "moon-flat-v2.png":
        "98e0b16916f065ad907ae8252455dcba511719d598ace6a9600bf08dca3eae86",
      "iwo-flat-v2.png":
        "0fb1d48edf951a01370f9ec64a5745afe804fc90246ab4277e08de3f93ccbee4",
    };
    for (const [name, hash] of Object.entries(hashes))
      expect(
        createHash("sha256")
          .update(readFileSync(`public/illustrations/${name}`))
          .digest("hex"),
      ).toBe(hash);
  });
  it("preserves the road title typography while moving exploration into the tutorial", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const rules = [
      ...css.matchAll(/[^{}]*\.(?:intro-copy|intro-arrival)[^{]*\{[^}]*\}/g),
    ].map((m) => m[0].replace(/\s+/g, " ").trim());
    expect(rules).toHaveLength(26);
    expect(
      createHash("sha256").update(JSON.stringify(rules)).digest("hex"),
    ).toBe("f18e6434eeeafd0f817445b8e3d8e7fb97ec6ee1f7c5bfccd4d2706e44ce69af");
    const source = readFileSync("components/Experience.tsx", "utf8");
    for (const text of [
      "Skip to explore",
      "People · moments · ideas",
      "Walk through history.",
      "Scroll to enter",
    ])
      expect(source).toContain(text);
    expect(source).not.toContain('className="intro-arrival"');
    expect(source).not.toContain(
      "The road opens into rooms of remarkable lives.",
    );
    expect(readFileSync("components/LandingSky.tsx", "utf8")).toContain(
      "Explore people",
    );
    expect(source).not.toContain("--road-offset");
    expect(source).not.toMatch(/\.to\(\s*["']\.intro-moment/);
  });
});
