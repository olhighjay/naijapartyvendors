import { notFound } from "next/navigation";
import { SupportTicketThread } from "@/components/support/SupportTicketThread";
import { getSupportTicketByToken } from "@/services/support";

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function PublicSupportTicketPage({ params }: PageProps) {
  const { token } = await params;
  const ticket = await getSupportTicketByToken(token);
  if (!ticket) notFound();

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <SupportTicketThread
        ticket={{
          publicToken: ticket.publicToken,
          subject: ticket.subject,
          requesterName: ticket.requesterName,
          status: ticket.status,
          createdAt: ticket.createdAt.toISOString(),
          messages: ticket.messages.map((message) => ({
            id: message.id,
            body: message.body,
            authorType: message.authorType,
            authorName: message.authorName,
            createdAt: message.createdAt.toISOString(),
          })),
        }}
      />
    </main>
  );
}
