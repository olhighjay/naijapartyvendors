import type { SelectHTMLAttributes } from "react";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  invalid?: boolean;
};

export function Select({
  className = "",
  invalid,
  children,
  ...props
}: SelectProps) {
  return (
    <select
      className={`field-control ${className}`.trim()}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      {...props}
    >
      {children}
    </select>
  );
}
