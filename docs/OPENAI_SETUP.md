# Activate the conversation

The Trump room is at `http://localhost:3000/people/donald-trump`. You can also click Trump in the Politics room. Without an API key it runs a labelled **scripted demo**, with a handful of topic-based replies and expressions. This tests the interaction; it is not a live AI conversation.

## In Visual Studio Code

1. Open the `educated` folder.
2. Open `.env.local` in the project root, next to `package.json`. A blank file has already been prepared. If copying the project elsewhere, create it from `.env.example`.
3. Create or retrieve your own key from https://platform.openai.com/api-keys. Add it locally after `OPENAI_API_KEY=`:

   ```dotenv
   OPENAI_API_KEY=your_real_key_here
   OPENAI_MODEL=gpt-5-mini
   ```

4. Save the file. In the terminal running the website, press **Control + C**, then run:

   ```bash
   npm run dev
   ```

5. Open the server's printed Local URL and go to `/people/donald-trump`. The small status below the input changes from “Scripted demo” to “OpenAI connected” once the server has a key. Submit a question to confirm the key, model access and API quota actually work. A configured key alone does not verify access.

If the terminal says another server is already running, use its existing URL or stop that server first. Do not keep opening additional dev servers.

The API project must have available quota/billing. Never paste a secret key into chat, a React component, a screenshot, or a variable beginning `NEXT_PUBLIC_`. `.env.local` is ignored by Git. The server reads the secret only in `app/api/chat/route.ts`. Hosting later requires setting the same variables in the host's server environment.

## How the character works

- `content/conversations.ts`: the visible introduction, historical date, suggested questions, approved source URLs and source notes.
- `lib/personas.ts`: each person's voice, worldview, knowledge boundary and demo replies. Trump uses his first inauguration on **20 January 2017** as the room's viewpoint. Later events are outside this version's knowledge.
- `app/api/chat/route.ts`: server-only Responses API call. Structured Outputs returns the reply plus an expression and approved source IDs. The browser never receives the API key. Failed live calls show an error instead of silently switching to a fake live answer.
- `components/ConversationExperience.tsx`: the bubble, input, intro toggle, expression changes and conversation history.
- `public/illustrations/trump-expressions-v1.png`: four transparent character poses in a 2×2 atlas: listening, thinking, surprised and speaking.

Each request includes a fixed persona, curated source notes and up to eight previous messages. This is **prompting with a curated record**, not fine-tuning or a trained digital copy of the person. The initial record is deliberately small. Questions beyond it should receive an acknowledgement of the limit. Model behaviour and historical accuracy cannot be guaranteed, so review actual replies before expanding the persona.

To expand knowledge, first add checked source notes with dates and IDs, then revise the persona's time boundary if needed. For a larger collection, add retrieval over approved documents. Keep a separate persona, era and sources for each person; changing a name alone is not enough. Do not add unreviewed web text directly to the instructions.

## Reading and expressions

Waiting for the API → thinking pose. Reply arriving → model-selected expression and paced text. After reading time → listening pose and the bubble disappears. Hovering or focusing the bubble keeps it visible; “Read last reply” brings it back. Conversation history keeps up to 40 messages for the current page visit and includes source links. Reloading clears it. Reduced-motion users see the full reply immediately.

## Troubleshooting

- Still “Scripted demo”: confirm `.env.local` is next to `package.json`, the key is non-empty, and restart the correct dev server.
- Key/permission error: check the key belongs to the intended API project and has permission to call the model.
- Quota/rate-limit error: check that project's API billing and limits, then retry.
- Model unavailable: change `OPENAI_MODEL` to a Structured Outputs-compatible model your project can access, then restart.
- Timeout/incomplete response: retry. The app keeps the question in the input on failure.

The prototype limits requests in process memory. Public hosting needs a durable rate limiter and access controls suitable for the audience; the local limiter is not a distributed abuse-control service.

Official references: [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [API authentication and server-side key handling](https://developers.openai.com/api/reference/overview#authentication).
