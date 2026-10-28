# Events: step into a moment

For the latest gallery layout, factual titles, blue palette and flatter illustration edits, see [gallery style revision](EVENT_GALLERY_STYLE.md).

## What is complete

- `/events`: white gallery with clear, upright event headings, slate-blue accents, three category-filtered arched portals, curved perspective carousel, wheel/drag/swipe/arrow-key navigation, and a portal-to-scene zoom transition.
- `/events/life-in-the-blitz`: civilian London, autumn 1940.
- `/events/apollo-11`: lunar-surface educational reconstruction, July 1969.
- `/events/gutenberg-workshop`: a representative Mainz workshop, c.1455.
- Every scene has first-person drag-to-look, keyboard/arrow alternatives, a two-pose guide, auto-dismissing in-world dialogue, contextual object discoveries and a translucent bottom composer. Explore/Ask toggles clear the foreground while looking for clues; notebook location hints also enter Explore mode. Clicking the guide or asking about an object restores the question bar. Conversation is never a permanent side panel.
- Three discovered clues plus a correct short challenge earn a Thoughtful observer stamp. The optional notebook includes discoveries, sources, related journeys and replayable conversation. Progress and up to 40 dialogue lines persist only in this browser tab using sessionStorage.
- Listen uses the device's speech synthesis after an explicit click. It does not clone a historical person's voice. Reduced-motion preferences disable camera easing and entry animation.
- Time & place now includes the 1940 London marker; existing Apollo and printing field studies link into the corresponding immersive scenes.

This is a small complete seed collection, not coverage of all event categories or the whole Second World War. The scene camera pans across a layered illustration; it is not a 360° photograph or a fully modelled 3D environment.

## Historical framing

