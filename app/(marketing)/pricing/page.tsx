import PricingTable from "@/components/PricingTable";

export default function Pricing() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="mb-14 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Fair plans for teams of all sizes.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-zinc-400">
            Pick a plan and a billing cycle. Longer commitments cost less, and you can move
            between tiers whenever your content grows.
          </p>
        </div>

        <PricingTable />
      </div>
    </div>
  );
}
