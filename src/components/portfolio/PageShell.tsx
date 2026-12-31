import { Footer } from "@/components/Footer";
import type { PortfolioSettings } from "@/lib/portfolio-data";
import { CustomCursor } from "./CustomCursor";
import { MotionProvider } from "./MotionProvider";
import { Navbar } from "./Navbar";

export function PageShell({
  settings,
  children,
}: {
  settings: PortfolioSettings;
  children: React.ReactNode;
}) {
  return (
    <MotionProvider>
      <CustomCursor />
      <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--fg)]">
        <Navbar />
        <main className="relative flex-1 overflow-x-clip">{children}</main>
        <Footer settings={settings} />
      </div>
    </MotionProvider>
  );
}
