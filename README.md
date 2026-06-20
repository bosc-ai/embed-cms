# EmbedCMS

Publish blog posts, articles, case studies, and resources from one dashboard — they appear instantly on any website with a single copy-paste snippet. No replatforming, no plugins, no rebuild.

Works with **WordPress**, **Webflow**, **Squarespace**, **Wix**, **Ghost**, **Shopify**, or any site that accepts raw HTML.

```
┌────────────────┐        ┌─────────────────┐        ┌──────────────────────┐
│  Dashboard     │ writes │  EmbedCMS API   │  reads │  Customer's website  │
│  (this app)    │───────▶│  /api/v1/posts  │◀───────│  <script>embed.js    │
└────────────────┘        └─────────────────┘        └──────────────────────┘
        publish here  ───────────────────────────────▶  appears there instantly
```

---

## How it works

1. **You write** — Create and publish content in the EmbedCMS dashboard.
2. **They paste** — Your customer drops two lines of HTML into their site once.
3. **Everyone reads** — Published content appears live on their site automatically.

That's it. The customer never touches the snippet again.

---

## Live demo

```
http://YOUR_HOST/demo.html?site=pub_demo
```

Dashboard login for the demo: `demo@beegru.com` / `password123`

---

## Quick start

### 1. Sign up

Go to your hosted EmbedCMS URL and create an account at `/signup`.

### 2. Create a site

After login, click **New site** and fill in:

- **Site name** — e.g. "Acme Blog"
- **Domain** — e.g. `www.acme.com` (used for RSS and sitemap link generation)
- **Content path** — path on the customer's site where the embed lives, e.g. `/resources`
- **Theme color** — accent color used by the embedded widget

### 3. Copy and paste the snippet

From the site detail page, copy the embed snippet and paste it into any page of the target website. Published posts appear immediately — no further configuration needed.

---

## Embedding on your website

### The snippet

```html
<!-- EmbedCMS: paste where your content should appear -->
<div id="embedcms-content"></div>
<script
  src="https://YOUR_HOST/embed.js"
  data-site="pub_xxxxxxxx"
  data-target="#embedcms-content"
></script>
```

Replace `YOUR_HOST` with your EmbedCMS URL and `pub_xxxxxxxx` with your site's public key (shown in the dashboard).

---

### Plain HTML

Paste the snippet just before `</body>`:

```html
<body>
  <!-- existing page content -->

  <div id="embedcms-content"></div>
  <script
    src="https://YOUR_HOST/embed.js"
    data-site="pub_xxxxxxxx"
    data-target="#embedcms-content"
  ></script>
</body>
```

---

### WordPress

**Option A — Block editor (Gutenberg)**

1. Edit the page where you want content to appear.
2. Add a **Custom HTML** block.
3. Paste the full snippet inside it.
4. Publish / Update.

**Option B — Theme editor**

1. Go to **Appearance → Theme File Editor**.
2. Open the template for the target page (e.g. `page.php`).
3. Paste the snippet in the layout where the feed should appear.
4. Save.

---

### Webflow

1. Open the page in the Webflow Designer.
2. Drag an **Embed** component onto the canvas.
3. Double-click it and paste the snippet.
4. Click **Save & Close**, then publish.

---

### Squarespace

1. Edit the page in Squarespace.
2. Add a **Code** block at the desired location.
3. Paste the snippet into the code block.
4. Save and publish.

---

### Wix

1. In the Wix Editor, click **Add → Embed → Custom Embeds → Embed HTML**.
2. Click **Enter Code** and paste the snippet.
3. Resize/position the widget, then publish.

---

### Ghost

1. Go to **Settings → Code injection**.
2. Paste the snippet into **Site Footer**.
3. Save.

Alternatively, use an **HTML card** inside a specific Ghost page.

---

### Any other platform

If the platform lets you insert raw HTML on a page, the snippet works. The `<div>` is the mount point; the `<script>` loads and renders content inside it.

---

## What the embed gives you out of the box

From a **single `<head>` script**, the widget renders a complete content section — no pages to build, nothing for the customer to wire up:

