import PricingTable from "@/components/PricingTable";
import { PageHero } from "@/components/marketing/ui";

export default function Pricing() {
  return (
    <>
      <PageHero
        label="Pricing"
        title="Fair plans for teams of all sizes."
        subtitle="Pick a plan and a billing cycle. Longer commitments cost less, and you can move between tiers whenever your content grows."
      />
      <section className="px-6 py-16">
        <div className="mx-auto max-w-[1000px]">
          <PricingTable />
        </div>
      </section>
    </>
  );
}
