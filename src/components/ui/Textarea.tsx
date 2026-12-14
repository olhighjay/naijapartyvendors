import type { TextareaHTMLAttributes } from "react";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
};

export function Textarea({ className = "", invalid, ...props }: TextareaProps) {
  return (
    <textarea
      rows={4}
      className={`field-control resize-y ${className}`.trim()}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      {...props}
    />
  );
}
