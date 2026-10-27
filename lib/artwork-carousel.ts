export function wrapArtworkIndex(value: number, count: number) {
  return count > 0 ? ((value % count) + count) % count : 0;
}

export function artworkDistance(
  index: number,
  position: number,
  count: number,
) {
  if (count < 4) return index - position;
  return wrapArtworkIndex(index - position + count / 2, count) - count / 2;
}

export function nearestArtworkPosition(
  index: number,
  position: number,
  count: number,
) {
  return position + artworkDistance(index, position, count);
}

// Positions lie on a cylinder, rather than a row with arbitrary item scaling.
export function artworkCylinderPose(
  distance: number,
  viewportWidth: number,
  count: number,
) {
  const degrees = distance * (count === 4 ? 48 : 38);
  const radians = (degrees * Math.PI) / 180;
  const radius =
    viewportWidth < 700
      ? viewportWidth * 1.07
      : Math.min(960, Math.max(500, viewportWidth * 0.55));
  return {
    x: Math.sin(radians) * radius,
    y: (1 - Math.cos(radians)) * 26,
    z: (Math.cos(radians) - 1) * radius,
    rotation: degrees,
    opacity: Math.max(0, Math.min(1, (96 - Math.abs(degrees)) / 18)),
  };
}
