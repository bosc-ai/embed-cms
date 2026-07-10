"use client";

import type React from "react";

export default function Contact() {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Inquiry sent successfully!");
  };

  const field =
    "w-full rounded-lg border border-[#e4e4e7] bg-white px-3.5 py-2 text-[13px] text-[#18181b] outline-none transition placeholder:text-[#a1a1aa] focus:border-brand focus:ring-2 focus:ring-[var(--brand-tint)]";

  return (
    <>
      <section className="border-b border-[#ececec] px-6 pb-14 pt-20 text-center sm:pt-24">
        <div className="mx-auto max-w-[760px]">
          <p className="ledger-label text-[#167a45]">Contact</p>
          <h1 className="mt-3 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[46px]">
            Get in touch with us.
          </h1>
          <p className="mx-auto mt-5 max-w-[580px] text-[17px] leading-[1.6] text-[#52525b]">
            Questions about endpoints, custom subdomain mapping, or webhook setups? We&apos;re here
            to help.
          </p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-[900px] items-start gap-8 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#18181b]">
              Developer support
            </h2>
            <p className="text-[14px] leading-[1.65] text-[#71717a]">
              Our core engineering team responds to developer inquiries within 24 hours.
            </p>
            <p className="text-[14px] text-[#3f3f46]">
              <strong className="font-semibold text-[#18181b]">Email:</strong> support@embedcms.com
            </p>
          </div>

          <div className="rounded-xl border border-[#e4e4e7] bg-white p-7">
            <h3 className="mb-5 text-[15px] font-bold text-[#18181b]">Send a message</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#52525b]">Name</span>
                <input type="text" required placeholder="Your name" className={field} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#52525b]">Email</span>
                <input type="email" required placeholder="you@company.com" className={field} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#52525b]">
                  Message / tech stack details
                </span>
                <textarea
                  required
                  rows={4}
                  placeholder="How can we help? Tell us about your website tech stack…"
                  className={field}
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-brand py-2.5 text-center text-[13.5px] font-semibold text-white transition hover:bg-[#1c8a4e]"
              >
                Send inquiry
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
