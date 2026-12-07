import {
  roadCamera,
  roadGeometry,
  roadMomentPose,
  roadMoments,
  type RoadViewport,
} from "./road-walk";

export function portfolioSmooth(from: number, to: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** The reference portfolio's approach and overhead look, in the existing road's units.
 * Project the original road and upright illustrations through the same camera;
 * no CSS rotation, screenshot, page-scale or replacement scenery is involved.
 */
export function landingRoadFrame(
  progress: number,
  look: number,
  viewport: RoadViewport,
) {
  const camera = roadCamera(progress, viewport);
  const approach = portfolioSmooth(0, 0.7, look);
  const overhead = portfolioSmooth(0.4, 1, look);
  camera.distance += approach * 6.4;
  camera.eyeHeight *= 1 - approach * 0.5;
  camera.focal *= 1 + approach * 0.18;
  camera.horizon += viewport.height * Math.tan(overhead * 1.48) * 1.25;
  return {
    camera,
    road: roadGeometry(camera),
    moments: roadMoments.map((moment) => roadMomentPose(camera, moment)),
  };
}
