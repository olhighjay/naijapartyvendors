/**
 * Shared vendor search/filter panel (homepage + /vendors).
 */
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { PriceRangeSlider } from "@/components/vendors/PriceRangeSlider";
import { NIGERIAN_STATES, getLgasForState } from "@/utils/nigeria";
import {
  clampPrice,
  type PriceRangeBounds,
} from "@/utils/search";
import { useToastStore } from "@/stores/toast-store";

type CategoryOption = { id: string; slug: string; name: string };

export type VendorSearchDefaults = {
  q?: string;
  category?: string;
  state?: string;
  city?: string;
  /** Preserved when searching from /vendors */
  sort?: string;
  near?: boolean;
  lat?: string;
  lng?: string;
  minPrice?: string;
  maxPrice?: string;
};

function ChevronDown() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#8b93a7]"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 6.25 8 10.25 12 6.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function buildVendorsQuery(
  form: HTMLFormElement,
  near: { lat: string; lng: string } | null,
  priceBounds?: PriceRangeBounds,
) {
  const data = new FormData(form);
  const qs = new URLSearchParams();
  for (const key of ["q", "category"] as const) {
    const value = String(data.get(key) ?? "").trim();
    if (value) qs.set(key, value);
  }
  if (near) {
    qs.set("near", "1");
    qs.set("lat", near.lat);
    qs.set("lng", near.lng);
  } else {
    for (const key of ["state", "city", "sort"] as const) {
      const value = String(data.get(key) ?? "").trim();
      if (value) qs.set(key, value);
    }
  }
  if (priceBounds) {
    const minPrice = Number(data.get("minPrice"));
    const maxPrice = Number(data.get("maxPrice"));
    if (Number.isFinite(minPrice) && minPrice > priceBounds.min) {
      qs.set("minPrice", String(Math.round(minPrice)));
    }
    if (Number.isFinite(maxPrice) && maxPrice < priceBounds.max) {
      qs.set("maxPrice", String(Math.round(maxPrice)));
    }
  }
  return qs;
}

