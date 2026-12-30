import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, LayoutDashboard, Settings2 } from "lucide-react";

import AdminLogoutButton from "@/features/admin/logout-button";
import { requireAdminPage } from "@/lib/admin/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const sections = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/construction", label: "Construction" },
  { href: "/admin/magilzh", label: "Magilzh Constructions" },
  { href: "/admin/experience", label: "3D Experience" },
  { href: "/admin/homepage", label: "Homepage" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/seo", label: "SEO" },
  { href: "/admin/settings", label: "Website settings", icon: Settings2 },
];

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const admin = await requireAdminPage();

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-[#20231f] lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="border-b border-[#e5e3dd] bg-white lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          <Image
            alt="RD Homes"
            className="h-10 w-10 rounded-full object-cover"
            height={40}
            src="/images/branding/rdhomelogo.jpg"
            width={40}
          />
          <div>
            <p className="text-sm font-semibold tracking-[0.16em]">RD HOMES</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#8a8c84]">
              Admin studio
            </p>
          </div>
        </div>
        <nav aria-label="Admin sections" className="flex flex-wrap gap-1 px-3 pb-3 lg:block lg:space-y-1 lg:px-3">
          {sections.map(({ href, label, icon: Icon }) => (
            <Link
              className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#62655f] transition hover:bg-[#f4f3ef] hover:text-[#20231f] lg:w-full"
              href={href}
              key={href}
            >
              {Icon ? <Icon aria-hidden="true" size={16} /> : <span className="hidden w-4 lg:block" />}
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <Link
          className="hidden items-center gap-2 px-6 py-5 text-xs text-[#8a8c84] hover:text-[#20231f] lg:flex"
          href="/"
          target="_blank"
        >
          View website <ArrowUpRight aria-hidden="true" size={13} />
        </Link>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-[72px] items-center justify-between border-b border-[#e5e3dd] bg-white px-5 sm:px-8">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#8a8c84]">Website management</p>
            <p className="mt-1 text-sm font-medium">{admin.fullName}</p>
          </div>
          <AdminLogoutButton />
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
