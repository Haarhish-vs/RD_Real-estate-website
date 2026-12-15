import { NextResponse } from "next/server";
import { z } from "zod";

import {
  adminResourceNames,
  constructionSchema,
  experienceSchema,
  gallerySchema,
  homepageSchema,
  isAdminResource,
  isAllowedSettingKey,
  projectSchema,
  serviceSchema,
  settingSchema,
  type AdminResource,
} from "@/lib/admin/content-schemas";
import { isSameOriginRequest } from "@/lib/admin/origin";
import { requireAdminApi } from "@/lib/admin/session";
import { deleteCloudinaryAsset } from "@/lib/cloudinary/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type ParsedResourceData =
  | { resource: "projects"; value: z.infer<typeof projectSchema> }
  | { resource: "construction"; value: z.infer<typeof constructionSchema> }
  | { resource: "experience"; value: z.infer<typeof experienceSchema> }
  | { resource: "homepage"; value: z.infer<typeof homepageSchema> }
  | { resource: "services"; value: z.infer<typeof serviceSchema> }
  | { resource: "gallery"; value: z.infer<typeof gallerySchema> }
  | { resource: "settings" | "seo"; value: z.infer<typeof settingSchema> };

function response(
  body: unknown,
  status = 200,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function parseResourceData(
  resource: AdminResource,
  body: unknown,
): { data: ParsedResourceData } | { error: string } {
  switch (resource) {
    case "projects": {
      const parsed = projectSchema.safeParse(body);
      return parsed.success
        ? { data: { resource, value: parsed.data } }
        : { error: "Check the project details and try again" };
    }
    case "construction": {
      const parsed = constructionSchema.safeParse(body);
      return parsed.success
        ? { data: { resource, value: parsed.data } }
        : { error: "Check the construction stage details and try again" };
    }
    case "experience": {
      const parsed = experienceSchema.safeParse(body);
      return parsed.success
        ? { data: { resource, value: parsed.data } }
        : { error: "Check the 3D experience details and try again" };
    }
    case "homepage": {
      const parsed = homepageSchema.safeParse(body);
      return parsed.success
        ? { data: { resource, value: parsed.data } }
        : { error: "Check the homepage section details and try again" };
    }
    case "services": {
      const parsed = serviceSchema.safeParse(body);
      return parsed.success
        ? { data: { resource, value: parsed.data } }
        : { error: "Check the service details and try again" };
    }
    case "gallery": {
      const parsed = gallerySchema.safeParse(body);
      return parsed.success
        ? { data: { resource, value: parsed.data } }
        : { error: "Check the gallery details and try again" };
    }
    case "settings":
    case "seo": {
      const parsed = settingSchema.safeParse(body);
      if (!parsed.success || !isAllowedSettingKey(resource, parsed.data.setting_key)) {
        return { error: "Check the setting key and value and try again" };
      }
      return { data: { resource, value: parsed.data } };
    }
  }
}

async function selectResource(
  client: ReturnType<typeof createSupabaseServiceClient>,
  resource: AdminResource,
) {
  switch (resource) {
    case "projects":
      return client.from("projects").select("*").order("updated_at", { ascending: false }).limit(200);
    case "construction":
      return client.from("construction_stages").select("*").order("stage_order").limit(200);
    case "experience":
      return client.from("house_designs").select("*").order("updated_at", { ascending: false }).limit(200);
    case "homepage":
      return client.from("homepage_sections").select("*").order("display_order").limit(200);
    case "services":
      return client.from("services").select("*").order("display_order").limit(200);
    case "gallery":
      return client.from("project_gallery").select("*").order("display_order").limit(200);
    case "settings":
      return client
        .from("site_settings")
        .select("*")
        .not("setting_key", "like", "seo.%")
        .order("setting_key")
        .limit(200);
    case "seo":
      return client.from("site_settings").select("*").like("setting_key", "seo.%").order("setting_key").limit(200);
  }
}

async function insertResource(
  client: ReturnType<typeof createSupabaseServiceClient>,
  parsed: ParsedResourceData,
) {
  switch (parsed.resource) {
    case "projects":
      return client.from("projects").insert(parsed.value).select("*").single();
    case "construction":
      return client.from("construction_stages").insert(parsed.value).select("*").single();
    case "experience":
      return client.from("house_designs").insert(parsed.value).select("*").single();
    case "homepage":
      return client.from("homepage_sections").insert(parsed.value).select("*").single();
    case "services":
      return client.from("services").insert(parsed.value).select("*").single();
    case "gallery":
      return client.from("project_gallery").insert(parsed.value).select("*").single();
    case "settings":
    case "seo":
      return client
        .from("site_settings")
        .upsert(parsed.value, { onConflict: "setting_key" })
        .select("*")
        .single();
  }
}

async function updateResource(
  client: ReturnType<typeof createSupabaseServiceClient>,
  id: string,
  parsed: ParsedResourceData,
) {
  switch (parsed.resource) {
    case "projects":
      return client.from("projects").update(parsed.value).eq("id", id).select("*").single();
    case "construction":
      return client.from("construction_stages").update(parsed.value).eq("id", id).select("*").single();
    case "experience":
      return client.from("house_designs").update(parsed.value).eq("id", id).select("*").single();
    case "homepage":
      return client.from("homepage_sections").update(parsed.value).eq("id", id).select("*").single();
    case "services":
      return client.from("services").update(parsed.value).eq("id", id).select("*").single();
    case "gallery":
      return client.from("project_gallery").update(parsed.value).eq("id", id).select("*").single();
    case "settings":
    case "seo":
      return client.from("site_settings").update(parsed.value).eq("id", id).select("*").single();
  }
}

async function deleteResource(
  client: ReturnType<typeof createSupabaseServiceClient>,
  resource: AdminResource,
  id: string,
) {
  switch (resource) {
    case "projects":
      return client.from("projects").delete().eq("id", id);
    case "construction":
      return client.from("construction_stages").delete().eq("id", id);
    case "experience":
      return client.from("house_designs").delete().eq("id", id);
    case "homepage":
      return client.from("homepage_sections").delete().eq("id", id);
    case "services":
      return client.from("services").delete().eq("id", id);
    case "gallery":
      return client.from("project_gallery").delete().eq("id", id);
    case "settings":
    case "seo":
      return client.from("site_settings").delete().eq("id", id);
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ resource: string }> },
) {
  const { resource: rawResource } = await context.params;
  if (!isAdminResource(rawResource)) {
    return response({ error: `Unknown admin resource. Available: ${adminResourceNames.join(", ")}` }, 404);
  }

  try {
    const admin = await requireAdminApi();
    if (!admin) {
      return response({ error: "Authentication required" }, 401);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await selectResource(client, rawResource);
    if (error) {
      console.error("Admin resource could not be loaded", {
        resource: rawResource,
        code: error.code,
      });
      return response({ error: "This section is temporarily unavailable" }, 503);
    }
    return response({ items: data ?? [] });
  } catch {
    console.error("Admin resource request could not be completed");
    return response({ error: "This section is temporarily unavailable" }, 503);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ resource: string }> },
) {
  if (!isSameOriginRequest(request)) {
    return response({ error: "Request origin is not allowed" }, 403);
  }
  const { resource: rawResource } = await context.params;
  if (!isAdminResource(rawResource)) {
    return response({ error: "Unknown admin resource" }, 404);
  }

  try {
    if (!(await requireAdminApi())) {
      return response({ error: "Authentication required" }, 401);
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return response({ error: "Invalid request body" }, 400);
    }
    const parsed = parseResourceData(rawResource, body);
    if ("error" in parsed) {
      return response({ error: parsed.error }, 400);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await insertResource(client, parsed.data);
    if (error) {
      console.error("Admin resource could not be created", {
        resource: rawResource,
        code: error.code,
      });
      return response({ error: "The item could not be saved" }, 503);
    }
    return response({ item: data }, 201);
  } catch {
    console.error("Admin create request could not be completed");
    return response({ error: "The item could not be saved" }, 503);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ resource: string }> },
) {
  if (!isSameOriginRequest(request)) {
    return response({ error: "Request origin is not allowed" }, 403);
  }
  const { resource: rawResource } = await context.params;
  if (!isAdminResource(rawResource)) {
    return response({ error: "Unknown admin resource" }, 404);
  }

  try {
    if (!(await requireAdminApi())) {
      return response({ error: "Authentication required" }, 401);
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return response({ error: "Invalid request body" }, 400);
    }
    if (
      typeof body !== "object" ||
      body === null ||
      !("id" in body) ||
      typeof body.id !== "string" ||
      !z.string().uuid().safeParse(body.id).success ||
      !("data" in body)
    ) {
      return response({ error: "A valid item ID and form data are required" }, 400);
    }
    const parsed = parseResourceData(rawResource, body.data);
    if ("error" in parsed) {
      return response({ error: parsed.error }, 400);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await updateResource(client, body.id, parsed.data);
    if (error) {
      console.error("Admin resource could not be updated", {
        resource: rawResource,
        code: error.code,
      });
      return response({ error: "The item could not be updated" }, 503);
    }
    return response({ item: data });
  } catch {
    console.error("Admin update request could not be completed");
    return response({ error: "The item could not be updated" }, 503);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ resource: string }> },
) {
  if (!isSameOriginRequest(request)) {
    return response({ error: "Request origin is not allowed" }, 403);
  }
  const { resource: rawResource } = await context.params;
  if (!isAdminResource(rawResource)) {
    return response({ error: "Unknown admin resource" }, 404);
  }

  try {
    if (!(await requireAdminApi())) {
      return response({ error: "Authentication required" }, 401);
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return response({ error: "A valid item ID is required" }, 400);
    }
    const idSchema = z.object({ id: z.string().uuid() });
    const parsedId = idSchema.safeParse(body);
    if (!parsedId.success) {
      return response({ error: "A valid item ID is required" }, 400);
    }

    const client = createSupabaseServiceClient();
    if (rawResource === "gallery") {
      const { data: item, error: lookupError } = await client
        .from("project_gallery")
        .select("media_url, media_type")
        .eq("id", parsedId.data.id)
        .maybeSingle();
      if (lookupError) {
        console.error("Gallery item could not be loaded before deletion", {
          code: lookupError.code,
        });
        return response({ error: "The item could not be deleted" }, 503);
      }
      if (!item) {
        return response({ error: "Gallery item not found" }, 404);
      }
      if (item.media_type === "image" || item.media_type === "video") {
        await deleteCloudinaryAsset(item.media_url, item.media_type);
      }
    }

    const { error } = await deleteResource(client, rawResource, parsedId.data.id);
    if (error) {
      console.error("Admin resource could not be deleted", {
        resource: rawResource,
        code: error.code,
      });
      return response({ error: "The item could not be deleted" }, 503);
    }
    return response({ success: true });
  } catch {
    console.error("Admin delete request could not be completed");
    return response({ error: "The item could not be deleted" }, 503);
  }
}
