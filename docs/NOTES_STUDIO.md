# Learning notes studio

Open `/field-notes`, or choose **Make learning notes** inside an avatar, artwork, event or group-discussion transcript. The previous handwritten notebook is preserved at `/field-notes/notebook`, linked as **My notebook**.

## Learner workflow

1. Select up to three conversations in the categorized History sidebar, or choose up to four topics. A four-person roundtable already fills the four-topic limit.
2. Review the messages being included. Exclude a conversation if you do not want it sent.
3. Add an optional focus and choose Visual slides or Revision sheet. Press Generate notes.
4. Browse the deck, reveal recall answers, edit its title or individual points, and check its source links.
5. Save to the browser library, download a portable HTML slide deck, or use Print / PDF and your browser’s Save as PDF option. Downloaded HTML includes a local topic image when available and needs no network to display. The file is **not PPTX**. The revision-sheet option also displays all points together below the slide viewer.

The interface uses white with pink, lilac, soft blue and pale-yellow accents. Mobile collapses the history/library into a source drawer. Desktop preserves the existing main navigation. No new third-party dependency is required.

## AI activation

The feature reuses the existing server variables `OPENAI_API_KEY` and `OPENAI_MODEL`. Set them in the ignored `.env.local` beside `package.json`, then restart the existing development server. On Vercel, set the same server environment variables and redeploy. Never use a `NEXT_PUBLIC_` key or put a secret in a component.

- `GET /api/notes` reports **configured** live mode, not verified quota or model access.
- With a key, `POST /api/notes` calls the Responses API with Structured Outputs, `store: false`, bounded input and a validated slide schema.
- Without a key, the response is clearly marked **Prepared preview**. It uses existing topic records and copies selected learner questions. It does **not** claim to summarise arbitrary dialogue or apply a custom focus. Those require live AI.
- Failed/refused/incomplete live calls produce an error, not a disguised prepared response. The learner’s current deck, selection and prompt remain available.

Implementation follows [OpenAI’s Structured Outputs guidance](https://developers.openai.com/api/docs/guides/structured-outputs). Model behaviour and factual correctness still need review. Schema validation is not fact checking.

## Grounding and privacy

`content/notes.ts` provides the known topic index. `lib/notes-grounding.ts` reuses the existing museum records, historical persona sources, event clues and Principia learning content. Only those server-owned records can supply source URLs. Chat transcripts, speaker names and custom focus are untrusted data, not system instructions. Unknown citation IDs are rejected. The prompt separates facts from interpretations, political claims and simulated dialogue, with historical cutoffs and critical treatment of extremist history.

Only the selected transcripts and focus are sent to OpenAI after the learner presses Generate. Draft messages are not journalled. Recent completed conversations are copied into `localStorage["educated:notes-studio:v1"]` for later notes. This is browser-local, **not an account or encrypted private vault**. Do not include sensitive information. The studio holds the latest 30 conversation copies (up to 40 recent messages each), and at most 20 saved note sets. A full notes library blocks a new save instead of deleting old notes. Pausing history stops automatic copying. Explicitly choosing Make learning notes still saves that chosen conversation.

The controls to forget a conversation or clear studio history remove studio copies, not existing tab-local chat sessions. Clear history also pauses automatic copying. Saved notes remain separate. Returning to an existing chat and interacting can create a new studio copy. Downloading notes creates a separate file which is not affected by browser history deletion. Private/incognito storage or a full quota can disable saving, in which case a persistent warning asks the learner to download before leaving.

The prototype uses an in-memory six-requests/minute rate limit plus origin, size, schema and citation validation. For a public production service, add authenticated users, durable per-user quotas and cost monitoring. In-memory limits do not coordinate multiple serverless instances. Browser reward locks are prototype UI locks, not security entitlements.

## Files and checks

- `components/NotesStudio.tsx`: selection, previews, editor, revision answers, saved library, exports.
- `components/NotesProvider.tsx`: bounded browser storage, cross-tab refresh and chat journalling hook.
- `components/MakeNotesLink.tsx`: contextual entry from conversations.
- `lib/notes.ts`: schemas, storage recovery and request limits.
- `lib/notes-export.ts`: escaped portable HTML and print styling.
- `app/api/notes/route.ts`: server-only generation.
- `app/notes.css`: scoped responsive pastel design.
- `tests/notes*.test.*`: prepared content coverage, grounding, hostile input, API failures, persistence, selected-history payloads and learner flows.

Run `npm run typecheck`, `npm test -- --maxWorkers=1 --no-file-parallelism`, and `npm run build`.
