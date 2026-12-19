/**
 * Dual-knob price range control branded to the public vendor filters.
 */
"use client";

import { formatNaira } from "@/utils/format";
import { priceRangeStep, type PriceRangeBounds } from "@/utils/search";

export function PriceRangeSlider({
  bounds,
  minValue,
  maxValue,
  onChange,
}: {
  bounds: PriceRangeBounds;
  minValue: number;
  maxValue: number;
  onChange: (next: { min: number; max: number }) => void;
}) {
  const step = priceRangeStep(bounds);
  const span = Math.max(step, bounds.max - bounds.min);
  const minPercent = ((minValue - bounds.min) / span) * 100;
  const maxPercent = ((maxValue - bounds.min) / span) * 100;
  const minOnTop = minValue > bounds.min + span / 2;

  function updateMin(next: number) {
    onChange({ min: Math.min(next, maxValue), max: maxValue });
  }

  function updateMax(next: number) {
    onChange({ min: minValue, max: Math.max(next, minValue) });
  }

  return (
    <div className="min-w-0 flex-1">
      <span className="block text-[11px] font-bold uppercase tracking-[0.04em] text-foreground">
        Price range
      </span>
      <span className="mt-0.5 block truncate text-sm font-medium text-primary">
        {formatNaira(minValue)} – {formatNaira(maxValue)}
      </span>
      <div className="relative mt-1 h-5">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#e4e0d4]" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-primary"
          style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
        />
        <input
          type="range"
          min={bounds.min}
          max={Math.max(bounds.max, bounds.min)}
          step={step}
          value={minValue}
          aria-label="Minimum price"
          onChange={(event) => updateMin(Number(event.target.value))}
          className="price-range-input"
          style={{ zIndex: minOnTop ? 4 : 3 }}
        />
        <input
          type="range"
          min={bounds.min}
          max={Math.max(bounds.max, bounds.min)}
          step={step}
          value={maxValue}
          aria-label="Maximum price"
          onChange={(event) => updateMax(Number(event.target.value))}
          className="price-range-input"
          style={{ zIndex: minOnTop ? 3 : 4 }}
        />
      </div>

      <input type="hidden" name="minPrice" value={minValue} />
      <input type="hidden" name="maxPrice" value={maxValue} />
    </div>
  );
}
