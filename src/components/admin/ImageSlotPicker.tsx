"use client";

import { useState } from "react";
import { ImagePlus, Link2, RotateCcw } from "lucide-react";
import type { TargetAspect } from "./ImagePickerModal";

interface ImageSlotPickerProps {
  label: string;
  recommendedSize: string;
  aspectRatio: TargetAspect;
  previewUrl: string | null;
  previewAlt?: string;
  onChooseLibrary: () => void;
  onPasteUrl: (url: string) => void;
  onClear: () => void;
}

const ASPECT_CLASS: Record<TargetAspect, string> = {
  "3/4": "aspect-[3/4]",
  "4/5": "aspect-[4/5]",
  "16/10": "aspect-[16/10]",
};

function isAllowedClientImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\")) {
    return false;
  }
  if (/^\/api\/media\/[a-zA-Z0-9][a-zA-Z0-9._%-]{0,160}$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function ImageSlotPicker({
  label,
  recommendedSize,
  aspectRatio,
  previewUrl,
  previewAlt,
  onChooseLibrary,
  onPasteUrl,
  onClear,
}: ImageSlotPickerProps) {
  const [pasteOpen, setPasteOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(previewUrl ?? "");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [brokenPreview, setBrokenPreview] = useState(false);

  const aspectClass =
    aspectRatio === "3/4"
      ? ASPECT_CLASS["3/4"]
      : aspectRatio === "4/5"
        ? ASPECT_CLASS["4/5"]
        : ASPECT_CLASS["16/10"];

  function applyUrl() {
    const trimmed = draftUrl.trim();
    if (!isAllowedClientImageUrl(trimmed)) {
      setUrlError("Enter an /api/media/... path or explicit https:// URL.");
      return;
    }
    setUrlError(null);
    setBrokenPreview(false);
    onPasteUrl(trimmed);
    setPasteOpen(false);
  }

  return (
    <div className="flex flex-col border border-[rgba(255,255,255,0.14)] bg-[#050505]">
      <div
        className={`${aspectClass} relative w-full overflow-hidden border-b border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]`}
      >
        {previewUrl && !brokenPreview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt={previewAlt || label}
            onError={() => setBrokenPreview(true)}
            className="h-full w-full object-cover object-center grayscale contrast-110"
          />
        ) : (
          <div className="editorial-frame flex h-full w-full flex-col items-center justify-center gap-1 p-3 text-center">
            <span className="editorial-index text-[9px] text-[#F5F5F5]">
              {label}
            </span>
            <span className="editorial-index text-[8px] text-[#8A8A8A]">
              {aspectRatio.replace("/", ":")} ({recommendedSize})
            </span>
            {brokenPreview && (
              <span className="editorial-index text-[8px] text-[#F5F5F5]">
                PREVIEW UNAVAILABLE
              </span>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2 p-3">
        <div>
          <p className="editorial-index text-[10px] text-[#F5F5F5]">{label}</p>
          <p className="editorial-index text-[8px] text-[#8A8A8A]">
            {aspectRatio.replace("/", ":")} · {recommendedSize}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onChooseLibrary}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 bg-[#FFFFFF] px-2.5 py-1.5 editorial-index text-[9px] font-medium text-[#050505] hover:bg-[#E5E5E5]"
          >
            <ImagePlus className="h-3 w-3" />
            CHOOSE FROM MEDIA LIBRARY
          </button>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDraftUrl(previewUrl ?? "");
                setUrlError(null);
                setPasteOpen((v) => !v);
              }}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 border border-[rgba(255,255,255,0.2)] px-2 py-1.5 editorial-index text-[9px] text-[#F5F5F5] hover:bg-[#FFFFFF] hover:text-[#050505]"
            >
              <Link2 className="h-3 w-3" />
              PASTE URL
            </button>
            <button
              type="button"
              onClick={() => {
                setBrokenPreview(false);
                setPasteOpen(false);
                setUrlError(null);
                onClear();
              }}
              title="Reset to placeholder"
              className="inline-flex cursor-pointer items-center justify-center gap-1 border border-[rgba(255,255,255,0.2)] px-2 py-1.5 editorial-index text-[9px] text-[#8A8A8A] hover:bg-[#FFFFFF] hover:text-[#050505]"
            >
              <RotateCcw className="h-3 w-3" />
              CLEAR
            </button>
          </div>
        </div>

        {pasteOpen && (
          <div className="space-y-1.5 border-t border-[rgba(255,255,255,0.12)] pt-2">
            <input
              type="text"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://... or /api/media/..."
              className="w-full border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] px-2 py-1.5 text-xs text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
            />
            {urlError && (
              <p className="editorial-index text-[8px] text-[#F5F5F5]">
                {urlError}
              </p>
            )}
            <button
              type="button"
              onClick={applyUrl}
              className="w-full cursor-pointer bg-[#FFFFFF] px-2 py-1 editorial-index text-[9px] font-medium text-[#050505]"
            >
              APPLY URL
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
