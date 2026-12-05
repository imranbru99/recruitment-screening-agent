"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { requirePermission, requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import type { ActionState } from "@/lib/types";
import {
  blogSchema,
  issue,
  mediaSchema,
  notificationSchema,
  pricingSchema,
  testimonialSchema,
} from "@/lib/validators";
import { touch } from "../revalidate";

function linesToFeatures(value: string) {
  return JSON.stringify(
    value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  );
}

export async function saveBlog(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("blog.write");
  const id = formString(formData, "id");
  const parsed = blogSchema.safeParse({
    title: formString(formData, "title"),
    slug: formString(formData, "slug").toLowerCase(),
    excerpt: formString(formData, "excerpt"),
    content: formString(formData, "content"),
    published: formString(formData, "published") === "true",
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  try {
    const post = id
      ? await prisma.blogPost.update({
          where: { id },
          data: { ...parsed.data, authorId: ctx.user.id },
        })
      : await prisma.blogPost.create({
          data: { ...parsed.data, authorId: ctx.user.id },
        });
    await writeAudit({ userId: ctx.user.id, action: id ? "blog.update" : "blog.create", entity: "BlogPost", entityId: post.id });
    touch(["/admin/blog", `/admin/blog/${post.id}`, "/blog", `/blog/${post.slug}`]);
    redirect(`/admin/blog/${post.id}?ok=saved`);
  } catch (error) {
    const message = prismaMessage(error, "That slug is already used.");
    if (message) return { error: message };
    throw error;
  }
}

export async function deleteBlog(formData: FormData) {
  const ctx = await requirePermission("blog.write");
  const id = formString(formData, "id");
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) redirect("/admin/blog?error=missing");
  await prisma.blogPost.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "blog.delete", entity: "BlogPost", entityId: id });
  touch(["/admin/blog", "/blog", `/blog/${post.slug}`]);
  redirect("/admin/blog?ok=deleted");
}

export async function saveMedia(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("media.write");
  const id = formString(formData, "id");
  const parsed = mediaSchema.safeParse({ alt: formString(formData, "alt") });
  if (!parsed.success) return { error: issue(parsed.error) };
  try {
    await prisma.mediaAsset.update({ where: { id }, data: { alt: parsed.data.alt } });
  } catch (error) {
    const message = prismaMessage(error, "That media record could not be saved.");
    if (message) return { error: message };
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "media.update", entity: "MediaAsset", entityId: id });
  touch(["/admin/media"]);
  redirect("/admin/media?ok=saved");
}

export async function saveTestimonial(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("testimonials.write");
  const id = formString(formData, "id");
  const parsed = testimonialSchema.safeParse({
    quote: formString(formData, "quote"),
    author: formString(formData, "author"),
    title: formString(formData, "title"),
    company: formString(formData, "company"),
    featured: formString(formData, "featured") === "true",
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const row = id
    ? await prisma.testimonial.update({ where: { id }, data: parsed.data })
    : await prisma.testimonial.create({ data: parsed.data });
  await writeAudit({
    userId: ctx.user.id,
    action: id ? "testimonial.update" : "testimonial.create",
    entity: "Testimonial",
    entityId: row.id,
  });
  touch(["/admin/testimonials", "/"]);
  redirect("/admin/testimonials?ok=saved");
}

export async function deleteTestimonial(formData: FormData) {
  const ctx = await requirePermission("testimonials.write");
  const id = formString(formData, "id");
  await prisma.testimonial.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "testimonial.delete", entity: "Testimonial", entityId: id });
  touch(["/admin/testimonials", "/"]);
  redirect("/admin/testimonials?ok=deleted");
}

export async function savePricing(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("pricing.write");
  const id = formString(formData, "id");
  const parsed = pricingSchema.safeParse({
    name: formString(formData, "name"),
    priceMonthly: Number(formString(formData, "priceMonthly")),
    description: formString(formData, "description"),
    features: formString(formData, "features"),
    highlighted: formString(formData, "highlighted") === "true",
    sortOrder: Number(formString(formData, "sortOrder") || "0"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const data = { ...parsed.data, features: linesToFeatures(parsed.data.features) };
  const row = id
    ? await prisma.pricingPlan.update({ where: { id }, data })
    : await prisma.pricingPlan.create({ data });
  await writeAudit({ userId: ctx.user.id, action: id ? "pricing.update" : "pricing.create", entity: "PricingPlan", entityId: row.id });
  touch(["/admin/pricing", "/pricing"]);
  redirect("/admin/pricing?ok=saved");
}

export async function deletePricing(formData: FormData) {
  const ctx = await requirePermission("pricing.write");
  const id = formString(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "pricing.delete", entity: "PricingPlan", entityId: id });
  touch(["/admin/pricing", "/pricing"]);
  redirect("/admin/pricing?ok=deleted");
}

export async function createNotification(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("notifications.write");
  const parsed = notificationSchema.safeParse({
    userId: formString(formData, "userId"),
    title: formString(formData, "title"),
    body: formString(formData, "body"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const row = await prisma.notification.create({ data: parsed.data });
  await writeAudit({ userId: ctx.user.id, action: "notification.create", entity: "Notification", entityId: row.id });
  touch(["/admin/notifications", "/notifications"]);
  redirect("/admin/notifications?ok=saved");
}

export async function markNotificationRead(formData: FormData) {
  const ctx = await requireUser();
  const id = formString(formData, "id");
  await prisma.notification.updateMany({ where: { id, userId: ctx.user.id }, data: { read: true } });
  touch(["/notifications", "/admin/notifications"]);
  redirect("/notifications?ok=saved");
}

export async function markAllRead() {
  const ctx = await requireUser();
  await prisma.notification.updateMany({ where: { userId: ctx.user.id, read: false }, data: { read: true } });
  await writeAudit({ userId: ctx.user.id, action: "notification.read_all", entity: "Notification" });
  touch(["/notifications"]);
  redirect("/notifications?ok=cleared");
}

export async function deleteMessage(formData: FormData) {
  const ctx = await requirePermission("messages.read");
  const id = formString(formData, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "message.delete", entity: "ContactMessage", entityId: id });
  touch(["/admin/messages"]);
  redirect("/admin/messages?ok=deleted");
}
