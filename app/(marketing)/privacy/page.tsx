export default function Privacy() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-extrabold tracking-tight text-white">Privacy Policy</h1>
          <p className="mt-4 text-sm text-zinc-500">Last updated: July 8, 2026</p>
        </div>

        <div className="max-w-2xl mx-auto text-base leading-relaxed text-zinc-400 space-y-6">
          <h2 className="text-xl font-bold text-white">1. Information We Collect</h2>
          <p>We collect credentials, email addresses, and site configuration parameters necessary to host and distribute your blog articles.</p>
          
          <h2 className="text-xl font-bold text-white pt-4">2. Content Ownership</h2>
          <p>Any text, images, and other assets you publish through EmbedCMS belong entirely to you. You can export and delete your data at any time.</p>

          <h2 className="text-xl font-bold text-white pt-4">3. Data Security</h2>
          <p>We encrypt database passwords and implement strict API token authorization keys to verify that only authorized request snippets can fetch your unpublished content drafts.</p>
        </div>
      </div>
    </div>
  );
}
