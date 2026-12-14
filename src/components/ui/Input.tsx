import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export function Input({ className = "", invalid, ...props }: InputProps) {
  return (
    <input
      className={`field-control ${className}`.trim()}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      {...props}
    />
  );
}
