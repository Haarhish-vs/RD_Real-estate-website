import { NextResponse } from "next/server";
import { z } from "zod";

import { isSameOriginRequest } from "@/lib/admin/origin";
import { requireAdminApi } from "@/lib/admin/session";
import { deleteCloudinaryAsset } from "@/lib/cloudinary/server";
import {
  getAdminMagilzhContent,
  magilzhHouseSchema,
  magilzhSectionSchema,
  writeMagilzhContent,
} from "@/lib/magilzh/houses";

export const runtime = "nodejs";

const MAX_HOUSES = 100;

function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// The house is already saved or removed at this point, so a failed cleanup is only logged.
async function removeImages(urls: string[]) {
  const results = await Promise.allSettled(urls.map((url) => deleteCloudinaryAsset(url, "image")));
  if (results.some((result) => result.status === "rejected")) {
    console.error("Some Magilzh images could not be removed from Cloudinary");
  }
}

export async function GET() {
  try {
    if (!(await requireAdminApi())) return response({ error: "Authentication required" }, 401);
    return response(await getAdminMagilzhContent());
  } catch {
    console.error("Magilzh houses request could not be completed");
    return response({ error: "This section is temporarily unavailable" }, 503);
  }
}

/** Creates a house, or replaces the one with the same id. */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return response({ error: "Request origin is not allowed" }, 403);
  try {
    if (!(await requireAdminApi())) return response({ error: "Authentication required" }, 401);
    const parsed = magilzhHouseSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return response({ error: "Add a house name and one or two uploaded images" }, 400);
    }
    const house = parsed.data;
    const { section, houses } = await getAdminMagilzhContent();
    const existing = houses.find((item) => item.id === house.id);
    if (!existing && houses.length >= MAX_HOUSES) {
      return response({ error: `You can list up to ${MAX_HOUSES} houses` }, 400);
    }
    await writeMagilzhContent({
      section,
      houses: existing ? houses.map((item) => (item.id === house.id ? house : item)) : [house, ...houses],
    });
    await removeImages((existing?.images ?? []).filter((url) => !house.images.includes(url)));
    return response({ house }, existing ? 200 : 201);
  } catch {
    console.error("Magilzh house could not be saved");
    return response({ error: "The house could not be saved" }, 503);
  }
}

/** Updates the heading and intro text shown above the houses on the website. */
export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) return response({ error: "Request origin is not allowed" }, 403);
  try {
    if (!(await requireAdminApi())) return response({ error: "Authentication required" }, 401);
    const parsed = magilzhSectionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return response({ error: "Add a section heading" }, 400);
    const { houses } = await getAdminMagilzhContent();
    await writeMagilzhContent({ section: parsed.data, houses });
    return response({ section: parsed.data });
  } catch {
    console.error("Magilzh section text could not be saved");
    return response({ error: "The text could not be saved" }, 503);
  }
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return response({ error: "Request origin is not allowed" }, 403);
  try {
    if (!(await requireAdminApi())) return response({ error: "Authentication required" }, 401);
    const parsed = z.object({ id: z.string().uuid() }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return response({ error: "A valid house ID is required" }, 400);
    const { section, houses } = await getAdminMagilzhContent();
    const existing = houses.find((item) => item.id === parsed.data.id);
    if (!existing) return response({ error: "House not found" }, 404);
    await writeMagilzhContent({ section, houses: houses.filter((item) => item.id !== existing.id) });
    await removeImages(existing.images);
    return response({ success: true });
  } catch {
    console.error("Magilzh house could not be deleted");
    return response({ error: "The house could not be deleted" }, 503);
  }
}
