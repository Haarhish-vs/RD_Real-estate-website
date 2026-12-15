import AdminCollection from "@/features/admin/admin-collection";
import { adminCollections } from "@/features/admin/collection-config";

export default function AdminGalleryPage() {
  return <AdminCollection config={adminCollections.gallery} />;
}
