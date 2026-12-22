import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "flag-icons/css/flag-icons.min.css";
import PostHogInit from "@/components/posthog-init";
import "./globals.css";
import "./catalog.css";
import "./history-layout.css";
import "./legal.css";

const dmSans = localFont({
  src: [
    { path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2", weight: "400" },
    { path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff2", weight: "500" },
    { path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff2", weight: "600" },
    { path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--sans",
  display: "swap",
});
const dmSerif = localFont({
  src: "../../node_modules/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2",
  variable: "--display",
  weight: "400",
  display: "swap",
});

const googleTagManagerId = "GTM-KP54QM4M";

export const metadata: Metadata = {
  metadataBase: new URL("https://cinemaleague.drepram.com"),
  title: { default: "Cinema League — Which country knows cinema best?", template: "%s | Cinema League" },
  description: "Five film frames. One rival. Every answer counts. Play a live worldwide cinema duel and help your country climb the Cinema League rankings.",
  alternates: { canonical: "/" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  openGraph: {
    type: "website",
    siteName: "Cinema League",
    url: "https://cinemaleague.drepram.com/",
    title: "Cinema League — Which country knows cinema best?",
    description: "Five film frames. One rival. Every answer counts. Play a live worldwide cinema duel.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Cinema League — a worldwide cinema duel" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cinema League — Which country knows cinema best?",
    description: "Five film frames. One rival. Every answer counts.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Cinema League — a worldwide cinema duel" }],
  },
};

export const viewport: Viewport = { themeColor: "#252d40" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${dmSerif.variable}`}>
        <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${googleTagManagerId}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" /></noscript>
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
gtag('js', new Date());
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!=='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${googleTagManagerId}');`}
        </Script>
        <PostHogInit />
        {children}
      </body>
    </html>
  );
}
