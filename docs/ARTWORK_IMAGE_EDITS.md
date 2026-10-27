# Artwork presentation assets — 27 October 2026

Methods: built-in image editing for the dancer and decorative frame; a user-approved local, non-generative foreground-mask extraction for The Thinker. No image-generation CLI/API fallback was used. Original museum photos remain unchanged in `public/artworks/`; display derivatives are separate files. WebP conversion preserves the alpha channel.

## Saved assets

- `public/artworks/little-dancer-cutout-v2.webp` — transparent-background display derivative, 1072 × 1467.
- `public/artworks/the-thinker-cutout-v2.webp` — local foreground-mask extraction, 874 × 1327, lossless WebP. Its visible colour pixels come from the original museum photograph, not a generated reconstruction.
- `public/artworks/gilded-frame-v2.webp` — ornate frame derived from the user-supplied reference, 1024 × 1536. Used as a border image with the centre omitted, not stretched over the painting.

The image tool did not complete The Thinker extraction. The user then explicitly approved local extraction. The completed asset uses GrabCut foreground separation, interior-mask cleanup, retained negative spaces between limbs, and a lightly feathered edge. This temporary processing tool is not shipped to browsers and did not add any website dependencies.

## Final prompts

### Dancer — background-extraction

> Use case: background-extraction. Edit target: the supplied original museum photograph of Degas’s Little Dancer. Remove ONLY the grey studio background and floor to true transparent alpha. Keep the actual bronze dancer, fabric tutu and rectangular wooden base exactly as photographed, with the same lifted chin, hands behind body, feet, facial features, proportions, colours, clothing texture, patina and camera view. Preserve fine semi-transparent tulle edges and the negative space between legs. Clean natural edges, no grey halo. Do not redraw or restyle, do not alter the work or generate another view. No new floor, shadow, text or props. Complete figure and full existing rectangular base, centred, with roughly 5% transparent padding. This cutout is for a website showing the real original artwork.

### Frame — background-extraction

> Edit the supplied photograph of an antique gold picture frame. Background extraction only. Make the outside white background AND the empty white opening transparent alpha. Preserve this exact complete gold frame, its ornate moulding, beaded rails, all four corners, straight rectangular edges, original proportions, photographic texture and front-facing view. No new frame design, no painting, no text, no glass, no shadow or background. Tight bounding box with frame at outer edges and clear transparent opening, suitable for a nine-slice website border.

### The Thinker — final image-tool attempt (not used for the saved derivative)

> Background extraction for a museum collection website. This is an existing photograph of the famous historic bronze artwork The Thinker by Auguste Rodin, a non-sexual classical fine-art sculpture. Keep the entire original museum object, integrated rough stone-like base, exact silhouette, pose, proportions, bronze surface, patina and lighting unchanged. Remove only the grey photographic backdrop and studio floor to genuine transparent alpha, including the empty gaps within the sculpture’s outline. No redraw, no restyling, no added objects, floor or shadow. Keep the full existing artwork with 5% transparent margin.
