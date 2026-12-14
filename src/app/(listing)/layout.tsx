export const dynamic = "force-dynamic";

/** Full-bleed listing flows (no public header/footer). */
export default function ListingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="min-h-screen bg-surface">{children}</div>;
}
