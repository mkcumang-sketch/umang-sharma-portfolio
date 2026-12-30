"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";

export interface PickerMediaAsset {
  id: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  altText: string;
  sha256: string;
  url: string;
  createdAt: string;
}

export type TargetAspect = "3/4" | "4/5" | "16/10";

interface ImagePickerModalProps {
  open: boolean;
  title: string;
  aspectRatio: TargetAspect;
  assets: PickerMediaAsset[];
  selectedId?: string | null;
  onClose: () => void;
  onSelect: (asset: PickerMediaAsset) => void;
  onUploaded: (asset: PickerMediaAsset) => void;
}

const ASPECT_CLASS: Record<TargetAspect, string> = {
  "3/4": "aspect-[3/4]",
  "4/5": "aspect-[4/5]",
  "16/10": "aspect-[16/10]",
};

export function uploadMediaWithProgress(
  file: File,
  altText: string,
  onProgress: (percent: number) => void,
): Promise<{ asset: PickerMediaAsset }> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("altText", altText);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      let body: { asset?: PickerMediaAsset; message?: string } | null = null;
      try {
        body = JSON.parse(xhr.responseText) as {
          asset?: PickerMediaAsset;
          message?: string;
        };
      } catch {
        body = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && body?.asset) {
        resolve({ asset: body.asset });
      } else {
        const fallback =
          xhr.status === 413
            ? "File exceeds maximum 5 MiB limit (413)."
            : xhr.status === 415
              ? "Unsupported or spoofed image format rejected (415)."
              : "Upload failed.";
        reject(new Error(body?.message ?? fallback));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

export function ImagePickerModal({
  open,
  title,
  aspectRatio,
  assets,
  selectedId,
  onClose,
  onSelect,
  onUploaded,
}: ImagePickerModalProps) {
  const [altText, setAltText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const previewAspectClass =
    aspectRatio === "3/4"
      ? ASPECT_CLASS["3/4"]
      : aspectRatio === "4/5"
        ? ASPECT_CLASS["4/5"]
        : ASPECT_CLASS["16/10"];

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    setProgress(0);
    try {
      const { asset } = await uploadMediaWithProgress(file, altText, setProgress);
      setAltText("");
      onUploaded(asset);
      onSelect(asset);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden border border-[#FFFFFF] bg-[#0E0E0E]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.14)] px-6 py-4">
          <div>
            <p className="editorial-index text-[9px] text-[#8A8A8A]">
              MEDIA PICKER · TARGET RATIO {aspectRatio.replace("/", ":")}
            </p>
            <h2 className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image picker"
            className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[rgba(255,255,255,0.2)] text-[#F5F5F5] hover:bg-[#FFFFFF] hover:text-[#050505]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Inline direct upload zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex flex-wrap items-center gap-3 border-b border-[rgba(255,255,255,0.14)] px-6 py-4 transition-colors ${
            dragging ? "bg-[#1A1A1A]" : "bg-[#050505]"
          }`}
        >
          <input
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Alt text for new upload"
            className="min-w-[180px] flex-1 border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E] px-3 py-2 text-xs text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 bg-[#FFFFFF] px-4 py-2 editorial-index text-[10px] font-medium text-[#050505] hover:bg-[#E5E5E5]">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? `UPLOADING ${progress}%` : "UPLOAD & SELECT"}
            <input
              type="file"
              disabled={uploading}
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
              className="hidden"
            />
          </label>
          <span className="editorial-index w-full text-[9px] text-[#8A8A8A]">
            SANITIZED WEBP · EXIF STRIPPED · MAX 5 MIB (DRAG & DROP OR BROWSE)
          </span>
          {uploading && (
            <div className="h-1 w-full bg-[rgba(255,255,255,0.14)]">
              <div
                className="h-full bg-[#FFFFFF] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="w-full border border-[#FFFFFF] bg-[#0E0E0E] px-3 py-2 editorial-index text-[10px] text-[#F5F5F5]"
            >
              {error}
            </p>
          )}
        </div>

        {/* Grid of existing assets with exact target aspect ratio preview */}
        <div className="flex-1 overflow-y-auto p-6">
          {assets.length === 0 ? (
            <p className="editorial-index text-center text-xs text-[#8A8A8A]">
              No uploaded images yet. Drop a file above to upload &amp; assign.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {assets.map((asset) => {
                const isSelected = asset.id === selectedId;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset);
                      onClose();
                    }}
                    className={`group cursor-pointer border text-left transition-colors ${
                      isSelected
                        ? "border-[#FFFFFF] bg-[#1A1A1A]"
                        : "border-[rgba(255,255,255,0.14)] bg-[#050505] hover:border-[#FFFFFF]"
                    }`}
                  >
                    <div
                      className={`${previewAspectClass} w-full overflow-hidden border-b border-[rgba(255,255,255,0.12)] bg-[#050505]`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={asset.url}
                        alt={asset.altText || asset.storageKey}
                        className="h-full w-full object-cover object-center grayscale contrast-110 transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2.5">
                      <p className="truncate editorial-index text-[9px] text-[#F5F5F5]">
                        {asset.altText || asset.storageKey}
                      </p>
                      <p className="mt-1 editorial-index text-[8px] text-[#8A8A8A]">
                        {asset.width}×{asset.height} · {Math.round(asset.sizeBytes / 1024)} KB
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
