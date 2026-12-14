import type { ReactNode } from "react";

export type EmptyStateVariant =
  | "vendors"
  | "ratings"
  | "categories"
  | "users"
  | "search"
  | "generic";

type EmptyStateProps = {
  title: string;
  description?: string;
  /** Optional links or buttons, e.g. clear filters / register. */
  action?: ReactNode;
  /** Illustration theme for the empty surface */
  variant?: EmptyStateVariant;
  className?: string;
};

function EmptyIllustration({ variant }: { variant: EmptyStateVariant }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  if (variant === "vendors") {
    return (
      <svg viewBox="0 0 160 120" className="mx-auto h-28 w-40 text-primary/80" aria-hidden>
        <ellipse cx="80" cy="104" rx="52" ry="8" className="fill-accent/20" />
        <rect x="28" y="38" width="104" height="58" rx="8" {...common} className="text-primary" />
        <path d="M28 56h104" {...common} className="text-accent" />
        <path d="M48 38V28a8 8 0 0 1 8-8h48a8 8 0 0 1 8 8v10" {...common} />
        <rect x="44" y="66" width="22" height="30" rx="3" {...common} />
        <rect x="78" y="66" width="18" height="14" rx="2" {...common} className="text-accent" />
        <rect x="104" y="66" width="18" height="14" rx="2" {...common} className="text-accent" />
        <circle cx="118" cy="30" r="10" className="fill-accent/30 stroke-accent" strokeWidth="1.4" />
      </svg>
    );
  }

  if (variant === "ratings") {
    return (
      <svg viewBox="0 0 160 120" className="mx-auto h-28 w-40 text-primary/80" aria-hidden>
        <ellipse cx="80" cy="104" rx="48" ry="8" className="fill-accent/20" />
        <path
          d="M80 22 90 52h32l-26 18 10 30-26-18-26 18 10-30-26-18h32Z"
          {...common}
          className="text-accent"
        />
        <path d="M40 88h80" {...common} className="text-primary/40" />
        <circle cx="36" cy="40" r="5" className="fill-primary/15 stroke-primary" strokeWidth="1.4" />
        <circle cx="128" cy="48" r="4" className="fill-accent/40 stroke-accent" strokeWidth="1.4" />
      </svg>
    );
  }

  if (variant === "categories") {
    return (
      <svg viewBox="0 0 160 120" className="mx-auto h-28 w-40 text-primary/80" aria-hidden>
        <ellipse cx="80" cy="104" rx="50" ry="8" className="fill-accent/20" />
        <rect x="30" y="36" width="44" height="52" rx="6" {...common} />
        <rect x="86" y="28" width="44" height="60" rx="6" {...common} className="text-accent" />
        <path d="M40 50h24M40 62h18M96 44h24M96 56h16" {...common} />
        <circle cx="52" cy="28" r="8" className="fill-primary/15 stroke-primary" strokeWidth="1.4" />
      </svg>
    );
  }

  if (variant === "users") {
    return (
      <svg viewBox="0 0 160 120" className="mx-auto h-28 w-40 text-primary/80" aria-hidden>
        <ellipse cx="80" cy="104" rx="50" ry="8" className="fill-accent/20" />
        <circle cx="80" cy="42" r="16" {...common} />
        <path d="M48 92c4-18 16-28 32-28s28 10 32 28" {...common} />
        <circle cx="42" cy="50" r="10" {...common} className="text-accent" />
        <path d="M22 88c2-12 10-18 20-18" {...common} className="text-accent" />
        <circle cx="118" cy="50" r="10" {...common} className="text-accent" />
        <path d="M138 88c-2-12-10-18-20-18" {...common} className="text-accent" />
      </svg>
    );
  }

  if (variant === "search") {
    return (
      <svg viewBox="0 0 160 120" className="mx-auto h-28 w-40 text-primary/80" aria-hidden>
        <ellipse cx="80" cy="104" rx="48" ry="8" className="fill-accent/20" />
        <circle cx="70" cy="52" r="28" {...common} />
        <path d="m92 74 28 28" {...common} className="text-accent" strokeWidth="2.2" />
        <path d="M58 52h24M70 40v24" {...common} className="text-primary/35" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 160 120" className="mx-auto h-28 w-40 text-primary/80" aria-hidden>
      <ellipse cx="80" cy="104" rx="48" ry="8" className="fill-accent/20" />
      <rect x="42" y="32" width="76" height="56" rx="10" {...common} />
      <path d="M58 52h44M58 66h28" {...common} className="text-accent" />
      <circle cx="118" cy="36" r="10" className="fill-accent/25 stroke-accent" strokeWidth="1.4" />
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  action,
  variant = "generic",
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center ${className}`.trim()}
    >
      <EmptyIllustration variant={variant} />
      <h2 className="mt-5 font-display text-xl font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      {description ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {action ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action}
        </div>
      ) : null}
    </div>
  );
}
