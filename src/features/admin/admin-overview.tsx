"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, Images, MessageSquareText, Sparkles } from "lucide-react";

type Stats = {
  projects: number;
  enquiries: number;
  siteVisits: number;
  services: number;
  gallery: number;
};

function isStats(value: unknown): value is Stats {
  if (typeof value !== "object" || value === null) return false;
  return ["projects", "enquiries", "siteVisits", "services", "gallery"].every((key) =>
    key in value && typeof value[key as keyof typeof value] === "number",
  );
}

const statCards = [
  { key: "projects", label: "Projects", icon: BriefcaseBusiness },
  { key: "enquiries", label: "Enquiries", icon: MessageSquareText },
  { key: "services", label: "Services", icon: Sparkles },
  { key: "gallery", label: "Gallery assets", icon: Images },
] as const;

export default function AdminOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) {
          const error = result && typeof result === "object" && "error" in result &&
            typeof result.error === "string" ? result.error : "Dashboard statistics could not be loaded.";
          throw new Error(error);
        }
        if (!result || typeof result !== "object" || !("stats" in result) || !isStats(result.stats)) {
          throw new Error("Dashboard statistics could not be loaded.");
        }
        if (active) {
          setStats(result.stats);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : "Dashboard statistics could not be loaded.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9b7a42]">At a glance</p>
        <h1 className="mt-2 font-serif text-4xl text-[#20231f] sm:text-5xl">Dashboard</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#74766f]">
          A clear view of your website activity and the tools to keep RD Homes up to date.
        </p>
      </div>

      {errorMessage ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {errorMessage}
        </p>
      ) : null}

      <section aria-label="Website statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ key, label, icon: Icon }) => (
          <article className="rounded-2xl border border-[#e7e5df] bg-white p-5 shadow-sm" key={key}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#777a72]">{label}</span>
              <Icon aria-hidden="true" className="text-[#9b7a42]" size={18} />
            </div>
            <p className="mt-6 text-3xl font-semibold tracking-tight">
              {stats ? stats[key] : <span className="inline-block h-9 w-12 animate-pulse rounded bg-[#f0efea]" />}
            </p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <article className="rounded-2xl bg-[#232721] p-6 text-white sm:p-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[#d0b782]">Keep things current</p>
          <h2 className="mt-3 max-w-xl font-serif text-3xl">Your website, managed in one place.</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
            Update projects, publish services, review enquiries and keep your site details accurate.
          </p>
          <Link className="mt-6 inline-flex items-center gap-2 text-sm text-[#e1c98f] hover:text-white" href="/admin/projects">
            Manage projects <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </article>
        <article className="rounded-2xl border border-[#e7e5df] bg-white p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9b7a42]">Today’s activity</p>
          <h2 className="mt-3 font-serif text-2xl">Enquiries and visits</h2>
          <p className="mt-2 text-sm text-[#777a72]">
            {stats ? `${stats.siteVisits} site visit requests are recorded.` : "Loading site visit activity…"}
          </p>
          <Link className="mt-6 inline-flex items-center gap-2 text-sm font-medium" href="/admin/enquiries">
            Review enquiries <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </article>
      </section>
    </div>
  );
}
