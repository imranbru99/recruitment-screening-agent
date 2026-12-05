import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/article";
import { JsonLd } from "@/components/json-ld";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || !post.published) return { title: "Blog" };
  return { title: post.title, description: post.excerpt };
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug }, include: { author: true } });
  if (!post || !post.published) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.publishedAt.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          author: { "@type": "Person", name: post.author?.name ?? site.name },
        }}
      />
      <p className="text-sm text-muted">{formatDate(post.publishedAt)}{post.author ? ` · ${post.author.name}` : ""}</p>
      <h1 className="mt-3 font-serif text-5xl">{post.title}</h1>
      <p className="mt-4 text-lg text-muted">{post.excerpt}</p>
      <ArticleBody content={post.content} />
      <p className="mt-10 text-sm">
        <a className="font-semibold" href="/blog">All posts</a>
      </p>
    </article>
  );
}
