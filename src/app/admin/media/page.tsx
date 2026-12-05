import type { Metadata } from "next";
import { saveMedia } from "@/server/actions/content";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("media.write");
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Media" description="Illustrations for the public site. Candidate photos are not part of this library and are not used in scoring." />
      <Flash ok={query.ok} error={query.error} />
      <div className="grid gap-4">
        {assets.map((asset) => (
          <article key={asset.id} className="card grid gap-4 p-5 md:grid-cols-[180px_1fr] md:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset.url} alt={asset.alt} width={180} height={110} className="rounded-xl border border-line bg-paper" />
            <ActionForm action={saveMedia} submitLabel="Save description">
              <input type="hidden" name="id" value={asset.id} />
              <p className="text-sm text-muted">{asset.filename} · {asset.mimeType} · {asset.sizeBytes} bytes</p>
              <Field label="Description" name="alt" required defaultValue={asset.alt} maxLength={200} />
            </ActionForm>
          </article>
        ))}
      </div>
    </div>
  );
}
