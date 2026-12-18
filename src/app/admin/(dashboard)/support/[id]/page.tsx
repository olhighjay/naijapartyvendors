import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminSupportTicketDetail } from "@/components/admin/AdminSupportTicketDetail";
import { requirePermission } from "@/lib/auth";
import { getSupportTicketById } from "@/services/support";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminSupportTicketPage({ params }: PageProps) {
  await requirePermission("support.manage");
  const { id } = await params;
  const ticket = await getSupportTicketById(id);
  if (!ticket) notFound();

  return (
    <main>
      <Link
        href="/admin/support"
        className="text-sm font-medium text-primary hover:underline"
      >
        ← All tickets
      </Link>

      <div className="mt-6">
        <AdminSupportTicketDetail
          ticket={{
            ...ticket,
            createdAt: ticket.createdAt.toISOString(),
            lastMessageAt: ticket.lastMessageAt.toISOString(),
            closedAt: ticket.closedAt?.toISOString() ?? null,
            messages: ticket.messages.map((message) => ({
              ...message,
              createdAt: message.createdAt.toISOString(),
            })),
          }}
        />
      </div>
    </main>
  );
}
