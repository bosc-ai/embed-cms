import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Super-admin — platform-wide oversight.
  await prisma.user.upsert({
    where: { email: "admin@serves.in" },
    update: { role: "superadmin" },
    create: {
      email: "admin@serves.in",
      name: "Super Admin",
      role: "superadmin",
      password: await bcrypt.hash("admin@2003", 10),
    },
  });

  const user = await prisma.user.upsert({
    where: { email: "demo@beegru.com" },
    update: {},
    create: {
      email: "demo@beegru.com",
      name: "Demo User",
      password: await bcrypt.hash("password123", 10),
    },
  });

  const site = await prisma.site.upsert({
    where: { publicKey: "pub_demo" },
    update: {
      userId: user.id,
      domain: "www.acme.com",
      contentPath: "/resources",
      themeColor: "#22a45d",
    },
    create: {
      name: "Acme Blog",
      domain: "www.acme.com",
      contentPath: "/resources",
      publicKey: "pub_demo",
      themeColor: "#22a45d",
      userId: user.id,
    },
  });

  const day = 86_400_000;
  const now = Date.now();
  const posts = [
    {
      slug: "welcome-to-our-blog",
      title: "Welcome to our brand-new blog",
      type: "blog",
      status: "published",
      publishedAt: new Date(now - 1 * day),
      excerpt: "We just launched our content hub — here's what to expect.",
      tags: "announcement, product",
      metaDescription: "Our new content hub, powered by a single embed snippet.",
      coverImage:
        "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&q=60",
      content:
        "# Welcome 👋\n\nThis post is served by **EmbedCMS** and rendered on a website that only pasted a single snippet.\n\n## Why we built this\n\n- Publish once, appear anywhere\n- No replatforming\n- Works with WordPress, Webflow, or plain HTML\n\n> Content lives in one place and syncs everywhere.\n\nHappy reading!",
    },
    {
      slug: "how-acme-scaled-to-1m-users",
      title: "How Acme scaled to 1M users",
      type: "case-study",
      status: "published",
      publishedAt: new Date(now - 3 * day),
      excerpt: "A behind-the-scenes look at our growth journey.",
      tags: "growth, case-study, engineering",
      metaDescription: null,
      coverImage:
        "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=60",
      content:
        "## The challenge\n\nGrowing from 10k to 1M users in 18 months meant rethinking our stack.\n\n## What we changed\n\n1. Moved content to a headless CMS\n2. Cached aggressively at the edge\n3. Measured everything\n\nThe result: **10x faster publishing** and a happier marketing team.",
    },
    {
      slug: "5-content-trends-2026",
      title: "5 content trends to watch in 2026",
      type: "article",
      status: "published",
      publishedAt: new Date(now - 5 * day),
      excerpt: "From AI-assisted writing to embeddable content everywhere.",
      tags: "seo, trends, content",
      metaDescription: null,
      coverImage:
        "https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?w=1200&q=60",
      content:
        "## 1. Content goes embeddable\n\nTeams want to publish from one place and render anywhere.\n\n## 2. AI-assisted drafting\n\n## 3. Structured content\n\n## 4. Edge delivery\n\n## 5. Measurable ROI\n\nWhich trend matters most to you?",
    },
    {
      slug: "upcoming-product-launch",
      title: "Upcoming product launch (scheduled)",
      type: "blog",
      status: "published",
      publishedAt: new Date(now + 7 * day), // future → should stay hidden
      excerpt: "This is scheduled for next week and must NOT show yet.",
      tags: "announcement",
      metaDescription: null,
      coverImage: null,
      content: "Scheduled posts go live automatically once their date passes.",
    },
    {
      slug: "getting-started-guide",
      title: "Getting started guide (draft)",
      type: "resource",
      status: "draft",
      publishedAt: null,
      excerpt: "This one is still a draft — it should NOT appear on the site.",
      tags: null,
      metaDescription: null,
      coverImage: null,
      content: "This draft proves that unpublished posts stay hidden from visitors.",
    },
  ];

  for (const p of posts) {
    await prisma.post.upsert({
      where: { siteId_slug: { siteId: site.id, slug: p.slug } },
      update: { ...p },
      create: { ...p, siteId: site.id },
    });
  }

  console.log("Seeded:");
  console.log("  Login     → demo@beegru.com / password123");
  console.log("  Site key  → pub_demo");
  console.log("  Demo      → /demo.html?site=pub_demo");
  console.log("  Live now  → 3 posts (1 scheduled + 1 draft hidden)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
