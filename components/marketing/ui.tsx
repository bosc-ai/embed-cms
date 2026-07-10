import Link from "next/link";
import CopyButton from "@/components/CopyButton";

/* Shared light "Quiet Ledger" building blocks for every marketing page, so the
   whole site stays visually consistent. */

export function PageHero({
  label,
  title,
  subtitle,
}: {
  label?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
}) {
  return (
    <section className="border-b border-[#ececec] px-6 pb-14 pt-20 text-center sm:pt-24">
      <div className="mx-auto max-w-[760px]">
        {label && <p className="ledger-label text-[#167a45]">{label}</p>}
        <h1 className="mt-3 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[46px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mx-auto mt-5 max-w-[580px] text-[17px] leading-[1.6] text-[#52525b]">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}

export function Section({
  children,
  band,
  bordered,
  width = "1000px",
  className = "",
}: {
  children: React.ReactNode;
  band?: boolean;
  bordered?: boolean;
  width?: string;
  className?: string;
}) {
  return (
    <section
      className={`px-6 py-16 ${band ? "bg-[#fafaf9]" : ""} ${bordered ? "border-b border-[#ececec]" : ""} ${className}`}
    >
      <div className="mx-auto" style={{ maxWidth: width }}>
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({
  label,
  title,
  subtitle,
  center,
}: {
  label?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  center?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-[560px] text-center" : ""}>
      {label && <p className="ledger-label text-[#167a45]">{label}</p>}
      <h2 className="mt-3 text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-[#18181b] sm:text-[32px]">
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-3 text-[15px] leading-[1.6] text-[#71717a] ${center ? "mx-auto max-w-[520px]" : ""}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-[#e4e4e7] bg-white p-6 transition hover:border-[#c9c9cd] ${className}`}
    >
      {children}
    </div>
  );
}

export function FeatureCard({
  title,
  children,
  n,
}: {
  title: string;
  children: React.ReactNode;
  n?: string;
}) {
  return (
    <Card>
      {n && <span className="num text-[22px] font-bold text-brand">{n}</span>}
      <h3 className={`text-[15px] font-bold text-[#18181b] ${n ? "mt-3" : ""}`}>{title}</h3>
      <p className="mt-2 text-[13.5px] leading-[1.6] text-[#71717a]">{children}</p>
    </Card>
  );
}

export function CodeCard({ label, code }: { label?: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-[#e4e4e7] bg-white">
      <div className="flex items-center justify-between border-b border-[#ececec] bg-[#fafaf9] px-3.5 py-2">
        <span className="num text-[11px] text-[#a1a1aa]">{label ?? "snippet"}</span>
        <CopyButton
          text={code}
          label="copy"
          className="num cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold text-[#167a45] hover:text-[#0e5c33]"
        />
      </div>
      <pre className="m-0 overflow-x-auto p-4 num text-[12px] leading-[1.7] text-[#3f3f46]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function CTA({
  title,
  subtitle,
  href = "/signup",
  label = "Create free account",
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  href?: string;
  label?: string;
}) {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-[620px] rounded-2xl border border-[#e4e4e7] bg-[#fafaf9] px-6 py-12 text-center">
        <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#18181b]">{title}</h2>
        {subtitle && <p className="mx-auto mt-2 max-w-[440px] text-[14px] text-[#71717a]">{subtitle}</p>}
        <Link
          href={href}
          className="mt-6 inline-flex rounded-lg bg-brand px-6 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#1c8a4e]"
        >
          {label}
        </Link>
      </div>
    </section>
  );
}

/** Legal/prose shell — one consistent frame for privacy/terms/refunds/delivery. */
export function LegalShell({
  title,
  updated,
  children,
}: {
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="px-6 py-20">
      <div className="mx-auto max-w-[720px]">
        <p className="ledger-label text-[#167a45]">Legal</p>
        <h1 className="mt-3 text-[34px] font-bold tracking-[-0.03em] text-[#18181b]">{title}</h1>
        {updated && <p className="mt-2 num text-[12px] text-[#a1a1aa]">Last updated {updated}</p>}
        <div className="legal-prose mt-10">{children}</div>
      </div>
    </div>
  );
}
