"use client";

import React from "react";

export default function Contact() {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Inquiry sent successfully!");
  };

  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">Contact</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Get in touch with us.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            Have questions about endpoints, custom subdomain mapping, or webhook setups? We&apos;re here to help.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 max-w-4xl mx-auto items-start">
          {/* Details */}
          <div className="space-y-6">
            <h2 className="text-2xl font-extrabold text-white">Developer Support</h2>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Our core engineering team responds to developer inquiries within 24 hours.
            </p>
            <div className="text-sm text-zinc-400 space-y-2">
              <p><strong>Email:</strong> support@embedcms.com</p>
            </div>
          </div>

          {/* Form Card */}
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8">
            <h3 className="text-lg font-bold text-white mb-6">Send a message</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-zinc-200 focus:border-emerald-500 focus:outline-none"
                  placeholder="Enter name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-zinc-200 focus:border-emerald-500 focus:outline-none"
                  placeholder="Enter email"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Message / Tech Stack Details</label>
                <textarea
                  required
                  rows={4}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-zinc-200 focus:border-emerald-500 focus:outline-none"
                  placeholder="How can we help? Tell us about your website tech stack..."
                ></textarea>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-emerald-500 py-2.5 text-center text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition"
              >
                Send Inquiry
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
