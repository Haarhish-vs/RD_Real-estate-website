"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, Upload } from "lucide-react";

import { responsiveImage } from "@/lib/utils/image";
import type { MagilzhHouse, MagilzhSection } from "@/lib/magilzh/houses";

type Draft = { id: string; name: string; description: string; images: [string, string]; isNew: boolean };

const fieldClass =
  "mt-1.5 w-full rounded-lg border border-[#deddd6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9b7a42]";

async function readJson(response: Response, fallback: string) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof body?.error === "string" ? body.error : fallback);
  return body;
}

async function uploadImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG or WebP image.");
  }
  if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image smaller than 12 MB.");

  const signed = await readJson(
    await fetch("/api/uploads/signature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resourceType: "image" }),
    }),
    "Upload authorization failed.",
  );
  const data = new FormData();
  data.set("file", file);
  for (const key of ["api_key", "timestamp", "folder", "allowed_formats", "overwrite", "signature"]) {
    data.set(key, String(signed[key]));
  }
  const response = await fetch(signed.upload_url, { method: "POST", body: data });
  const uploaded = await response.json().catch(() => null);
  if (response.status === 401) {
    throw new Error("Cloudinary rejected the server's credentials. Check that CLOUDINARY_API_SECRET belongs to CLOUDINARY_API_KEY, then restart the server.");
  }
  if (!response.ok || typeof uploaded?.secure_url !== "string") {
    const reason = typeof uploaded?.error?.message === "string" ? ` ${uploaded.error.message}` : "";
    throw new Error(`Cloudinary could not upload this image.${reason}`);
  }
  return uploaded.secure_url;
}

