import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Publish — content studio",
  description: "Write, preview, and publish SEO-complete pages to your own site.",
  robots: { index: false, follow: false }, // the admin app is never indexed
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
