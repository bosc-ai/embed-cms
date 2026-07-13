import type { Metadata } from "next";
import { Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import ConfirmProvider from "@/components/confirm/ConfirmProvider";

// The redesign's type system: Instrument Sans for UI, JetBrains Mono for
// numbers, labels, dates and code (the "ledger" signature).
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EmbedCMS — a CMS for any website",
  description:
    "Publish blogs, articles, case studies and resources to any website with a single embed snippet. No replatforming required.",
  // Google Search Console / OAuth domain verification. Renders
  // <meta name="google-site-verification" content="..."> into every page head.
  verification: {
    google: "5HKhMvpk0y11q4gzFvGYY9kELHysPvHK_E8I7Gw-PC4",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${instrumentSans.variable} ${jetbrainsMono.variable}`}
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
