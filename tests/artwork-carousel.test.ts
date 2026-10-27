import { describe, expect, it } from "vitest";
import {
  artworkCylinderPose,
  artworkDistance,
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
