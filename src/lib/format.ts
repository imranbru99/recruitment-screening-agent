import { homeForRole } from "./constants";

export function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(value);
}

export function formatWhen(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

export function toDatetimeLocal(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function defaultSlot() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start);
  end.setMinutes(45);
  return { start: toDatetimeLocal(start), end: toDatetimeLocal(end) };
}

export function parseLocalDateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function parseFeatures(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) return parsed;
  } catch {
    return value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function safeNext(value: string, role: string) {
  const fallback = homeForRole(role);
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return fallback;
  }
  const allowed = ["/applications", "/profile", "/settings", "/notifications", "/admin"];
  const ok = allowed.some((prefix) => value === prefix || value.startsWith(`${prefix}/`) || value.startsWith(`${prefix}?`));
  return ok ? value : fallback;
}

export function pageWindow(raw: string | undefined, size = 12) {
  const page = Math.max(1, Number.parseInt(raw || "1", 10) || 1);
  return { page, size, skip: (page - 1) * size };
}

export function bandFor(score: number) {
  if (score >= 75) return "75–100";
  if (score >= 50) return "50–74";
  if (score >= 25) return "25–49";
  return "0–24";
}
