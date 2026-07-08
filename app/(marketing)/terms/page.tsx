export default function Terms() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-extrabold tracking-tight text-white">Terms of Service</h1>
          <p className="mt-4 text-sm text-zinc-500">Last updated: July 8, 2026</p>
        </div>

        <div className="max-w-2xl mx-auto text-base leading-relaxed text-zinc-400 space-y-6">
          <h2 className="text-xl font-bold text-white">1. Subscription Plans</h2>
          <p>EmbedCMS provides a free tier and premium monthly tiers with higher limits for site projects, custom domains, and API call volumes.</p>
          
          <h2 className="text-xl font-bold text-white pt-4">2. Code Embed Acceptable Use</h2>
          <p>You are responsible for the content you host and display via our embed snippets. We do not permit spam, malware distribution, or illegal activities.</p>

          <h2 className="text-xl font-bold text-white pt-4">3. Availability &amp; SLA</h2>
          <p>While we maintain high availability CDN caching for our public REST endpoints, we do not provide structural uptime SLAs for free tier accounts.</p>
        </div>
      </div>
    </div>
  );
}
