import type { Metadata } from "next";
import { Sora, Syne } from "next/font/google";
import { CookieConsentBanner } from "@/components/analytics/CookieConsentBanner";
import { GaBridge } from "@/components/analytics/GaBridge";
import { AppProviders } from "@/components/providers/AppProviders";
import { getAppUrl } from "@/utils/app-url";
import "./globals.css";

const sora = Sora({
  variable: "--font-body",
  subsets: ["latin"],
});

/** Bold free display face (Millik stand-in) for homepage section headers. */
const syne = Syne({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getAppUrl()),
  title: {
    default: "Naija Party Vendors",
    template: "%s | Naija Party Vendors",
  },
  description:
    "A public directory of businesses that serve events and parties in Nigeria.",
  applicationName: "Naija Party Vendors",
  keywords: [
    "Nigeria",
    "party vendors",
    "event vendors",
    "caterers",
    "photographers",
    "event planners",
  ],
  icons: {
    icon: "/images/logo.png",
    apple: "/images/logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "Naija Party Vendors",
    title: "Naija Party Vendors",
    description:
      "A public directory of businesses that serve events and parties in Nigeria.",
    images: [{ url: "/images/logo.png", alt: "Naija Party Vendors" }],
  },
  twitter: {
    card: "summary",
    title: "Naija Party Vendors",
    description:
      "A public directory of businesses that serve events and parties in Nigeria.",
    images: ["/images/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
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
      className={`${sora.variable} ${syne.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <AppProviders>
          <GaBridge />
          {children}
          <CookieConsentBanner />
        </AppProviders>
      </body>
    </html>
  );
}
