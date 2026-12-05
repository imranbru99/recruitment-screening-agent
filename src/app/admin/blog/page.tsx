import type { Metadata } from "next";
import { saveBlog } from "@/server/actions/content";
import { ActionForm } from "@/components/action-form";
import { BlogFields } from "@/components/blog-fields";
import { Flash, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Blog" };

export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("blog.write");
  const query = await searchParams;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, include: { author: true } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Blog" description="Published posts appear on the public blog and in the sitemap." />
      <Flash ok={query.ok} error={query.error} />
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[680px] border-collapse text-sm">
          <thead>
            <tr>
              {["Title", "Status", "Updated", ""].map((column) => (
                <th key={column || "edit"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td className="td">{post.title}</td>
                <td className="td">{post.published ? "Published" : "Draft"}</td>
                <td className="td">{formatDate(post.updatedAt)}</td>
                <td className="td"><a className="btn btn-secondary btn-small" href={`/admin/blog/${post.id}`}>Edit</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">New post</h2>
        <ActionForm action={saveBlog} submitLabel="Save post">
          <BlogFields />
        </ActionForm>
      </section>
    </div>
  );
}
