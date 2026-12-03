/** A ground-plane camera shared by the road and the unchanged artwork billboards.
 * Distances are illustration-world units, not a claim about historical scale.
 * There is no scene-wide zoom: screen coordinates come from camera-relative X/Z.
 */
export const ROAD_TRAVEL_DISTANCE = 78;
export const ROAD_LOOK_DISTANCE = 210;
export const ROAD_SPRITE_WIDTH = 360;
export const ROAD_SPRITE_HEIGHT = ROAD_SPRITE_WIDTH / 1.08;
export type RoadViewport = { width: number; height: number };
export type RoadCamera = RoadViewport & {
  distance: number;
  x: number;
  yaw: number;
  focal: number;
  horizon: number;
  eyeHeight: number;
  halfWidth: number;
  principalX: number;
};
export const roadMoments = [
  { id: "newton", distance: 8, side: -1, height: 2.4 },
  { id: "curie", distance: 14, side: 1, height: 4 },
  { id: "moon", distance: 43.5, side: -1, height: 6 },
  { id: "iwo", distance: 68.5, side: 1, height: 7.5 },
] as const;
const clamp = (value: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, value));
const n = (value: number) => value.toFixed(2);

/** Smooth, bounded bends with a continuous tangent; the road has no end point. */
export function roadCentre(distance: number) {
  return (
    3.8 * (Math.sin(distance / 10 + 1) - Math.sin(1)) +
    1.3 * (Math.sin(distance / 24 + 0.8) - Math.sin(0.8))
  );
}
export function roadTangent(distance: number) {
  return (
    (3.8 / 10) * Math.cos(distance / 10 + 1) +
    (1.3 / 24) * Math.cos(distance / 24 + 0.8)
  );
}
export function roadCamera(
  progress: number,
  viewport: RoadViewport,
): RoadCamera {
  const width = Math.max(1, viewport.width),
    height = Math.max(1, viewport.height);
  const portrait = clamp((height / width - 0.85) / 0.9, 0, 1);
  const distance = clamp(progress, 0, 1) * ROAD_TRAVEL_DISTANCE;
  return {
    width,
    height,
    distance,
    x: roadCentre(distance),
    // Look a little along the next bend, without roll, head-bob or moving the UI.
    yaw: Math.atan((roadCentre(distance + 8) - roadCentre(distance)) / 8),
    focal: Math.min(height * 0.95, width * 1.05),
    horizon: height * (0.42 + 0.12 * portrait),
    eyeHeight: 2.8,
    // A narrower portrait composition, rather than cropping both road verges away.
    halfWidth: 2 - 0.95 * portrait,
    principalX: width * (0.54 - 0.04 * portrait),
  };
}
export function roadWorldPoint(distance: number, lateral: number) {
  const slope = roadTangent(distance),
    normal = Math.sqrt(1 + slope * slope);
  return {
    x: roadCentre(distance) + lateral / normal,
    z: distance - (lateral * slope) / normal,
  };
}
export function projectRoadPoint(
  camera: RoadCamera,
  world: { x: number; z: number },
  height = 0,
) {
  const dx = world.x - camera.x,
    dz = world.z - camera.distance;
  const cos = Math.cos(camera.yaw),
    sin = Math.sin(camera.yaw);
  const depth = dx * sin + dz * cos;
  const safeDepth = Math.max(0.05, depth);
  return {
    x: camera.principalX + (camera.focal * (dx * cos - dz * sin)) / safeDepth,
    y:
      camera.horizon + (camera.focal * (camera.eyeHeight - height)) / safeDepth,
    depth,
  };
}
function pathThrough(points: { x: number; y: number }[]) {
  return points.map((p, i) => `${i ? "L" : "M"}${n(p.x)} ${n(p.y)}`).join(" ");
}
export function roadGeometry(camera: RoadCamera) {
  const left: ReturnType<typeof projectRoadPoint>[] = [],
    right: typeof left = [];
  const samples = 180,
    near = 1;
  for (let i = 0; i <= samples; i++) {
    const ahead = near * Math.pow(ROAD_LOOK_DISTANCE / near, i / samples);
    const z = camera.distance + ahead;
    const half =
      camera.halfWidth *
      (1 + 0.018 * Math.sin(z * 0.86) + 0.008 * Math.sin(z * 2.1));
    left.push(projectRoadPoint(camera, roadWorldPoint(z, -half)));
    right.push(projectRoadPoint(camera, roadWorldPoint(z, half)));
  }
  // The finite-width far cap is fully masked out. Edges are separate open paths,
  // so they can NEVER join into a visible triangular/arrow-shaped tip.
  const surface = `${pathThrough(left)} ${pathThrough([...right].reverse()).replace(/^M/, "L")} Z`;
  const edges = `${pathThrough(left)} ${pathThrough(right)}`;
  const dashPaths: string[] = [];
  const spacing = 3.2,
    dashLength = 1.05;
  const first = Math.floor(camera.distance / spacing) * spacing;
  for (let z = first; z < camera.distance + ROAD_LOOK_DISTANCE; z += spacing) {
    const from = Math.max(z, camera.distance + near),
      to = z + dashLength;
    if (to <= from) continue;
    const points = Array.from({ length: 5 }, (_, i) => {
      const distance = from + ((to - from) * i) / 4;
      return projectRoadPoint(
        camera,
        roadWorldPoint(distance, 0.012 * Math.sin(distance * 2.8)),
      );
    });
    dashPaths.push(pathThrough(points));
  }
  return {
    surface,
    edges,
    centre: dashPaths.join(" "),
    fadeStart: camera.horizon + camera.height * 0.025,
    fadeEnd: camera.horizon + camera.height * 0.16,
    farWidth: right[samples].x - left[samples].x,
    farY: Math.max(left[samples].y, right[samples].y),
  };
}
export function roadMomentPose(
  camera: RoadCamera,
  moment: (typeof roadMoments)[number],
) {
  const worldWidth = moment.height * 1.08;
  const lateral = moment.side * (camera.halfWidth + 0.26 + worldWidth / 2);
  const anchor = projectRoadPoint(
    camera,
    roadWorldPoint(moment.distance, lateral),
  );
  if (anchor.depth <= 0.65)
    return {
      id: moment.id,
      x: -ROAD_SPRITE_WIDTH,
      y: 0,
      width: 0,
      height: 0,
      depth: anchor.depth,
      scale: 0,
      visible: false,
      zIndex: 1,
    };
  const height = (moment.height * camera.focal) / Math.max(0.05, anchor.depth);
  const width = height * 1.08;
  const x = anchor.x - width / 2,
    y = anchor.y - height;
  const visible =
    anchor.depth > 0.65 &&
    x + width > -16 &&
    x < camera.width + 16 &&
    y + height > 0 &&
    y < camera.height + 32;
  return {
    id: moment.id,
    x,
    y,
    width,
    height,
    depth: anchor.depth,
    scale: height / ROAD_SPRITE_HEIGHT,
    visible,
    zIndex: Math.max(1, 10000 - Math.round(anchor.depth * 10)),
  };
}
export function roadFrame(progress: number, viewport: RoadViewport) {
  const camera = roadCamera(progress, viewport);
  return {
    camera,
    road: roadGeometry(camera),
    moments: roadMoments.map((m) => roadMomentPose(camera, m)),
  };
}