export default function AdminMagilzh() {
  const [houses, setHouses] = useState<MagilzhHouse[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [section, setSection] = useState<MagilzhSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    try {
      const body = await readJson(
        await fetch("/api/admin/magilzh", { cache: "no-store" }),
        "Houses could not be loaded.",
      );
      setHouses(body.houses);
      // Keep any unsaved heading edits when the list reloads.
      setSection((current) => current ?? body.section);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Houses could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function open(house?: MagilzhHouse) {
    setDraft({
      id: house?.id ?? crypto.randomUUID(),
      name: house?.name ?? "",
      description: house?.description ?? "",
      images: [house?.images[0] ?? "", house?.images[1] ?? ""],
      isNew: !house,
    });
    setError("");
    setSuccess("");
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function setImage(slot: number, url: string) {
    setDraft((current) => {
      if (!current) return current;
      const images: Draft["images"] = [...current.images];
      images[slot] = url;
      return { ...current, images };
    });
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const images = draft.images.filter(Boolean);
    if (!images.length) {
      setError("Upload at least one image.");
      return;
    }
    void run(async () => {
      await readJson(
        await fetch("/api/admin/magilzh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: draft.id, name: draft.name, description: draft.description, images }),
        }),
        "The house could not be saved.",
      );
      setDraft(null);
      setSuccess("House saved. It is now visible on the website.");
      await load();
    });
  }

  function saveSection(event: FormEvent) {
    event.preventDefault();
    if (!section) return;
    void run(async () => {
      await readJson(
        await fetch("/api/admin/magilzh", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(section),
        }),
        "The text could not be saved.",
      );
      setSuccess("Website heading saved.");
    });
  }

  function remove(house: MagilzhHouse) {
    if (!window.confirm(`Delete “${house.name}” and its images? This cannot be undone.`)) return;
    void run(async () => {
      await readJson(
        await fetch("/api/admin/magilzh", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: house.id }),
        }),
        "The house could not be deleted.",
      );
      if (draft?.id === house.id) setDraft(null);
      setSuccess("House deleted.");
      await load();
    });
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9b7a42]">Content management</p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Magilzh Constructions</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#74766f]">
            Upload up to two images for each house. Visitors can slide between them on the website.
          </p>
        </div>
        <button
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#242820] px-5 py-3 text-sm text-white transition hover:bg-[#41473b]"
          onClick={() => open()}
          type="button"
        >
          <Plus aria-hidden="true" size={16} /> Add house
        </button>
      </div>

      {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p> : null}
      {success ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{success}</p> : null}

      {section ? (
        <form className="rounded-2xl border border-[#e7e5df] bg-white p-5 shadow-sm sm:p-7" onSubmit={saveSection}>
          <h2 className="mb-5 font-serif text-2xl">Website heading</h2>
          <label className="block text-sm font-medium text-[#464942]">
            Heading
            <input className={fieldClass} maxLength={160} minLength={2} onChange={(event) => setSection({ ...section, title: event.target.value })} required value={section.title} />
          </label>
          <label className="mt-4 block text-sm font-medium text-[#464942]">
            Intro text (optional)
            <textarea className={`${fieldClass} min-h-20 resize-y`} maxLength={600} onChange={(event) => setSection({ ...section, intro: event.target.value })} value={section.intro} />
          </label>
          <button className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#9b7a42] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#806234] disabled:opacity-60" disabled={busy} type="submit">
            <Check aria-hidden="true" size={15} /> Save heading
          </button>
        </form>
      ) : null}

      {draft ? (
        <form className="rounded-2xl border border-[#e7e5df] bg-white p-5 shadow-sm sm:p-7" onSubmit={save}>
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl">{draft.isNew ? "New house" : "Edit house"}</h2>
            <button className="text-sm text-[#777a72] underline-offset-4 hover:underline" onClick={() => setDraft(null)} type="button">
              Cancel
            </button>
          </div>
          <label className="block text-sm font-medium text-[#464942]">
            House name
            <input
              className={fieldClass}
              maxLength={160}
              minLength={2}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              required
              value={draft.name}
            />
          </label>
          <label className="mt-4 block text-sm font-medium text-[#464942]">
            Description (optional)
            <textarea
              className={`${fieldClass} min-h-24 resize-y`}
              maxLength={1000}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              value={draft.description}
            />
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {draft.images.map((url, slot) => (
              <div className="rounded-xl border border-dashed border-[#cfcac0] bg-[#faf9f6] p-4" key={slot}>
                <p className="mb-3 text-sm font-medium">Image {slot + 1}{slot === 1 ? " (optional)" : ""}</p>
                {url ? <img alt={`House image ${slot + 1}`} className="mb-3 aspect-[4/3] w-full rounded-lg object-cover" {...responsiveImage(url, "(max-width: 760px) 100vw, 420px")} /> : null}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d6d3cb] px-4 py-2 text-sm hover:border-[#9b7a42]">
                    <Upload aria-hidden="true" size={15} /> {url ? "Replace" : "Choose image"}
                    <input
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Upload image ${slot + 1}`}
                      className="sr-only"
                      disabled={busy}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void run(async () => setImage(slot, await uploadImage(file)));
                      }}
                      type="file"
                    />
                  </label>
                  {url ? (
                    <button aria-label={`Delete image ${slot + 1}`} className="inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2 text-sm text-red-700 hover:bg-red-50" disabled={busy} onClick={() => setImage(slot, "")} type="button">
                      <Trash2 aria-hidden="true" size={15} /> Delete
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
          <button
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#9b7a42] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#806234] disabled:opacity-60"
            disabled={busy}
            type="submit"
          >
            <Check aria-hidden="true" size={15} /> {busy ? "Please wait…" : "Save house"}
          </button>
        </form>
      ) : null}

      {loading ? (
        <p className="text-sm text-[#777a72]">Loading houses…</p>
      ) : houses.length === 0 ? (
        <p className="rounded-2xl border border-[#e7e5df] bg-white p-8 text-center text-sm text-[#777a72]">No houses yet. Add your first one.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {houses.map((house) => (
            <li className="overflow-hidden rounded-2xl border border-[#e7e5df] bg-white shadow-sm" key={house.id}>
              <img alt={house.name} className="aspect-[4/3] w-full object-cover" loading="lazy" {...responsiveImage(house.images[0], "(max-width: 760px) 100vw, 420px")} />
              <div className="space-y-3 p-4">
                <div>
                  <p className="text-sm font-medium">{house.name}</p>
                  <p className="text-xs text-[#777a72]">{house.images.length} image{house.images.length > 1 ? "s" : ""}</p>
                </div>
                <div className="flex gap-2">
                  <button aria-label={`Edit ${house.name}`} className="inline-flex items-center gap-2 rounded-full bg-[#242820] px-4 py-2 text-sm text-white hover:bg-[#41473b] disabled:opacity-60" disabled={busy} onClick={() => open(house)} type="button">
                    <Pencil aria-hidden="true" size={15} /> Edit
                  </button>
                  <button aria-label={`Delete ${house.name}`} className="inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60" disabled={busy} onClick={() => remove(house)} type="button">
                    <Trash2 aria-hidden="true" size={15} /> Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
