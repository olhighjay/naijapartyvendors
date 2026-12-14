import { StarRatingInput } from "@/components/ui/StarRatingInput";

const SIZE_CLASS = { sm: "text-sm", md: "text-xl", lg: "text-3xl" } as const;

type StarRatingProps = {
  value: number;
  size?: keyof typeof SIZE_CLASS;
  /** Pass to make the stars a picker (client-side, whole stars). */
  onChange?: (value: number) => void;
  /** Interactive only: posts the score with a form. */
  name?: string;
  disabled?: boolean;
};

/**
 * Read-only stars by default, with fractional fill for averages.
 * Pass `onChange` for the interactive picker.
 */
export function StarRating({
  value,
  size = "md",
  onChange,
  name,
  disabled,
}: StarRatingProps) {
  if (onChange || name) {
    return (
      <StarRatingInput
        value={onChange ? value : undefined}
        defaultValue={onChange ? undefined : value}
        onChange={onChange}
        name={name}
        size={size}
        disabled={disabled}
      />
    );
  }

  const clamped = Math.min(5, Math.max(0, Number.isFinite(value) ? value : 0));
  const fill = `${(clamped / 5) * 100}%`;

  return (
    <span
      role="img"
      aria-label={`${clamped.toFixed(1)} out of 5 stars`}
      className={`relative inline-block leading-none ${SIZE_CLASS[size]}`}
    >
      <span className="text-border" aria-hidden="true">
        ★★★★★
      </span>
      <span
        className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-accent"
        style={{ width: fill }}
        aria-hidden="true"
      >
        ★★★★★
      </span>
    </span>
  );
}
