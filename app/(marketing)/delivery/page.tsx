import { LegalShell } from "@/components/marketing/ui";

export default function Delivery() {
  return (
    <LegalShell title="Delivery Policy" updated="July 8, 2026">
      <h2>1. Instant Provisioning</h2>
      <p>All premium plan features, API endpoints, and custom CNAME domains are provisioned immediately upon transaction confirmation.</p>
      <h2>2. Content Delivery Network (CDN)</h2>
      <p>EmbedCMS caches public JSON API responses and JavaScript embeds globally. Content additions or modifications compile and clear CDN caches within 5 to 10 seconds.</p>
      <h2>3. Webhook Delivery</h2>
      <p>Our backend server delivers webhook POST requests asynchronously. In case of network errors or server failures on your host, we retry delivery 3 times at exponential backoff intervals.</p>
    </LegalShell>
  );
}
