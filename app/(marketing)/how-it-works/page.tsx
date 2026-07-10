import { PageHero, Section, FeatureCard, CTA } from "@/components/marketing/ui";

const STEPS = [
  {
    step: "01",
    title: "Create site & get key",
    desc: "Sign up and initialize your site project. You'll instantly receive a unique public key that authorizes your website to load your published posts.",
  },
  {
    step: "02",
    title: "Write & publish posts",
    desc: "Use our distraction-free, rich editor to draft and organize blog articles, resources, tags, custom SEO slugs, and categories.",
  },
  {
    step: "03",
    title: "Embed & serve",
    desc: "Choose your integration method — widget, headless JSON API, or reverse proxy — to display live articles on your domain instantly.",
  },
];

export default function HowItWorks() {
  return (
    <>
      <PageHero
        label="How it works"
        title="Publish content in three simple steps."
        subtitle="EmbedCMS is built to minimize development friction. Configure your site, write your posts, and render them in minutes."
      />
      <Section>
        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <FeatureCard key={s.step} n={s.step} title={s.title}>
              {s.desc}
            </FeatureCard>
          ))}
        </div>
      </Section>
      <CTA
        title="Start embedding in 2 minutes."
        subtitle="Create your account and initialize your first site blog project for free."
        label="Create free account"
      />
    </>
  );
}
