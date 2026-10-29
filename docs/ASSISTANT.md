# Ask Educated? learning assistant

Open `/assistant` or choose **AI learning assistant** from the hamburger menu. The existing desktop main navigation and mobile hamburger/logo layout are preserved.

## Experience

- A familiar chat layout with system sans-serif typography, a searchable history sidebar, user message bubbles, open assistant replies and a bottom composer.
- Lavender, pink, yellow and sky-blue accents on white. The flask and apple reuse exact portions of the existing character illustrations; the book reuses the native icon system. No new generated images or dependencies are required.
- Four starter questions, an optional searchable/category-filtered topic picker, source links, suggested follow-up questions, copy reply, stop response, new chat, rename and confirmed deletion.
- Replies recommend up to three relevant entries from the actual app catalogue. The browser resolves destination IDs to known local routes; a model cannot invent a destination URL. People without completed individual profiles use the existing group-discussion picker. Locked bonus content opens the collection unlock flow.
- **Make notes** sends the conversation to the existing notes studio. The studio groups these chats under **Assistant**, using up to four recent source-backed topics. The chat transcript itself never becomes a verified historical source.

## AI and knowledge

The endpoint `/api/assistant` reuses `OPENAI_API_KEY` and `OPENAI_MODEL` from the server environment. Set them in the ignored `.env.local` beside `package.json`, then restart the existing development server. On Vercel, use server environment variables and redeploy. Do not put a key in browser code, a `NEXT_PUBLIC_` variable or a committed file.

Without a key, the assistant is explicitly labelled **Prepared preview** and returns topic-based editorial notes. It does not claim to answer arbitrarily or silently imitate a live AI. A failed configured live request returns an error and preserves the question instead of substituting a prepared answer.

For live answers, a bounded keyword retrieval step selects up to five existing curated topic records using the question and recent user questions. The server supplies historical/museum records, their caveats and known destinations to the OpenAI Responses API. Structured Outputs returns a short explanation, follow-up, destination IDs and source IDs. The request uses `store: false`, a 40-second timeout and no automatic retries. Application validation rejects unknown citations, invented destinations and uncited collection-based replies. See [official OpenAI Structured Outputs documentation](https://developers.openai.com/api/docs/guides/structured-outputs).

This is a **collection-grounded educational assistant**, not live web search or an unrestricted general-purpose assistant. Unsupported questions should receive a clear limitation and a relevant learning direction. Existing historical viewpoints remain intact, including Trump's January 2017 cutoff. Interpretations, political claims, simulated dialogue and fictional event guides must remain distinct from documented facts. Extremist history is discussed critically, never glorified. Schema validation and grounding reduce errors but are not guarantees of factual accuracy.

## Privacy and limits

- Only the submitted question and up to 12 recent messages from its own thread are sent when the learner asks. Drafts and other chats are not included.
- The latest 30 chats, with up to 40 completed messages each, can be saved in `localStorage["educated:assistant:v1"]`. There is no account sync, encryption or private vault. Do not include sensitive information.
- The history-saving preference is shared with the notes studio. With saving paused, new conversations remain in memory for the current visit. Explicitly choosing **Make notes** still saves that selected conversation copy to the notes studio.
- Renaming is an explicit save. Confirmed deletion removes the browser's chat and its notes-studio transcript copy, but preserves saved note decks. Downloaded files are separate and unaffected. Existing content and gamification progress are not modified.
- If browser storage is blocked/full, the conversation continues with a warning to copy important replies. The request size, history length, reply length and source/destination fields are bounded. A cancellation aborts the in-flight request and does not commit a partial answer.
- The server checks same origin and uses an in-memory 12-requests/minute limiter with a capped client map. Before public production use, add authenticated user quotas, durable rate limiting and cost monitoring. In-memory limits do not coordinate multiple serverless instances. Browser reward locks remain prototype UI locks, not secure payment entitlements.

## Implementation and verification

- `content/assistant.ts`: catalogue, valid navigation targets and starter prompts.
- `lib/assistant-guide.ts`: retrieval, educational policy and labelled prepared answers.
- `lib/assistant.ts`: request/response/history validation, safety checks and note topic extraction.
- `app/api/assistant/route.ts`: server-only AI request and validated response.
- `components/LearningAssistant.tsx`: chat UI, history, composer and notes handoff.
- `app/assistant/assistant.css`: scoped responsive styling and reduced-motion support.
- `tests/assistant*.test.*`: grounding, routing, security boundaries, failure/cancellation, persistence and learner flows.

Run `npm run typecheck`, `npm test -- --maxWorkers=1 --no-file-parallelism`, and `npm run build`.
