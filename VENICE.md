# Venice AI

The Node client in `server/venice.mjs` uses the OpenAI SDK with Venice's
`https://api.venice.ai/api/v1` endpoint and defaults to `venice-uncensored-1-2`
(Venice Uncensored 1.2).

Requires Node.js 22 or newer. Install dependencies with `npm install`.
Add the variables from `.env.example` to your existing `.env`, preserving your
Supabase settings, and fill in `VENICE_API_KEY`. `.env` and `.env.*` are gitignored;
`.env.example` contains placeholders only. For the chat command, Venice settings
in the project's `.env` take precedence over shell variables. This prevents a
stale shell key from overriding the key saved for this project. Shell values are
used when the corresponding setting is absent from `.env`.

Send a small chat completion:

```sh
npm run venice:chat
npm run venice:chat -- "Explain React hooks in two sentences."
```

The command prints the response and exits with a nonzero status on request errors.
Each request has a 90-second timeout, no automatic retries, and a 2,048-token output
limit. Override `VENICE_MODEL` or `VENICE_BASE_URL` in the environment if needed.

If the command returns `401 Authentication failed`, replace `VENICE_API_KEY` in
your local `.env` with a valid key from Venice API settings and rerun it. A
successful model-list request alone does not confirm chat authentication.

For other Node/server scripts, load `.env` with Node's `--env-file=.env` option,
then import `chatWithVenice(messages)` or `createVeniceClient()` from
`server/venice.mjs`. The latter exposes the normal OpenAI-compatible client.

Keep this client on the server. Never import it into `src/`, expose the key with a
`VITE_` prefix, or enable browser access in the SDK. A future browser feature
should call an authenticated backend endpoint that uses this client.

Reference: [Venice quickstart](https://docs.venice.ai/getting-started/quick-start).
