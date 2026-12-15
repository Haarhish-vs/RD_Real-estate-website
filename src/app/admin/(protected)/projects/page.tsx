import AdminCollection from "@/features/admin/admin-collection";
import { adminCollections } from "@/features/admin/collection-config";

export default function AdminProjectsPage() {
  return <AdminCollection config={adminCollections.projects} />;
}
