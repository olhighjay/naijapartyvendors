/**
 * Full-screen image gallery viewer with prev/next, keyboard, and swipe support.
 */
"use client";

import { useCallback, useEffect, useRef, type TouchEvent } from "react";

export type GalleryViewerImage = {
  id: string;
  storagePath: string;
  altText?: string;
};

const SWIPE_THRESHOLD_PX = 40;

export function ImageGalleryViewer({
  images,
  index,
  onClose,
  onChangeIndex,
  label = "Photo",
}: {
  images: GalleryViewerImage[];
  index: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
  label?: string;
}) {
  const open = index !== null && images.length > 0;
  const current = open ? images[index]! : null;
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const goPrev = useCallback(() => {
    if (index === null || images.length === 0) return;
    onChangeIndex((index - 1 + images.length) % images.length);
  }, [index, images.length, onChangeIndex]);

  const goNext = useCallback(() => {
    if (index === null || images.length === 0) return;
    onChangeIndex((index + 1) % images.length);
  }, [index, images.length, onChangeIndex]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, goPrev, goNext]);

  function onTouchStart(event: TouchEvent) {
    const touch = event.changedTouches[0];
    if (!touch) return;
    swiped.current = false;
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function onTouchEnd(event: TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || images.length < 2) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) return;
    swiped.current = true;
    if (dx < 0) goNext();
    else goPrev();
  }

  function onBackdropClick() {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    onClose();
  }

  if (!open || !current) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex touch-pan-y items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${label} viewer`}
      onClick={onBackdropClick}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        aria-label="Close viewer"
      >
        <svg viewBox="0 0 16 16" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M3 3l10 10M13 3 3 13" strokeLinecap="round" />
        </svg>
      </button>

      {images.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goPrev();
            }}
            className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
            aria-label="Previous image"
          >
            <svg viewBox="0 0 16 16" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
            className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
            aria-label="Next image"
          >
            <svg viewBox="0 0 16 16" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="m6 3 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      ) : null}

      <div
        className="relative flex max-h-[85vh] max-w-[min(960px,92vw)] flex-col items-center gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.storagePath}
          alt={current.altText || label}
          draggable={false}
          className="max-h-[78vh] w-auto max-w-full select-none rounded-xl object-contain shadow-2xl"
        />
        <p className="text-sm text-white/80">
          {index! + 1} / {images.length}
        </p>
      </div>
    </div>
  );
}
