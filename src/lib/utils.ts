import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateAge(dateOfBirth: Date | string): number {
  const dob = typeof dateOfBirth === "string" ? new Date(dateOfBirth) : dateOfBirth;
  if (Number.isNaN(dob.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export function toDateKey(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatTime12h(time24: string | null | undefined): string {
  if (!time24) return "";
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h)) return time24;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function timeToMinutes(time24: string): number {
  const [h, m] = time24.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function timesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);
  return a1 < b2 && b1 < a2;
}

export const DANCE_STYLES = [
  "Contemporary",
  "Hip-Hop",
  "Ballet",
  "Bharatanatyam",
  "Kathak",
  "Salsa & Latin",
  "Jazz Funk",
  "Bollywood Fusion",
  "Breaking",
  "Tap Dance",
] as const;

export const STUDENT_LEVELS = [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
  "PRE_PROFESSIONAL",
] as const;

export const EVENT_CATEGORIES = [
  { value: "COMPETITION", label: "Dance Competition" },
  { value: "ANNUAL_FUNCTION", label: "Annual Function" },
  { value: "WORKSHOP", label: "Workshop" },
  { value: "CULTURAL_PROGRAMME", label: "Cultural Programme" },
  { value: "STAGE_PERFORMANCE", label: "Stage Performance" },
  { value: "SPECIAL_TRAINING", label: "Special Training Programme" },
  { value: "STUDENT_ACTIVITY", label: "Student Activity" },
] as const;

export const ANNOUNCEMENT_CATEGORIES = [
  { value: "HOLIDAY", label: "Holiday Notice" },
  { value: "CANCELLATION", label: "Class Cancellation" },
  { value: "NEW_BATCH", label: "New Batch Info" },
  { value: "EVENT", label: "Event Announcement" },
  { value: "COMPETITION", label: "Competition Instructions" },
  { value: "PRACTICE", label: "Practice Schedule" },
  { value: "PARENT_MEETING", label: "Parent Meeting" },
  { value: "GENERAL", label: "Studio Update" },
] as const;

export function formatEnumLabel(value: string): string {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || "")
    .join("");
}
