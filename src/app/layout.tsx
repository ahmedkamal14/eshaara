import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";
import { ServiceWorker } from "@/components/ServiceWorker";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "إشارة — اتعلم لغة الإشارة المصرية خطوة بخطوة",
  description:
    "منصة عربية لتعلم لغة الإشارة المصرية: منهج كامل، قاموس، تدريب، اختبارات، ومراجعة ذكية. تقدمك محفوظ على جهازك.",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manifest.webmanifest`,
  applicationName: "إشارة",
  appleWebApp: { capable: true, title: "إشارة", statusBarStyle: "default" },
  icons: {
    icon: [{ url: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icon.svg`, type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#4C2DA6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
          <ServiceWorker />
        </StoreProvider>
      </body>
    </html>
  );
}
