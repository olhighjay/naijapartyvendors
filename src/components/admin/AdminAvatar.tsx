/**
 * Circular admin avatar: photo when present, otherwise initials.
 */
export function AdminAvatar({
  name,
  avatarPath,
  size = "md",
}: {
  name: string;
  avatarPath: string | null;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizeClass =
    size === "xl"
      ? "h-28 w-28 text-3xl"
      : size === "lg"
        ? "h-20 w-20 text-2xl"
        : size === "sm"
          ? "h-8 w-8 text-[10px]"
          : "h-10 w-10 text-sm";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  if (avatarPath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarPath}
        alt=""
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-border`}
      />
    );
  }

  return (
    <span
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground`}
      aria-hidden="true"
    >
      {initials || "A"}
    </span>
  );
}
