import type { ReactNode } from "react";

import AdminLogoutButton from "@/features/admin/logout-button";
import { requireAdminPage } from "@/lib/admin/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const admin = await requireAdminPage();

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <span>{admin.fullName}</span>
        <AdminLogoutButton />
      </header>
      {children}
    </div>
  );
}
