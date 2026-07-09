#!/usr/bin/env node
// Seed the local filesystem content store with a few sample posts so the
// dashboard has something to show in dev. Safe to re-run (overwrites samples).
// Usage:  npm run seed
import { promises as fs } from "fs";
import path from "path";

const BASE = process.env.CONTENT_DIR || "./content-local";

const files = [
  {
    p: "content/blog/2026-07-09-welcome-to-publish.md",
    body: `---
title: Welcome to Publish
description: A no-code, SEO-first way to add a blog to a website you already own.
date: "2026-07-09"
tags:
  - announcement
  - product
author: The Team
cover: /assets/uploads/sample-cover.png
coverAlt: Publish dashboard
draft: false
---

# Welcome 👋

This page is served by **Publish**. It was written in a simple editor, saved as a
Markdown file in your own repository, and rendered to static HTML.

## Why it exists

- Your marketing team publishes without touching code.
- Every page is SEO-complete out of the box.
- Content lives in your repo — no lock-in, fully reversible.
`,
  },
  {
    p: "content/articles/2026-07-05-static-first-seo.md",
    body: `---
title: Why static-first is the SEO cheat code
description: Pre-rendered HTML is the single biggest lever for rankings, speed, and reliability.
date: "2026-07-05"
tags:
  - seo
  - performance
draft: false
faq:
  - q: Does static output help Core Web Vitals?
    a: Yes — there is no render-blocking content JS, so pages paint fast and stay stable.
---

## The short version

Search engines and users both reward pages that arrive fast and complete. Static
HTML does exactly that.
`,
  },
  {
    p: "content/blog/2026-07-08-draft-example.md",
    body: `---
title: A draft that stays hidden
description: Drafts are editable and previewable, but never built to the public site.
date: "2026-07-08"
draft: true
---

This one is a draft. It should never appear on the live site until it is published.
`,
  },
];

for (const f of files) {
  const abs = path.join(BASE, f.p);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, f.body, "utf8");
  console.log("seeded", f.p);
}
console.log(`\nDone. ${files.length} sample posts written under ${BASE}/`);
