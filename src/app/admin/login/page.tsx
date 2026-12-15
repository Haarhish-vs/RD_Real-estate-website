import AdminLoginForm from "@/features/admin/login-form";
import { getCurrentAdmin } from "@/lib/admin/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminLoginPage() {
  if (await getCurrentAdmin()) {
    redirect("/admin");
  }
  return <AdminLoginForm />;
}
