# Jira Test Plan Creator

React + Express app for retrieving a Jira issue and drafting a test plan in the supplied template. Plans are drafts and require QA review.

## Local run

Requires Node.js 20+. From this folder:

```sh
npm install
npm run dev
```

Open `http://localhost:3000`. The backend reads Jira settings from `../.env`. Provider settings entered in local Settings are saved backend-side to the Git-ignored `settings.local.env`; API keys are never returned to the browser. Run `npm test` and `npm run build` for checks.

## Vercel deployment

This folder is the Vercel project root. Connect its Git repository in Vercel, or run `vercel` from this folder after logging in interactively. The Vercel Express entry is `server.js`; Vite builds static frontend files into `public/`. `vercel.json` runs the build.

In the Vercel project dashboard, open **Settings → Environment Variables** and add these names with your own values. Do not commit credentials or paste them into source files:

| Variable | Required | Notes |
|---|---|---|
| `JIRA_BASE_URL` | Yes | Jira site URL |
| `JIRA_EMAIL` | Yes | Jira account email |
| `JIRA_API_TOKEN` | Yes | Jira read access |
| `GROQ_API_KEY` | Yes | Groq key |
| `GROQ_MODEL` | Yes | Model ID selected from Groq's available models |
| `OLLAMA_MODEL` | Optional | Installed model name |
| `OLLAMA_API_KEY` | Optional | Only if the Ollama endpoint requires one |
| `OLLAMA_BASE_URL` | Optional | Must be reachable from Vercel to use Ollama |

The deployed Settings page shows configuration status and tests connections; values are managed in Vercel, not edited or persisted by the running app. Redeploy after changing variables. The default Ollama URL remains `http://127.0.0.1:11434` for local use; that address is not a hosted Ollama service, so provide a Vercel-reachable `OLLAMA_BASE_URL` if using Ollama in production.

After deployment, assign the requested domain in Vercel's **Settings → Domains** if it is available to the account. Vercel must accept/verify the exact hostname; otherwise use an available Vercel project domain or a domain you control.

## Use

Enter a Jira issue key such as `QA-123`, then create a plan. The server reads Jira only, sends issue text to the configured Groq model, and returns a draft in the supplied section order.

Live Jira, Groq generation, and Ollama calls require valid environment variables and reachable services. The local automated checks do not claim those external services succeeded. A Vercel token shared in chat must be revoked/rotated; deploy using the Vercel dashboard or an interactive CLI login instead.
