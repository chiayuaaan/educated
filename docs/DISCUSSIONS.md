# Group discussions

## Open the feature

On `/people`, choose **Group discussion**, select 2–4 guests, choose a theme or write a short question, then **Take my seat**. The selector transitions into `/people/discussion?room=…`. Drag the scene or use arrow keys to look around. Guest portraits look toward a seat; the speaker-follow switch can be turned off. History opens a separately scrollable drawer and can replay contributions. Speech bubbles disappear automatically or can be dismissed.

The URL contains only a random table ID. Configuration and the last 60 accepted lines are saved in this browser tab's session storage. This is not a shared/multi-user room or a permanent account record. Reload restores a table without automatically making another paid call.

## Connection and limits

The existing server-only `OPENAI_API_KEY` and optional `OPENAI_MODEL` in `.env.local` power this feature too; restart the dev server after editing them. Never use a NEXT_PUBLIC key. See [OpenAI setup](OPENAI_SETUP.md). Without a key, the five themes use explicitly labelled prepared interpretations; custom topics outside these themes require a live connection. Prepared replies are not generated responses to arbitrary text.

Only one randomly selected, least-heard guest contributes per submitted thought or **Invite another voice** action. One contribution opens a new table. There is no background conversation loop. Live turns perform input moderation, a separate semantic scope check for custom questions/conversation turns, structured generation, then output moderation. Failed checks fail closed, with the draft retained. Requests have strict membership/history/size bounds, same-origin protection, no-store responses and a prototype 12-requests/minute in-memory limiter. Before public deployment add authentication/quotas, durable rate limiting, proxy/IP validation, privacy review and adversarial safety testing. These layers reduce risk; they cannot guarantee perfect classification or historical accuracy.

## Historical framing

All dialogue is labelled an imagined cross-era meeting, not authentic quotations. Each voice has a short curated record, a date boundary and a source link in `content/discussion.ts`. No live web retrieval or fine-tuning is used. Era-flavoured table props are art direction, not claims about a person's documented drinking preferences. Hitler is a **critical historical context seat**, never a friendly first-person roleplay, mentor or extremist advocate. Sensitive political/religious debates, hate, violence, sexual topics, private data and personal medical/legal/financial advice are outside this product's classroom scope.

## Files

- `components/GroupDiscussionPicker.tsx`: categorized circular portraits, topic choice and entry transition.
- `components/DiscussionTableScene.tsx`: depth projection of a circular table, seated figures and props; yaw/pitch camera, pointer and keyboard controls. Animation stops when idle and reduced motion is supported.
- `components/DiscussionRoom.tsx`: conversation, persistence, speech bubbles and history.
- `lib/discussion.ts`: schemas, topic prefilter, fairness, persona rules and perspective math.
- `app/api/discussion/route.ts`: server-only generation and safety checks.
- `tests/discussion*.test.*`: geometry, selection, API and policy checks. Provider behaviour is mocked in automated tests, with no API charges.

## Illustration provenance

Built-in image-generation tool, reference-guided transparent sprite atlas; no external image API/CLI. References: existing `ideas-zine-v2.png`, `artists-zine-v2.png`, `scientists-zine-v2.png`. Original: `/Users/chiayuan/.codex/generated_images/01a16799-d353-7c90-ab26-bcc332ec7188/exec-bc683418-4eb0-434f-be68-9b6a409f7333.png`. App asset: `public/illustrations/discussion-seated-v1.webp`, 1254×1254, preserved alpha, quality-92 WebP format conversion. CSS sprite windows select each figure; no paintings or other collection assets were changed. The political atlas request was blocked by the image tool; political seats reuse existing `politicians-zine-v2.png` rather than a regenerated image.

### Final successful prompt

Use case: historical-scene. Asset type: a transparent 3x3 character sprite atlas for an educational history discussion game, not a website screenshot. The three attached images are STYLE and IDENTITY REFERENCES only. Create a SQUARE canvas with exactly nine separate waist-up SEATED characters in a strict 3-column, 3-row equal square-cell grid. Row 1 left to right: Confucius (orange/cream robe, dark topknot, long black beard), Hypatia (blue/white classical drapes, brown hair, gold headband), Rumi (green/cream robes, cream turban, dark beard). Row 2: Vincent van Gogh (straw hat, orange beard, blue jacket), Frida Kahlo (floral hair crown, connected brows, red shawl), Leonardo da Vinci (brown Renaissance cap and robe, long white beard). Row 3: Marie Curie (dark blue high-neck dress, brown hair bun), Albert Einstein (wild white hair, brown sweater), Isaac Newton (long grey curls, blue period coat, cream cravat). All have attentive, approachable small facial expressions and small conversational hand gestures, seated upright looking toward the viewer. Draw each from head to waist, forearms and hands fully inside its cell. Head top at 8% of each cell, face centre near 25%, waist reaches 95%; same scale and alignment in all cells. Generous transparent gutters between figures. These sprites will sit behind a separate round wooden table in code; DO NOT draw chairs, tables, drinks, props, backgrounds or ground. Art direction: colourful flat editorial zine illustration matching the references, matte gouache/cut-paper shapes, distinctive expressive faces, slightly irregular charcoal contour accents, clean simple shapes, no 3D, no realistic modelling, no gradients, no glows or shadows. Fully transparent alpha behind and between every sprite, no dark background. NO text, labels, frames, logos, numbers, watermark or additional people. Nine disconnected cutouts, complete hats/hair/hands, nothing crossing cell boundaries. Historical likenesses are stylised interpretations rather than authenticated portraits.
