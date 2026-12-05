import type { Metadata } from "next";
import { deleteTestimonial, saveTestimonial } from "@/server/actions/content";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("testimonials.write");
  const query = await searchParams;
  const rows = await prisma.testimonial.findMany({ orderBy: { author: "asc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Testimonials" description="Featured quotes appear on the home page. Keep them specific to hiring work." />
      <Flash ok={query.ok} error={query.error} />
      {rows.map((row) => (
        <section key={row.id} className="card grid gap-3 p-5">
          <ActionForm action={saveTestimonial} submitLabel="Save quote">
            <input type="hidden" name="id" value={row.id} />
            <TextArea label="Quote" name="quote" required rows={3} defaultValue={row.quote} />
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Author" name="author" required defaultValue={row.author} />
              <Field label="Title" name="title" required defaultValue={row.title} />
              <Field label="Company" name="company" required defaultValue={row.company} />
            </div>
            <CheckField label="Featured on the home page" name="featured" value="true" defaultChecked={row.featured} />
          </ActionForm>
          <ConfirmForm action={deleteTestimonial} label="Delete" message="Delete this quote?" hidden={{ id: row.id }} />
        </section>
      ))}
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">New quote</h2>
        <ActionForm action={saveTestimonial} submitLabel="Add quote">
          <TextArea label="Quote" name="quote" required rows={3} />
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Author" name="author" required />
            <Field label="Title" name="title" required />
            <Field label="Company" name="company" required />
          </div>
          <CheckField label="Featured on the home page" name="featured" value="true" defaultChecked />
        </ActionForm>
      </section>
    </div>
  );
}
