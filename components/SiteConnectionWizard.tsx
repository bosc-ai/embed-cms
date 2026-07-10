"use client";

import { useState, useTransition } from "react";
import {
  CheckCircleIcon,
  MagnifyingGlassIcon,
  SparkleIcon,
} from "@phosphor-icons/react/dist/ssr";
import {
  setSiteBlogUrl,
  verifySiteConnectionAction,
  detectSiteStackAction,
} from "@/lib/actions";
import { blogPathFromUrl } from "@/lib/paths";
import {
  buildMethods,
  METHOD_ORDER,
  STACK_LABEL,
  type MethodKey,
  type SiteStack,
} from "@/lib/methods";
import CopyButton from "@/components/CopyButton";

type Detection = { stack: SiteStack; recommended: MethodKey; signals: string[] };

function originOf(u: string): string {
  try {
    return new URL(u).origin;
  } catch {
    return u.replace(/\/[^/]*$/, "").replace(/\/+$/, "");
  }
}

function StepHead({
  n,
  state,
  title,
  desc,
}: {
  n: number;
  state: "done" | "active" | "pending";
  title: string;
  desc?: string;
}) {
  return (
    <div className="flex items-start gap-3.5">
      <span
        className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full text-[12px] font-bold ${
          state === "done"
            ? "bg-brand text-white"
            : state === "active"
              ? "bg-[#18181b] text-white"
              : "border-2 border-dashed border-[#d4d4d8] text-[#a1a1aa]"
        }`}
      >
        {state === "done" ? <CheckCircleIcon size={15} weight="fill" /> : n}
      </span>
      <div className="min-w-0">
        <h4 className={`text-[15px] font-bold ${state === "pending" ? "text-[#a1a1aa]" : "text-[#18181b]"}`}>
          {title}
        </h4>
        {desc && <p className="mt-0.5 text-[12px] text-[#71717a]">{desc}</p>}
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

  const [detected, setDetected] = useState<Detection | null>(null);
  const [isDetecting, startDetect] = useTransition();
  const [detectError, setDetectError] = useState("");
  const [method, setMethod] = useState<MethodKey>("proxy");

  const [isVerifying, startVerify] = useTransition();
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; msg: string } | null>(
    verified ? { ok: true, msg: "Connected." } : null
  );

  const step1Done = Boolean(savedUrl);
  const step3Done = verifyResult?.ok ?? false;
  const basePath = blogPathFromUrl(savedUrl);
  const methods = buildMethods({ baseUrl, publicKey, basePath });
  const dirty = url.trim().replace(/\/+$/, "") !== savedUrl;

  function detect(forUrl: string) {
    setDetectError("");
    startDetect(async () => {
      const res = await detectSiteStackAction(siteId, originOf(forUrl));
      if (res.ok) {
        setDetected({ stack: res.stack, recommended: res.recommended, signals: res.signals });
        setMethod(res.recommended);
      } else {
        setDetectError(res.error ?? "Could not detect your stack.");
      }
    });
  }

  function save() {
    setSaveError("");
    const next = url.trim().replace(/\/+$/, "");
    startSave(async () => {
      const res = await setSiteBlogUrl(siteId, next);
      if (res?.ok) {
        setSavedUrl(next);
        setVerifyResult(null);
        detect(next); // auto-detect the stack for the just-saved URL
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

  const active = methods[method];

  return (
    <section className="card card-pad space-y-6">
      <div>
        <h3 className="text-base font-bold text-[#18181b]">Connect your site</h3>
        <p className="mt-1 text-sm text-[#71717a]">
          Tell us where your content lives, we&apos;ll detect your stack and show the
          exact steps, then you verify.
        </p>
      </div>

      {/* Step 1 — exact URL */}
      <div className="space-y-3 border-t border-[#ececec] pt-5">
        <StepHead
          n={1}
          state={step1Done ? "done" : "active"}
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

      {/* Step 2 — detect + method */}
      <div className={`space-y-3 border-t border-[#ececec] pt-5 ${step1Done ? "" : "opacity-50"}`}>
        <StepHead
          n={2}
          state={step1Done ? "active" : "pending"}
          title="Choose your setup method"
          desc="We check what your site is built with and recommend the best fit."
        />

        {!step1Done ? (
          <p className="pl-10 text-xs text-zinc-400">Complete step 1 first.</p>
        ) : (
          <div className="space-y-4 pl-10">
            {/* Detection banner */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-zinc-50 p-3 text-xs">
              {isDetecting ? (
                <span className="flex items-center gap-2 text-zinc-500">
                  <span className="spinner" /> Detecting what your site is built with…
                </span>
              ) : detected ? (
                <>
                  <SparkleIcon size={15} weight="fill" className="text-brand" />
                  <span className="text-zinc-700">
                    Detected <strong>{STACK_LABEL[detected.stack]}</strong>
                    {detected.signals.length > 0 && (
                      <span className="text-zinc-400"> · {detected.signals.join(" · ")}</span>
                    )}
                    . Recommended: <strong>{methods[detected.recommended].name}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => detect(savedUrl)}
                    className="ml-auto text-brand hover:underline"
                  >
                    Re-detect
                  </button>
                </>
              ) : (
                <>
                  <span className="text-zinc-500">
                    {detectError || "Pick a method below, or detect your stack automatically."}
                  </span>
                  <button
                    type="button"
                    onClick={() => detect(savedUrl)}
                    className="ml-auto flex items-center gap-1 text-brand hover:underline"
                  >
                    <MagnifyingGlassIcon size={13} /> Detect my stack
                  </button>
                </>
              )}
            </div>

            {/* Method tabs */}
            <div className="flex flex-wrap gap-1.5">
              {METHOD_ORDER.map((key) => {
                const m = methods[key];
                const isRec = detected?.recommended === key;
                const activeTab = method === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMethod(key)}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      activeTab
                        ? "border-brand bg-brand text-white"
                        : "border-[var(--border)] bg-white text-zinc-600 hover:border-brand/40"
                    }`}
                  >
                    {m.name}
                    {isRec && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          activeTab ? "bg-white/20 text-white" : "bg-brand/10 text-brand"
                        }`}
                      >
                        Best fit
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected method steps */}
            <div className="rounded-xl border border-[var(--border)] p-4">
              <p className="text-xs text-zinc-500">{active.bestFor}</p>
              <ol className="mt-3 space-y-4">
                {active.steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-zinc-100 text-[11px] font-bold text-zinc-500">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-sm text-zinc-700">{s.title}</p>
                      {s.code && (
                        <div className="relative">
                          <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 pr-16 text-[11px] font-mono leading-relaxed text-zinc-200">
                            <code>{s.code}</code>
                          </pre>
                          <div className="absolute right-2 top-2">
                            <CopyButton
                              text={s.code}
                              label="Copy"
                              className="btn btn-secondary btn-sm"
                            />
                          </div>
                        </div>
                      )}
                      {s.note && <p className="text-[11px] text-zinc-400">{s.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* Step 3 — verify */}
      <div className={`space-y-3 border-t border-[#ececec] pt-5 ${step1Done ? "" : "opacity-50"}`}>
        <StepHead
          n={3}
          state={step3Done ? "done" : step1Done ? "active" : "pending"}
          title="Verify the connection"
          desc="Once your change is deployed, we'll confirm your content renders on your domain."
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