export function LandingHeroSearch({
  categories,
  defaults,
  softNavigate = false,
  showKeyword = true,
  priceBounds,
}: {
  categories: CategoryOption[];
  defaults?: VendorSearchDefaults;
  /** Soft client navigation on /vendors (no full document reload). */
  softNavigate?: boolean;
  /** Homepage and /vendors hide free text; /vendors also shows price range. */
  showKeyword?: boolean;
  priceBounds?: PriceRangeBounds;
}) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState(defaults?.state ?? "");
  const [nearMe, setNearMe] = useState(Boolean(defaults?.near));
  const [nearCoords, setNearCoords] = useState<{ lat: string; lng: string } | null>(
    defaults?.near && defaults.lat && defaults.lng
      ? { lat: defaults.lat, lng: defaults.lng }
      : null,
  );
  const [locating, setLocating] = useState(false);
  const shouldScrollRef = useRef(false);
  const wasPendingRef = useRef(false);
  const lgas = useMemo(() => (state ? getLgasForState(state) : []), [state]);
  const initialMin = priceBounds
    ? clampPrice(Number(defaults?.minPrice ?? priceBounds.min), priceBounds)
    : 0;
  const initialMax = priceBounds
    ? clampPrice(Number(defaults?.maxPrice ?? priceBounds.max), priceBounds)
    : 0;
  const [priceMin, setPriceMin] = useState(
    priceBounds ? Math.min(initialMin, initialMax) : 0,
  );
  const [priceMax, setPriceMax] = useState(
    priceBounds ? Math.max(initialMin, initialMax) : 0,
  );

  useEffect(() => {
    setNearMe(Boolean(defaults?.near));
    setNearCoords(
      defaults?.near && defaults.lat && defaults.lng
        ? { lat: defaults.lat, lng: defaults.lng }
        : null,
    );
    setState(defaults?.state ?? "");
    if (priceBounds) {
      const nextMin = clampPrice(
        Number(defaults?.minPrice ?? priceBounds.min),
        priceBounds,
      );
      const nextMax = clampPrice(
        Number(defaults?.maxPrice ?? priceBounds.max),
        priceBounds,
      );
      setPriceMin(Math.min(nextMin, nextMax));
      setPriceMax(Math.max(nextMin, nextMax));
    }
  }, [
    defaults?.near,
    defaults?.lat,
    defaults?.lng,
    defaults?.state,
    defaults?.minPrice,
    defaults?.maxPrice,
    priceBounds,
  ]);

  useEffect(() => {
    if (wasPendingRef.current && !isPending && shouldScrollRef.current) {
      shouldScrollRef.current = false;
      document
        .getElementById("vendor-results")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    wasPendingRef.current = isPending;
  }, [isPending]);

  function navigateWithForm(form: HTMLFormElement, near: { lat: string; lng: string } | null) {
    const qs = buildVendorsQuery(form, near, priceBounds);
    const href = qs.toString() ? `/vendors?${qs.toString()}` : "/vendors";
    shouldScrollRef.current = true;
    startTransition(() => {
      router.push(href);
    });
  }

  function onSoftSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithForm(event.currentTarget, nearMe ? nearCoords : null);
  }

  function toggleNearMe(checked: boolean, form: HTMLFormElement | null) {
    if (!checked) {
      setNearMe(false);
      setNearCoords(null);
      if (form) navigateWithForm(form, null);
      return;
    }
    if (!navigator.geolocation) {
      showToast("Location is not available in this browser.", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: String(pos.coords.latitude),
          lng: String(pos.coords.longitude),
        };
        setNearMe(true);
        setNearCoords(next);
        setLocating(false);
        setState("");
        if (form) navigateWithForm(form, next);
      },
      () => {
        setLocating(false);
        setNearMe(false);
        setNearCoords(null);
        showToast("Could not get your location. Check browser permissions.", "error");
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60_000 },
    );
  }

  const showNearMe = !showKeyword;
  const locationDisabled = nearMe;

  return (
    <form
      action="/vendors"
      method="get"
      onSubmit={softNavigate ? onSoftSubmit : undefined}
      className="flex flex-col gap-3 rounded-[24px] bg-white p-3 shadow-[0_18px_50px_rgba(28,91,78,0.12)] ring-1 ring-black/5"
    >
      {showNearMe ? (
        <div className="flex items-center justify-between gap-3 px-2 pt-1 sm:justify-start">
          <span
            id="near-me-label"
            className="text-sm font-medium text-foreground"
          >
            {locating ? "Getting your location…" : "Show vendors near me"}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={nearMe}
            aria-labelledby="near-me-label"
            disabled={locating || isPending}
            onClick={(event) =>
              toggleNearMe(!nearMe, event.currentTarget.form)
            }
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 ${
              nearMe ? "bg-primary" : "bg-[#d8dde8]"
            }`}
          >
            <span
              aria-hidden
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                nearMe ? "translate-x-[1.125rem]" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-0 lg:p-0 lg:pl-2">
        {!locationDisabled && defaults?.sort ? (
          <input type="hidden" name="sort" value={defaults.sort} />
        ) : null}
        {nearMe && nearCoords ? (
          <>
            <input type="hidden" name="near" value="1" />
            <input type="hidden" name="lat" value={nearCoords.lat} />
            <input type="hidden" name="lng" value={nearCoords.lng} />
          </>
        ) : null}

        {showKeyword ? (
          <>
            <label className="flex min-w-0 flex-[1.15] items-center gap-2 px-3 py-2 lg:px-2">
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-[0.04em] text-foreground">
                  What do you need?
                </span>
                <input
                  name="q"
                  defaultValue={defaults?.q ?? ""}
                  placeholder="e.g Photographer"
                  className="mt-0.5 w-full border-0 bg-transparent p-0 text-sm text-foreground outline-none placeholder:text-[#8b93a7]"
                />
              </span>
              <ChevronDown />
            </label>

            <div className="hidden h-10 w-px bg-border lg:block" />
          </>
        ) : defaults?.q ? (
          <input type="hidden" name="q" value={defaults.q} />
        ) : null}

        <label className="relative flex min-w-0 flex-1 items-center gap-2 px-3 py-2 lg:px-3">
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-[0.04em] text-foreground">
              Services
            </span>
            <select
              name="category"
              defaultValue={defaults?.category ?? ""}
              className="mt-0.5 w-full appearance-none border-0 bg-transparent p-0 text-sm text-[#8b93a7] outline-none"
            >
              <option value="">Click here to select</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </span>
          <ChevronDown />
        </label>

        <div className="hidden h-10 w-px bg-border lg:block" />

        <label
          className={`relative flex min-w-0 flex-1 items-center gap-2 px-3 py-2 lg:px-3 ${locationDisabled ? "opacity-50" : ""}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-[0.04em] text-foreground">
              State
            </span>
            <select
              name="state"
              value={locationDisabled ? "" : state}
              onChange={(event) => setState(event.target.value)}
              disabled={locationDisabled}
              className="mt-0.5 w-full appearance-none border-0 bg-transparent p-0 text-sm text-[#8b93a7] outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">Click here to select</option>
              {NIGERIAN_STATES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </span>
          <ChevronDown />
        </label>

        <div className="hidden h-10 w-px bg-border lg:block" />

        <label
          className={`relative flex min-w-0 flex-1 items-center gap-2 px-3 py-2 lg:px-3 ${locationDisabled ? "opacity-50" : ""}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-[0.04em] text-foreground">
              LGA
            </span>
            <select
              name="city"
              defaultValue={
                !locationDisabled && defaults?.state && defaults.state === state
                  ? (defaults.city ?? "")
                  : ""
              }
              disabled={locationDisabled || !state}
              key={locationDisabled ? "near" : state || "no-state"}
              className="mt-0.5 w-full appearance-none border-0 bg-transparent p-0 text-sm text-[#8b93a7] outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">Click here to select</option>
              {lgas.map((lga) => (
                <option key={lga} value={lga}>
                  {lga}
                </option>
              ))}
            </select>
          </span>
          <ChevronDown />
        </label>

        {priceBounds ? (
          <>
            <div className="hidden h-10 w-px bg-border lg:block" />
            <div className="relative flex min-w-0 flex-1 items-center px-3 py-2 lg:px-3">
              <PriceRangeSlider
                bounds={priceBounds}
                minValue={priceMin}
                maxValue={priceMax}
                onChange={({ min, max }) => {
                  setPriceMin(min);
                  setPriceMax(max);
                }}
              />
            </div>
          </>
        ) : null}

        <button
          type="submit"
          disabled={locating || (softNavigate && isPending)}
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-wait disabled:opacity-80 lg:min-h-[3.25rem]"
        >
          {softNavigate && isPending ? "Fetching..." : "Search Vendor"}
        </button>
      </div>
    </form>
  );
}
