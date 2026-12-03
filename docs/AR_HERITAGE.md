# AR heritage explorer

Open `/heritage`, or **AR heritage explorer** in the hamburger menu. This is a real 3D model with phone AR, not an illustration placed over a camera feed. Existing pages and the main navbar are unchanged.

## Try it on iPhone

1. Deploy this project to the existing Vercel site as usual. No new environment variable or OpenAI API key is needed.
2. Open `https://YOUR-SITE/heritage` in Safari on an AR-compatible iPhone or iPad. On desktop, use **Open on iPhone** and scan the QR with the phone camera.
3. Wait for the model to load, then tap **View in your space**. This opens Apple Quick Look. Choose **AR**, then move the phone slowly over a well-lit surface to place the model. It starts as a tabletop reproduction about 39 cm wide and can be resized in the native viewer.
4. Close Quick Look to return to the exhibit. Explore the three numbered points or use the equivalent accessible detail list. Complete the short investigation and save or download the discovery.

The public HTTPS website must be reachable on the phone. `localhost:3000` on an iPhone means the phone itself, not this Mac. In local preview the QR dialog asks for the published HTTPS website address instead of generating an unusable localhost QR. A password-protected Vercel preview may require signing in on the phone first.

## Supported paths and honest limits

- `<model-viewer>` is bundled locally and loaded only on this route. The model and Draco decoder are also served locally; no runtime CDN or QR-generation service is used.
- iPhone/iPad use Apple AR Quick Look. `<model-viewer>` creates the USDZ from the loaded GLB when the user taps AR. There is no simulated camera preview and no camera request on page load.
- Compatible Android devices can use WebXR or Scene Viewer. WebXR requires a secure context. Hardware/browser support is detected by the viewer; a button is not evidence of successful placement.
- **The custom HTML hotspots and investigation do not travel into Apple Quick Look or Google Scene Viewer.** They remain in the web-based 3D exhibit. WebXR can display the HTML in supported browsers. An iPhone experience with custom learning overlays inside the camera view would need a separate native ARKit implementation or a compatible AR SDK; that is not claimed here.
- If AR is unsupported, the rotatable 3D view is the alternative. If WebGL/model loading fails, the NASA preview and the complete accessible detail list remain available.
- Physical iPhone placement, tracking, lighting, scale and USDZ material conversion must be checked on real hardware after deployment. Desktop browser tests cannot verify those.
- Saved discoveries are local to this browser. Completion requires all three details plus the correct investigation answer. Launching AR does **not** mark the exhibit complete or award points. Camera imagery is handled by the phone/native viewer and is not uploaded by this feature.

## Model provenance

- Model: **Apollo Lunar Module**, NASA / Michael D. Carbajal.
- Official source: <https://science.nasa.gov/3d-resources/apollo-lunar-module/>
- Download: <https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/model/apollo-lunar-module/Apollo%20Lunar%20Module.glb>
- Repository and reuse statement: <https://github.com/nasa/NASA-3D-Resources> (assets described as free and without copyright); NASA media guidance: <https://www.nasa.gov/nasa-brand-center/images-and-media/>.
- Original NASA preview is used as the loading/error poster, converted to WebP. No artwork was generated or redrawn.
- This is an educational model of the lunar-module design, **not a scan of the flown Apollo 11 Eagle**. The page labels that distinction.
- `scripts/prepare-heritage-model.mjs` adds one root transform: scale 0.06, bottom aligned at zero. Original mesh/materials/textures are retained. Width is about 0.386 m in the resulting GLB. This is a tabletop display size, not a real spacecraft dimension.
- Model includes Draco geometry compression; decoder files under `public/models/draco/` are copied from Three.js. Keep the accompanying decoder license when updating them.

Historical learning sources:

- <https://www.nasa.gov/history/apollos-lunar-module-bridged-technological-leap-to-the-moon/>
- <https://science.nasa.gov/resource/apollo-landing-sites/>

AR implementation references:

- <https://modelviewer.dev/examples/augmentedreality/>
- <https://developer.apple.com/quick-look-gallery/>

## Updating the model

Download the official GLB, then from the project directory run:

```sh
node scripts/prepare-heritage-model.mjs /absolute/path/to/downloaded-model.glb
```

The hotspot positions in `content/heritage.ts` use the transformed model’s metre coordinates. If the source model changes, verify their physical positions and adjust the camera targets on both desktop and phone. Do not relabel another model as this artifact.
