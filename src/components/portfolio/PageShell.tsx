import type { PortfolioSettings } from "@/lib/portfolio-data";
import { CustomCursor } from "./CustomCursor";
import { Footer } from "./Footer";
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
      <div className="flex min-h-screen flex-col bg-transparent text-[#F5F5F5]">
        <Navbar />
        <main className="relative flex-1 overflow-x-clip">{children}</main>
        <Footer settings={settings} />
      </div>
    </MotionProvider>
  );
}
