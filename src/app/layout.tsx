import type { Metadata, Viewport } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { AuthProvider } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import { withBasePath } from "@/lib/utils";

export const metadata: Metadata = {
  title: "EmbryoLens QC — IVF Lab Quality Control & Developmental Atlas",
  description:
    "Mobile-first Progressive Web App for IVF laboratory QC calibration, inter-observer uncertainty quantification, developmental biology education, and anonymized longitudinal research.",
  manifest: withBasePath("/manifest.json"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "EmbryoLens QC",
  },
  icons: {
    icon: withBasePath("/icons/icon-192.svg"),
    apple: withBasePath("/icons/icon-192.svg"),
  },
};

export const viewport: Viewport = {
  themeColor: "#0d9488",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark">
      <body className="font-sans antialiased selection:bg-teal-500/30 selection:text-teal-200">
        <I18nProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
