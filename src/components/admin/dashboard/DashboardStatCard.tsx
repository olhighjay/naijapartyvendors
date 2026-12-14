import Link from "next/link";

export type StatTone = "pink" | "purple" | "lavender" | "orange" | "teal";

const TONE_RING: Record<StatTone, string> = {
  pink: "ring-[#f3c4d4]",
  purple: "ring-[#d9c7f0]",
  lavender: "ring-[#c9c6f5]",
  orange: "ring-[#f3c9a5]",
  teal: "ring-[#b7e0e4]",
};

type Props = {
  label: string;
  value: number;
  hint: string;
  /** Path under /public, e.g. /icons/total_vendors.svg */
  iconSrc: string;
  tone?: StatTone;
  /** Categories card in the mock has a trailing + control. */
  actionHref?: string;
  actionLabel?: string;
};

export function DashboardStatCard({
  label,
  value,
  hint,
  iconSrc,
  tone = "pink",
  actionHref,
  actionLabel = "Add",
}: Props) {
  return (
    <div
      className={`flex flex-col rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 sm:p-5 ${TONE_RING[tone]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="pt-1 text-[12px] font-medium leading-tight text-[#5b6475]">{label}</p>
        <div className="flex items-center gap-1">
          {actionHref ? (
            <Link
              href={actionHref}
              className="flex h-6 w-6 items-center justify-center rounded-md text-[#1e3a5f] transition hover:bg-[#eef0f4]"
              aria-label={actionLabel}
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M8 3v10M3 8h10" strokeLinecap="round" />
              </svg>
            </Link>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={iconSrc}
            alt=""
            width={34}
            height={34}
            className="h-[34px] w-[34px] shrink-0"
            aria-hidden
          />
        </div>
      </div>

      <p className="mt-3 text-[18px] font-semibold leading-tight tracking-tight tabular-nums text-[#1e3a5f]">
        {value.toLocaleString()}
      </p>
      <p className="mt-1 text-[10px] leading-tight text-[#8b93a7]">{hint}</p>
    </div>
  );
}
