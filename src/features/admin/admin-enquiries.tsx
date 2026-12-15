"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";

type Enquiry = {
  id: string;
  source: "enquiries" | "property_enquiries" | "site_visits";
  name: string;
  phone: string;
  email: string | null;
  enquiry_type: string;
  message: string | null;
  status: string;
  admin_notes: string;
  created_at: string;
};

function isEnquiry(value: unknown): value is Enquiry {
  if (typeof value !== "object" || value === null) return false;
  return "id" in value && typeof value.id === "string" &&
    "source" in value &&
    (value.source === "enquiries" || value.source === "property_enquiries" || value.source === "site_visits") &&
    "name" in value && typeof value.name === "string" &&
    "phone" in value && typeof value.phone === "string" &&
    "enquiry_type" in value && typeof value.enquiry_type === "string" &&
    "status" in value && typeof value.status === "string" &&
    "admin_notes" in value && typeof value.admin_notes === "string" &&
    "created_at" in value && typeof value.created_at === "string";
}

function sourceLabel(source: Enquiry["source"]) {
  if (source === "site_visits") return "Site visit";
  if (source === "property_enquiries") return "Property";
  return "Website";
}

function statuses(source: Enquiry["source"]) {
  return source === "site_visits"
    ? ["requested", "confirmed", "cancelled"]
    : ["new", "contacted", "qualified", "closed"];
}

export default function AdminEnquiries() {
  const [items, setItems] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/admin/enquiries", { cache: "no-store" });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message = typeof body === "object" && body !== null && "error" in body &&
          typeof body.error === "string" ? body.error : "Enquiries could not be loaded.";
        throw new Error(message);
      }
      const rows = typeof body === "object" && body !== null && "items" in body && Array.isArray(body.items)
        ? body.items.filter(isEnquiry)
        : [];
      setItems(rows);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Enquiries could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  async function saveItem(item: Enquiry) {
    setSavingId(item.id);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          id: item.id,
          source: item.source,
          status: item.status,
          admin_notes: item.admin_notes,
        }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message = typeof body === "object" && body !== null && "error" in body &&
          typeof body.error === "string" ? body.error : "The enquiry could not be updated.";
        throw new Error(message);
      }
      setSuccessMessage("Enquiry updated.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The enquiry could not be updated.");
    } finally {
      setSavingId(null);
    }
  }

  async function deleteItem(item: Enquiry) {
    if (!window.confirm(`Delete the enquiry from ${item.name}? This cannot be undone.`)) {
      return;
    }
    setSavingId(item.id);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch("/api/admin/enquiries", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ id: item.id, source: item.source }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message = typeof body === "object" && body !== null && "error" in body &&
          typeof body.error === "string" ? body.error : "The enquiry could not be deleted.";
        throw new Error(message);
      }
      setItems((current) => current.filter((entry) => entry.id !== item.id || entry.source !== item.source));
      setSuccessMessage("Enquiry deleted.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The enquiry could not be deleted.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9b7a42]">Customer care</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Enquiries</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#74766f]">
          Review property enquiries and site visit requests, update their status and keep private follow-up notes.
        </p>
      </div>
      {errorMessage ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{errorMessage}</p> : null}
      {successMessage ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{successMessage}</p> : null}
      {loading ? (
        <p className="rounded-2xl border border-[#e7e5df] bg-white p-6 text-sm text-[#777a72]">Loading enquiries…</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e7e5df] bg-white p-8 text-center">
          <p className="font-serif text-2xl">No enquiries yet</p>
          <p className="mt-2 text-sm text-[#777a72]">New requests submitted through the website will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => (
            <article className="rounded-2xl border border-[#e7e5df] bg-white p-5 shadow-sm sm:p-6" key={`${item.source}-${item.id}`}>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{item.name}</h2>
                    <span className="rounded-full bg-[#f2f0e9] px-2.5 py-1 text-[11px] uppercase tracking-wide text-[#74623e]">
                      {sourceLabel(item.source)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#666960]">{item.phone}{item.email ? ` · ${item.email}` : ""}</p>
                  <p className="mt-2 text-xs text-[#8a8c84]">
                    {item.enquiry_type.replaceAll("_", " ")} · {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>
                <select
                  aria-label={`Status for ${item.name}`}
                  className="rounded-lg border border-[#deddd6] bg-white px-3 py-2 text-sm"
                  onChange={(event) => setItems((current) => current.map((entry) =>
                    entry.id === item.id && entry.source === item.source
                      ? { ...entry, status: event.target.value }
                      : entry,
                  ))}
                  value={item.status}
                >
                  {statuses(item.source).map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </div>
              {item.message ? <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#50534d]">{item.message}</p> : null}
              <label className="mt-4 block text-xs font-medium uppercase tracking-[0.1em] text-[#777a72]">
                Private admin notes
                <textarea
                  className="mt-2 min-h-20 w-full rounded-lg border border-[#deddd6] px-3 py-2.5 text-sm normal-case tracking-normal outline-none focus:border-[#9b7a42] focus:ring-2 focus:ring-[#9b7a42]/15"
                  maxLength={4000}
                  onChange={(event) => setItems((current) => current.map((entry) =>
                    entry.id === item.id && entry.source === item.source
                      ? { ...entry, admin_notes: event.target.value }
                      : entry,
                  ))}
                  value={item.admin_notes ?? ""}
                />
              </label>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  className="inline-flex items-center gap-2 rounded-full bg-[#242820] px-4 py-2.5 text-sm text-white hover:bg-[#41473b] disabled:opacity-60"
                  disabled={savingId === item.id}
                  onClick={() => void saveItem(item)}
                  type="button"
                >
                  <Check aria-hidden="true" size={15} /> {savingId === item.id ? "Saving…" : "Save"}
                </button>
                <button
                  aria-label={`Delete enquiry from ${item.name}`}
                  className="rounded-full border border-[#deddd6] p-2.5 text-[#777a72] hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                  disabled={savingId === item.id}
                  onClick={() => void deleteItem(item)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
