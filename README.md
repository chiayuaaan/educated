# Educated?

An interactive illustrated learning prototype. The landing page is now a cinematic introduction through four historical moments; the People world lives on its own route and leads into an object-rich Marie Curie laboratory with an optional educational AI conversation.

## Run in Visual Studio Code

1. Open this folder in Visual Studio Code.
2. Install the current Node.js LTS release. npm is included with Node.js.
3. Run:

   ```bash
   npm install
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

The chat works in a labelled scripted demo without an API key. Trump's immersive conversation room is at `/people/donald-trump`; click him in the Politics room to enter.

For the exact VS Code activation steps, character rules, expressions and troubleshooting, see [docs/OPENAI_SETUP.md](docs/OPENAI_SETUP.md).

## Add the OpenAI API

Copy `.env.example` to `.env.local` and add the key locally:

```bash
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-5-mini
```

Restart the development server. The key is read only by server API routes (including `app/api/chat/route.ts`, `app/api/discussion/route.ts` and `app/api/events/route.ts`) and must never be placed in a component, browser script or committed file.

## Voice interaction

Conversation pages include **Hold to talk** for an editable draft, then **Listen**, **Replay**, captions and playback speeds from 0.75× to 1.5× on replies. This uses browser/device speech and needs no additional API key. Every voice is clearly labelled as a synthetic AI recreation. On iPhone, try Safari on the published HTTPS site and allow microphone/speech access; unsupported browsers keep typing available. See [voice controls, device support and privacy](docs/VOICE.md).

## Useful commands

```bash
npm run dev         # local development
npm run typecheck   # strict TypeScript check
npm test            # fast unit tests
npm run test:e2e    # browser interaction tests
npm run build       # production build
npm start           # serve the production build
```

## Architecture

- `app/` — routes, global styles and the server-only chat endpoint.
- `components/` — cinematic intro, immersive People rooms, shared navigation and individual profile experiences.
- `content/` — verified editorial data kept separate from presentation code.
- `lib/` — request validation and server-side persona policy.
- `public/illustrations/` — transparent, web-ready character scenes and interactive object artwork.
- `tests/` — content/schema tests and essential browser flow tests.

The landing road uses generated editorial artwork plus GSAP ScrollTrigger to move historical moments toward and past the viewer. `/people` is a separate immersive route: desktop scrolling moves horizontally through one full-screen room at a time, while mobile and reduced-motion users receive a stable vertical version.

## Implemented interactions

- **Personalised recommendations** at `/for-you`, also in the hamburger menu: editable interests, activity-aware suggestions across people, events, artworks, museums and learning topics, reasons for each suggestion, save-for-later, hide/undo, unfinished practice and a recent-discovery trail. Integrates existing quizzes, flashcards and bonus unlocks. Device-local pause/reset controls keep learning rewards, notes and conversations separate. No additional AI calls or API key needed. See [recommendation design and privacy](docs/RECOMMENDATIONS.md).

- **AI learning assistant** at `/assistant`, available in the hamburger menu: a colourful, familiar chat interface with searchable saved chats, starter questions, a topic picker, source-linked explanations, follow-up questions and working routes into related people, artworks, events or learning spaces. Locked bonuses use the collection flow. Chats can be turned into notes in the existing studio. Reuses the server OpenAI setup, with a labelled prepared preview when no key is configured. See [assistant setup, grounding and privacy](docs/ASSISTANT.md).

- **AI learning notes** at `/field-notes`: a white-and-pastel notes studio with categorized conversation history, topic selection, optional focus, visual slides or a revision sheet, recall answers, editing, saved notes, offline HTML decks and Print / PDF. Contextual links connect person, artwork, event and group conversations. Reuses the server OpenAI setup, with an explicitly labelled prepared preview when no key is configured. The handwritten notebook remains at `/field-notes/notebook`. See [notes setup, privacy, downloads and limits](docs/NOTES_STUDIO.md).

- **Learning playground and rewards** at `/learn`: six topic trails with three-question quizzes, answer feedback, recall flashcards and one-time diamond rewards. `/collection` shows locked/unlocked badges, the people/event/artwork catalogue and confirmed 25-diamond unlocks for Newton’s study, the Principia publication mini-exhibit and Van Gogh’s original *Wheat Field with Cypresses*. Shared progress updates the relevant galleries, People, discussions, personality result and discovery links. `/field-notes` keeps explored trails, milestones and editable notes. The simplified navigation moves secondary features into the hamburger menu; mobile shows only hamburger and home-linked logo. Warm coral, yellow, lavender and peach styling. Progress is saved on this device, not an account or secure paid-content entitlement. See [learning design, reward rules, privacy and extension notes](docs/LEARNING.md).

- **Notable-person personality match** at `/personality`, also accessible from People: 16 questions, an accessible progress bar, previous-answer editing and tab-local resume. A separate results page shows one of eight illustrated historical matches, three answer-based explanations, four two-sided percentage bars, related learning journeys and an optional shareable result link. Cobalt, lilac and yellow replace the usual green palette. This is an editorial learning-style reflection, not official MBTI or a psychological assessment. No API key is needed. See [personality quiz content, scoring and privacy](docs/PERSONALITY.md).

- **Events** at `/events`: scrollable curved category gallery and zoom-in transitions into three complete first-person scenes: civilian WWII London, Apollo 11 and a Mainz printing workshop. Drag to look around, talk with a clearly fictional guide using in-scene speech bubbles, find three contextual objects and earn a notebook learning stamp. Optional conversation replay, source records, related journeys and device read-aloud are included. Uses the same server-only OpenAI setup, or explicitly labelled prepared notes without a key. See [Events setup, safety, sources and illustration prompts](docs/EVENTS.md).

- **Group discussion** on `/people`: categorized circular portraits for all 12 guests, a 2–4 guest limit, five suggested themes and checked custom questions. Enter a separate first-person roundtable, drag to look around, share thoughts, invite a randomly selected voice, and replay the tab-local history. Existing OpenAI configuration is reused; without a key, clearly labelled prepared interpretations are available. See [discussion notes, safety boundaries and illustration provenance](docs/DISCUSSIONS.md).
- Scroll-driven road depth with Newton, Curie, the Moon landing and Iwo Jima rendered as polished illustrated scenes.
- A single end-of-road action that opens the separate People world.
- Full-body conversation scenes for leaders, scientists, thinkers and artists, with names revealed only on hover or focus.
- Horizontal desktop room travel and a vertical mobile fallback with layered foreground, mid-ground and background depth.
- Character hotspots only in the group rooms; contextual objects are reserved for individual profiles.
- A researched Marie Curie route and quiet “being prepared” responses for unfinished profiles.
- Illustrated Marie Curie profile with three detailed, inspectable objects.
- Object-specific prompts into the chat.
- Mock or live server-side educational conversation.
- Transparent readable navigation, responsive layouts and reduced-motion mode. **Time & place** now opens the globe and historical discovery flow.
- `/discover` — rotate Earth, select a continent and then a country, or stay Worldwide. Search and an alphabetical continent-grouped country index provide direct navigation. The dual-handle year range filters the map's nine moments immediately. Discover opens a matching timeline at `/discover/results`, with topic filters, year jumps and a compact index. Two interactive field studies cover Gutenberg's printing workshop and Apollo 11 and link into their immersive Events scenes. London 1940 opens the civilian shelter; other markers offer short source-linked entries or connect to existing Curie/artwork rooms. See [discovery notes and sources](docs/DISCOVERY.md).
- `/artwork` — a cylindrical cover-flow gallery of eight museum works. Scroll, drag, swipe, use the keyboard, or select a dot to rotate the collection. The focused artwork stays frontal; neighbours follow a circular arc in real perspective. Titles and metadata reveal row by row. A side work first moves into focus, then opens on the next click. Paintings use an ornate image-based gilded frame; both sculptures use separate transparent cutouts.
- `/artwork/[slug]` — a three-column artwork room: contextual notes on the left, the original artwork in the centre, and an iMessage-like conversation on the right. History scrolls independently while the composer stays visible. Conversations are retained in this browser tab per artwork and can be cleared with the reset control. The inspect view supports zooming and dragging. Shared-artwork transitions carry the selected work into and out of the gallery; reduced-motion users receive immediate navigation.
- The same server-only OpenAI configuration powers both artwork and People conversations; without a key, the artwork guide uses explicitly labelled prepared notes. The API key is never stored with the local conversation history.

## Editing content

Add or update factual profile material in `content/people.ts`. Trump's conversation content and source notes live in `content/conversations.ts`, and separate persona rules live in `lib/personas.ts`. His first version uses a historical viewpoint of 20 January 2017. Each future person needs their own checked source record and persona rules before live chat is enabled.

Artwork editorial content lives in `content/artworks.ts`; museum metadata, source URLs and image dimensions are in `content/artwork-assets.json`. Original painting compositions are retained, not redrawn. See [artwork image credits](docs/ARTWORK_SOURCES.md) and [display-asset edits](docs/ARTWORK_IMAGE_EDITS.md). To re-download the same original open-access assets, run `node scripts/fetch-artwork.mjs` (requires network access); this does not overwrite the separate display derivatives. The guide rules and topic-aware demo replies live in `lib/artwork-guide.ts`. Cylinder geometry is isolated in `lib/artwork-carousel.ts`; shared navigation lives in `components/ArtworkNavigation.tsx`.

## Security and historical responsibility

- API secrets stay on the server and `.env*` files are ignored.
- Zod limits the shape, length and history of chat requests.
- The route applies a small in-memory rate limit suitable for the prototype.
- The UI clearly labels generated dialogue as an educational simulation.
- Persona instructions prohibit fabricated quotes and require uncertainty.
- Production deployment should replace the in-memory limiter with a durable provider and add logging, moderation and abuse monitoring.
- Extremist figures should never be released as unrestricted entertainment personas. Their experiences require contextual framing, source-backed answers and anti-glorification safeguards.
- Allah is not represented as a character or chat persona. The Religions and Ideas area uses places, texts, practices and neutral scholarship.

## Suggested next phases

1. Add individual profile cutouts for the remaining people while keeping the established textured illustration system.
2. Expand the three source-backed event scenes and the artwork collection.
3. Introduce retrieval over curated biographies before adding more live personas.
4. Expand device-tested voice language coverage and, if needed, add a server-based audio option.
5. Add production rate limiting, moderation, analytics and accessibility user testing.
