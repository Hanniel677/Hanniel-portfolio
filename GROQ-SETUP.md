# ASK MARA setup

The command uses the existing Vercel `/api` backend. The browser only calls `/api/ask-mara`; the Groq key is read server-side and is never sent to the page.

1. In Vercel, open the project **Settings → Environment Variables**.
2. Add `GROQ_API_KEY` as a sensitive Production variable. You can optionally set `GROQ_MODEL`; the endpoint defaults to `llama-3.3-70b-versatile`.
3. Redeploy after saving the variable. Environment-variable changes apply to new deployments.

Then open Command Prompt and use `ASK MARA` or `ASK MARA <question>`. If the key is absent or Groq is unavailable, the terminal shows an in-story fallback. Groq is optional; the recovery puzzle does not use it.

The credential pasted in the setup request should be revoked and replaced before deployment. Keep its replacement only in Vercel Environment Variables; do not place it in HTML, JavaScript, or Git.
