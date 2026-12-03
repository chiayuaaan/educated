import { describe, expect, it } from "vitest";
import {
  artworkCylinderPose,
  artworkDistance,
  artworkSideScale,
  nearestArtworkPosition,
  wrapArtworkIndex,
} from "@/lib/artwork-carousel";

describe("cylindrical artwork navigation", () => {
  it("keeps the focused artwork frontal at the front of the cylinder", () => {
    expect(artworkCylinderPose(0, 1440, 8)).toEqual({
      x: 0,
      y: 0,
      z: 0,
      rotation: 0,
      opacity: 1,
    });
  });
  it("places neighbours on a circular arc, with real depth and mirrored angles", () => {
    const left = artworkCylinderPose(-1, 1440, 8);
    const right = artworkCylinderPose(1, 1440, 8);
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.z).toBeCloseTo(right.z);
    expect(right.z).toBeLessThan(0);
    expect(left.rotation).toBe(-right.rotation);
    const radius = 1440 * 0.55;
    expect(right.x ** 2 + (right.z + radius) ** 2).toBeCloseTo(radius ** 2);
  });
  it("loops the full collection and chooses the shortest route", () => {
    expect(wrapArtworkIndex(-1, 8)).toBe(7);
    expect(wrapArtworkIndex(8, 8)).toBe(0);
    expect(artworkDistance(7, 0, 8)).toBe(-1);
    expect(nearestArtworkPosition(0, 7, 8)).toBe(8);
  });
  it("keeps side paintings behind the focused work on narrow screens", () => {
    const pose = artworkCylinderPose(1, 390, 8);
    const halfCardWidth = (390 * 0.68) / 2;
    expect(
      pose.z + halfCardWidth * Math.sin((pose.rotation * Math.PI) / 180),
    ).toBeLessThan(0);
  });
  it("hides the back of the cylinder before items wrap and bounds small collections", () => {
    expect(artworkCylinderPose(3, 1440, 8).opacity).toBe(0);
    expect(artworkDistance(0, 1, 2)).toBe(-1);
    expect(nearestArtworkPosition(1, 0, 2)).toBe(1);
  });
});

describe("supportive side artwork size", () => {
  it("never resizes the central artwork", () => {
    expect(artworkSideScale(0)).toBe(1);
    for (const count of [2, 4, 8, 9])
      for (let index = 0; index < count; index++)
        expect(artworkSideScale(artworkDistance(index, index, count))).toBe(1);
  });
  it("reduces both neighbours by 22 percent", () => {
    expect(artworkSideScale(-1)).toBe(0.78);
    expect(artworkSideScale(1)).toBe(0.78);
    for (let step = -300; step <= 300; step++) {
      const distance = step / 100;
      expect(artworkSideScale(distance)).toBeGreaterThanOrEqual(0.78);
      expect(artworkSideScale(distance)).toBeLessThanOrEqual(1);
      expect(artworkSideScale(distance)).toBe(artworkSideScale(-distance));
    }
  });
  it("grows smoothly toward the centre without an active-index size jump", () => {
    let previous = artworkSideScale(-1);
    for (let step = -99; step <= 0; step++) {
      const scale = artworkSideScale(step / 100);
      expect(scale).toBeGreaterThan(previous);
      previous = scale;
    }
    for (const distance of [-1, -0.5, 0, 0.5, 1])
      expect(
        Math.abs(
          artworkSideScale(distance + 0.00001) -
            artworkSideScale(distance - 0.00001),
        ),
      ).toBeLessThan(0.00001);
  });
});

describe("small neighbour-only arch refinement", () => {
  it.each([390, 768, 1280, 1440, 1920])(
    "keeps every incoming artwork at the original focal pose at width %i",
    (width) => {
      for (const count of [1, 2, 4, 8, 9]) {
        for (let index = 0; index < count; index++) {
          const distance = artworkDistance(index, index, count);
          expect(artworkCylinderPose(distance, width, count)).toEqual({
            x: 0,
            y: 0,
            z: 0,
            rotation: 0,
            opacity: 1,
          });
        }
      }
    },
  );

  it("preserves original horizontal spacing, depth, angle and opacity throughout scrolling", () => {
    for (const width of [390, 1280, 1920]) {
      const radius =
        width < 700 ? width * 1.07 : Math.min(960, Math.max(500, width * 0.55));
      for (const count of [2, 4, 8, 9]) {
        for (let step = -250; step <= 250; step++) {
          const distance = step / 100;
          const degrees = distance * (count === 4 ? 48 : 38);
          const radians = (degrees * Math.PI) / 180;
          const pose = artworkCylinderPose(distance, width, count);
          expect(pose.x).toBe(Math.sin(radians) * radius);
          expect(pose.z).toBe((Math.cos(radians) - 1) * radius);
          expect(pose.rotation).toBe(degrees);
          expect(pose.opacity).toBe(
            Math.max(0, Math.min(1, (96 - Math.abs(degrees)) / 18)),
          );
          const offset = pose.y - (1 - Math.cos(radians)) * 26;
          expect(offset).toBeGreaterThanOrEqual(0);
          expect(offset).toBeLessThanOrEqual(12.00000001);
        }
      }
    }
  });

  it("drops both neighbours by only 12px without moving the centre", () => {
    const originalNeighbourY = (1 - Math.cos((38 * Math.PI) / 180)) * 26;
    const left = artworkCylinderPose(-1, 1280, 8);
    const right = artworkCylinderPose(1, 1280, 8);
    expect(left.y).toBe(right.y);
    expect(right.y).toBeCloseTo(originalNeighbourY + 12);
    expect(right.y).toBeLessThan(18);
    expect(artworkCylinderPose(0, 1280, 8).y).toBe(0);
  });

  it("changes continuously through the focal point and neighbouring stops", () => {
    for (const distance of [-1, 0, 1]) {
      const before = artworkCylinderPose(distance - 0.00001, 1280, 8);
      const after = artworkCylinderPose(distance + 0.00001, 1280, 8);
      expect(Math.abs(before.y - after.y)).toBeLessThan(0.001);
    }
  });
});
