import { PageHero, Section } from "@/components/marketing/ui";

export default function About() {
  return (
    <>
      <PageHero
        label="About us"
        title="Simplicity in headless content management."
        subtitle="We're building the simplest way to write and distribute blog content across any website."
      />
      <Section width="720px">
        <div className="space-y-5 text-[16px] leading-[1.75] text-[#3f3f46]">
          <p>
            Traditionally, setting up a blog for a website required either moving to a bulky
            monolith like WordPress, or spending days writing complex headless API sync logic and
            styling blog grids from scratch.
          </p>
          <p>
            <strong className="font-semibold text-[#18181b]">EmbedCMS</strong> solves this with a
            lightweight, extremely flexible headless CMS. You get a distraction-free editor to write
            content, and a simple copy-paste script tag to display your feed instantly.
          </p>
          <p>
            Whether you&apos;re a developer looking for JSON endpoints or a creator needing a quick
            widget, EmbedCMS is designed to blend perfectly with your website&apos;s layout in
            seconds.
          </p>
        </div>
      </Section>
    </>
  );
}
