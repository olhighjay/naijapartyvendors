/** Decorative category icon (chef/service hat) for landing category cards. */
export function CategoryIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      aria-hidden
    >
      <path
        d="M14 28c0-6.2 4-11.2 10-12.4C25.2 10.8 29.6 8 34.5 8 39.7 8 44 12.3 44 17.5c0 1.4-.3 2.7-.8 3.9C45.7 23 47 25.3 47 28c0 3.9-3.1 7-7 7H14c-3.9 0-7-3.1-7-7 0-2.7 1.5-5 3.7-6.2A10.9 10.9 0 0 1 14 28Z"
        className="fill-primary/90"
      />
      <path
        d="M12 35h24v5c0 1.7-1.3 3-3 3H15c-1.7 0-3-1.3-3-3v-5Z"
        className="fill-primary"
      />
      <path
        d="M8 22.5c0-4.1 3.4-7.5 7.5-7.5 1.2 0 2.4.3 3.4.8C20.3 12.2 23.9 10 28 10c5 0 9 4 9 9 0 .5 0 1-.1 1.5"
        className="stroke-accent"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
