"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "dark" | "light";

const THEME_CHANGE_EVENT = "portfolio:theme-change";

function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function subscribeTheme(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== "theme") return;
    const next: Theme = event.newValue === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    callback();
  };
  const onThemeChange = () => callback();

  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
  };
}

function getServerTheme(): Theme {
  return "dark";
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, getServerTheme);
  const isLight = theme === "light";

  function toggleTheme() {
    const next: Theme = isLight ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem("theme", next);
    } catch {
      // Ignore storage failures (e.g. private browsing restrictions).
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      data-cursor="link"
      aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"}
      aria-pressed={isLight}
      title={isLight ? "Switch to dark mode" : "Switch to light mode"}
      className={`inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xs border border-[var(--border)] bg-[var(--tint-base)] px-2.5 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--tint-hover)] focus-visible:border-[var(--fg)] focus-visible:outline-none md:h-9 md:min-w-0 ${className}`}
    >
      {isLight ? (
        <>
          <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">DARK</span>
        </>
      ) : (
        <>
          <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">LIGHT</span>
        </>
      )}
    </button>
  );
}
