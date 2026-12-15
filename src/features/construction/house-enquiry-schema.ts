import { z } from "zod";

export const houseEnquirySchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phoneNumber: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  interest: z.enum(["site_visit", "floor_plan", "construction"]),
});

export type HouseEnquiryValues = z.infer<typeof houseEnquirySchema>;
