# Guestbook deployment setup

The Guestbook stores public entries as comments on a GitHub Issue in this same repository. It does not use a separate database, and adding a note does not commit a file or trigger a Vercel deployment. The Vercel function creates the issue the first time the Guestbook is opened.

## Configure Vercel once

1. Create a GitHub fine-grained personal access token limited to this repository, with **Issues: Read and write** permission. Keep the token private.
2. In the Vercel project, open **Settings → Environment Variables** and add:
   - `GUESTBOOK_GITHUB_TOKEN` — the token above; mark it sensitive.
   - `GUESTBOOK_OWNER` — the GitHub account or organization that owns the repository.
   - `GUESTBOOK_REPO` — the repository name, without the owner or `.git`.
3. Apply the variables to Production (and Preview if you want the Guestbook to work on preview deployments), then redeploy.

The first request creates a public issue titled **Hanniel Portfolio Guestbook**. Its comments are the guestbook entries. You can moderate or remove entries from that issue; the website reads the issue comments when visitors open the Guestbook.

## Visitor identity

The one-entry check uses a random identifier kept in that browser profile's local storage. The server stores only its SHA-256 hash in a hidden marker on the GitHub comment. This prevents repeat submissions from the same browser profile, but it cannot prove a real-world person’s identity: clearing site data or using another browser/device allows another entry. Enforcing one entry per person requires a sign-in identity.
