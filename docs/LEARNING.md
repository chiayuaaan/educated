# Learning playground, badges and unlocks

## Routes and design

- `/learn`: six learning trails, completion overview and diamond balance.
- `/learn/[slug]`: three-question quizzes and three-card recall activities.
- `/collection`: eight locked/unlocked badges and a filterable catalogue of people, events and artworks. Existing content remains open; three bonus discoveries cost diamonds.
- `/field-notes`: explored learning trails, completion milestones and editable notes, up to 1,600 characters per topic.

Desktop primary navigation contains hamburger, home-linked logo, People, Artwork, Events and Field notes. Mobile contains only hamburger and logo. The accessible native-dialog menu holds Time & place, the learning playground, collection, personality match and group discussion. Group discussion opens through `/people?group=1`. Rooms retain contextual controls below the shared header. Focus trapping, Escape dismissal, reduced motion and keyboard-operable form controls are retained.

The palette uses warm paper, lavender, peach, muted coral and butter yellow. Existing character colours and original paintings are preserved. Badges and diamonds are code-native SVG; no new generated bitmap art was required.

## Activities and economy

Starter trails: Marie Curie, WWII civilian life during the Blitz, and Hokusai's Great Wave. Each links to its source record and has a visit-first prerequisite. A visit is a local checkpoint, not proof of reading or comprehension.

Quizzes validate all three answer indices and show the correct answer plus an explanation before continuing. At least two correct answers complete a quiz. Failed attempts spend nothing; retries are unlimited. The best score is kept.

Flashcards ask the learner to recall before revealing. **Review again** returns a card to the end of the queue; **I remembered** removes it. All three unique cards must be remembered before completion. This is learner-rated recall, not automatic grading of a typed answer. There is no timer.

First completions award 15 diamonds for a passed quiz and 10 for a flashcard deck. Replays can improve a best score but never award diamonds again. The six starter activities earn 75 diamonds, sufficient for all three 25-diamond rewards. Each bonus topic also has its own quiz and deck.

Badges are derived from completion records, not current balance: First spark, Lab partner, History listener, Close observer, Sharp eye, Memory maker, Across the worlds and Door opener. Locked badges show requirements and progress. Spending diamonds never removes badges.

## Bonus discoveries and shared unlocks

1. **Newton's study** (`newton-study`): `/people/isaac-newton`, an illustrated, source-linked chapter experience. The same unlock updates the People hotspot, collection, learning trail, group guest selector, saved discussion-room guard, Newton personality-result action and existing Newton map/timeline connection. The established roundtable persona is reused; no new unrestricted one-to-one AI persona is introduced.
2. **Publishing the Principia** (`principia-story`): `/events/newton-principia`, a chapter-based mini-exhibit about the 1687 publication. It is linked from the Events bonus entry, Newton's study and the collection. This is a researched illustrated field study, not a new panoramic NPC scene. The original three immersive scenes remain open.
3. **Wheat Field with Cypresses** (`cypresses-painting`): the actual 1889 Van Gogh painting. Unlocking adds it to the cylindrical gallery, artwork navigation, collection and its own artwork room with the existing guide and new learning activities. Direct locked routes show an unlock screen.

The catalogue also lists existing discussion guests, distinguished from complete standalone profiles. Hitler remains labelled as critical historical context, never a reward or badge. None of the new rewards involves an extremist persona.

Purchases show current balance, price and remaining balance before confirmation. Insufficient funds disable spending and link to activities. Duplicate purchases and negative balances are rejected.

## State, privacy and production limits

`content/learning.ts` owns questions, explanations, cards, rewards and badges. `lib/learning.ts` owns validation, grading, rewards and purchases. `LearningProvider` wraps the app so all consumers share progress.

Versioned state is stored in `localStorage` as `educated:learning:v1`: explored topic IDs, unique completion IDs with best scores, dated unlock IDs and personal notes. Balance is recomputed from the validated ledger, never trusted as an arbitrary stored balance. Duplicate completions cannot inflate rewards. Damaged, unsupported-version, oversized or invalid snapshots fall back to a fresh state. Storage events merge and persist canonical snapshots across same-origin tabs; conflicting spends resolve in timestamp/ID order without negative balances. Storage failure leaves the current visit usable in memory and displays a warning.

No account, payment, random reward, monetary currency, analytics or gamification API call is introduced. Notes and quiz answers are not sent to OpenAI or another server. Existing optional conversations retain their existing API routes. Clearing browser data removes progress; a different device, browser or domain has a separate collection.

Version the storage schema and migrate existing ledgers before changing reward prices, activity IDs or earning rules; do not silently reinterpret an existing balance under new prices.

**This is a browser-local prototype economy, not a secure commercial entitlement system.** Editing browser storage or client code can alter local progress. Before adding paid content, competitive rewards, accounts or cross-device sync, move grading/reward issuance and purchases to an authenticated database with server-side transactions, idempotency keys and content/API authorization. Client gates and source-visible answers are not DRM or anti-cheat protection.

Existing Events notebook clue stamps remain separate scene practice. Their single-question check earns a notebook stamp, not diamonds. The Blitz notebook links to the three-question playground activity and labels the distinction.

## Source and asset provenance

Starter facts come from the existing source-linked Curie, Blitz and Great Wave records. The activities link to the Nobel Prize, Imperial War Museums and Art Institute of Chicago.

Newton and the publication field study use the [Royal Society's account of the Principia's publication](https://royalsociety.org/news/2012/the-fishy-blunder-that-nearly-prevented-newtons-masterpiece-from-being-published/). Apple artwork is editorial, not evidence of an apple striking his head.

[The Met's Wheat Field with Cypresses record](https://www.metmuseum.org/art/collection/search/436535), object 436535, marks its image public domain. Its API supplies the original at `https://images.metmuseum.org/CRDImages/ep/original/DP-42549-001.jpg`. The local display asset is a proportional 1,400 × 1,114 WebP, with no crop, repainting or compositional changes. Credit: Purchase, The Annenberg Foundation Gift, 1993. Provenance is recorded in `content/artwork-assets.json`.

## Verification

`tests/learning.test.ts`: content, grading, first-time/repeat rewards, all-card recall, budgets, duplicate purchases, bonus access, persistent badges, malformed storage and merging/conflicting spends.

`tests/learning-flow.test.tsx`: answer feedback, card review queues, menu links, purchase confirmation, cross-component unlocks, storage failure, cross-tab updates and plain-text field notes. Existing artwork, discussion and discovery tests account for the bonus item and connected Newton route.

Browser checks cover exploration → quiz → feedback → flashcard review → reward → confirmed unlock, restored Newton availability in discussion selection, the painting joining the gallery, notes, and desktop/mobile navigation. Learning activities need no live AI request.
