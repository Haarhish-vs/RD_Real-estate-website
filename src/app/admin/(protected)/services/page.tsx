import AdminCollection from "@/features/admin/admin-collection";
import { adminCollections } from "@/features/admin/collection-config";

export default function AdminServicesPage() {
  return <AdminCollection config={adminCollections.services} />;
}
