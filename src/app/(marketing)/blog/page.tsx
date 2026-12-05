import type { Metadata } from "next";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on skill-overlap scoring and interview scheduling from the Screenline desk.",
};

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    include: { author: true },
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Blog</p>
      <h1 className="mt-3 font-serif text-5xl">Notes from the hiring desk.</h1>
      <div className="mt-8 grid gap-4">
        {posts.map((post) => (
          <a key={post.id} href={`/blog/${post.slug}`} className="card block p-5 no-underline">
            <p className="text-sm text-muted">{formatDate(post.publishedAt)}{post.author ? ` · ${post.author.name}` : ""}</p>
            <h2 className="mt-2 font-serif text-3xl">{post.title}</h2>
            <p className="mt-2 text-muted">{post.excerpt}</p>
          </a>
        ))}
      </div>
      {posts.length === 0 ? <p className="mt-6 text-muted">No posts are published yet.</p> : null}
    </div>
  );
}
