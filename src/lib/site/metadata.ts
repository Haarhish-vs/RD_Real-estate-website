import "server-only";

import type { Metadata } from "next";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

function readText(value: Json | null | undefined): string | null {
  if (typeof value === "string") {
    return value.trim() || null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const text = value.value;
  return typeof text === "string" ? text.trim() || null : null;
}

export async function getPublicPageMetadata(
  page: string,
  fallback: Pick<Metadata, "title" | "description">,
): Promise<Metadata> {
  try {
    const client = createSupabaseServerClient();
    const { data, error } = await client
      .from("site_settings")
      .select("setting_key, setting_value")
      .in("setting_key", [`seo.${page}.title`, `seo.${page}.description`]);

    if (error) {
      console.error("Public SEO settings could not be loaded", {
        page,
        code: error.code,
      });
      return fallback;
    }

    const settings = new Map((data ?? []).map((item) => [item.setting_key, item.setting_value]));
    return {
      title: readText(settings.get(`seo.${page}.title`)) ?? fallback.title,
      description: readText(settings.get(`seo.${page}.description`)) ?? fallback.description,
    };
  } catch (error) {
    console.error(
      "Public SEO metadata could not be retrieved",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return fallback;
  }
}
