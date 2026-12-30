import "server-only";

import { z } from "zod";

import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

// Stored as one row in site_settings. The "homepage." prefix is publicly readable
// under the existing RLS policies, so no database migration is needed.
const SETTING_KEY = "homepage.magilzh_houses";

const cloudinaryImageUrl = z
  .string()
  .max(2048)
  .url()
  .refine((value) => value.startsWith("https://res.cloudinary.com/"), "Upload the image first");

export const magilzhHouseSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(2).max(160),
    description: z.string().trim().max(1000).default(""),
    images: z.array(cloudinaryImageUrl).min(1).max(2),
  })
  .strict();

export const magilzhSectionSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    intro: z.string().trim().max(600),
  })
  .strict();

export type MagilzhHouse = z.infer<typeof magilzhHouseSchema>;
export type MagilzhSection = z.infer<typeof magilzhSectionSchema>;
export type MagilzhContent = { section: MagilzhSection; houses: MagilzhHouse[] };

const emptyContent: MagilzhContent = {
  section: { title: "Magilzh Constructions", intro: "" },
  houses: [],
};

function parseContent(value: Json | undefined): MagilzhContent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return emptyContent;
  const section = magilzhSectionSchema.safeParse(value.section);
  const houses = Array.isArray(value.houses) ? value.houses : [];
  return {
    section: section.success ? section.data : emptyContent.section,
    houses: houses.flatMap((house) => {
      const parsed = magilzhHouseSchema.safeParse(house);
      return parsed.success ? [parsed.data] : [];
    }),
  };
}

async function readContent(client: ReturnType<typeof createSupabaseServiceClient>) {
  const { data, error } = await client
    .from("site_settings")
    .select("setting_value")
    .eq("setting_key", SETTING_KEY)
    .abortSignal(AbortSignal.timeout(5000))
    .maybeSingle();
  if (error) throw new Error(`Magilzh houses could not be loaded (${error.code})`);
  return parseContent(data?.setting_value);
}

export async function getPublicMagilzhContent(): Promise<MagilzhContent> {
  try {
    return await readContent(createSupabaseServerClient());
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Magilzh houses could not be loaded");
    return emptyContent;
  }
}

export function getAdminMagilzhContent() {
  return readContent(createSupabaseServiceClient());
}

export async function writeMagilzhContent(content: MagilzhContent) {
  const { error } = await createSupabaseServiceClient()
    .from("site_settings")
    .upsert(
      {
        setting_key: SETTING_KEY,
        setting_value: content,
        description: "Magilzh Constructions houses (manage from the Magilzh page)",
      },
      { onConflict: "setting_key" },
    );
  if (error) throw new Error(`Magilzh houses could not be saved (${error.code})`);
}
