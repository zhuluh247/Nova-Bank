import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "hillgina74@gmail.com" -> "h•••••••4@gmail.com" (for security notices). */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  if (name.length <= 2) return `${name[0]}•••@${domain}`;
  return `${name[0]}${"•".repeat(Math.min(name.length - 2, 8))}${name.slice(-1)}@${domain}`;
}

/** "+12162624001" -> "••• ••• 4001"; returns null if not enough digits. */
export function maskPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return null;
  return `••• ••• ${digits.slice(-4)}`;
}

/** Builds the "we sent a code to ..." line from a user's contact details. */
export function contactLine(email: string, phone?: string | null): string {
  const parts = [maskEmail(email)];
  const masked = maskPhone(phone);
  if (masked) parts.push(masked);
  return parts.join(" and ");
}
