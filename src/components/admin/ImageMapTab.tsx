"use client";

import { useState } from "react";
import { Check, Copy, ImagePlus, Upload } from "lucide-react";
import {
  uploadMediaWithProgress,
  type PickerMediaAsset,
} from "./ImagePickerModal";

export interface ImageMapSlot {
  id: string;
  pageLabel: string;
  sectionLabel: string;
  currentUrl: string | null;
  defaultUrl?: string | null;
  aspectHint: string;
  aspectClass: string;
  status: "ACTIVE" | "DEFAULT" | "EMPTY";
  updatedAt?: string | null;
  readOnlyReason?: string;
  onReplace?: (nextUrl: string | null, asset?: PickerMediaAsset) => Promise<{
    ok: boolean;
    message: string;
  }>;
  onOpenLibrary?: () => void;
}

function formatUpdatedAt(raw?: string | null): string {
  if (!raw) return "Static / Built-in";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ImageMapCard({
  slot,
  onUploadedAsset,
}: {
  slot: ImageMapSlot;
  onUploadedAsset: (asset: PickerMediaAsset) => void;
}) {
  const effectiveUrl = slot.currentUrl ?? slot.defaultUrl ?? null;
  const [draftUrl, setDraftUrl] = useState(slot.currentUrl ?? "");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [broken, setBroken] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // Keep draft synced when slot updates from outside (e.g. Media Picker)
  const [prevCurrentUrl, setPrevCurrentUrl] = useState(slot.currentUrl);
  if (slot.currentUrl !== prevCurrentUrl) {
    setPrevCurrentUrl(slot.currentUrl);
    setDraftUrl(slot.currentUrl ?? "");
    setBroken(false);
  }

  async function handleCopy() {
    const target = effectiveUrl;
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setFeedback({ type: "error", text: "Clipboard copy blocked by browser." });
    }
  }

  async function handleSaveUrl(nextUrl: string | null, asset?: PickerMediaAsset) {
    if (!slot.onReplace) return;
    setSaving(true);
    setFeedback(null);
    try {
      const result = await slot.onReplace(nextUrl, asset);
      setFeedback({
        type: result.ok ? "ok" : "error",
        text: result.message,
      });
      if (result.ok) {
        setBroken(false);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save image.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file || !slot.onReplace) return;
    setUploading(true);
    setProgress(0);
    setFeedback(null);
    try {
      const { asset } = await uploadMediaWithProgress(
        file,
        `${slot.pageLabel} - ${slot.sectionLabel}`,
        setProgress,
      );
      onUploadedAsset(asset);
      setDraftUrl(asset.url);
      await handleSaveUrl(asset.url, asset);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  const badgeStyles =
    slot.status === "ACTIVE"
      ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
      : slot.status === "DEFAULT"
        ? "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)]"
        : "border-[var(--border)] bg-transparent text-[var(--muted)]";

  return (
    <article className="flex min-w-0 flex-col border border-[var(--border)] bg-[var(--surface)]">
      {/* Live Thumbnail Preview */}
      <div
        className={`${slot.aspectClass} relative w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]`}
      >
        {effectiveUrl && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectiveUrl}
            alt={`${slot.pageLabel} — ${slot.sectionLabel}`}
            onError={() => setBroken(true)}
            className="h-full w-full object-cover object-center grayscale contrast-110 transition-all duration-300 hover:grayscale-0"
          />
        ) : (
          <div className="editorial-frame flex h-full w-full flex-col items-center justify-center gap-1 p-4 text-center">
            <span className="editorial-index text-[10px] text-[var(--fg)]">
              {broken ? "PREVIEW FAILED" : "EMPTY SLOT"}
            </span>
            <span className="editorial-index text-[9px] text-[var(--muted)]">
              {slot.aspectHint}
            </span>
          </div>
        )}
        <span
          className={`absolute right-2 top-2 border px-2 py-0.5 editorial-index text-[9px] font-medium ${badgeStyles}`}
        >
          {slot.status}
        </span>
      </div>

      {/* Metadata & Controls */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0 space-y-1">
          <p className="editorial-index truncate text-[10px] text-[var(--muted)]">
            {slot.pageLabel}
          </p>
          <h3 className="font-display text-lg font-bold uppercase leading-tight text-[var(--fg)]">
            {slot.sectionLabel}
          </h3>
          <p className="font-mono-label text-[10px] text-[var(--muted)]">
            {slot.aspectHint} · Updated: {formatUpdatedAt(slot.updatedAt)}
          </p>
        </div>

        {/* Current Path / URL (copyable) */}
        <div className="flex items-start gap-2 border border-[var(--border)] bg-[var(--bg)] p-2">
          <code className="min-w-0 flex-1 break-all font-mono-label text-[10px] leading-snug text-[var(--fg-cream)]">
            {effectiveUrl ?? "Not set (renders placeholder)"}
          </code>
          {effectiveUrl && (
            <button
              type="button"
              onClick={() => void handleCopy()}
              aria-label={`Copy path for ${slot.sectionLabel}`}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[var(--border)] text-[var(--fg)] transition-colors hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {/* Replace / Update Actions */}
        {slot.readOnlyReason ? (
          <p className="mt-auto border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono-label text-[10px] text-[var(--muted)]">
            {slot.readOnlyReason}
          </p>
        ) : (
          <div className="mt-auto space-y-2 pt-1">
            <input
              type="text"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://... or /api/media/... or /images/defaults/..."
              aria-label={`Image URL for ${slot.sectionLabel}`}
              className="min-h-[40px] w-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 font-mono-label text-[11px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--fg)]"
            />

            {uploading && (
              <div className="h-1 w-full bg-[var(--tint-strong)]">
                <div
                  className="h-full bg-[var(--fg)] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() =>
                  void handleSaveUrl(draftUrl.trim() ? draftUrl.trim() : null)
                }
                className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center bg-[var(--cta-bg)] px-3 py-2 editorial-index text-[10px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {saving ? "SAVING…" : "SAVE"}
              </button>

              <label className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 editorial-index text-[10px] text-[var(--fg)] transition-colors hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]">
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{uploading ? `${progress}%` : "UPLOAD"}</span>
                <input
                  type="file"
                  disabled={uploading || saving}
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => {
                    void handleFileUpload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>

              {slot.onOpenLibrary && (
                <button
                  type="button"
                  onClick={slot.onOpenLibrary}
                  aria-label={`Pick ${slot.sectionLabel} from media library`}
                  title="Pick from Media Library"
                  className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-[var(--fg)] transition-colors hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {feedback && (
              <p
                role={feedback.type === "error" ? "alert" : "status"}
                className={`border px-2.5 py-1.5 font-mono-label text-[10px] ${
                  feedback.type === "ok"
                    ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                    : "border-[var(--fg)] bg-[var(--bg)] text-[var(--fg)]"
                }`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function ImageMapTab({
  slots,
  onUploadedAsset,
}: {
  slots: ImageMapSlot[];
  onUploadedAsset: (asset: PickerMediaAsset) => void;
}) {
  const [groupFilter, setGroupFilter] = useState<string>("ALL");

  const groups = ["ALL", "GLOBAL", "WORK", "CAPABILITIES", "META"] as const;
  const filteredSlots = slots.filter((slot) => {
    if (groupFilter === "ALL") return true;
    const label = slot.pageLabel.toUpperCase();
    if (groupFilter === "GLOBAL") {
      return (
        label.startsWith("HOME") ||
        label.startsWith("ABOUT") ||
        label.startsWith("CONTACT")
      );
    }
    if (groupFilter === "WORK") return label.startsWith("WORK");
    if (groupFilter === "CAPABILITIES") return label.startsWith("CAPABILITIES");
    return label.startsWith("OG") || label.startsWith("META");
  });

  const activeCount = slots.filter((s) => s.status === "ACTIVE").length;
  const defaultCount = slots.filter((s) => s.status === "DEFAULT").length;
  const emptyCount = slots.filter((s) => s.status === "EMPTY").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 font-mono-label text-[11px] text-[var(--muted)]">
          <span className="text-[var(--fg)]">{slots.length} TOTAL SLOTS</span>
          <span aria-hidden="true">/</span>
          <span>{activeCount} ACTIVE</span>
          <span aria-hidden="true">/</span>
          <span>{defaultCount} DEFAULT</span>
          <span aria-hidden="true">/</span>
          <span>{emptyCount} EMPTY</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroupFilter(g)}
              className={`min-h-[36px] cursor-pointer border px-2.5 py-1 editorial-index text-[9px] transition-colors ${
                groupFilter === g
                  ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--fg)] hover:text-[var(--fg)]"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filteredSlots.map((slot) => (
          <ImageMapCard
            key={slot.id}
            slot={slot}
            onUploadedAsset={onUploadedAsset}
          />
        ))}
      </div>
    </div>
  );
}
