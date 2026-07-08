export default function Features() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">Features</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Engineered for flexibility and speed.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            EmbedCMS gives you all the tools required to manage content and render it on your website, exactly the way you want.
          </p>
        </div>

        {/* Features list */}
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
          {[
            {
              title: "Copypaste Widget",
              desc: "Embed dynamic articles instantly on Webflow, Wix, Squarespace, or custom pages with search, categories, and overlay detail views."
            },
            {
              title: "Headless REST API",
              desc: "Retrieve blog posts in pure JSON format to build bespoke client-side feeds in React, Next.js, Gatsby, or mobile applications."
            },
            {
              title: "Reverse Proxy Support",
              desc: "Serve fully server-rendered (SSR) pages directly from your primary domain at `/blog` using Vercel or Nginx proxy setups."
            },
            {
              title: "Webhooks & Revalidation",
              desc: "Send automated POST requests to Vercel/Netlify deploy hooks or trigger on-demand Next.js route cache revalidation on edits."
            },
            {
              title: "Distraction-Free Editor",
              desc: "Write beautifully formatted, high-performance articles using our intuitive, rich WYSIWYG editing layout dashboard."
            },
            {
              title: "Self-Contained Exports",
              desc: "Download every published post as a standalone package containing raw Markdown, HTML, images, and RSS feeds anytime."
            }
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition">
              <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
              <p className="text-sm leading-relaxed text-zinc-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
