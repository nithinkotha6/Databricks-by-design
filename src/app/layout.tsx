import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { COURSE } from "@/content/catalog";
import { PRODUCT_NAME } from "@/lib/brand";
import { fontVariables } from "@/lib/fonts";
import { siteUrl } from "@/lib/site";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { Providers } from "@/components/shell/Providers";
import { TopBar } from "@/components/shell/TopBar";
import { Sidebar, SidebarFrame } from "@/components/shell/Sidebar";
import { SearchPalette } from "@/components/shell/SearchPalette";
import { ShortcutsDialog } from "@/components/shell/ShortcutsDialog";
import { SettingsDialog } from "@/components/shell/SettingsDialog";
import { CompletionOffer } from "@/components/completion/CompletionOffer";
import { CompletionFilm } from "@/components/completion/CompletionFilm";

const DESCRIPTION = `${COURSE.subtitle}: see what Azure Databricks is actually doing. ${COURSE.trackCount} tracks, ${COURSE.lessonCount} lessons, ${COURSE.stepCount} steps of interactive factory simulations.`;
const ORIGIN = siteUrl();

export const metadata: Metadata = {
  ...(ORIGIN ? { metadataBase: new URL(ORIGIN) } : {}),
  title: { default: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  description: DESCRIPTION,
  applicationName: PRODUCT_NAME,
  robots: { index: true, follow: true },
  openGraph: { type: "website", siteName: PRODUCT_NAME, title: PRODUCT_NAME, description: DESCRIPTION },
  twitter: { card: "summary", title: PRODUCT_NAME, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f7f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0b2026" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Applies the stored theme before first paint (Visual Bible 14.7). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-bg-app text-text-primary">
        <Providers>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-2 focus:bg-surface-raised focus:px-3 focus:py-2 focus:shadow-e2"
          >
            Skip to content
          </a>
          <TopBar />
          <div className="flex min-h-[calc(100dvh-56px)]">
            <Suspense fallback={<SidebarFrame route={{ kind: "other" }} />}>
              <Sidebar />
            </Suspense>
            <main id="main" className="min-w-0 flex-1">
              {children}
            </main>
          </div>
          <SearchPalette />
          <ShortcutsDialog />
          <SettingsDialog />
          <CompletionOffer />
          <CompletionFilm />
        </Providers>
      </body>
    </html>
  );
}
