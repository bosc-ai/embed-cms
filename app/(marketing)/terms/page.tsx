import { LegalShell } from "@/components/marketing/ui";

export default function Terms() {
  return (
    <LegalShell title="Terms of Service" updated="July 8, 2026">
      <h2>1. Subscription Plans</h2>
      <p>EmbedCMS provides a free tier and premium monthly tiers with higher limits for site projects, custom domains, and API call volumes.</p>
      <h2>2. Code Embed Acceptable Use</h2>
      <p>You are responsible for the content you host and display via our embed snippets. We do not permit spam, malware distribution, or illegal activities.</p>
      <h2>3. Availability &amp; SLA</h2>
      <p>While we maintain high-availability CDN caching for our public REST endpoints, we do not provide structural uptime SLAs for free tier accounts.</p>
    </LegalShell>
  );
}
