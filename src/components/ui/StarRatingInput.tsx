"use client";

import { useState, type KeyboardEvent } from "react";

const SIZE_CLASS = { sm: "text-lg", md: "text-2xl", lg: "text-3xl" } as const;

type StarRatingInputProps = {
  /** Controlled value. Omit to let the component keep its own. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** When set, a hidden input posts the score with the form. */
  name?: string;
  size?: keyof typeof SIZE_CLASS;
  disabled?: boolean;
  label?: string;
};

/** Whole-star picker, 1 to 5 (SDD 7.7). Keyboard: arrows, Home, End. */
export function StarRatingInput({
  value,
  defaultValue = 0,
  onChange,
  name,
  size = "md",
  disabled = false,
  label = "Rating",
}: StarRatingInputProps) {
  const [internal, setInternal] = useState(defaultValue);
  const [hover, setHover] = useState(0);

  const current = value ?? internal;
  const shown = hover || current;

  function select(next: number) {
    if (disabled) return;
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;

    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      next = Math.min(5, (current || 0) + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      next = Math.max(1, (current || 2) - 1);
    } else if (event.key === "Home") {
      next = 1;
    } else if (event.key === "End") {
      next = 5;
    }

    if (next !== null) {
      event.preventDefault();
      select(next);
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      onMouseLeave={() => setHover(0)}
      className={`inline-flex gap-1 leading-none ${SIZE_CLASS[size]}`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={current === star}
          aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
          tabIndex={current === star || (current === 0 && star === 1) ? 0 : -1}
          disabled={disabled}
          onClick={() => select(star)}
          onMouseEnter={() => !disabled && setHover(star)}
          className={`p-0.5 transition-colors disabled:cursor-not-allowed ${
            star <= shown ? "text-accent" : "text-border"
          }`}
        >
          ★
        </button>
      ))}
      {name ? <input type="hidden" name={name} value={current || ""} /> : null}
    </div>
  );
}
