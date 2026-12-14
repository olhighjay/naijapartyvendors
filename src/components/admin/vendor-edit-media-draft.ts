/**
 * In-memory draft for vendor edit media so previews survive remounts
 * while the save server action is in flight.
 */
export type MediaDraftSlot = {
  id: string;
  altText: string;
  originalPath: string;
  previewUrl: string;
  replacementFile: File | null;
  markedForRemoval: boolean;
};

export type MediaDraftPendingAdd = {
  key: string;
  file: File;
  previewUrl: string;
};

export type VendorEditMediaDraft = {
  logoPreview: string | null;
  logoFile: File | null;
  slots: MediaDraftSlot[];
  pendingAdds: MediaDraftPendingAdd[];
};

const drafts = new Map<string, VendorEditMediaDraft>();

export function getVendorEditMediaDraft(vendorId: string) {
  return drafts.get(vendorId) ?? null;
}

export function setVendorEditMediaDraft(
  vendorId: string,
  draft: VendorEditMediaDraft,
) {
  drafts.set(vendorId, draft);
}

export function clearVendorEditMediaDraft(vendorId: string) {
  drafts.delete(vendorId);
}
