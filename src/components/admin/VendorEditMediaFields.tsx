/**
 * Vendor edit media: click logo/image to pick a replacement locally.
 * Add (+) picks one image at a time with preview, up to MAX_VENDOR_IMAGES.
 * Removals/replacements/adds submit only with Save changes.
 * Local drafts survive remounts while the save action is in flight.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Label } from "@/components/ui/Label";
import { MAX_VENDOR_IMAGES } from "@/utils/media";
import {
  getVendorEditMediaDraft,
  setVendorEditMediaDraft,
  type MediaDraftPendingAdd,
  type MediaDraftSlot,
} from "@/components/admin/vendor-edit-media-draft";

type ServiceImage = {
  id: string;
  storagePath: string;
  altText: string;
};

function syncFileInput(input: HTMLInputElement | null, files: File[]) {
  if (!input) return;
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
}

function slotsFromImages(images: ServiceImage[]): MediaDraftSlot[] {
  return images.map((image) => ({
    id: image.id,
    altText: image.altText,
    originalPath: image.storagePath,
    previewUrl: image.storagePath,
    replacementFile: null,
    markedForRemoval: false,
  }));
}

export function VendorEditMediaFields({
  vendorId,
  businessName,
  logoPath,
  images,
}: {
  vendorId: string;
  businessName: string;
  logoPath: string | null;
  images: ServiceImage[];
}) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const addPickerRef = useRef<HTMLInputElement>(null);
  const photosSubmitRef = useRef<HTMLInputElement>(null);
  const replaceInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const pendingReplaceKeyRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);

  const draft = getVendorEditMediaDraft(vendorId);

  const [logoPreview, setLogoPreview] = useState<string | null>(
    () => draft?.logoPreview ?? null,
  );
  const [logoFile, setLogoFile] = useState<File | null>(() => draft?.logoFile ?? null);
  const [pendingAdds, setPendingAdds] = useState<MediaDraftPendingAdd[]>(
    () => draft?.pendingAdds ?? [],
  );
  const [slots, setSlots] = useState<MediaDraftSlot[]>(
    () => draft?.slots ?? slotsFromImages(images),
  );
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  // Persist draft whenever local media state changes.
  useEffect(() => {
    setVendorEditMediaDraft(vendorId, {
      logoPreview,
      logoFile,
      slots,
      pendingAdds,
    });
  }, [vendorId, logoPreview, logoFile, slots, pendingAdds]);

  // Re-apply File objects onto hidden inputs after mount/remount.
  useEffect(() => {
    syncFileInput(logoInputRef.current, logoFile ? [logoFile] : []);
    syncFileInput(
      photosSubmitRef.current,
      pendingAdds.map((item) => item.file),
    );
    for (const slot of slots) {
      const input = replaceInputRefs.current[slot.id];
      if (!input) continue;
      syncFileInput(input, slot.replacementFile ? [slot.replacementFile] : []);
    }
    hydratedRef.current = true;
  }, [logoFile, pendingAdds, slots]);

  // Soft-sync server image list without wiping in-progress local edits.
  const imagesKey = images.map((image) => `${image.id}:${image.storagePath}`).join("|");
  useEffect(() => {
    setSlots((previous) => {
      const previousById = new Map(previous.map((slot) => [slot.id, slot]));
      const next = images.map((image) => {
        const existing = previousById.get(image.id);
        if (!existing) {
          return {
            id: image.id,
            altText: image.altText,
            originalPath: image.storagePath,
            previewUrl: image.storagePath,
            replacementFile: null,
            markedForRemoval: false,
          };
        }
        if (existing.markedForRemoval || existing.replacementFile) {
          return {
            ...existing,
            originalPath: image.storagePath,
            altText: image.altText,
          };
        }
        return {
          ...existing,
          originalPath: image.storagePath,
          previewUrl: image.storagePath,
          altText: image.altText,
          replacementFile: null,
          markedForRemoval: false,
        };
      });

      const unchanged =
        next.length === previous.length &&
        next.every((slot, index) => {
          const prior = previous[index];
          return (
            prior &&
            prior.id === slot.id &&
            prior.previewUrl === slot.previewUrl &&
            prior.markedForRemoval === slot.markedForRemoval &&
            prior.replacementFile === slot.replacementFile &&
            prior.altText === slot.altText
          );
        });
      return unchanged ? previous : next;
    });
    // imagesKey tracks id+path; `images` is listed for the mapper closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey]);

  useEffect(() => {
    return () => {
      // Keep draft across remounts during save. Clear only after a short idle
      // if navigated away without pending files — handled on vendor view mount.
    };
  }, [vendorId]);

  const visibleSlots = useMemo(
    () => slots.filter((slot) => !slot.markedForRemoval),
    [slots],
  );

  const totalVisible = visibleSlots.length + pendingAdds.length;
  const canAddMore = totalVisible < MAX_VENDOR_IMAGES;

  const removeImageIds = useMemo(
    () =>
      slots
        .filter((slot) => slot.markedForRemoval)
        .map((slot) => slot.id)
        .join(","),
    [slots],
  );

  function onLogoChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) {
      setLogoFile(null);
      setLogoPreview((previous) => {
        if (previous?.startsWith("blob:")) URL.revokeObjectURL(previous);
        return null;
      });
      return;
    }
    const url = URL.createObjectURL(file);
    setLogoFile(file);
    setLogoPreview((previous) => {
      if (previous?.startsWith("blob:")) URL.revokeObjectURL(previous);
      return url;
    });
  }

  function onReplaceImage(imageId: string, fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSlots((previous) =>
      previous.map((slot) => {
        if (slot.id !== imageId) return slot;
        if (slot.previewUrl.startsWith("blob:")) URL.revokeObjectURL(slot.previewUrl);
        return {
          ...slot,
          previewUrl: url,
          replacementFile: file,
          markedForRemoval: false,
        };
      }),
    );
  }

  function markRemoved(imageId: string) {
    setSlots((previous) =>
      previous.map((slot) => {
        if (slot.id !== imageId) return slot;
        if (slot.previewUrl.startsWith("blob:") && slot.replacementFile) {
          URL.revokeObjectURL(slot.previewUrl);
        }
        const input = replaceInputRefs.current[imageId];
        if (input) input.value = "";
        return {
          ...slot,
          previewUrl: slot.originalPath,
          replacementFile: null,
          markedForRemoval: true,
        };
      }),
    );
  }

  function onAddPickerChange(fileList: FileList | null) {
    const file = fileList?.[0];
    const replaceKey = pendingReplaceKeyRef.current;
    pendingReplaceKeyRef.current = null;
    if (addPickerRef.current) addPickerRef.current.value = "";
    if (!file) return;

    if (replaceKey) {
      setPendingAdds((previous) =>
        previous.map((item) => {
          if (item.key !== replaceKey) return item;
          URL.revokeObjectURL(item.previewUrl);
          return {
            ...item,
            file,
            previewUrl: URL.createObjectURL(file),
          };
        }),
      );
      return;
    }

    setPendingAdds((previous) => {
      const keptExisting = slotsRef.current.filter((slot) => !slot.markedForRemoval).length;
      if (keptExisting + previous.length >= MAX_VENDOR_IMAGES) return previous;
      return [
        ...previous,
        {
          key: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          previewUrl: URL.createObjectURL(file),
        },
      ];
    });
  }

  function removePendingAdd(key: string) {
    setPendingAdds((previous) => {
      const removed = previous.find((item) => item.key === key);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return previous.filter((item) => item.key !== key);
    });
  }

  function openAddPicker() {
    pendingReplaceKeyRef.current = null;
    addPickerRef.current?.click();
  }

  function openReplacePending(key: string) {
    pendingReplaceKeyRef.current = key;
    addPickerRef.current?.click();
  }

  const displayLogo = logoPreview ?? logoPath;
  const hasPendingChanges =
    Boolean(logoFile) ||
    pendingAdds.length > 0 ||
    slots.some((slot) => slot.replacementFile || slot.markedForRemoval);

  return (
    <div className="space-y-5">
      <input type="hidden" name="removeImageIds" value={removeImageIds} />

      <div>
        <Label>Business logo</Label>
        <p className="mt-1 text-xs text-muted">Click the logo to choose a new image.</p>
        <input
          ref={logoInputRef}
          id="logo"
          name="logo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => onLogoChange(event.target.files)}
        />
        <button
          type="button"
          onClick={() => logoInputRef.current?.click()}
          className="mt-2 flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-[#f3f0e8] ring-1 ring-border transition hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={displayLogo ? "Change business logo" : "Upload business logo"}
        >
          {displayLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={displayLogo} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="px-2 text-center text-[11px] font-medium text-muted">
              Add logo
            </span>
          )}
        </button>
      </div>

      <div>
        <Label>Service images</Label>
        <p className="mt-1 text-xs text-muted">
          Click + to add one image at a time (up to {MAX_VENDOR_IMAGES}). Click an
          existing image to replace it. Changes apply when you save.
        </p>

        <input
          ref={photosSubmitRef}
          id="photos"
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          tabIndex={-1}
        />
        <input
          ref={addPickerRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => onAddPickerChange(event.target.files)}
        />

        <div className="mt-2 flex flex-wrap gap-2">
          {visibleSlots.map((slot, index) => (
            <div key={slot.id} className="relative">
              <input
                ref={(node) => {
                  replaceInputRefs.current[slot.id] = node;
                  if (node && slot.replacementFile && hydratedRef.current) {
                    syncFileInput(node, [slot.replacementFile]);
                  }
                }}
                type="file"
                name={`replacePhoto_${slot.id}`}
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => onReplaceImage(slot.id, event.target.files)}
              />
              <button
                type="button"
                onClick={() => replaceInputRefs.current[slot.id]?.click()}
                className="relative block h-16 w-16 overflow-hidden rounded-lg ring-1 ring-border transition hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={`Replace image ${index + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slot.previewUrl}
                  alt={slot.altText || businessName}
                  className="h-full w-full object-cover"
                />
                {index === 0 ? (
                  <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 text-center text-[9px] font-medium text-white">
                    Banner
                  </span>
                ) : null}
                {slot.replacementFile ? (
                  <span className="absolute left-0.5 top-0.5 rounded bg-primary/90 px-1 text-[8px] font-semibold text-white">
                    New
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                onClick={() => markRemoved(slot.id)}
                className="absolute -right-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-red-600"
                aria-label={`Remove image ${index + 1}`}
              >
                <svg
                  viewBox="0 0 12 12"
                  className="h-3 w-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden
                >
                  <path d="M3 3l6 6M9 3 3 9" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))}

          {pendingAdds.map((item, index) => (
            <div key={item.key} className="relative">
              <button
                type="button"
                onClick={() => openReplacePending(item.key)}
                className="relative block h-16 w-16 overflow-hidden rounded-lg ring-1 ring-border transition hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={`Change new image ${index + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-0.5 top-0.5 rounded bg-primary/90 px-1 text-[8px] font-semibold text-white">
                  New
                </span>
                {visibleSlots.length === 0 && index === 0 ? (
                  <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 text-center text-[9px] font-medium text-white">
                    Banner
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                onClick={() => removePendingAdd(item.key)}
                className="absolute -right-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-red-600"
                aria-label={`Remove new image ${index + 1}`}
              >
                <svg
                  viewBox="0 0 12 12"
                  className="h-3 w-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden
                >
                  <path d="M3 3l6 6M9 3 3 9" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))}

          {canAddMore ? (
            <button
              type="button"
              onClick={openAddPicker}
              className="flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-border bg-[#faf8f2] text-muted transition hover:border-primary/50 hover:text-primary"
              aria-label="Add service image"
            >
              <svg
                viewBox="0 0 16 16"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <path d="M8 3v10M3 8h10" strokeLinecap="round" />
              </svg>
              <span className="text-[9px] font-medium">Add</span>
            </button>
          ) : null}
        </div>

        <p className="mt-2 text-xs text-muted">
          {totalVisible}/{MAX_VENDOR_IMAGES} images
          {hasPendingChanges
            ? " · Pending changes apply when you click Save changes"
            : ""}
        </p>
      </div>
    </div>
  );
}
