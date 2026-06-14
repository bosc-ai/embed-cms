# EmbedCMS

A **headless, embeddable CMS**. Your customers write blogs, articles, case
studies and resources in one dashboard, paste a single `<script>` snippet into
*any* website (WordPress, Webflow, plain HTML…), and published content appears
on their site automatically — no replatforming, no plugin to maintain.

```
┌────────────────┐        ┌─────────────────┐        ┌──────────────────────┐
│  Dashboard     │ writes │  EmbedCMS API   │  reads │  Customer's website  │
│  (this app)    │───────▶│  /api/v1/posts  │◀───────│  <script>embed.js</…>│
└────────────────┘        └─────────────────┘        └──────────────────────┘
        publish here  ───────────────────────────────▶  appears there
```

## Features

- **Editor**: Markdown with a formatting toolbar, live preview, and inline image upload
- **Content types**: blog, article, case study, resource
- **Media uploads**: drag a URL or upload images (local in dev, Vercel Blob in prod)
- **SEO**: per-post meta title/description, OG tags injected on the page, RSS + sitemap
- **Tags**, full-text **search**, type filters, and pagination via the API
- **Scheduled publishing**: set a future date — it goes live automatically (no cron)
- **Reading time** + **author** shown on every post
- **Multi-site** + **multi-user**, each site with its own embed key and accent color
- Content sanitized server-side (no `<script>`/`<iframe>`, URL-scheme allowlist)

## Quick start

```bash
npm install          # already done if you scaffolded
npm run db:migrate   # create the SQLite database (first time only)
npm run db:seed      # optional: demo account + sample posts
npm run dev          # http://localhost:3000
```

**Seeded demo credentials**

- Login: `demo@beegru.com` / `password123`
- Demo customer site: open **`/demo.html?site=pub_demo`** to see the embed live.

## How a customer connects their site

1. Sign up, create a **site**, and copy the embed snippet from its page:

   ```html
   <div id="embedcms-content"></div>
   <script
     src="https://YOUR_HOST/embed.js"
     data-site="pub_xxxxxxxx"
     data-target="#embedcms-content"
   ></script>
   ```

2. Paste it into the `<body>` of any page (in WordPress: a *Custom HTML* block;
   in Webflow: an *Embed* element; in raw HTML: anywhere).
3. Write a post in the dashboard and hit **Publish** — it shows up instantly.

### Embed options

| Attribute     | Required | Description                                                        |
| ------------- | -------- | ------------------------------------------------------------------ |
| `data-site`   | yes      | Your site's public key (`pub_…`).                                  |
| `data-target` | no       | CSS selector of the container. Defaults to a div after the script. |
| `data-type`   | no       | Show only one type: `blog`, `article`, `case-study`, `resource`.   |
| `data-param`  | no       | URL query param for single-post routing (default `post`).          |

The embed renders a **list view** and, when `?post=<slug>` is in the URL, a
**single-post view** — all client-side, with no routing changes required on the
host site.

## Architecture

- **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4**
- **Prisma + SQLite** for storage (`prisma/schema.prisma`)
- **Auth**: email/password (bcrypt) with a signed JWT session cookie (`jose`)
- **Public API** (CORS-enabled, consumed by the embed):
  - `GET /api/v1/posts?site=KEY&type=&tag=&q=&page=&limit=` — published list, with
    type/tag filters, full-text search, and pagination
  - `GET /api/v1/posts/:slug?site=KEY` — single post with rendered, sanitized HTML + SEO
  - `GET /api/v1/feeds/rss?site=KEY` — RSS 2.0 feed
  - `GET /api/v1/feeds/sitemap?site=KEY` — XML sitemap
  - `POST /api/uploads` — authenticated image upload (dashboard only)
- **Embed script**: `public/embed.js` (vanilla JS, zero dependencies)
- **Content**: written in Markdown, rendered with `marked`, sanitized with
  `sanitize-html` (no `<script>`/`<iframe>`, URL-scheme allowlist) before it ever
  reaches a visitor's browser.

### Key files

| Path                          | Purpose                                  |
| ----------------------------- | ---------------------------------------- |
| `prisma/schema.prisma`        | `User`, `Site`, `Post` models            |
| `lib/auth.ts`                 | Password hashing + JWT sessions          |
| `lib/actions.ts`              | Server actions (auth, site & post CRUD)  |
| `lib/markdown.ts`             | Markdown → sanitized HTML                |
| `app/api/v1/posts/…`          | Public, CORS-enabled content API         |
| `public/embed.js`             | The snippet customers paste              |
| `public/demo.html`            | A pretend customer site for testing      |
| `components/PostEditor.tsx`   | Markdown editor with live preview        |

## Deploying to production (Vercel)

SQLite is great locally but doesn't persist on Vercel's filesystem. For
production:

1. Provision a Postgres database (Neon via the Vercel Marketplace, etc.).
2. In `prisma/schema.prisma`, change the datasource provider to `postgresql`.
3. Set env vars (see `.env.example`): `DATABASE_URL`, `AUTH_SECRET`, and
   `BLOB_READ_WRITE_TOKEN` (for image uploads — the Vercel filesystem is read-only).
4. `npx prisma migrate deploy` on deploy, then `npm run build`.

Connected workflow: push this repo to GitHub and import it into Vercel — every push
to the main branch then deploys automatically (and PRs get preview URLs).

## SEO note (important for a content product)

The embed renders **client-side**, which is fine for users but weaker for search
engines than server-rendered HTML. Recommended next steps for max SEO:

- **Server-rendered include** — an endpoint that returns ready-to-index HTML the
  customer's server fetches and inlines.
- **WordPress plugin** — fetches the API and renders posts server-side within the
  theme (best SEO for the large WordPress segment).
- **Sitemap endpoint** per site so crawlers discover every post URL.

The data model and public API are already structured to support all three.
