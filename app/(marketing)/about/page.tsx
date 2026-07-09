export default function About() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">About Us</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Simplicity in headless content management.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            We are building the simplest way to write and distribute blog content across any website.
          </p>
        </div>

        {/* About content */}
        <div className="max-w-2xl mx-auto text-base leading-relaxed text-zinc-400 space-y-6">
          <p>
            Traditionally, setting up a blog for a website required either moving to a bulky monolith like WordPress, or spending days writing complex headless API sync logic and styling blog grids from scratch.
          </p>
          <p>
            <strong className="text-white">EmbedCMS</strong> solves this problem by offering a lightweight, extremely flexible headless CMS. You get a distraction-free text editor to write content, and a simple copy-paste script tag to display your feed instantly.
          </p>
          <p>
            Whether you are a developer looking for JSON endpoints or a creator needing a quick widget, EmbedCMS is designed to blend perfectly with your website&apos;s layouts in seconds.
          </p>
        </div>
      </div>
    </div>
  );
}
