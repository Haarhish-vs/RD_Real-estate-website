import { z } from "zod";

const commonFields = {
  plotId: z.number().int().min(1).max(25),
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
};

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .refine(
    (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    "Enter a valid email address",
  );

export const enquiryTypes = [
  "plot_information",
  "area_information",
  "booking_process",
  "other",
] as const;

export const siteVisitTimeSlots = ["09:00", "11:00", "14:00", "16:00"] as const;

const dateValue = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid visit date")
  .refine((value) => {
    const timestamp = Date.parse(`${value}T00:00:00.000Z`);
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
  }, "Choose a valid visit date");

export const propertyEnquirySchema = z.object({
  ...commonFields,
  email: optionalEmail,
  enquiryType: z.enum(enquiryTypes),
  message: z.string().trim().max(2000, "Message must be under 2,000 characters"),
});

export const siteVisitSchema = z.object({
  ...commonFields,
  visitDate: dateValue,
  visitTime: z.enum(siteVisitTimeSlots),
  visitorCount: z.number().int().min(1).max(10),
  requirements: z.string().trim().max(2000, "Requirements must be under 2,000 characters"),
});

export type PropertyEnquiryValues = z.infer<typeof propertyEnquirySchema>;
export type SiteVisitValues = z.infer<typeof siteVisitSchema>;
