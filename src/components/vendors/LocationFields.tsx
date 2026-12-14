"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FieldError } from "@/components/ui/FieldError";
import { NIGERIAN_STATES, getLgasForState } from "@/utils/nigeria";

export type LocationValues = {
  state: string;
  lga: string;
  city: string;
  address: string;
  latitude?: string;
  longitude?: string;
};

type SuggestItem = {
  label: string;
  latitude: number;
  longitude: number;
};

type Props = {
  /** Initial values for uncontrolled (admin) usage. */
  defaults?: Partial<LocationValues>;
  /** Controlled values (register draft). When set, parent owns state. */
  values?: Partial<LocationValues>;
  onChange?: (patch: Partial<LocationValues>) => void;
  errors?: Partial<Record<keyof LocationValues, string>>;
  /** When false, omit name attributes (register step 1 uses hidden fields on step 2). */
  includeNames?: boolean;
  showAddress?: boolean;
  className?: string;
};

function fieldClass(invalid?: boolean) {
  return `field-control ${invalid ? "border-red-600" : ""}`.trim();
}

export function LocationFields({
  defaults,
  values,
  onChange,
  errors = {},
  includeNames = true,
  showAddress = true,
  className = "",
}: Props) {
  const listId = useId();
  const controlled = values !== undefined;
  const [local, setLocal] = useState<LocationValues>({
    state: defaults?.state ?? "",
    lga: defaults?.lga ?? "",
    city: defaults?.city ?? "",
    address: defaults?.address ?? "",
    latitude: defaults?.latitude ?? "",
    longitude: defaults?.longitude ?? "",
  });
  const [suggestions, setSuggestions] = useState<SuggestItem[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const current: LocationValues = controlled
    ? {
        state: values.state ?? "",
        lga: values.lga ?? "",
        city: values.city ?? "",
        address: values.address ?? "",
        latitude: values.latitude ?? "",
        longitude: values.longitude ?? "",
      }
    : local;

  function patch(next: Partial<LocationValues>) {
    if (controlled) {
      onChange?.(next);
      return;
    }
    setLocal((prev) => ({ ...prev, ...next }));
  }

  function setField<K extends keyof LocationValues>(key: K, value: LocationValues[K]) {
    patch({ [key]: value });
  }

  const lgas = useMemo(() => getLgasForState(current.state), [current.state]);

  useEffect(() => {
    if (!showAddress) return;
    const q = current.address.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setOpen(false);
      setLoadingSuggest(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoadingSuggest(true);
      try {
        const params = new URLSearchParams({ q });
        if (current.state) params.set("state", current.state);
        const res = await fetch(`/api/geo/suggest?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setSuggestions([]);
          return;
        }
        const body = (await res.json()) as { items?: SuggestItem[] };
        const items = Array.isArray(body.items) ? body.items : [];
        setSuggestions(items);
        setOpen(items.length > 0);
        setActiveIndex(-1);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSuggestions([]);
          setOpen(false);
        }
      } finally {
        setLoadingSuggest(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [current.address, current.state, showAddress]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function selectSuggestion(item: SuggestItem) {
    patch({
      address: item.label,
      latitude: String(item.latitude),
      longitude: String(item.longitude),
    });
    setSuggestions([]);
    setOpen(false);
    setActiveIndex(-1);
  }

  function clearCoordsPatch(): Partial<LocationValues> {
    return { latitude: "", longitude: "" };
  }

  return (
    <div className={`space-y-4 ${className}`.trim()}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="loc-state" className="mb-1.5 block text-sm font-semibold">
            State
          </label>
          <select
            id="loc-state"
            name={includeNames ? "state" : undefined}
            className={fieldClass(Boolean(errors.state))}
            value={current.state}
            onChange={(e) => {
              const next = e.target.value;
              patch({ state: next, lga: "", ...clearCoordsPatch() });
            }}
            required
          >
            <option value="" disabled>
              Select state
            </option>
            {NIGERIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <FieldError message={errors.state} />
        </div>
        <div>
          <label htmlFor="loc-lga" className="mb-1.5 block text-sm font-semibold">
            LGA
          </label>
          <select
            id="loc-lga"
            name={includeNames ? "lga" : undefined}
            className={fieldClass(Boolean(errors.lga))}
            value={current.lga}
            onChange={(e) => patch({ lga: e.target.value, ...clearCoordsPatch() })}
            required
            disabled={!current.state}
          >
            <option value="" disabled>
              {current.state ? "Select LGA" : "Select a state first"}
            </option>
            {lgas.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <FieldError message={errors.lga} />
        </div>
      </div>
      <div className={showAddress ? "grid gap-4 sm:grid-cols-2" : undefined}>
        <div>
          <label htmlFor="loc-city" className="mb-1.5 block text-sm font-semibold">
            City / Area <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="loc-city"
            name={includeNames ? "city" : undefined}
            className={fieldClass(Boolean(errors.city))}
            placeholder="e.g. Ikeja"
            value={current.city}
            onChange={(e) => setField("city", e.target.value)}
          />
          <FieldError message={errors.city} />
        </div>
        {showAddress ? (
          <div ref={wrapRef} className="relative">
            <label htmlFor="loc-address" className="mb-1.5 block text-sm font-semibold">
              Street address
            </label>
            <input
              id="loc-address"
              name={includeNames ? "address" : undefined}
              className={fieldClass(Boolean(errors.address))}
              placeholder="Street, landmark…"
              value={current.address}
              autoComplete="off"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              onChange={(e) =>
                patch({
                  address: e.target.value,
                  ...clearCoordsPatch(),
                })
              }
              onFocus={() => {
                if (suggestions.length > 0) setOpen(true);
              }}
              onKeyDown={(e) => {
                if (!open || suggestions.length === 0) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIndex((i) => Math.max(i - 1, 0));
                } else if (e.key === "Enter" && activeIndex >= 0) {
                  e.preventDefault();
                  selectSuggestion(suggestions[activeIndex]);
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
              required
            />
            {includeNames ? (
              <>
                <input type="hidden" name="latitude" value={current.latitude ?? ""} />
                <input type="hidden" name="longitude" value={current.longitude ?? ""} />
              </>
            ) : null}
            <p className="mt-1 text-xs text-muted">
              Choose a suggestion for a more accurate location, or continue with your address.
              {loadingSuggest ? " Searching…" : null}
            </p>
            {open && suggestions.length > 0 ? (
              <ul
                id={listId}
                role="listbox"
                className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-border bg-white py-1 shadow-lg"
              >
                {suggestions.map((item, index) => (
                  <li key={`${item.label}-${index}`} role="option" aria-selected={index === activeIndex}>
                    <button
                      type="button"
                      className={`block w-full px-3 py-2 text-left text-sm transition ${
                        index === activeIndex ? "bg-[#f5f2ea]" : "hover:bg-[#faf8f2]"
                      }`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectSuggestion(item)}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <FieldError message={errors.address} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
