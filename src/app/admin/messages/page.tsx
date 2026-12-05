import type { Metadata } from "next";
import { deleteMessage } from "@/server/actions/content";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Inbox" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("messages.read");
  const query = await searchParams;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Contact inbox" description="Messages from the public contact form stay on this server." />
      <Flash ok={query.ok} error={query.error} />
      {messages.length === 0 ? <p className="text-muted">No messages yet.</p> : null}
      <div className="grid gap-3">
        {messages.map((message) => (
          <article key={message.id} className="card p-5">
            <p className="text-sm text-muted">{formatWhen(message.createdAt)} · {message.email}{message.company ? ` · ${message.company}` : ""}{message.plan ? ` · ${message.plan}` : ""}</p>
            <h2 className="mt-1 font-serif text-2xl">{message.name}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm">{message.message}</p>
            <div className="mt-3">
              <ConfirmForm action={deleteMessage} label="Delete" message="Delete this message?" hidden={{ id: message.id }} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
