import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Oswald } from "next/font/google";
import { AmbientBackdrop } from "@/components/AmbientBackdrop";
import { ScrollProgressRail } from "@/components/portfolio/ScrollProgressRail";
import "./globals.css";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Umang Sharma — Systems Builder, AI Automation & Shopify Engineering",
  description:
    "Monochrome engineering portfolio of Umang Sharma (Kanpur, India). Systems Builder, AI Automation & Workflow Engineer, Shopify Technical Developer, Founder – TRUV Tech & Consultancy, DevOps at Arabian Aroma.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${oswald.variable} ${inter.variable} ${jetbrainsMono.variable} bg-[#050505] text-[#F5F5F5] antialiased`}
    >
      <body className="min-h-screen bg-[#030306] text-[#F5F5F5] font-sans overflow-x-clip">
        <AmbientBackdrop />
        <ScrollProgressRail />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
