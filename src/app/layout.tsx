import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoThai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "PromoterHub — ศูนย์รวมโปรโมทเกมและโฆษณา",
  description:
    "แพลตฟอร์มศูนย์กลางสำหรับการโปรโมทเกม โฆษณาทั่วไป และแคมเปญการตลาด รวมดีลพิเศษและคูปองเด็ด ๆ ไว้ที่นี่ที่เดียว",
  keywords: ["PromoterHub", "โปรโมทเกม", "โฆษณา", "แคมเปญ", "marketing", "games"],
  applicationName: "PromoterHub",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PromoterHub",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#171011",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${notoThai.variable} antialiased bg-background text-foreground`}
        style={{ fontFamily: "var(--font-thai), var(--font-geist-sans), 'Leelawadee UI', 'Noto Sans Thai', system-ui, sans-serif" }}
      >
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
