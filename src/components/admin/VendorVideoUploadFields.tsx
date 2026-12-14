/**
 * Optional short-video picker for vendor create / edit / registration.
 * Enforces max 2 files and ≤10s each before the form submits.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Label } from "@/components/ui/Label";
import {
  MAX_VENDOR_VIDEOS,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_DURATION_SECONDS,
} from "@/utils/media";

type Preview = {
  file: File;
  url: string;
  durationSeconds: number;
};

export type ExistingVendorVideo = {
  id: string;
  storagePath: string;
  durationSeconds: number;
};

function readDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(url);
      if (!Number.isFinite(duration) || duration <= 0) {
        reject(new Error("Could not read video duration."));
        return;
      }
      resolve(duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not load video."));
    };
    video.src = url;
  });
}

function syncFileInput(input: HTMLInputElement | null, files: File[]) {
  if (!input) return;
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
}

const maxMb = Math.round(MAX_VIDEO_BYTES / (1024 * 1024));

export function VendorVideoUploadFields({
  existingVideos = [],
}: {
  existingVideos?: ExistingVendorVideo[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [keptExisting, setKeptExisting] = useState(existingVideos);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [error, setError] = useState<string | null>(null);

  const slotsLeft = Math.max(0, MAX_VENDOR_VIDEOS - keptExisting.length);
  const removeVideoIds = existingVideos
    .filter((video) => !keptExisting.some((kept) => kept.id === video.id))
    .map((video) => video.id)
    .join(",");

  useEffect(() => {
    return () => {
      for (const preview of previews) URL.revokeObjectURL(preview.url);
    };
    // Only revoke on unmount for the latest list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onChange(fileList: FileList | null) {
    setError(null);
    const incoming = Array.from(fileList ?? []);
    if (incoming.length === 0) {
      for (const preview of previews) URL.revokeObjectURL(preview.url);
      setPreviews([]);
      syncFileInput(inputRef.current, []);
      return;
    }

    if (incoming.length > slotsLeft) {
      setError(
        slotsLeft === 0
          ? `This vendor already has ${MAX_VENDOR_VIDEOS} videos. Remove one to add another.`
          : `You can add at most ${slotsLeft} more video${slotsLeft === 1 ? "" : "s"}.`,
      );
      syncFileInput(inputRef.current, previews.map((p) => p.file));
      return;
    }

    const next: Preview[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (!file.type.startsWith("video/") && !/\.(mp4|webm)$/i.test(file.name)) {
        errors.push(`${file.name}: only MP4 or WebM videos are allowed.`);
        continue;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        errors.push(`${file.name}: larger than ${maxMb} MB.`);
        continue;
      }
      try {
        const duration = await readDuration(file);
        if (duration > MAX_VIDEO_DURATION_SECONDS + 0.05) {
          errors.push(
            `${file.name}: must be ${MAX_VIDEO_DURATION_SECONDS}s or shorter (got ${duration.toFixed(1)}s).`,
          );
          continue;
        }
        next.push({
          file,
          url: URL.createObjectURL(file),
          durationSeconds: Math.round(duration * 10) / 10,
        });
      } catch {
        errors.push(`${file.name}: could not read video duration.`);
      }
    }

    for (const preview of previews) URL.revokeObjectURL(preview.url);
    setPreviews(next);
    syncFileInput(inputRef.current, next.map((p) => p.file));
    if (errors.length > 0) setError(errors.join(" "));
  }

  function removePreviewAt(index: number) {
    setError(null);
    const next = previews.filter((_, i) => i !== index);
    URL.revokeObjectURL(previews[index]!.url);
    setPreviews(next);
    syncFileInput(inputRef.current, next.map((p) => p.file));
  }

  function removeExisting(id: string) {
    setError(null);
    setKeptExisting((prev) => prev.filter((video) => video.id !== id));
    // Clear pending adds if slots change — keep files that still fit.
    if (previews.length > 0) {
      const nextSlots = Math.max(
        0,
        MAX_VENDOR_VIDEOS - (keptExisting.length - 1),
      );
      if (previews.length > nextSlots) {
        for (const preview of previews.slice(nextSlots)) {
          URL.revokeObjectURL(preview.url);
        }
        const trimmed = previews.slice(0, nextSlots);
        setPreviews(trimmed);
        syncFileInput(inputRef.current, trimmed.map((p) => p.file));
      }
    }
  }

  return (
    <div>
      <Label htmlFor="videos">Short videos (optional)</Label>
      <p className="mt-1 text-xs text-muted">
        Up to {MAX_VENDOR_VIDEOS} clips, {MAX_VIDEO_DURATION_SECONDS} seconds and {maxMb} MB each.
        MP4 or WebM.
      </p>

      {keptExisting.length > 0 ? (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {keptExisting.map((video) => (
            <li key={video.id} className="overflow-hidden rounded-xl ring-1 ring-border">
              <video
                src={video.storagePath}
                className="aspect-video w-full bg-black object-contain"
                controls
                playsInline
                preload="metadata"
              />
              <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-muted">
                <span>{video.durationSeconds.toFixed(1).replace(/\.0$/, "")}s · saved</span>
                <button
                  type="button"
                  className="text-primary underline"
                  onClick={() => removeExisting(video.id)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {slotsLeft > 0 ? (
        <input
          ref={inputRef}
          id="videos"
          name="videos"
          type="file"
          accept="video/mp4,video/webm"
          multiple={slotsLeft > 1}
          className="field-control mt-2"
          onChange={(event) => void onChange(event.target.files)}
        />
      ) : (
        <p className="mt-2 text-xs text-muted">Remove a saved video to upload a new one.</p>
      )}
      <input type="hidden" name="videoDurations" value={previews.map((p) => p.durationSeconds).join(",")} />
      <input type="hidden" name="removeVideoIds" value={removeVideoIds} />
      {error ? <p className="mt-2 text-sm text-[#B42318]">{error}</p> : null}
      {previews.length > 0 ? (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {previews.map((preview, index) => (
            <li
              key={`${preview.file.name}-${preview.file.size}-${index}`}
              className="overflow-hidden rounded-xl ring-1 ring-border"
            >
              <video
                src={preview.url}
                className="aspect-video w-full bg-black object-contain"
                controls
                playsInline
                muted
              />
              <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-muted">
                <span>
                  {preview.file.name} · {preview.durationSeconds}s
                </span>
                <button
                  type="button"
                  className="text-primary underline"
                  onClick={() => removePreviewAt(index)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
