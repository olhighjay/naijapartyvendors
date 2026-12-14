export function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M3 3l18 18" strokeLinecap="round" />
        <path d="M10.6 10.7a2 2 0 0 0 2.8 2.8" strokeLinecap="round" />
        <path
          d="M9.9 5.2A10.4 10.4 0 0 1 12 5c5 0 9.3 3.1 11 7.5a11.4 11.4 0 0 1-4.2 5.1M6.1 6.1A11.4 11.4 0 0 0 1 12.5C2.7 16.9 7 20 12 20c1.4 0 2.7-.2 3.9-.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M2 12.5C3.7 8.1 8 5 13 5s9.3 3.1 11 7.5c-1.7 4.4-6 7.5-11 7.5S3.7 16.9 2 12.5Z" />
      <circle cx="13" cy="12.5" r="3" />
    </svg>
  );
}
