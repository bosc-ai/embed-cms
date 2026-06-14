import CopyButton from "./CopyButton";

export default function EmbedSnippet({
  baseUrl,
  publicKey,
}: {
  baseUrl: string;
  publicKey: string;
}) {
  const snippet = `<!-- EmbedCMS: paste where your content should appear -->
<div id="embedcms-content"></div>
<script
  src="${baseUrl}/embed.js"
  data-site="${publicKey}"
  data-target="#embedcms-content"
></script>`;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Your embed snippet</h2>
        <CopyButton text={snippet} label="Copy snippet" />
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Paste this into the <code className="rounded bg-slate-100 px-1">&lt;body&gt;</code>{" "}
        of any page on your website — WordPress, Webflow, or plain HTML. Published posts
        appear here automatically.
      </p>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm leading-relaxed text-slate-200">
        <code>{snippet}</code>
      </pre>
    </div>
  );
}
