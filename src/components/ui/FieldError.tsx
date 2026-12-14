type FieldErrorProps = {
  message?: string | string[];
  id?: string;
};

/** Error text shown next to the field that failed (SDD 7.10). */
export function FieldError({ message, id }: FieldErrorProps) {
  const text = Array.isArray(message) ? message[0] : message;
  if (!text) return null;

  return (
    <p id={id} role="alert" className="mt-1 text-sm text-red-700">
      {text}
    </p>
  );
}
