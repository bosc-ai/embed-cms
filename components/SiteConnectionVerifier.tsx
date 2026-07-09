"use client";

import { useState } from "react";
import { verifySiteConnectionAction } from "@/lib/actions";

export default function SiteConnectionVerifier({
  siteId,
  publicKey,
}: {
  siteId: string;
  publicKey: string;
}) {
  const [url, setUrl] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message?: string; error?: string } | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    setVerifying(true);
    setResult(null);
    try {
      const res = await verifySiteConnectionAction(siteId, url);
      if (res.ok) {
        setResult({ ok: true, message: res.message });
      } else {
        setResult({ ok: false, error: res.error });
      }
    } catch (err) {
      setResult({
        ok: false,
        error: `Could not reach verification server: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="card card-pad space-y-4">
      <div>
        <h3 className="font-semibold text-zinc-900">Verify Snippet Connection</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Paste the page URL where you embedded your blog widget to verify if the snippet configuration is active.
        </p>
      </div>

      <form onSubmit={handleVerify} className="flex gap-2">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          placeholder="https://mywebsite.com/blog"
          className="input flex-1 text-sm py-2 px-3"
        />
        <button
          type="submit"
          disabled={verifying || !url}
          className="btn btn-secondary py-2 px-4 text-sm shrink-0"
        >
          {verifying ? "Verifying..." : "Check connection"}
        </button>
      </form>

      {result && (
        <div
          className={`rounded-lg p-3 text-xs border ${
            result.ok
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {result.ok ? (
            <p className="font-semibold">{result.message}</p>
          ) : (
            <div className="space-y-1">
              <p className="font-semibold">Verification Failed</p>
              <p className="text-zinc-600">{result.error}</p>
              <p className="mt-1.5 text-[11px] text-zinc-500 leading-normal">
                Make sure you have pasted the following snippet in your website code before verifying:
              </p>
              <pre className="mt-1 overflow-x-auto rounded bg-zinc-950 p-2 text-[10px] font-mono text-zinc-300">
                <code>{`<div id="embedcms-content"></div>
<script
  src="https://embedcms.com/embed.js"
  data-site="${publicKey}"
  data-target="#embedcms-content"
  defer
></script>`}</code>
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
