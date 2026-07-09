import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import ConfirmProvider from "@/components/confirm/ConfirmProvider";

export const metadata: Metadata = {
  title: "EmbedCMS — a CMS for any website",
  description:
    "Publish blogs, articles, case studies and resources to any website with a single embed snippet. No replatforming required.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${GeistSans.variable} ${GeistMono.variable}`}
      // Browser extensions (Grammarly, Scribe, etc.) inject attributes onto
      // <html> before React hydrates; suppress the benign attribute mismatch.
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ConfirmProvider>{children}</ConfirmProvider>
      </body>
    </html>
  );
}
