export const OPENING_STATUSES = ["open", "closed"] as const;
export const APPLICATION_STATUSES = ["new", "screened", "interview", "rejected", "hired"] as const;
export const INTERVIEW_STATUSES = ["proposed", "confirmed", "done", "cancelled"] as const;
export const SCORE_BANDS = [
  { label: "0–24", min: 0, max: 24 },
  { label: "25–49", min: 25, max: 49 },
  { label: "50–74", min: 50, max: 74 },
  { label: "75–100", min: 75, max: 100 },
] as const;

export const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Australia/Sydney",
] as const;

export const SYSTEM_ROLES = ["ADMIN", "STAFF", "USER"] as const;

export const PERMISSIONS: { key: string; description: string }[] = [
  { key: "admin.access", description: "Open the hiring desk" },
  { key: "analytics.read", description: "See application charts" },
  { key: "openings.read", description: "View job openings" },
  { key: "openings.write", description: "Create and update openings" },
  { key: "openings.delete", description: "Delete openings" },
  { key: "skills.read", description: "View the skill catalog" },
  { key: "skills.write", description: "Create and rename skills" },
  { key: "skills.delete", description: "Delete unused skills" },
  { key: "applications.read", description: "View applications" },
  { key: "applications.write", description: "Create and update applications" },
  { key: "applications.delete", description: "Delete applications" },
  { key: "applications.score", description: "Queue overlap scoring jobs" },
  { key: "interviews.read", description: "View interviews" },
  { key: "interviews.write", description: "Propose and update interviews" },
  { key: "interviews.delete", description: "Delete interviews" },
  { key: "interviews.confirm", description: "Confirm an interview on your own application" },
  { key: "export.applications", description: "Export applications to CSV" },
  { key: "users.read", description: "View users" },
  { key: "users.write", description: "Create and update users" },
  { key: "users.delete", description: "Delete users" },
  { key: "roles.read", description: "View access roles" },
  { key: "roles.write", description: "Edit access roles and permissions" },
  { key: "settings.write", description: "Change workspace settings" },
  { key: "jobs.manage", description: "Run and retry queue jobs" },
  { key: "blog.write", description: "Publish blog posts" },
  { key: "media.write", description: "Edit media descriptions" },
  { key: "audit.read", description: "Read the audit log" },
  { key: "notifications.write", description: "Create notifications" },
  { key: "testimonials.write", description: "Edit testimonials" },
  { key: "pricing.write", description: "Edit pricing plans" },
  { key: "messages.read", description: "Read contact messages" },
];

export const USER_PERMISSIONS = ["applications.read", "interviews.confirm"];

export const STAFF_EXCLUDED = new Set(["users.delete", "roles.write", "interviews.confirm", "analytics.read"]);

export const CANDIDATE_NAV = [
  { href: "/applications", label: "My applications" },
  { href: "/notifications", label: "Notifications" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

export const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/pipeline", label: "Pipeline" },
  { href: "/admin/openings", label: "Openings" },
  { href: "/admin/skills", label: "Skills" },
  { href: "/admin/applications", label: "Applications" },
  { href: "/admin/interviews", label: "Interviews" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/roles", label: "Access roles" },
  { href: "/admin/jobs", label: "Job queue" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/messages", label: "Inbox" },
];

export const PUBLIC_NAV = [
  { href: "/roles", label: "Open roles" },
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const LABELS: Record<string, string> = {
  open: "Open",
  closed: "Closed",
  new: "New",
  screened: "Screened",
  interview: "Interview",
  rejected: "Rejected",
  hired: "Hired",
  proposed: "Proposed",
  confirmed: "Confirmed",
  done: "Done",
  cancelled: "Cancelled",
  pending: "Pending",
  running: "Running",
  failed: "Failed",
  completed: "Completed",
};

export function labelOf(value: string) {
  return LABELS[value] ?? value;
}

export const FLASH: Record<string, string> = {
  saved: "Saved.",
  deleted: "Record deleted.",
  queued: "Scoring job queued.",
  missing: "That record is no longer available.",
  sent: "Message received. It is stored in the contact inbox on this server.",
  applied: "Application saved.",
  confirmed: "Interview confirmed.",
  cleared: "Notifications marked read.",
  status: "Status updated.",
  "in-use": "That record is still linked to other data.",
  "scoring-off": "Overlap scoring is turned off, so the stored score was left unchanged.",
  locked: "That interview is not waiting for confirmation.",
  "own-role": "You cannot change your own access role.",
  "admin-only": "Only an admin can change an admin account.",
};

export function homeForRole(role: string) {
  return role === "USER" ? "/applications" : "/admin";
}
