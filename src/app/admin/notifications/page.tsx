import type { Metadata } from "next";
import { createNotification } from "@/server/actions/content";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notifications" };

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("notifications.write");
  const query = await searchParams;
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Inbox" title="Notifications" description="Notes land in the account inbox. High-overlap alerts and interview updates are created by the desk as well." />
      <Flash ok={query.ok} />
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">Send a note</h2>
        <ActionForm action={createNotification} submitLabel="Send">
          <SelectField label="Person" name="userId" required>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.name} · {user.email}</option>
            ))}
          </SelectField>
          <Field label="Title" name="title" required maxLength={140} />
          <TextArea label="Body" name="body" required rows={4} />
        </ActionForm>
      </section>
      <div className="grid gap-3">
        {notes.map((note) => (
          <article key={note.id} className="card p-4">
            <p className="text-sm text-muted">{formatWhen(note.createdAt)} · {note.user.name} · {note.read ? "Read" : "Unread"}</p>
            <h2 className="font-serif text-xl">{note.title}</h2>
            <p className="mt-1 text-sm">{note.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
