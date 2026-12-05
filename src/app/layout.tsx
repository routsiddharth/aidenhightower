import type { Metadata } from "next";
import { EB_Garamond } from "next/font/google";
import { Suspense } from "react";
import { SiteHeader, StaticHeader } from "@/components/site-header";
import { AccountCorner } from "@/components/account-corner";
import { Footer } from "@/components/footer";
import { SITE } from "@/lib/constants";
import "./globals.css";

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: { default: `${SITE.name} — ${SITE.motto}`, template: `%s · ${SITE.name}` },
  description: "Find and book working photographers in New York. Browse portfolios, message directly, and pay securely.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${garamond.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<StaticHeader />}>
          <SiteHeader>
            <Suspense fallback={<div className="h-9 w-32" />}>
              <AccountCorner />
            </Suspense>
          </SiteHeader>
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
