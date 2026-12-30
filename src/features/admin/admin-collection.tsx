"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, Upload } from "lucide-react";

import type { AdminCollectionConfig, AdminFieldConfig } from "@/features/admin/collection-config";

type AdminRow = Record<string, unknown> & { id: string };
type ApiResult = {
  items?: AdminRow[];
  item?: AdminRow;
  error?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAdminRow(value: unknown): value is AdminRow {
  return isRecord(value) && typeof value.id === "string";
}

async function getApiResult(response: Response): Promise<ApiResult> {
  try {
    const body: unknown = await response.json();
    if (!isRecord(body)) {
      return {};
    }
    return {
      ...(Array.isArray(body.items) ? { items: body.items.filter(isAdminRow) } : {}),
      ...(isAdminRow(body.item) ? { item: body.item } : {}),
      ...(typeof body.error === "string" ? { error: body.error } : {}),
    };
  } catch {
    return {};
  }
}

function fieldDefault(field: AdminFieldConfig): unknown {
  if (field.type === "checkbox") return false;
  if (field.type === "json") return "{}";
  return "";
}

function getFieldValue(field: AdminFieldConfig, item: AdminRow | null): string | boolean {
  if (field.type === "checkbox") {
    return item?.[field.key] === true;
  }
  const value = item?.[field.key];
  if (field.type === "json") {
    return value === undefined ? "{}" : JSON.stringify(value, null, 2);
  }
  return value === null || value === undefined ? "" : String(value);
}

function isNullableText(key: string) {
  return [
    "description",
    "location",
    "address",
    "title",
    "subtitle",
    "image_url",
    "video_url",
    "model_3d_url",
    "thumbnail_url",
    "cover_image_url",
    "brochure_url",
    "category_id",
    "project_id",
    "house_design_id",
    "latitude",
    "longitude",
    "bedrooms",
    "bathrooms",
    "built_up_area",
    "required_plot_area",
    "building_width",
    "building_length",
  ].includes(key);
}

function toPayload(
  config: AdminCollectionConfig,
  formData: FormData,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of config.fields) {
    const value = formData.get(field.key);
    if (field.type === "checkbox") {
      payload[field.key] = value === "on";
    } else if (field.type === "number") {
      const text = typeof value === "string" ? value.trim() : "";
      if (!text && !field.required) {
        payload[field.key] = null;
      } else if (!text || !Number.isFinite(Number(text))) {
        throw new Error(`${field.label} must be a valid number.`);
      } else {
        payload[field.key] = Number(text);
      }
    } else if (field.type === "json") {
      try {
        payload[field.key] = JSON.parse(typeof value === "string" ? value : "");
      } catch {
        throw new Error(`${field.label} must contain valid JSON.`);
      }
    } else {
      const text = typeof value === "string" ? value.trim() : "";
      payload[field.key] = !text && isNullableText(field.key) ? null : text;
    }
  }
  return payload;
}

function formatCell(value: unknown): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function inputClass() {
  return "mt-1.5 w-full rounded-lg border border-[#deddd6] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#9b7a42] focus:ring-2 focus:ring-[#9b7a42]/15";
}

