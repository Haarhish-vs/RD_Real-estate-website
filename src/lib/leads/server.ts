import "server-only";

import { getWhatsAppNumber } from "@/lib/supabase/env";

export function getIndiaDate(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function isBookableDate(value: string): boolean {
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === value &&
    value >= getIndiaDate()
  );
}

export function isBookableTime(date: string, time: string): boolean {
  if (!isBookableDate(date)) return false;
  if (date > getIndiaDate()) return true;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return time >= `${values.hour}:${values.minute}`;
}

export function createWhatsAppUrl(message: string): string {
  const whatsappNumber = getWhatsAppNumber();
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}
