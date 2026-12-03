# Historical role-play

Entry: `/roleplay`, also available in the shared side menu and the WWII event’s notebook under “Follow your curiosity”. Introduction, play and debrief have separate URLs under `/roleplay/dunkirk`.

## Playable scope

The road to Dunkirk follows fictional Private Daniel Reed during 26 May–2 June 1940, with hypothetical later epilogues. It has 24 interactive scenes across five chapters, four recurring fictional NPCs, optional inspections and nine reachable endings. Alternative branches mean a single run does not visit all scenes. No combat scores, rank rewards or moral ranking are awarded.

The timeline and sources use English Heritage and the Royal Navy. The broader evacuation is documented. Individual orders, exact routes, characters, dialogue, situations and outcomes are invented. The map is explicitly schematic. This is not a personality assessment, medical model or prediction of historical survival.

## Structure

- `content/roleplay.ts`: structured scenes, choices, conditional routes, character dialogue, asset descriptions, sources and timeline. Another experience can supply another `Story` without changing the core engine.
- `lib/roleplay.ts`: deterministic conditions, stat and relationship changes, scene-entry effects, replay and validated saves. Hidden values shape opportunities and endings; they are not displayed as game meters.
- `components/useRoleplay.ts`: local progress and a fallback that survives client navigation when storage is blocked. A reload cannot preserve that fallback; download the journal to keep it.
- `RoleplayLibrary`, `RoleplayExperience`, `RoleplayDebrief`: setup, cinematic scenes and reflection/replay. Supporting panels use modal focus, Escape and focus restoration.
- Saves use `educated:roleplay:dunkirk:v1`. Stats are reconstructed from valid decisions; impossible jumps and unknown choices are rejected. Rewinding removes future decisions, conversations, discoveries and the old reflection.

NPC dialogue is authored, with relationship- and decision-dependent responses. The playable view uses a visual-novel layout: environment behind one or two foreground characters, a named speaker and one reading-sized passage at the bottom. Click the scenery, dialogue or next arrow to advance; Enter, Space and the right arrow also work outside controls. Multiple-choice decisions pause playback and appear in the center. A scene with only one continuation advances without a redundant menu. Optional questions pause the main dialogue and return to the same place after the reply. Playback position is saved alongside decisions, and old saves remain compatible.

There are no paid AI requests at runtime. Optional ambient sound is a quiet browser-generated texture, not a period recording; it defaults off. Captions, three text sizes, reduced motion and an observation-only view are available.

The debrief offers per-decision alternatives, checkpoint replay, character outcomes, reflection and a Markdown journal download. An explicit action in the journal keeps the route in Field notes without overwriting unrelated conversations.

## Visual asset production and prompt set

Thirteen scene/portrait images and four identity-matched transparent character figures were created with the **built-in image generation tool**, then copied into `public/images/roleplay/` as optimized WebP assets. No runtime image generation or external placeholders are required. Original generated PNGs remain in the tool’s output directory. Captions identify them as AI-generated reconstructions. Generated costume and environment details are approximate, not museum-certified evidence.

Shared environment prompt: `historical-scene`; landscape 16:9 full-screen interactive historical drama scene; meticulously produced live-action film still almost indistinguishable from photography; ordinary period materials, natural restrained colour, no exaggerated grading or grain; 35mm lens, spatial depth and atmosphere; uncluttered lower-left foreground for overlays; no artificial vignette, illustration, painting, 3D render, stock template, fantasy, text, logos, borders, gore, firing weapons or modern objects.

Shared portrait prompt: `historical-scene`; landscape 3:2 intimate conversation still; medium close-up at eye level, character slightly right of centre with face and shoulders completely visible, natural eye contact; imperfect human skin and believable clothing, soft overcast window light, natural colours, no glamour treatment, text, watermark, modern objects, cartoon rendering, blood or combat.

Scene-specific prompt directions used:

| Asset          | Scene                                                                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `beach.webp`   | Dunkirk in late May 1940, first person on damp sand; lines of distant BEF soldiers in 1937-pattern khaki battledress and Mk II helmets facing a grey sea, boats offshore and harbour silhouettes at left, tide ripples and abandoned boots. |
| `road.webp`    | A muddy rural lane outside Bergues on 26 May 1940; distant retreating soldiers, weathered farmhouse, pollarded willows, flat fields and a distant 1930s lorry; soft overcast daylight.                                                      |
| `billet.webp`  | Flemish brick farm barn; rough bench with khaki coat, paper letter and enamel mug, straw and timber rafters, doorway light; two distant soldiers from behind.                                                                               |
| `village.webp` | Damaged Flemish red-brick street with chipped plaster, broken windows, old bicycle, dusty cobbles and a distant civilian carrying a suitcase; no destruction in progress.                                                                   |
| `aid.webp`     | French schoolroom used as an aid post; trestle table with clean bandages, enamel basin and brown bottles, blanket-covered stretchers and a nurse from behind; no visible wounds or procedures.                                              |
| `canal.webp`   | Narrow Flemish canal, low brick bridge, willows, reeds, wet earth, distant British soldiers, old bicycle by a parapet and low cloud.                                                                                                        |
| `mole.webp`    | Eye-level Dunkirk East Mole, long timber walkway and simple rails leading toward a distant naval vessel, waiting soldiers from behind, understated cloudy evening.                                                                          |
| `ship.webp`    | Quiet evacuation-vessel deck, weathered metal rail, folded blanket, grey Channel, three distant exhausted soldiers, period fittings and diffuse dawn.                                                                                       |
| `home.webp`    | Modest northern English terraced house in 1945; seated first-person kitchen-table view, worn envelope, plain teacup, notebook, empty chair, lace curtains and brick backyard.                                                               |
| `tom.webp`     | Fictional Tom Ellis, 22; slim freckled face, slightly crooked nose, short brown hair, clean shaven, tired half-smile; khaki battledress and Mk II helmet in a Flemish brick barn.                                                           |
| `harris.webp`  | Fictional Arthur Harris, 34; broad ordinary face, short receding brown hair, lined forehead, worried expression; khaki battledress, three sergeant chevrons and Mk II helmet in a temporary command room.                                   |
| `claire.webp`  | Fictional Claire Morel, 29; natural light-olive face, hazel eyes, brown hair in a low bun, worn charcoal cardigan and grey blouse, old suitcase, chipped brick doorway; cautious composed expression.                                       |
| `edith.webp`   | Fictional Edith Walker, 31; pale natural face, grey eyes, fair hair under a white cap, grey-blue nursing dress and apron, tired direct expression in a schoolroom aid post.                                                                 |

The same location and portrait assets are reused for continuity. These pictures never depict documented archival photographs or real historical individuals.

The four added `tom-sprite.webp`, `harris-sprite.webp`, `claire-sprite.webp` and `edith-sprite.webp` assets preserve the corresponding photographic identities and costumes. The prompt set requested knee-up, eye-level conversational poses and a genuinely transparent background, with no anime styling or new colour treatment. Exact edit prompts and saved paths are in `docs/roleplay-sprite-prompts.json`.

## Validation

`tests/roleplay.test.ts` explores reproducible complete routes, verifies witnesses for all nine endings and every scene, and checks conditional opportunities, relationships, save validation and rewind isolation. `tests/roleplay-flow.test.tsx` exercises discoveries, NPC memory, settings/observation, resume and checkpoint replay. Shared navigation and event tests cover the new entry points.
