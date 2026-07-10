"use client";

import { useState, useTransition } from "react";
import {
  CheckCircleIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react/dist/ssr";
import { setSiteBlogUrl, verifySiteConnectionAction } from "@/lib/actions";
import { blogPathFromUrl } from "@/lib/paths";
import CopyButton from "@/components/CopyButton";

function originOf(u: string): string {
  try {
    return new URL(u).origin;
  } catch {
    return u.replace(/\/[^/]*$/, "").replace(/\/+$/, "");
  }
}

function StepHead({
  n,
  done,
  title,
  desc,
}: {
  n: number;
  done: boolean;
  title: string;
  desc?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
          done ? "bg-brand text-white" : "bg-zinc-100 text-zinc-500"
        }`}
      >
        {done ? <CheckCircleIcon size={16} weight="fill" /> : n}
      </span>
      <div className="min-w-0">
        <h4 className="font-semibold text-zinc-900">{title}</h4>
        {desc && <p className="mt-0.5 text-xs text-zinc-500">{desc}</p>}
      </div>
    </div>
  );
}

export default function SiteConnectionWizard({
  siteId,
  publicKey,
  baseUrl,
  blogBaseUrl,
  verified,
}: {
  siteId: string;
  publicKey: string;
  baseUrl: string;
  blogBaseUrl?: string | null;
  verified: boolean;
}) {
  const [savedUrl, setSavedUrl] = useState(blogBaseUrl ?? "");
  const [url, setUrl] = useState(blogBaseUrl ?? "");
  const [isSaving, startSave] = useTransition();
  const [saveError, setSaveError] = useState("");

  const [isVerifying, startVerify] = useTransition();
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; msg: string } | null>(
    verified ? { ok: true, msg: "Connected." } : null
  );

  const step1Done = Boolean(savedUrl);
  const step3Done = verifyResult?.ok ?? false;
  const basePath = blogPathFromUrl(savedUrl);
  const proxyBase = `${baseUrl}/sites/${publicKey}/blog`;
  const dirty = url.trim().replace(/\/+$/, "") !== savedUrl;

  const proxySnippet = `// next.config.js
async rewrites() {
  return [
    { source: "${basePath}", destination: "${proxyBase}" },
    { source: "${basePath}/:path*", destination: "${proxyBase}/:path*" },
  ];
}`;

  const nextjsSnippet = `// app${basePath}/[slug]/page.tsx
import { notFound } from "next/navigation";
import { CMSBlogPost } from "@/components/CMSBlog";

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const res = await fetch(
    "${baseUrl}/api/v1/posts/" + slug + "?site=${publicKey}",
    { next: { revalidate: 60 } }
  );
  if (!res.ok) notFound();
  const { site, post } = await res.json();
  return <CMSBlogPost site={site} post={post} basePath="${basePath}" />;
}`;

  function save() {
    setSaveError("");
    const next = url.trim().replace(/\/+$/, "");
    startSave(async () => {
      const res = await setSiteBlogUrl(siteId, next);
      if (res?.ok) {
        setSavedUrl(next);
        setVerifyResult(null); // path changed — re-verify
      } else {
        setSaveError(res?.error ?? "Could not save.");
      }
    });
  }

  function verify() {
    setVerifyResult(null);
    startVerify(async () => {
      const res = await verifySiteConnectionAction(siteId, originOf(savedUrl));
      setVerifyResult(
        res.ok
          ? { ok: true, msg: res.message ?? "Connected." }
          : { ok: false, msg: res.error ?? "Not detected yet." }
      );
    });
  }

  return (
    <section className="card card-pad space-y-6">
      <div>
        <h3 className="text-base font-bold text-zinc-900">Connect your site</h3>
        <p className="mt-1 text-sm text-zinc-500">
          Three steps: tell us where your content lives, add the snippet, then verify.
        </p>
      </div>

      {/* Step 1 — exact URL */}
      <div className="space-y-3 border-t border-zinc-100 pt-5">
        <StepHead
          n={1}
          done={step1Done}
          title="Where should your content appear?"
          desc="The exact page URL where your blog, articles, or knowledge hub live."
        />
        <div className="flex flex-col gap-2 pl-10 sm:flex-row">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://yoursite.com/knowledge-hub"
            className="input flex-1 text-sm"
          />
          <button
            type="button"
            onClick={save}
            disabled={isSaving || !url.trim() || (!dirty && step1Done)}
            className="btn btn-primary shrink-0"
          >
            {isSaving ? (
              <>
                <span className="spinner" /> Saving…
              </>
            ) : step1Done && !dirty ? (
              "Saved"
            ) : (
              "Save & continue"
            )}
          </button>
        </div>
        {saveError && <p className="pl-10 text-xs text-red-600">{saveError}</p>}
        {step1Done && !dirty && (
          <p className="pl-10 text-xs text-zinc-500">
            Posts will publish under{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-brand">{basePath}</code>{" "}
            on your domain.
          </p>
        )}
      </div>

      {/* Step 2 — method */}
      <div className={`space-y-3 border-t border-zinc-100 pt-5 ${step1Done ? "" : "opacity-50"}`}>
        <StepHead
          n={2}
          done={false}
          title="Add this to your site"
          desc={`Reverse proxy is simplest — posts render at ${basePath}/{slug} with no page code.`}
        />
        {step1Done ? (
          <div className="space-y-3 pl-10">
            <div className="relative">
              <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 pr-20 text-[11px] font-mono leading-relaxed text-zinc-200">
                <code>{proxySnippet}</code>
              </pre>
              <div className="absolute right-2 top-2">
                <CopyButton text={proxySnippet} label="Copy" className="btn btn-secondary btn-sm" />
              </div>
            </div>
            <details className="group">
              <summary className="cursor-pointer select-none text-xs font-medium text-zinc-500 hover:text-brand">
                Prefer to render it yourself? Next.js SSR route
              </summary>
              <div className="relative mt-2">
                <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 pr-20 text-[11px] font-mono leading-relaxed text-zinc-200">
                  <code>{nextjsSnippet}</code>
                </pre>
                <div className="absolute right-2 top-2">
                  <CopyButton text={nextjsSnippet} label="Copy" className="btn btn-secondary btn-sm" />
                </div>
              </div>
            </details>
            <p className="text-xs text-zinc-400">
              Deploy the change, then move to step 3.
            </p>
          </div>
        ) : (
          <p className="pl-10 text-xs text-zinc-400">Complete step 1 to see your snippet.</p>
        )}
      </div>

      {/* Step 3 — verify */}
      <div className={`space-y-3 border-t border-zinc-100 pt-5 ${step1Done ? "" : "opacity-50"}`}>
        <StepHead
          n={3}
          done={step3Done}
          title="Verify the connection"
          desc="Once deployed, we'll check that your content renders on your domain."
        />
        <div className="pl-10">
          <button
            type="button"
            onClick={verify}
            disabled={isVerifying || !step1Done}
            className="btn btn-primary btn-sm"
          >
            {isVerifying ? (
              <>
                <span className="spinner" /> Checking…
              </>
            ) : (
              <>
                <MagnifyingGlassIcon size={15} /> Verify connection
              </>
            )}
          </button>
          {verifyResult && (
            <div
              className={`mt-3 rounded-xl border p-3 text-xs ${
                verifyResult.ok
                  ? "border-green-200 bg-green-50 text-green-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              <p className="font-semibold">
                {verifyResult.ok ? "Connected" : "Not detected yet"}
              </p>
              <p className="mt-0.5 leading-relaxed">{verifyResult.msg}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
