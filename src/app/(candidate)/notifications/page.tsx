import type { Metadata } from "next";
import { markAllRead, markNotificationRead } from "@/server/actions/content";
import { EmptyState, Flash, PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const ctx = await requireUser();
  const query = await searchParams;
  const notes = await prisma.notification.findMany({
    where: { userId: ctx.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Interview updates and screening notes for this account."
        action={
          <form action={markAllRead}>
            <button className="btn btn-secondary" type="submit">Mark all read</button>
          </form>
        }
      />
      <Flash ok={query.ok} />
      {notes.length === 0 ? (
        <EmptyState title="Inbox is clear" body="Proposed interviews and high-overlap notes will show up here." />
      ) : (
        <div className="grid gap-3">
          {notes.map((note) => (
            <article key={note.id} className="card p-5">
              <p className="text-sm text-muted">{formatWhen(note.createdAt)}{note.read ? " · Read" : " · Unread"}</p>
              <h2 className="mt-1 font-serif text-2xl">{note.title}</h2>
              <p className="mt-2 text-sm">{note.body}</p>
              {note.read ? null : (
                <form action={markNotificationRead} className="mt-3">
                  <input type="hidden" name="id" value={note.id} />
                  <button className="btn btn-secondary btn-small" type="submit">Mark read</button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
