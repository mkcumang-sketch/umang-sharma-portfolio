"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { PortfolioMediaRef } from "@/lib/portfolio-data";
import { SafeMediaImage } from "./SafeMediaImage";

const SCOPE_OPTIONS = [
  "AUTOMATION / N8N",
  "SHOPIFY",
  "WEB APP",
  "DEVOPS",
  "CRM",
  "CONSULTING",
] as const;

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

export function ContactSection({
  location,
  contactMedia,
  contactVideoUrl,
  showBackgroundVideo = false,
  availabilityText,
  availabilityActive,
  prefillRef = "",
  prefillWorkflow = "",
}: {
  location: string;
  contactMedia?: PortfolioMediaRef | null;
  contactVideoUrl?: string | null;
  showBackgroundVideo?: boolean;
  availabilityText?: string | null;
  availabilityActive?: boolean;
  prefillRef?: string;
  prefillWorkflow?: string;
}) {
  const initialMsg =
    prefillRef || prefillWorkflow
      ? `Interested in deploying ${prefillRef ? `${prefillRef} — ` : ""}${prefillWorkflow || "custom automation"}.\n`
      : "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [timeline, setTimeline] = useState("");
  const [stack, setStack] = useState("");
  const [scopes, setScopes] = useState<string[]>(["AUTOMATION / N8N"]);
  const [message, setMessage] = useState(initialMsg);
  const [website, setWebsite] = useState(""); // honeypot
  const [submitState, setSubmitState] = useState<SubmitState>({ status: "idle" });
  const [btnOffset, setBtnOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => {
      const prefersReduced = mediaQuery.matches;
      setReducedMotion(prefersReduced);
      if (prefersReduced && videoRef.current) {
        videoRef.current.pause();
      }
    };
    syncPreference();
    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  const videoSrc =
    showBackgroundVideo && contactVideoUrl && !videoFailed
      ? contactVideoUrl
      : null;
  const videoMime = videoSrc?.toLowerCase().endsWith(".webm")
    ? "video/webm"
    : "video/mp4";
  const posterSrc = contactMedia?.url ?? "/images/defaults/contact-ambient.webp";

  function handleSubmitPointerMove(event: React.MouseEvent<HTMLButtonElement>) {
    if (reducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setBtnOffset({ x: dx * 6, y: dy * 4 });
  }

  function resetSubmitPointer() {
    setBtnOffset({ x: 0, y: 0 });
  }

  function toggleScope(scope: string) {
    setScopes((prev) => {
      if (prev.includes(scope)) {
        return prev.filter((item) => item !== scope);
      }
      if (prev.length >= 6) return prev;
      return [...prev, scope];
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (scopes.length === 0) {
      setSubmitState({
        status: "error",
        message: "Select at least one project scope before submitting.",
      });
      return;
    }

    setSubmitState({ status: "submitting" });

    const extraMeta = [
      timeline.trim() ? `Timeline: ${timeline.trim()}` : "",
      stack.trim() ? `Stack: ${stack.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
    const finalMessage = extraMeta
      ? `${message.trim()}\n\n${extraMeta}`
      : message.trim();

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          scopes,
          message: finalMessage,
          website,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!response.ok) {
        setSubmitState({
          status: "error",
          message:
            payload?.message ??
            "Unable to submit inquiry right now. Please try again later.",
        });
        return;
      }

      setSubmitState({
        status: "success",
        message: payload?.message ?? "Inquiry received.",
      });
      setName("");
      setEmail("");
      setPhone("");
      setTimeline("");
      setStack("");
      setMessage("");
      setWebsite("");
      setScopes(["AUTOMATION / N8N"]);
    } catch {
      setSubmitState({
        status: "error",
        message: "Network error while sending inquiry. Please try again.",
      });
    }
  }

  return (
    <section
      id="contact"
      className="relative overflow-hidden border-b border-[rgba(255,255,255,0.12)] bg-transparent px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
    >
      {/* Background coding video layer (only on /contact when enabled) */}
      {showBackgroundVideo && (
        <>
          {videoSrc && !reducedMotion ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster={posterSrc}
              aria-hidden="true"
              onError={() => setVideoFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 brightness-75 contrast-110"
            >
              <source src={videoSrc} type={videoMime} />
            </video>
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.06),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(15,23,42,0.7),#030306_75%)]"
            />
          )}
          {/* Atmospheric dark linear + radial scrim over the video */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/65 to-black/90"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_12%,rgba(0,0,0,0.72)_100%)]"
          />
        </>
      )}

      <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 rounded-[4px] border border-white/[0.12] bg-[#0C0C0C] lg:grid-cols-12">
        {/* Left dark macro frame + headline */}
        <div className="editorial-frame flex flex-col justify-between border-b border-[rgba(255,255,255,0.14)] bg-[#05070E]/55 p-8 sm:p-12 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <p className="editorial-index mb-6 text-[#8A8A8A]">
              ■ 06 / START A PROJECT
            </p>
            {availabilityText && (
              <div className="mb-6 inline-flex items-center gap-2.5 border border-[rgba(255,255,255,0.16)] bg-[#050505]/70 px-3.5 py-2">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 ${
                    availabilityActive
                      ? "availability-dot bg-white"
                      : "bg-[#8A8A8A]"
                  }`}
                />
                <span className="editorial-index text-[10px] text-[#F5F5F5]">
                  {availabilityText}
                </span>
              </div>
            )}
            <h2 className="font-display text-4xl font-bold uppercase leading-[0.95] text-[#F5F5F5] sm:text-6xl">
              LET&apos;S SCOPE
              <br />
              YOUR SYSTEM.
            </h2>
            <p className="mt-5 max-w-sm text-[15px] leading-[1.65] tracking-[0.01em] text-[#F5F0E6]/75 md:text-base">
              Share your build, timeline, and stack.
            </p>
          </div>

          <div className="mt-8 aspect-[4/5] w-full max-w-[320px] overflow-hidden border border-[rgba(255,255,255,0.14)] bg-[#050505]">
            <SafeMediaImage
              src={contactMedia?.url}
              alt={contactMedia?.alt ?? "Contact visual"}
              className="h-full w-full object-cover object-center grayscale contrast-110 transition-all duration-500 hover:contrast-125"
              fallbackLabel="CONTACT / 00"
              fallbackFooter={location}
            />
          </div>

          <div className="mt-8 border-t border-[rgba(255,255,255,0.14)] pt-5 font-mono-label text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]">
            <p>{location}</p>
            <p className="mt-1 text-[#F5F5F5]">FRAME / CONTACT-00</p>
          </div>
        </div>

        {/* Right frosted glass inquiry form card (blur ONLY over video background) */}
        <div className="flex items-center p-5 sm:p-8 lg:col-span-7 lg:p-12">
          <div
            className={`contact-glass-card relative z-10 w-full rounded-[4px] border border-white/[0.12] p-6 md:p-8 ${
              showBackgroundVideo
                ? "bg-[#050505]/85"
                : "bg-[#050505]"
            }`}
          >
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Hidden honeypot field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-white/80"
                  >
                    FULL NAME *
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/40 outline-none transition-colors focus:border-white/40"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-white/80"
                  >
                    EMAIL *
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/40 outline-none transition-colors focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-phone"
                  className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-white/80"
                >
                  PHONE (OPTIONAL)
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  maxLength={25}
                  placeholder="Optional phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/40 outline-none transition-colors focus:border-white/40"
                />
              </div>

              <div>
                <p className="font-mono-label mb-3 text-[10px] uppercase tracking-[0.2em] text-white/80">
                  PROJECT SCOPE (SELECT 1–6) *
                </p>
                <div className="flex flex-wrap gap-2">
                  {SCOPE_OPTIONS.map((scope) => {
                    const selected = scopes.includes(scope);
                    return (
                      <button
                        key={scope}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleScope(scope)}
                        className={`cursor-pointer border px-3.5 py-2 font-mono-label text-[10px] uppercase tracking-[0.14em] transition-colors ${
                          selected
                            ? "border-white bg-white text-[#050505]"
                            : "border-white/15 bg-white/[0.04] text-white hover:border-white"
                        }`}
                      >
                        {scope}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-timeline"
                    className="font-mono-label mb-2 block text-[11px] uppercase tracking-[0.12em] text-[#F5F0E6]/75"
                  >
                    TIMELINE (OPTIONAL)
                  </label>
                  <input
                    id="contact-timeline"
                    name="timeline"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. 2–4 weeks"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#F5F0E6]/40 outline-none transition-colors focus:border-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-stack"
                    className="font-mono-label mb-2 block text-[11px] uppercase tracking-[0.12em] text-[#F5F0E6]/75"
                  >
                    STACK / TOOLS (OPTIONAL)
                  </label>
                  <input
                    id="contact-stack"
                    name="stack"
                    type="text"
                    maxLength={120}
                    placeholder="e.g. n8n, Shopify, Next.js"
                    value={stack}
                    onChange={(e) => setStack(e.target.value)}
                    className="w-full rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#F5F0E6]/40 outline-none transition-colors focus:border-[#FFFFFF]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-white/80"
                >
                  PROJECT DETAILS *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={5}
                  placeholder="Outline your workflow, timeline, or system requirements..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/40 outline-none transition-colors focus:border-white/40"
                />
              </div>

              {submitState.status === "error" && (
                <div
                  role="alert"
                  className="border border-white bg-black/70 px-4 py-3 font-mono-label text-[11px] uppercase tracking-[0.1em] text-white"
                >
                  {submitState.message}
                </div>
              )}

              {submitState.status === "success" && (
                <div
                  role="status"
                  className="border border-white bg-white px-4 py-3 font-mono-label text-[11px] uppercase tracking-[0.1em] text-[#050505]"
                >
                  {submitState.message}
                </div>
              )}

              <button
                type="submit"
                data-cursor="link"
                disabled={submitState.status === "submitting"}
                onMouseMove={handleSubmitPointerMove}
                onMouseLeave={resetSubmitPointer}
                style={{
                  transform: `translate3d(${btnOffset.x.toFixed(2)}px, ${btnOffset.y.toFixed(2)}px, 0)`,
                }}
                className="btn-wipe btn-wipe-white inline-flex w-full cursor-pointer items-center justify-center gap-2 px-6 py-4 editorial-index text-[11px] font-medium transition-transform duration-200 ease-out will-change-transform disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitState.status === "submitting"
                  ? "SUBMITTING..."
                  : "SEND INQUIRY"}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
