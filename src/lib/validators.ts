import { z } from "zod";
import { APPLICATION_STATUSES, INTERVIEW_STATUSES, OPENING_STATUSES, TIMEZONES } from "./constants";

export function issue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const loginSchema = z.object({
  email: z.email("Enter the email on the account"),
  password: z.string().min(1, "Enter your password").max(72),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.email("Enter a valid email"),
  password: passwordSchema,
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  title: z.string().trim().max(120),
  phone: z.string().trim().max(40),
  timezone: z.enum(TIMEZONES, "Choose a timezone"),
  email: z.email("Enter a valid email"),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(72),
  newPassword: passwordSchema,
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.email("Enter a valid email"),
  company: z.string().trim().max(120),
  plan: z.string().trim().max(80),
  message: z.string().trim().min(10, "Write at least a short note").max(4000),
});

export const openingSchema = z.object({
  title: z.string().trim().min(3, "Enter a role title").max(140),
  team: z.string().trim().min(2, "Enter the team").max(80),
  location: z.string().trim().min(2, "Enter a location").max(80),
  status: z.enum(OPENING_STATUSES, "Choose open or closed"),
  description: z.string().trim().min(40, "Describe the role in a few sentences").max(8000),
});

export const skillSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name the skill")
    .max(80)
    .regex(/^[A-Za-z0-9][A-Za-z0-9+#.\- ]*$/, "Use letters, numbers, spaces, and + # . -"),
});

export const applicationSchema = z.object({
  jobId: z.string().min(1, "Choose a role"),
  candidateName: z.string().trim().min(2, "Enter the candidate name").max(120),
  email: z.email("Enter a valid email"),
  skillsText: z.string().trim().min(2, "List skills in plain text").max(4000),
  status: z.enum(APPLICATION_STATUSES, "Choose a status"),
});

export const publicApplySchema = applicationSchema.omit({ status: true });

export const interviewSchema = z.object({
  interviewerName: z.string().trim().min(2, "Enter the interviewer name").max(120),
  meetingNote: z.string().trim().max(4000),
  status: z.enum(INTERVIEW_STATUSES, "Choose an interview status"),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a start time"),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose an end time"),
});

export const blogSchema = z.object({
  title: z.string().trim().min(4, "Add a title").max(160),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase slug with hyphens"),
  excerpt: z.string().trim().min(20, "Add a short excerpt").max(300),
  content: z.string().trim().min(80, "Write the post before publishing").max(20000),
  published: z.boolean(),
});

export const mediaSchema = z.object({
  alt: z.string().trim().min(4, "Describe the image").max(200),
});

export const testimonialSchema = z.object({
  quote: z.string().trim().min(12, "Write the quote").max(500),
  author: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(80),
  company: z.string().trim().min(2).max(80),
  featured: z.boolean(),
});

export const pricingSchema = z.object({
  name: z.string().trim().min(2).max(60),
  priceMonthly: z.number().int().min(0).max(100000),
  description: z.string().trim().min(8).max(240),
  features: z.string().trim().min(4, "Add at least one feature").max(2000),
  highlighted: z.boolean(),
  sortOrder: z.number().int().min(0).max(100),
});

export const notificationSchema = z.object({
  userId: z.string().min(1, "Choose a person"),
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(3).max(2000),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email("Enter a valid email"),
  password: passwordSchema,
  title: z.string().trim().max(120),
  phone: z.string().trim().max(40),
  timezone: z.enum(TIMEZONES, "Choose a timezone"),
  roleId: z.string().min(1, "Choose a role"),
});

export const userUpdateSchema = userCreateSchema.extend({
  password: z.string().max(72),
});

export const roleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z][A-Z0-9_]*$/, "Use an uppercase name such as HIRING_LEAD"),
  description: z.string().trim().min(8).max(240),
});

export const settingsSchema = z.object({
  workspaceName: z.string().trim().min(2).max(80),
  supportEmail: z.email("Enter a valid support email"),
  scoringEnabled: z.boolean(),
});
