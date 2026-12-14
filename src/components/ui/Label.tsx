import type { LabelHTMLAttributes } from "react";

type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  required?: boolean;
};

export function Label({
  className = "",
  required,
  children,
  ...props
}: LabelProps) {
  return (
    <label
      className={`mb-1.5 block text-sm font-semibold text-foreground ${className}`.trim()}
      {...props}
    >
      {children}
      {required ? (
        <span className="ml-0.5 text-red-700" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}
