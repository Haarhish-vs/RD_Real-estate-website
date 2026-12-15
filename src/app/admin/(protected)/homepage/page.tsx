import AdminCollection from "@/features/admin/admin-collection";
import { adminCollections } from "@/features/admin/collection-config";

export default function AdminHomepagePage() {
  return <AdminCollection config={adminCollections.homepage} />;
}
