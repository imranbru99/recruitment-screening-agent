import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, roles] = await Promise.all([
    prisma.blogPost.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    prisma.jobPost.findMany({ where: { status: "open" }, select: { id: true, updatedAt: true } }),
  ]);
  const paths = ["", "/about", "/features", "/pricing", "/roles", "/blog", "/contact", "/login", "/register", "/privacy", "/terms"];
  return [
    ...paths.map((path) => ({ url: `${site.url}${path || "/"}`, lastModified: new Date() })),
    ...roles.map((role) => ({ url: `${site.url}/roles/${role.id}`, lastModified: role.updatedAt })),
    ...posts.map((post) => ({ url: `${site.url}/blog/${post.slug}`, lastModified: post.updatedAt })),
  ];
}