- **List view** — responsive card grid (or list) with cover, type, title, excerpt, tags, date, reading time, author
- **Live search** — debounced full-text search box
- **Filters** — type tabs and tag chips, auto-derived from the published library
- **Single-post view** — full article with cover, tags, share buttons (copy link, X, LinkedIn, WhatsApp) and **"More to read"** related posts
- **Deep links + back/forward** — each post gets a shareable `?post=slug` URL
- **SEO on the fly** — sets `<title>`, meta description, Open Graph, Twitter Card, canonical, and **JSON-LD `Article` structured data** per post
- **Light / dark / auto** theming, accent color inherited from your site settings
- **Loading skeletons**, empty states, and graceful errors
- Zero dependencies, ~12 KB, works on any site

## Embed script attributes

| Attribute | Required | Default | Description |
|-----------|----------|---------|-------------|
| `data-site` | Yes | — | Your public site key (`pub_xxx`) from the dashboard |
| `data-target` | No | auto-creates a container | CSS selector for the mount element. If omitted (or in `<head>`), the widget creates its own container |
| `data-type` | No | all types | Lock to one content type: `blog`, `article`, `case-study`, or `resource` (also hides the type tabs) |
| `data-view` | No | `grid` | `grid` or `list` layout |
| `data-search` | No | `true` | Show the search box (`false` to hide) |
| `data-filters` | No | `true` | Show type/tag filter chips (`false` to hide) |
| `data-limit` | No | `9` | Posts per page (Load more fetches the next page) |
| `data-param` | No | `post` | URL query param for single-post deep links (e.g. `?post=my-article`) |
| `data-accent` | No | site theme color | Override the accent color (any CSS color) |
| `data-heading` | No | — | Optional heading rendered above the list |
| `data-theme` | No | `light` | `light`, `dark`, or `auto` (follows the visitor's OS) |

**Tip — multiple embeds on one site:** Use `data-type` to split content by section. A blog page shows `blog`, a resources page shows `case-study` — both pull from the same EmbedCMS site key.

```html
<!-- /blog page -->
<script src="https://YOUR_HOST/embed.js"
  data-site="pub_xxxxxxxx"
  data-type="blog"
  data-target="#blog-feed"></script>

<!-- /resources page -->
<script src="https://YOUR_HOST/embed.js"
  data-site="pub_xxxxxxxx"
  data-type="case-study"
  data-target="#resources-feed"></script>
```

The embed renders a **card grid** (list view) and, when `?post=<slug>` appears in the URL, a **full single-post view** — all client-side with no routing changes on the host site.

---

## Content types

| Type | When to use |
|------|-------------|
| `blog` | Regular blog posts, news, company updates |
| `article` | Long-form editorial or thought leadership |
| `case-study` | Customer success stories, before/after |
| `resource` | Guides, whitepapers, how-tos |

The type is shown as a label on each content card and can be filtered with `data-type` on the embed or `type=` on the API.

---

## Features

- **Editor** — Markdown with a formatting toolbar (bold, italic, headings, links, images, code blocks, lists, blockquotes) and live reading-time counter.
- **Scheduled publishing** — Set a future publish date; the post goes live automatically when the time arrives. No cron job needed.
- **Draft mode** — Save without publishing. Drafts are never visible to visitors.
- **Tags** — Comma-separated, shown as chips on cards, filterable via the API.
- **Cover images** — Upload or paste a URL. Shown at the top of post cards.
- **Reading time** — Auto-calculated (~200 wpm) and displayed on every post.
- **SEO fields** — Per-post meta title and meta description override the defaults.
- **OG meta tags** — `og:title`, `og:description`, `og:image`, and `og:type` are injected into the host page when a visitor views a single post.
- **RSS feed** — Standard RSS 2.0 at `/api/v1/feeds/rss?site=KEY`.
- **XML sitemap** — Submit to Google Search Console at `/api/v1/feeds/sitemap?site=KEY`.
- **Multiple sites** — One account can manage content for any number of websites, each with its own embed key and accent color.
- **XSS-safe** — All Markdown is rendered and sanitized server-side. `<script>` tags, event handlers, and dangerous URL schemes are stripped before content ever reaches a visitor's browser.

---

## API reference

All public endpoints require `?site=YOUR_PUBLIC_KEY` and respond with `Access-Control-Allow-Origin: *`.

### List posts

```
GET /api/v1/posts?site=KEY
```

| Param | Description |
|-------|-------------|
| `site` | Public site key (required) |
| `type` | Filter by content type: `blog`, `article`, `case-study`, `resource` |
| `tag` | Filter posts that include this tag |
| `q` | Full-text search across title, excerpt, and tags |
| `page` | Page number (default `1`) |
| `limit` | Posts per page (default `12`) |

```bash
curl "https://YOUR_HOST/api/v1/posts?site=pub_xxxxxxxx&type=blog&limit=6"
```

```json
{
  "posts": [
    {
      "id": "...",
      "title": "Welcome to our blog",
      "slug": "welcome-to-our-blog",
      "excerpt": "We just launched...",
      "coverImage": "https://...",
      "type": "blog",
      "tags": ["announcement", "product"],
      "publishedAt": "2026-06-14T10:00:00.000Z",
      "readingTime": 2,
      "author": "Demo User"
    }
  ],
  "total": 3,
  "page": 1,
  "hasMore": false,
  "site": { "name": "Acme Blog", "themeColor": "#4f46e5" }
}
```

### Single post

```
GET /api/v1/posts/:slug?site=KEY
```

```bash
curl "https://YOUR_HOST/api/v1/posts/welcome-to-our-blog?site=pub_xxxxxxxx"
```

```json
{
  "post": {
    "id": "...",
    "title": "Welcome to our blog",
    "slug": "welcome-to-our-blog",
    "excerpt": "We just launched...",
    "coverImage": "https://...",
    "type": "blog",
    "tags": ["announcement", "product"],
    "publishedAt": "2026-06-14T10:00:00.000Z",
    "readingTime": 2,
    "author": "Demo User",
    "contentHtml": "<h1>Welcome...</h1><p>...</p>",
    "seo": {
      "title": "Welcome — Acme Blog",
      "description": "Our new content hub."
    }
  }
}
```

`contentHtml` is sanitized server-side and safe to inject directly into the DOM.

### Facets (types & tags)

```
GET /api/v1/meta?site=KEY
```

Returns the content types and tags in use (with counts) — powers the embed's filter chips.

```json
{
  "site": { "name": "Acme Blog", "themeColor": "#4f46e5" },
  "total": 3,
  "types": [{ "type": "blog", "count": 1 }, { "type": "article", "count": 1 }],
  "tags": [{ "tag": "seo", "count": 1 }, { "tag": "growth", "count": 1 }]
}
```

### RSS feed

```
GET /api/v1/feeds/rss?site=KEY
```

Returns RSS 2.0. Requires the site's **domain** to be configured in the dashboard.

### XML sitemap

```
GET /api/v1/feeds/sitemap?site=KEY
```

Returns a `<urlset>` XML sitemap of all published posts. Submit the URL to Google Search Console or Bing Webmaster Tools.

### Upload (authenticated)

```
POST /api/uploads
```

Requires a valid session cookie. Used by the dashboard editor — not intended for public access.

---

## Local development

```bash
git clone https://github.com/bosc-ai/embed-cms
cd embed-cms

cp .env.example .env
# Edit .env:
#   DATABASE_URL is already set for SQLite
#   AUTH_SECRET: generate with: openssl rand -hex 32

npm install
npm run db:migrate   # creates the SQLite database and applies the schema
npm run db:seed      # seeds demo account + sample posts
npm run dev          # starts at http://localhost:3000
```

Open the demo to verify everything works:

```
http://localhost:3000/demo.html?site=pub_demo
```

Login: `demo@beegru.com` / `password123`

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | `file:./dev.db` for local SQLite. Postgres URL for production: `postgresql://user:pass@host/db?sslmode=require` |
| `AUTH_SECRET` | Yes | 32-byte random hex string used to sign session cookies. Generate: `openssl rand -hex 32` |
| `BLOB_READ_WRITE_TOKEN` | No | Vercel Blob token. Required in production — Vercel's filesystem is read-only, so image uploads need Blob storage. |

---

## Deploying to Vercel

### 1. Push to GitHub

```bash
git remote add origin https://github.com/YOUR_ORG/embed-cms
git push -u origin main
```

### 2. Import into Vercel

Go to [vercel.com/new](https://vercel.com/new) and import the repo. Vercel auto-detects Next.js — no extra config needed.

### 3. Add a Postgres database

In the Vercel project → **Storage** → **Create Database** → choose **Neon** (Serverless Postgres, free tier available). Connect it to all environments. Vercel automatically sets `DATABASE_URL` in your project env vars.

### 4. Set AUTH_SECRET

```bash
vercel env add AUTH_SECRET production
vercel env add AUTH_SECRET preview
vercel env add AUTH_SECRET development
```

Paste the output of `openssl rand -hex 32` when prompted.

### 5. Switch Prisma to Postgres

In `prisma/schema.prisma`, change one line:

```diff
-  provider = "sqlite"
+  provider = "postgresql"
```

Commit and push.

### 6. Run the production migration

```bash
vercel env pull .env.local        # pulls DATABASE_URL to your local machine
npx prisma migrate deploy         # applies migrations to the production DB
```

### 7. Deploy

```bash
git push origin main
```

Every push to `main` triggers an automatic production deploy. Pull requests get isolated preview URLs automatically.

### 8. (Optional) Enable image uploads

In the Vercel project → **Storage** → **Create Database** → choose **Blob**. Connect it to the project. Vercel sets `BLOB_READ_WRITE_TOKEN` automatically — image uploads will then route to Blob storage instead of the local filesystem.

---

## Database scripts

| Script | What it does |
|--------|-------------|
| `npm run db:migrate` | Create/apply migrations in dev (SQLite) |
| `npm run db:seed` | Seed demo account and sample posts |
| `npm run db:studio` | Open Prisma Studio (visual database browser) |
| `npm run db:reset` | Wipe and re-apply all migrations + seed |

---

## Architecture

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | SQLite (dev) / PostgreSQL (prod) via Prisma v6 |
| Auth | bcryptjs passwords + jose JWT session cookies (30-day, httpOnly) |
| Markdown | marked + sanitize-html |
| Image storage | Local filesystem (dev) / Vercel Blob (prod) |
| Embed script | Vanilla JS, zero dependencies |

### Key files

| Path | Purpose |
|------|---------|
| `prisma/schema.prisma` | `User`, `Site`, `Post` data models |
| `lib/auth.ts` | Password hashing + JWT session handling |
| `lib/actions.ts` | Server actions: auth, site & post CRUD |
| `lib/markdown.ts` | Markdown → sanitized HTML |
| `lib/storage.ts` | Image upload — auto-selects local vs Vercel Blob |
| `app/api/v1/posts/…` | Public, CORS-enabled content API |
| `public/embed.js` | The snippet customers paste — vanilla JS |
| `public/demo.html` | Pretend customer site for local testing |
| `components/PostEditor.tsx` | Markdown editor with toolbar and SEO fields |
| `prisma/seed.ts` | Seeds demo data |
| `test/deep-test.mjs` | 30-assertion end-to-end integration test |

---

## Security

- Passwords hashed with bcrypt (cost 10).
- Sessions use signed HS256 JWT in an `httpOnly` secure cookie (30-day expiry).
- All Markdown content is sanitized server-side before being served. `<script>`, `<iframe>`, and event-handler attributes are stripped. Only `http`, `https`, `mailto`, and `data` URL schemes are allowed.
- The embed script uses HTML entity encoding for all dynamic text — no raw string injection into the DOM.
- Public API endpoints are read-only. Write access (uploads, post CRUD) requires a valid session cookie.

---

## SEO note

The default embed renders **client-side**, which works well for visitors but is weaker for search-engine crawlers than server-rendered HTML. For stronger SEO:

- Submit the per-site **XML sitemap** (`/api/v1/feeds/sitemap?site=KEY`) to Google Search Console so crawlers discover every post URL.
- Subscribe to the **RSS feed** on content aggregators.
- The public API (`contentHtml` field) is structured to support a server-side include or a native CMS plugin if you want fully crawlable HTML in the future.
