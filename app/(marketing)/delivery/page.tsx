export default function Delivery() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-extrabold tracking-tight text-white">Delivery Policy</h1>
          <p className="mt-4 text-sm text-zinc-500">Last updated: July 8, 2026</p>
        </div>

        <div className="max-w-2xl mx-auto text-base leading-relaxed text-zinc-400 space-y-6">
          <h2 className="text-xl font-bold text-white">1. Instant Provisioning</h2>
          <p>All premium plan features, API endpoints, and custom CNAME domains are provisioned immediately upon transaction confirmation.</p>
          
          <h2 className="text-xl font-bold text-white pt-4">2. Content Delivery Network (CDN)</h2>
          <p>EmbedCMS caches public JSON API responses and JavaScript embeds globally. Content additions or modifications compile and clear CDN caches within 5 to 10 seconds.</p>

          <h2 className="text-xl font-bold text-white pt-4">3. Webhook Delivery</h2>
          <p>Our backend server delivers webhook POST requests asynchronously. In case of network errors or server failures on your host, we retry delivery 3 times at exponential backoff intervals.</p>
        </div>
      </div>
    </div>
  );
}
