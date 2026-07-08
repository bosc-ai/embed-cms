export default function Refunds() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-extrabold tracking-tight text-white">Refund Policy</h1>
          <p className="mt-4 text-sm text-zinc-500">Last updated: July 8, 2026</p>
        </div>

        <div className="max-w-2xl mx-auto text-base leading-relaxed text-zinc-400 space-y-6">
          <h2 className="text-xl font-bold text-white">1. Monthly Billing</h2>
          <p>EmbedCMS operates on a monthly billing cycle. You can cancel your subscription at any time directly in the dashboard profile section.</p>
          
          <h2 className="text-xl font-bold text-white pt-4">2. 14-Day Refund Window</h2>
          <p>If you are unsatisfied with our premium plans, you can contact developer support within 14 days of your initial payment to request a full refund.</p>

          <h2 className="text-xl font-bold text-white pt-4">3. Service Cancellation</h2>
          <p>Upon billing cancellation, your site project continues running until the end of your billing cycle. No partial refunds are calculated for mid-month cancellations.</p>
        </div>
      </div>
    </div>
  );
}
