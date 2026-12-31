import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import { AmbientBackdrop } from "@/components/AmbientBackdrop";
import { ScrollProgressRail } from "@/components/portfolio/ScrollProgressRail";
import "./globals.css";

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t==='light'?'light':'dark';}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export const instant = false;

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://umang-sharma-portfolio.vercel.app"),
  title: {
    default: "Umang Sharma — Private Engineering Command Centre",
    template: "%s",
  },
  description:
    "Systems Builder, AI Automation & Workflow Engineer, Shopify Technical Developer, Founder – TRUV Tech & Consultancy, DevOps at Arabian Aroma. Kanpur, India.",
  openGraph: {
    type: "website",
    url: "https://umang-sharma-portfolio.vercel.app",
    siteName: "Umang Sharma",
    title: "Umang Sharma — Systems Builder & AI Automation Engineer",
    description:
      "Production systems, AI automation pipelines, Shopify engineering, and DevOps infrastructure by Umang Sharma / TRUV Tech & Consultancy.",
    images: [
      {
        url: "/images/defaults/about-main.webp",
        width: 1200,
        height: 630,
        alt: "Umang Sharma — Systems Builder & AI Automation Engineer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Umang Sharma — Systems Builder & AI Automation Engineer",
    description:
      "Production systems, AI automation pipelines, Shopify engineering, and DevOps infrastructure.",
    images: ["/images/defaults/about-main.webp"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${geist.variable} ${ibmPlexMono.variable} bg-[var(--bg)] text-[var(--fg)] antialiased`}
    >
      <head>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-[100dvh] overflow-x-clip bg-[var(--bg)] font-sans text-[var(--fg)]">
        <AmbientBackdrop />
        <ScrollProgressRail />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
