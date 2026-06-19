import CopyButton from "./CopyButton";

export default function EmbedSnippet({
  baseUrl,
  publicKey,
}: {
  baseUrl: string;
  publicKey: string;
}) {
  const headSnippet = `<!-- Step 1: paste once in your <head> -->
<script
  src="${baseUrl}/embed.js"
  data-site="${publicKey}"
  data-target="#embedcms-content"
  defer
></script>`;

  const bodySnippet = `<!-- Step 2: paste where content should appear in <body> -->
<div id="embedcms-content"></div>`;

  const fullSnippet = `${headSnippet}\n\n${bodySnippet}`;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Your embed snippet</h2>
        <CopyButton text={fullSnippet} label="Copy both" />
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Works like Google Tag Manager — one{" "}
        <code className="rounded bg-slate-100 px-1">&lt;script&gt;</code> in your{" "}
        <code className="rounded bg-slate-100 px-1">&lt;head&gt;</code>, then a{" "}
        <code className="rounded bg-slate-100 px-1">&lt;div&gt;</code> wherever
        you want the content to appear. Works on WordPress, Webflow, or any HTML site.
      </p>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">Step 1 — &lt;head&gt;</span>
          <CopyButton text={headSnippet} label="Copy" />
        </div>
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm leading-relaxed text-slate-200">
          <code>{headSnippet}</code>
        </pre>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">Step 2 — &lt;body&gt;</span>
          <CopyButton text={bodySnippet} label="Copy" />
        </div>
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm leading-relaxed text-slate-200">
          <code>{bodySnippet}</code>
        </pre>
      </div>
    </div>
  );
}
