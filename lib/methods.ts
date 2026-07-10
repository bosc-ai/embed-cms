// Client-safe catalogue of integration methods + the stacks we detect. Shared
// by the connection wizard (client) and the detection action (server).

export type SiteStack =
  | "nextjs"
  | "gatsby"
  | "astro"
  | "wordpress"
  | "webflow"
  | "wix"
  | "squarespace"
  | "shopify"
  | "react"
  | "html"
  | "unknown";

export type MethodKey = "proxy" | "nextjs" | "widget" | "api";

export const STACK_LABEL: Record<SiteStack, string> = {
  nextjs: "Next.js",
  gatsby: "Gatsby",
  astro: "Astro",
  wordpress: "WordPress",
  webflow: "Webflow",
  wix: "Wix",
  squarespace: "Squarespace",
  shopify: "Shopify",
  react: "React (single-page app)",
  html: "static HTML",
  unknown: "your website",
};

export type MethodStep = { title: string; code?: string; note?: string };
export type MethodDef = {
  key: MethodKey;
  name: string;
  bestFor: string;
  steps: MethodStep[];
};

/** Build the four methods with the customer's own path/keys baked in. */
export function buildMethods(ctx: {
  baseUrl: string;
  publicKey: string;
  basePath: string;
}): Record<MethodKey, MethodDef> {
  const { baseUrl, publicKey, basePath } = ctx;
  const proxyBase = `${baseUrl}/sites/${publicKey}/blog`;

  const rewrites = `// next.config.js
async rewrites() {
  return [
    { source: "${basePath}", destination: "${proxyBase}" },
    { source: "${basePath}/:path*", destination: "${proxyBase}/:path*" },
  ];
}`;

  const listRoute = `// app${basePath}/page.tsx
import { CMSBlogIndex } from "@/components/CMSBlog";

export default async function Page() {
  const res = await fetch("${baseUrl}/api/v1/posts?site=${publicKey}", {
    next: { revalidate: 60 },
  });
  const { site, posts } = await res.json();
  return <CMSBlogIndex site={site} posts={posts} basePath="${basePath}" />;
}`;

  const postRoute = `// app${basePath}/[slug]/page.tsx
import { notFound } from "next/navigation";
import { CMSBlogPost } from "@/components/CMSBlog";

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const res = await fetch(
    "${baseUrl}/api/v1/posts/" + slug + "?site=${publicKey}",
    { next: { revalidate: 60 } }
  );
  if (!res.ok) notFound();
  const { site, post } = await res.json();
  return <CMSBlogPost site={site} post={post} basePath="${basePath}" />;
}`;

  const scriptTag = `<script
  src="${baseUrl}/embed.js"
  data-site="${publicKey}"
  data-target="#embedcms-content"
  defer
></script>`;

  return {
    proxy: {
      key: "proxy",
      name: "Reverse proxy",
      bestFor: "Next.js, Astro, Gatsby, Nginx — best SEO, no page code.",
      steps: [
        { title: "Open your framework config (e.g. next.config.js)." },
        {
          title: `Add these rewrites so ${basePath} points at your hosted blog.`,
          code: rewrites,
          note: "Nginx: proxy_pass to the same destination. Vercel: use the rewrites array in vercel.json.",
        },
        {
          title: `Deploy. Posts now render at ${basePath}/{slug} on your own domain.`,
        },
      ],
    },
    nextjs: {
      key: "nextjs",
      name: "Next.js route",
      bestFor: "Next.js sites where you want to style the pages yourself.",
      steps: [
        { title: `Create the list page at app${basePath}/page.tsx.`, code: listRoute },
        {
          title: `Create the post page at app${basePath}/[slug]/page.tsx.`,
          code: postRoute,
        },
        {
          title: "Deploy.",
          note: "Copy the CMSBlogIndex / CMSBlogPost components from your Headless API guide.",
        },
      ],
    },
    widget: {
      key: "widget",
      name: "JavaScript widget",
      bestFor: "WordPress, Webflow, Wix, Squarespace, Shopify, plain HTML — copy & paste.",
      steps: [
        {
          title: "Add a container where the blog should appear.",
          code: `<div id="embedcms-content"></div>`,
        },
        { title: "Paste this script just before </body>.", code: scriptTag },
        {
          title: "Publish the page.",
          note: "WordPress: a Custom HTML block. Webflow: an Embed element. Wix / Squarespace: a code/embed block.",
        },
      ],
    },
    api: {
      key: "api",
      name: "Headless JSON API",
      bestFor: "Any stack — you fetch and render the content yourself.",
      steps: [
        {
          title: "List published posts.",
          code: `GET ${baseUrl}/api/v1/posts?site=${publicKey}`,
        },
        {
          title: "Fetch a single post by slug.",
          code: `GET ${baseUrl}/api/v1/posts/{slug}?site=${publicKey}`,
        },
        {
          title: "Render with your own components.",
          note: "CORS is open and no API key is required.",
        },
      ],
    },
  };
}

export const METHOD_ORDER: MethodKey[] = ["proxy", "nextjs", "widget", "api"];
