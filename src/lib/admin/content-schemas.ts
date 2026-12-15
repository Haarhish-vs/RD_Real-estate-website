import { z } from "zod";

import type { Json } from "@/types/database";

const nullableText = (limit = 4000) =>
  z.string().trim().max(limit).nullable();
const optionalUrl = z.string().url().max(2048).nullable();
const slug = z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const uuid = z.string().uuid();
const integer = (min = 0, max = 100000) =>
  z.number().int().min(min).max(max);

function isJson(value: unknown): value is Json {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
  ) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.every(isJson);
  }
  if (typeof value === "object") {
    return Object.values(value).every(isJson);
  }
  return false;
}

const jsonValue = z.custom<Json>(isJson, "Enter valid JSON content");

export const projectSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug,
  description: nullableText(),
  location: nullableText(250),
  address: nullableText(500),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  project_type: z.string().trim().min(2).max(80),
  status: z.string().trim().min(2).max(40),
  cover_image_url: optionalUrl,
  brochure_url: optionalUrl,
  total_plots: integer(0, 100000),
  is_featured: z.boolean(),
}).strict();

export const constructionSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: nullableText(),
  stage_order: integer(0, 1000),
  progress_percent: integer(0, 100),
  project_id: uuid.nullable(),
  house_design_id: uuid.nullable(),
  image_url: optionalUrl,
  video_url: optionalUrl,
  model_3d_url: optionalUrl,
}).strict();

export const experienceSchema = z.object({
  category_id: uuid.nullable(),
  name: z.string().trim().min(2).max(160),
  slug,
  description: nullableText(),
  bedrooms: integer(0, 20).nullable(),
  bathrooms: integer(0, 20).nullable(),
  floors: integer(1, 10),
  built_up_area: z.number().min(0).max(100000).nullable(),
  area_unit: z.string().trim().min(1).max(24),
  required_plot_area: z.number().min(0).max(100000).nullable(),
  building_width: z.number().min(0).max(1000).nullable(),
  building_length: z.number().min(0).max(1000).nullable(),
  model_3d_url: optionalUrl,
  thumbnail_url: optionalUrl,
  is_published: z.boolean(),
}).strict();

export const homepageSchema = z.object({
  section_key: z.string().trim().min(2).max(80).regex(/^[a-z0-9_.-]+$/),
  title: nullableText(200),
  subtitle: nullableText(500),
  content: jsonValue,
  image_url: optionalUrl,
  video_url: optionalUrl,
  is_visible: z.boolean(),
  display_order: integer(0, 1000),
}).strict();

export const serviceSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug,
  description: z.string().trim().max(4000),
  icon: z.string().trim().max(80),
  is_published: z.boolean(),
  display_order: integer(0, 1000),
}).strict();

export const gallerySchema = z.object({
  project_id: uuid,
  title: nullableText(200),
  description: nullableText(),
  media_type: z.enum(["image", "video"]),
  media_url: z.string().url().max(2048),
  thumbnail_url: optionalUrl,
  display_order: integer(0, 1000),
  is_published: z.boolean(),
}).strict();

const settingKey = z.string().trim().min(3).max(120);
export const settingSchema = z.object({
  setting_key: settingKey,
  setting_value: jsonValue,
  description: nullableText(500),
}).strict();

export const adminResourceNames = [
  "projects",
  "construction",
  "experience",
  "homepage",
  "services",
  "gallery",
  "settings",
  "seo",
] as const;

export type AdminResource = (typeof adminResourceNames)[number];

export function isAdminResource(value: string): value is AdminResource {
  return adminResourceNames.some((name) => name === value);
}

export function isAllowedSettingKey(resource: "settings" | "seo", key: string): boolean {
  return resource === "seo"
    ? key.startsWith("seo.")
    : ["site.", "contact.", "social.", "homepage."].some((prefix) =>
        key.startsWith(prefix),
      );
}
