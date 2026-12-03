# First-person road walk

This updates the existing landing-page animation only. The original four PNGs, image descriptions, visible wording, typography, text layout rules, navigation and Explore people destination are retained. `tests/road-walk.test.ts` checks the original image SHA-256 hashes and all 26 intro/arrival text-style rules.

## Reference and scope

The supplied 11 November recording was inspected at ten points across its 8.56-second duration, alongside the current-implementation screenshot. The useful reference cues are near scenery moving past the viewer, relatively quiet distant scenery, a winding path and an open distance. None of its character artwork, decorative elements or typography is imported. There is no walking avatar in this implementation.

## What changed

- `lib/road-walk.ts` defines a continuous world-space road centreline, its tangent, a ground-plane camera and perspective projection. All road samples, markings and artwork anchors use the same camera.
- The camera travels 78 illustration-world units with a constant lens and eye height. It follows the centreline and looks eight units along the next bend. There is no global page/stage scale, roll, head bob or independently timed asset enlargement.
- The original four assets are unchanged, front-facing billboards with fixed world sizes and fixed roadside positions. Their on-screen size is `focalLength × worldHeight / cameraRelativeDepth`; they translate past the screen edges instead of fading out at arbitrary progress markers. The common image-container aspect ratio is unchanged. World-unit sizes are compositional choices, not claims about the real scale of these historical scenes.
- The road is reprojected from a rolling 210-unit look-ahead window at every animation update. It remains available beyond the final camera position. Its verges are separate open paths, never joined into a point. The finite-width distant cap is fully outside the visible part of an SVG opacity mask; the verges disappear gradually into the existing white background.
- Gentle continuous bends and small fixed world-space edge variations retain the understated line character. Existing road fill, edge and centre-line colours/opacities remain unchanged. Individual centre-line marks are sampled in world space, so their spacing changes with perspective rather than sliding a flat dashed image.
- The same GSAP ScrollTrigger still controls the sticky landing stage and the original copy/arrival transitions. It now drives one camera-distance value. Desktop scroll range is 14 stable viewport heights, compared with 3.6 before; portrait uses 12, compared with 3.3. The route itself is extended and the four scene depths are distributed along it, not simply slowed down.
- Stage/journey resize observation remeasures projection and refreshes scroll bounds when needed. Native scrolling, reverse scrolling and the existing keyboard skip link remain supported. No wheel interception, new dependency or perpetual idle render loop is added.
- Portrait uses a narrower world-space composition and a fitted lens/horizon to keep the road and roadside scenes readable. It does not stretch the artwork. Reduced-motion users get the same static perspective scene with the original Explore people action immediately available and no long pinned journey.

## Verification

Run `npm run typecheck`, `npm test -- --maxWorkers=1 --no-file-parallelism`, and `npm run build`.

The road tests cover camera travel/lens invariants, centreline tangents, heading continuity, inverse-depth projection, finite-width masked horizon geometry across desktop and phone viewports, initial visibility, proportional artwork scaling, offscreen departure, world-space road markings, deterministic reverse travel, and artwork/text preservation. Browser QA checks initial, mid-journey and arrival states, reverse scrolling, skip navigation and portrait framing.

To tune distance or spacing later, adjust `ROAD_TRAVEL_DISTANCE` and `roadMoments` together. Do not animate the complete road SVG with `scale()` or reintroduce separate `xPercent`/scale timelines for individual moments. The page's visible copy and original assets should not be edited as part of camera tuning.
