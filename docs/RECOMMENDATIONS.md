# Personalised discoveries

Open `/for-you`, choose **For you** in the hamburger menu, or use the link beside Play & learn. The main desktop navigation and mobile hamburger/logo remain unchanged.

## The learner experience

- Six editable subject interests, with immediate updates; choosing interests is optional.
- A mixed feed of people, artworks, events, museums and learning topics, with category filters and an honest reason on each card.
- Save for later, hide a discovery, undo hiding, and restore hidden discoveries.
- Relevant unfinished quizzes or flashcards from already-explored learning trails.
- A small recent-discoveries trail and controls to pause activity personalisation or reset it separately from learning progress.
- White, lavender, pink, yellow and sky-blue design; original museum works, existing character portraits and native line illustrations. Reduced-motion support and responsive phone/desktop layouts.

## How suggestions work

This is a deterministic, content-based recommendation system. It requires no AI call, API key or new service. It does not pretend to use a trained collaborative model or invent percentage match scores.

`content/recommendations.ts` defines a trusted catalogue with subject tags, direct connections (such as artist–painting or artwork–holding museum), descriptions and approved destinations. It reuses existing artwork and discussion metadata. New visitors receive a diverse starting selection until there are interests or learning signals.

`lib/recommendations.ts` ranks entries using explicitly chosen interests, direct connections, shared subject tags, recent visits with 30-day recency decay, and completed quizzes or flashcards. Already explored entries receive a penalty to favour something new. Category round-robin keeps the mixed feed from becoming only paintings or only people. The single-category view is ranked within that category. Reasons identify the strongest individual signal, not every factor in the score.

Tracking observes known detail routes after 1.5 seconds while the page is visible, not prefetches or simple navigation through a gallery. Reloads within 30 minutes do not count as repeated visits. Explicitly chosen group-discussion members are content signals; the conversation text is never inspected. Clicking an external museum link records that click only; there is no tracking on the external website. Existing explored learning trails and completed activities are imported once, without inventing dates for old visits. New completed activities update recommendations automatically.

Bonus discoveries still use the existing 25-diamond collection flow. Their links change immediately when the existing learning state marks the reward unlocked. People without a completed individual room open the actual group picker instead of a missing profile. The critical-context Hitler entry is not automatically promoted by this feed. Topic interests are not interpreted as political views, religious beliefs, health conditions or psychological traits.

## Device storage and privacy

- `localStorage["educated:recommendations:v1"]` stores chosen interests, up to 80 bounded visit records, up to 40 completion IDs/dates, and bounded saved/hidden IDs. Runtime schema validation rejects unknown content IDs and malformed records.
- There is no account sync, advertising integration, geolocation or recommendation request to an external server. This is browser storage, not an encrypted vault. Clearing browser data loses this profile.
- A visit record contains only the catalogue ID, last observed time and capped visit count. No chat messages, full browser history, typed prompts or sensitive personal attributes are collected by this feature.
- Pausing freezes collection of new activity signals; old signals and manually selected interests still inform the feed. On resume, activities completed during the pause are not silently backfilled. Existing badges/diamonds continue working normally while paused.
- **Reset personalisation** requires an in-app confirmation and clears interests, saved/hidden discoveries and recommendation activity. It sets a cutoff so previously completed learning activities are not re-imported. It does not change badges, diamonds, unlocked content, notes or conversations.
- Other open tabs receive validated preference updates. Browser storage writes are best-effort, not an atomic multi-device database. If unavailable, the UI warns and continues in memory for the current visit.

## Museum resources

External links are explicitly labelled official websites and open in a new tab with `noopener noreferrer`. These are educational collection/resource recommendations, not current opening-hour, ticket-price or travel recommendations.

- [Art Institute of Chicago collection](https://www.artic.edu/collection) — museum IDs already present in the artwork catalogue. Automated browsing of this collection page returns 403, but the existing museum artwork-source records are retained.
- [The Met collection](https://www.metmuseum.org/art/collection) — verified official collection page.
- [Science Museum: Objects and stories](https://www.sciencemuseum.org.uk/objects-and-stories) — verified official educational collection resources.
- [Van Gogh Museum](https://www.vangoghmuseum.nl/en) — official museum and the existing artist-record source.

## Extend and verify

Add checked entries, subject tags and explicit relations to `content/recommendations.ts`. New activity trails also need an entry in `learningRecommendationIds`. Only completed detail routes should be tracked. Do not add a fabricated profile route or imply current museum holdings/exhibitions without checking the official source.

Run `npm run typecheck`, `npm test -- --maxWorkers=1 --no-file-parallelism`, and `npm run build`. The recommendation tests cover cold start, ranking, activity feedback, diverse categories, official links, bonus gates, schema safety, persistence, hide/undo/save, pause, reset isolation and cross-tab updates.