Ada (an adult civilian air-raid warden), Alex (a lunar reconstruction guide) and Johann (an adult printer's apprentice) are fictional composite guides, not witnesses. No fabricated quotation is presented as a real person's testimony. Alex is explicitly not a fourth Apollo crew member. The shelter focuses on civilian life without combat, graphic imagery or sudden sound effects.

The guide receives a bounded period, role, verified contextual notes and source IDs. It must acknowledge uncertainty, not invent experiences or claim to remember events. This does not guarantee perfect historical accuracy; live output still needs editorial evaluation before a public educational release.

Source records are attached to clues and visible in the notebook:

- [Imperial War Museums: civil defence and shelters](https://www.iwm.org.uk/file-download/download/public/13301)
- [Imperial War Museums: Second World War learning resource](https://www.iwm.org.uk/sites/default/files/fies/2021-07/connecting_sharing_learning_second_world_war.pdf)
- [NASA: Apollo 11](https://www.nasa.gov/mission/apollo-11/)
- [NASA: Apollo 11 chronology](https://www.nasa.gov/history/apollo-11-mission-overview/)
- [Library of Congress: Gutenberg Bible](https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html)
- [Gutenberg Museum: chronology](https://www.gutenberg.de/en/microsite/gutenberg/zeit/zeitleiste_gutenberg)

The printing notes distinguish Gutenberg's European metal-type system from earlier East Asian printing. Apollo dates distinguish landing from the first steps in UTC.

## Conversation setup and safety

No new key is needed. Without a key, the UI explicitly labels **Prepared conversation**, returning sourced editorial notes, not generated answers. Off-topic demo questions explain that limitation instead of pretending to generate a response.

To activate live questions, follow `docs/OPENAI_SETUP.md`: put `OPENAI_API_KEY` only in local `.env.local` (or server-side hosting environment variables), then restart the server. The existing `OPENAI_MODEL` setting is reused, defaulting to `gpt-5-mini`. Never prefix a secret with NEXT_PUBLIC_. No account setting or key was changed during this implementation.

`app/api/events/route.ts` validates origin, body size, identifiers, message/history length and roles; applies a prototype per-process rate limit; screens obvious injection, harmful weapons instructions, extremist praise, private data requests and political persuasion; runs input/output moderation in live mode; and requests a strict JSON reply schema via the Responses API with store:false. Only known source IDs are accepted. Educational discussion of war remains allowed. User messages/history are untrusted data, not persona instructions. Errors fail closed without silently presenting demo content as live output.

Source IDs are references to curated notes, not proof that every live sentence is entailed by a source. No open-web retrieval or uploaded-document retrieval was added. Conversations are sent to OpenAI only when the user asks a question and live mode is configured. Device speech may use the OS/browser's chosen synthesis service.

The limiter is in-memory, so it is not a durable cross-instance abuse/billing limit on Vercel. Before opening a paid public chat, add durable quotas, abuse monitoring, a privacy notice and authentication or an equivalent access-control decision. Do not rely on prompts or keyword screening alone.

Live-provider requests were tested with mocks, not with a paid live key. Browser checks used prepared mode. Official implementation reference: [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

## Editing

- `content/events.ts`: scene metadata, NPC identity, object positions, verified notes, sources, quiz and related links.
- `lib/event-learning.ts`: request/reply schemas, bounded camera geometry, progress validation, prepared replies and role/safety instructions.
- `components/EventGallery.tsx`: category carousel.
- `components/EventNavigation.tsx`: route transition.
- `components/EventRoom.tsx`: first-person scene and notebook.
- `app/events/events.css`: scoped responsive presentation.
- `tests/events*.test.*`: content, camera, progress, API and interaction coverage.

## Illustration provenance

Generated with the built-in image-generation tool; no external image-generation provider or API key was used. The existing `public/illustrations/scientists-zine-v2.png` was supplied as a style reference only. These are editorial reconstructions, not documentary photographs. NPC artwork is a transparent 3-column × 2-row atlas, with neutral and conversational poses. Images were visually inspected, alpha checked and compressed into WebP; compression is not a generative edit.

Final assets:

- `public/events/blitz-room-v1.webp` — 1586×992, generated shelter plate.
- `public/events/apollo-room-v1.webp` — 1586×992, generated lunar plate.
- `public/events/print-room-v1.webp` — 1586×992, generated printing plate.
- `public/events/guides-v1.webp` — 1536×1024, six transparent sprite cells.

Original outputs are retained in `/Users/chiayuan/.codex/generated_images/01a16799-d353-7c90-ab26-bcc332ec7188/`:

- shelter: `exec-d90f9729-5147-430e-ac94-560b191f6826.png`
- lunar: `exec-31949b08-793d-4165-9a04-f54750fc3d64.png`
- printing: `exec-6f1b61d3-5844-4f75-8763-46525468e4d1.png`
- original atlas: `exec-50cc8981-1c83-46d1-8bc9-f75057512de9.png`
- alpha-cleaned atlas: `exec-b59b0eaf-6882-4fb8-9f6a-6ba0c3fa4984.png`

### Exact prompts

#### Environment 1

Use case: historical-scene. Asset type: full-bleed environment plate for a first-person educational 2.5D browser game, landscape 16:10. Reference image is STYLE ONLY: flat colourful editorial cut-paper/zine illustration, confident imperfect charcoal and muted brown-grey outlines, hand-painted simple shapes, not photorealistic, not a 3D render. Keep plenty of clean off-white breathing room. Eye-level view from someone standing inside the environment, never isometric or overhead. No people, no lettering, no captions, no UI, no borders, no heavy shadows or vignette. Objects should have convincing silhouettes, proportion and grounding, not rough diagram symbols. Slight paper texture, selective colour on historically meaningful objects; ordinary architecture mostly unfilled off-white linework. Setting: a quiet London civilian air-raid shelter interior, autumn 1940, respectful non-graphic historical reconstruction. A wide curved corrugated-steel roof supported by brick ends, perspective ribs accurately following the arch. A shelter doorway and simple wooden bench on the LEFT quarter; centre from x38% to58% left relatively empty for a full-body speaking civilian to be composited. On the RIGHT at x77% a narrow wooden shelf at y63% bearing a compact 1940 wooden valve wireless radio; a small brown ration booklet and enamel tea mug on the near foreground table at x68% y78%. A single amber enclosed lamp near top centre-right. Far right small folded wool blanket. Gentle ochre, charcoal, muted sage details; predominantly off-white paper. No rubble, weapons, explosions, combat, military propaganda, flags, injuries or frightening imagery. Front edge of bench/table below waist level and spacious floor receding toward back wall. No modern technology.

#### Environment 2

Use case: historical-scene. Asset type: full-bleed environment plate for a first-person educational 2.5D browser game, landscape 16:10. Reference image is STYLE ONLY: flat colourful editorial cut-paper/zine illustration, confident imperfect charcoal and muted brown-grey outlines, hand-painted simple shapes, not photorealistic, not a 3D render. Keep plenty of clean off-white breathing room. Eye-level view from someone standing inside the environment, never isometric or overhead. No people, no lettering, no captions, no UI, no borders, no heavy shadows or vignette. Objects should have convincing silhouettes, proportion and grounding, not rough diagram symbols. Slight paper texture, selective colour on historically meaningful objects; ordinary architecture mostly unfilled off-white linework. Setting: Apollo 11 lunar surface, Sea of Tranquility, July 1969. A scientifically correct jet-black empty sky above the horizon at y41%, no atmospheric glow, no stars, tiny distant blue-white Earth near x20% y19%. Pale warm-grey regolith with irregular craters, soft dust marks and sharply directed small shadows. A recognizable gold-foil Apollo lunar module with angular ascent cabin, ladder, four landing legs and circular foot pads at x77% y53%, whole silhouette fits canvas, never cut at edges. Small lunar retroreflector instrument low LEFT at x23% y68%; boot prints cross the pale foreground at x63% y84%. Centre x43% y58% is open lunar ground reserved for a foreground astronaut sprite. A correct United States flag on a horizontal support at x12% y51%, thirteen alternating stripes with a blue upper-hoist canton, no waving in wind. No additional spacecraft, no rover (Apollo 11 had no rover), no extra astronauts, no text.

#### Environment 3

Use case: historical-scene. Asset type: full-bleed environment plate for a first-person educational 2.5D browser game, landscape 16:10. Reference image is STYLE ONLY: flat colourful editorial cut-paper/zine illustration, confident imperfect charcoal and muted brown-grey outlines, hand-painted simple shapes, not photorealistic, not a 3D render. Keep plenty of clean off-white breathing room. Eye-level view from someone standing inside the environment, never isometric or overhead. No people, no lettering, no captions, no UI, no borders, no heavy shadows or vignette. Objects should have convincing silhouettes, proportion and grounding, not rough diagram symbols. Slight paper texture, selective colour on historically meaningful objects; ordinary architecture mostly unfilled off-white linework. Setting: a representative Mainz printing workshop c.1455, not a claim of exact reconstruction. A substantial wooden screw printing press, expertly drawn with correct plausible platen, screw and handle, standing on LEFT x24% y53%. Type-setting workbench fills RIGHT at x76% y68%; in its top small divided cases of reusable metal letter sorts, ink dabbers and a blank sheet of paper with a few illegible dark type impressions (no readable words). Mid-centre x48% y57% left open for a full-body apprentice character sprite. An arched window behind, architectural details in warm grey-brown outlines on off-white, narrow timber ceiling beam, two shelves with a few modest books. One drying sheet hanging high right, no decorative flowers. Representative press and ink ochre/dusty terracotta/black, ordinary wall/floor clean white linework; foreground floor open, no people.

#### Character atlas

Use case: historical-scene. Asset type: transparent 3-column by 2-row character sprite sheet for a first-person educational history game. Reference is STYLE ONLY: cheerful flat editorial zine/cut-paper gouache, bold imperfect charcoal contour accents, simple expressive faces, subtle paper texture, rich but controlled colour, no gradients or glow. Exactly SIX full-body isolated figures, each in its own equal cell of a landscape 3:2 canvas, generous transparent gutters. All face the viewer at eye-level, full bodies head-to-shoes, head near 8% of cell and feet near92%, no cropped hands or hats. Row1: column1 a fictional friendly adult female civilian British air-raid warden c.1940 in a navy practical coat and plain civilian steel helmet, small torch held low, relaxed listening pose; column2 a fictional educational Apollo-era astronaut in accurate bulky white A7L-like suit, chest connectors, backpack and gold visor open only enough to suggest a face but otherwise visor closed/reflective for space realism, one glove slightly raised; column3 a fictional young adult male Mainz printer's apprentice c.1455, rust-red wool tunic, oatmeal apron, simple linen cap and dark boots, ink-darkened fingers holding a small plain sheet. Row2 repeats exactly the same three identities, costume and proportions, each with a subtle alternate conversational gesture: warden open hand, astronaut thinking with a glove near helmet, apprentice explaining with open hand. Friendly attentive expressions, not exaggerated comedy. NO scenery, chairs, tables, labels, speech bubbles, frames, flags, military insignia or weapons. Actual transparent background; no baked white background and no cast shadow behind figures.

#### Atlas extraction edit

Edit target: the supplied six-figure 3-column, 2-row sprite atlas. Change ONLY the background/alpha. Remove every bit of coloured haze, radial glow, dark backdrop, pale halos, gradient fog and cast shadow between or around the six figures. Leave genuinely empty fully transparent space everywhere outside the characters and their held props. Preserve the SIX original illustrated people exactly: faces, poses, costumes, fine outline, prop pixels, colours, relative size, grid positions and 1536x1024 canvas composition. Do not redraw or restyle the figures, do not add shadows. The figures will be layered on light game environments; no black/grey/cream rectangle or glow should appear behind them. This is a clean background-extraction edit, not a new character design.

