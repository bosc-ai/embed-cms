# Publish — Installer setup (≈20 minutes, one time)

You are the **Installer** (technical, one-time). Your whole job: wire Publish to
the customer's repo and site, create writer logins, and deploy. The marketer who
uses it every day never sees any of this.

Every line you must change is marked `TODO:`.

---

## 1. Prerequisites

- Node 20+
- A GitHub repo that holds (or will hold) the site's content. Publish commits
  Markdown here; Git history becomes the audit log and undo button.
- A host that rebuilds on `git push` (Vercel, Netlify, or Cloudflare Pages).

## 2. Install

```bash
cd publish
npm install
```

## 3. Create writer logins

For each writer, generate a password hash and collect them into one JSON map:

```bash
npm run hash -- "alice-strong-password"
# → prints a bcrypt hash; repeat per writer
```

You'll paste the map into `ADMIN_USERS` in the next step, e.g.
`{"alice":"$2a$10$…","bob":"$2a$10$…"}`.

## 4. Configure environment

Copy `.env.example` → `.env.local` and fill it in:

```bash
cp .env.example .env.local
```

| Variable | TODO |
|---|---|
| `SESSION_SECRET` | TODO: run `openssl rand -hex 32` and paste it. |
| `ADMIN_USERS` | TODO: the JSON map of username → hash from step 3. |
| `REPO_TOKEN` | TODO: a **fine-grained** GitHub token, **Contents: Read and write**, scoped to the single content repo. Leave empty to use the on-disk store for local testing. |
| `REPO_OWNER` / `REPO_NAME` | TODO: the content repo, e.g. `acme` / `acme-site`. |
| `REPO_BRANCH` | Default `main`. Change only if the site builds from another branch. |
| `SITE_URL` | TODO: the customer's real site origin, e.g. `https://acme.com`. |
| `BRAND_NAME` | TODO: shown in titles/OG, e.g. `Acme`. |
| `DEFAULT_OG_IMAGE` | TODO: a fallback social image URL. |
| `KV_URL` / `KV_TOKEN` | Optional. Set both to enable view-count analytics; leave empty to hide it. |

> Never commit `.env.local`. Never put the token in the browser bundle — the
> server holds it and commits on the writer's behalf.

## 5. Try it locally (no GitHub needed)

Leave `REPO_TOKEN` empty and use the on-disk store:

```bash
npm run seed     # writes a few sample posts to ./content-local
npm run dev      # http://localhost:3000  → sign in with a user from step 3
```

You should see the dashboard listing the seeded posts.

## 6. The content model

- One post = one Markdown file at `content/{section}/YYYY-MM-DD-slug.md`.
- URL = `/{section-path}/{slug}` (clean, no `.html`, no trailing slash).
- Sections are defined in **one place**: [`lib/config.ts`](lib/config.ts).
  TODO (optional): edit that list to match the customer's sections. The admin,
  the APIs, and the generator all read from it — never hard-code a section
  anywhere else.

## 7. Match the customer's look (site template)

Published pages are wrapped in the customer's own chrome so they look native to
their site. Edit the three partials in [`site-template/`](site-template/):

- `header.html` — TODO: paste the customer's real header / nav HTML.
- `footer.html` — TODO: paste the customer's real footer HTML.
- `head.html` — TODO: paste the customer's stylesheet / font `<link>` tags.

Tokens `{{BRAND}}`, `{{SITE_URL}}`, `{{NAV}}` (section links), and `{{YEAR}}` are
filled in for you. Leave the partials as-is to ship with clean built-in styling.

## 8. Generate the static site

```bash
npm run generate   # content/** → dist/** : clean-URL HTML, listings, sitemap, robots, RSS
```

Drafts are skipped; every published page is SEO-complete (title/canonical/OG/
Twitter/JSON-LD). This is what the host runs on each deploy.

## 9. Deploy (two pieces)

1. **The admin app** (this Next.js project): deploy `publish/` to a host with the
   env vars from step 4. Writers sign in here; it commits to the content repo on
   their behalf.
2. **The public site** (the generated pages): point the customer's host at the
   content repo with build command `npm run generate` and output directory `dist`.
   A **publish is a commit**, so the host rebuilds automatically and the page is
   live in about a minute.

> Local shortcut: with `REPO_TOKEN` empty, both the admin and `npm run generate`
> use the on-disk store, so you can exercise the whole flow with no GitHub at all.

---

## What a writer does (for reference)

Sign in → **New post** → write → fill in a title → **Preview** → **Publish**.
Live on the customer's domain in about a minute. Every change is a commit, so
nothing is ever lost and everything is reversible.