export default function AdminCollection({ config }: { config: AdminCollectionConfig }) {
  const [items, setItems] = useState<AdminRow[]>([]);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const response = await fetch(`/api/admin/${config.resource}`, { cache: "no-store" });
      const result = await getApiResult(response);
      if (!response.ok) {
        throw new Error(result.error ?? `${config.title} could not be loaded.`);
      }
      setItems(result.items ?? []);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : `${config.title} could not be loaded.`);
    } finally {
      setLoading(false);
    }
  }, [config.resource, config.title]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  function startCreate() {
    setEditingId(null);
    setDraft(Object.fromEntries(config.fields.map((field) => [field.key, fieldDefault(field)])));
    setErrorMessage("");
    setSuccessMessage("");
  }

  function startEdit(item: AdminRow) {
    setEditingId(item.id);
    setDraft(Object.fromEntries(config.fields.map((field) => [field.key, getFieldValue(field, item)])));
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setSaving(true);
    try {
      const payload = toPayload(config, new FormData(event.currentTarget));
      const response = await fetch(`/api/admin/${config.resource}`, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify(editingId ? { id: editingId, data: payload } : payload),
      });
      const result = await getApiResult(response);
      if (!response.ok) {
        throw new Error(result.error ?? "The item could not be saved.");
      }
      setSuccessMessage(editingId ? "Changes saved." : "Item created.");
      setEditingId(null);
      setDraft({});
      await loadItems();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The item could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item: AdminRow) {
    if (!window.confirm(`Delete “${formatCell(item.name ?? item.title ?? item.setting_key)}”? This cannot be undone.`)) {
      return;
    }
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch(`/api/admin/${config.resource}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ id: item.id }),
      });
      const result = await getApiResult(response);
      if (!response.ok) {
        throw new Error(result.error ?? "The item could not be deleted.");
      }
      setSuccessMessage("Item deleted.");
      if (editingId === item.id) {
        setEditingId(null);
        setDraft({});
      }
      await loadItems();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The item could not be deleted.");
    }
  }

  async function uploadMedia(file: File) {
    const resourceType = file.type.startsWith("video/") ? "video" : "image";
    const maxBytes = resourceType === "video" ? 100 * 1024 * 1024 : 12 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMessage(`Choose a ${resourceType} smaller than ${resourceType === "video" ? "100 MB" : "12 MB"}.`);
      return;
    }
    if (resourceType === "image" && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrorMessage("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (resourceType === "video" && !["video/mp4", "video/quicktime", "video/webm"].includes(file.type)) {
      setErrorMessage("Choose an MP4, MOV or WebM video.");
      return;
    }

    setUploading(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const signatureResponse = await fetch("/api/uploads/signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ resourceType }),
      });
      const signatureBody: unknown = await signatureResponse.json();
      if (!signatureResponse.ok || !isRecord(signatureBody)) {
        const message = isRecord(signatureBody) && typeof signatureBody.error === "string"
          ? signatureBody.error
          : "Upload authorization failed.";
        throw new Error(message);
      }
      const uploadUrl = signatureBody.upload_url;
      const cloudName = signatureBody.cloud_name;
      if (
        typeof uploadUrl !== "string" ||
        typeof cloudName !== "string" ||
        typeof signatureBody.signature !== "string" ||
        typeof signatureBody.timestamp !== "number" ||
        typeof signatureBody.api_key !== "string" ||
        typeof signatureBody.folder !== "string" ||
        typeof signatureBody.allowed_formats !== "string"
      ) {
        throw new Error("Upload authorization response is invalid.");
      }
      const uploadEndpoint = new URL(uploadUrl);
      if (
        uploadEndpoint.protocol !== "https:" ||
        uploadEndpoint.hostname !== "api.cloudinary.com" ||
        !uploadEndpoint.pathname.startsWith(`/v1_1/${cloudName}/${resourceType}/upload`)
      ) {
        throw new Error("Upload endpoint is not trusted.");
      }

      const data = new FormData();
      data.set("file", file);
      data.set("api_key", signatureBody.api_key);
      data.set("timestamp", String(signatureBody.timestamp));
      data.set("folder", signatureBody.folder);
      data.set("allowed_formats", signatureBody.allowed_formats);
      data.set("overwrite", "false");
      data.set("signature", signatureBody.signature);
      const uploadResponse = await fetch(uploadEndpoint, { method: "POST", body: data });
      const uploadBody: unknown = await uploadResponse.json();
      if (
        !uploadResponse.ok ||
        !isRecord(uploadBody) ||
        typeof uploadBody.secure_url !== "string"
      ) {
        throw new Error("Cloudinary could not upload this file.");
      }
      const uploadedUrl = new URL(uploadBody.secure_url);
      if (uploadedUrl.protocol !== "https:" || uploadedUrl.hostname !== "res.cloudinary.com") {
        throw new Error("Cloudinary returned an untrusted media URL.");
      }
      setDraft((current) => ({
        ...current,
        media_url: uploadedUrl.toString(),
        media_type: resourceType,
        title: current.title || file.name.replace(/\.[^.]+$/, ""),
      }));
      setSuccessMessage("Upload complete. Save the gallery item to publish or keep it as a draft.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Cloudinary upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function renderField(field: AdminFieldConfig) {
    const id = `admin-${config.resource}-${field.key}`;
    const value = draft[field.key];
    if (field.type === "checkbox") {
      return (
        <label className="flex items-center gap-3 rounded-lg border border-[#e4e2dc] bg-white px-3 py-3 text-sm" htmlFor={id} key={field.key}>
          <input
            checked={typeof value === "boolean" ? value : false}
            className="h-4 w-4 accent-[#9b7a42]"
            id={id}
            name={field.key}
            onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.checked }))}
            type="checkbox"
          />
          <span>{field.label}</span>
        </label>
      );
    }

    const commonProps = {
      className: inputClass(),
      id,
      name: field.key,
      required: field.required,
      value: typeof value === "string" || typeof value === "number" ? value : "",
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setDraft((current) => ({ ...current, [field.key]: event.target.value })),
    };

    return (
      <label className="block text-sm font-medium text-[#464942]" htmlFor={id} key={field.key}>
        {field.label}
        {field.type === "textarea" || field.type === "json" ? (
          <textarea
            {...commonProps}
            className={`${inputClass()} min-h-24 resize-y`}
            rows={field.type === "json" ? 6 : 3}
          />
        ) : field.type === "select" ? (
          <select {...commonProps}>
            <option value="">Choose…</option>
            {(field.options ?? []).map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        ) : (
          <input
            {...commonProps}
            min={field.type === "number" ? 0 : undefined}
            step={field.key === "latitude" || field.key === "longitude" ? "any" : "1"}
            type={field.type === "number" ? "number" : field.type === "url" ? "url" : "text"}
          />
        )}
        {field.help ? <span className="mt-1 block text-xs font-normal text-[#85877f]">{field.help}</span> : null}
      </label>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9b7a42]">Content management</p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">{config.title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#74766f]">{config.description}</p>
        </div>
        <button
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#242820] px-5 py-3 text-sm text-white transition hover:bg-[#41473b]"
          onClick={startCreate}
          type="button"
        >
          <Plus aria-hidden="true" size={16} /> Add new
        </button>
      </div>

      {errorMessage ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{errorMessage}</p>
      ) : null}
      {successMessage ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{successMessage}</p>
      ) : null}

      {editingId !== null || Object.keys(draft).length > 0 ? (
        <form className="rounded-2xl border border-[#e7e5df] bg-white p-5 shadow-sm sm:p-7" onSubmit={saveItem}>
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl">{editingId ? "Edit item" : "Create item"}</h2>
            <button
              className="text-sm text-[#777a72] underline-offset-4 hover:underline"
              onClick={() => {
                setEditingId(null);
                setDraft({});
                setErrorMessage("");
              }}
              type="button"
            >
              Cancel
            </button>
          </div>

          {config.resource === "gallery" ? (
            <div className="mb-5 rounded-xl border border-dashed border-[#cfcac0] bg-[#faf9f6] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">Upload to Cloudinary</p>
                  <p className="mt-1 text-xs text-[#777a72]">JPG, PNG, WebP up to 12 MB; MP4, MOV or WebM up to 100 MB.</p>
                </div>
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#d6d3cb] px-4 py-2 text-sm hover:border-[#9b7a42]">
                  <Upload aria-hidden="true" size={15} />
                  {uploading ? "Uploading…" : "Choose file"}
                  <input
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadMedia(file);
                      event.currentTarget.value = "";
                    }}
                    type="file"
                  />
                </label>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            {config.fields.map((field) => renderField(field))}
          </div>
          <button
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#9b7a42] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#806234] disabled:opacity-60"
            disabled={saving || uploading}
            type="submit"
          >
            <Check aria-hidden="true" size={15} /> {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      ) : null}

      <section aria-label={`${config.title} records`} className="overflow-hidden rounded-2xl border border-[#e7e5df] bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-[#777a72]">Loading {config.title.toLowerCase()}…</p>
        ) : items.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-serif text-2xl">Nothing here yet</p>
            <p className="mt-2 text-sm text-[#777a72]">Add your first item to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-[#f8f7f3] text-xs uppercase tracking-[0.1em] text-[#777a72]">
                <tr>
                  {config.columns.map((column) => <th className="px-5 py-3 font-medium" key={column}>{column.replaceAll("_", " ")}</th>)}
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeece7]">
                {items.map((item) => (
                  <tr className="align-top" key={item.id}>
                    {config.columns.map((column) => (
                      <td className="max-w-[260px] px-5 py-4 text-[#555850]" key={column}>
                        <span className="line-clamp-2 break-all">{formatCell(item[column])}</span>
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <button
                        aria-label={`Edit ${formatCell(item.name ?? item.title ?? item.setting_key)}`}
                        className="mr-2 rounded-md p-2 text-[#777a72] hover:bg-[#f2f1ec] hover:text-[#20231f]"
                        onClick={() => startEdit(item)}
                        type="button"
                      >
                        <Pencil aria-hidden="true" size={16} />
                      </button>
                      <button
                        aria-label={`Delete ${formatCell(item.name ?? item.title ?? item.setting_key)}`}
                        className="rounded-md p-2 text-[#777a72] hover:bg-red-50 hover:text-red-700"
                        onClick={() => void deleteItem(item)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
