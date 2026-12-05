import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteBlog, saveBlog } from "@/server/actions/content";
import { ActionForm } from "@/components/action-form";
import { BlogFields } from "@/components/blog-fields";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export const metadata: Metadata = { title: "Edit post" };

export default async function BlogEditPage({ params, searchParams }: Params) {
  await requirePermission("blog.write");
  const { id } = await params;
  const query = await searchParams;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Blog" title={post.title} description={post.published ? "Published" : "Draft"} />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <ActionForm action={saveBlog} submitLabel="Save post">
          <BlogFields post={post} />
        </ActionForm>
      </section>
      <ConfirmForm action={deleteBlog} label="Delete post" message="Delete this post?" hidden={{ id: post.id }} />
    </div>
  );
}
