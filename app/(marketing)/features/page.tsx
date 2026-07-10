import { PageHero, Section, FeatureCard } from "@/components/marketing/ui";

const FEATURES = [
  {
    title: "Copy-paste widget",
    desc: "Embed dynamic articles instantly on Webflow, Wix, Squarespace, or custom pages with search, categories, and overlay detail views.",
  },
  {
    title: "Headless REST API",
    desc: "Retrieve blog posts in pure JSON to build bespoke client-side feeds in React, Next.js, Gatsby, or mobile applications.",
  },
  {
    title: "Reverse proxy support",
    desc: "Serve fully server-rendered pages directly from your primary domain at your own path using Vercel or Nginx proxy setups.",
  },
  {
    title: "Webhooks & revalidation",
    desc: "Send automated POST requests to Vercel/Netlify deploy hooks or trigger on-demand Next.js route cache revalidation on edits.",
  },
  {
    title: "Distraction-free editor",
    desc: "Write beautifully formatted, high-performance articles using our intuitive, rich WYSIWYG editing dashboard.",
  },
  {
    title: "Self-contained exports",
    desc: "Download every published post as a standalone package containing raw Markdown, HTML, images, and RSS feeds anytime.",
  },
];

export default function Features() {
  return (
    <>
      <PageHero
        label="Features"
        title="Engineered for flexibility and speed."
        subtitle="EmbedCMS gives you every tool to manage content and render it on your website, exactly the way you want."
      />
      <Section>
        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {FEATURES.map((f) => (
            <FeatureCard key={f.title} title={f.title}>
              {f.desc}
            </FeatureCard>
          ))}
        </div>
      </Section>
    </>
  );
}
