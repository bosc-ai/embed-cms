import { LegalShell } from "@/components/marketing/ui";

export default function Privacy() {
  return (
    <LegalShell title="Privacy Policy" updated="July 8, 2026">
      <h2>1. Information We Collect</h2>
      <p>We collect credentials, email addresses, and site configuration parameters necessary to host and distribute your blog articles.</p>
      <h2>2. Content Ownership</h2>
      <p>Any text, images, and other assets you publish through EmbedCMS belong entirely to you. You can export and delete your data at any time.</p>
      <h2>3. Data Security</h2>
      <p>We encrypt database passwords and implement strict API token authorization keys to verify that only authorized request snippets can fetch your unpublished content drafts.</p>
    </LegalShell>
  );
}
