export type AdminFieldConfig = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "checkbox" | "url" | "json" | "select";
  required?: boolean;
  options?: string[];
  help?: string;
};

export type AdminCollectionConfig = {
  resource: string;
  title: string;
  description: string;
  fields: AdminFieldConfig[];
  columns: string[];
};

export const adminCollections: Record<string, AdminCollectionConfig> = {
  projects: {
    resource: "projects",
    title: "Projects",
    description: "Manage project details and which projects are featured publicly.",
    columns: ["id", "name", "project_type", "status", "is_featured"],
    fields: [
      { key: "name", label: "Project name", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", required: true },
      { key: "project_type", label: "Project type", type: "text", required: true },
      {
        key: "status",
        label: "Visibility / status",
        type: "select",
        required: true,
        options: ["active", "upcoming", "completed", "draft", "hidden"],
      },
      { key: "description", label: "Description", type: "textarea" },
      { key: "location", label: "Location", type: "text" },
      { key: "address", label: "Address", type: "textarea" },
      { key: "latitude", label: "Latitude", type: "number" },
      { key: "longitude", label: "Longitude", type: "number" },
      { key: "cover_image_url", label: "Cover image URL", type: "url" },
      { key: "brochure_url", label: "Brochure URL", type: "url" },
      { key: "total_plots", label: "Total plots", type: "number", required: true },
      { key: "is_featured", label: "Feature on homepage", type: "checkbox" },
    ],
  },
  construction: {
    resource: "construction",
    title: "Construction",
    description: "Manage construction stages, media and completion progress.",
    columns: ["title", "stage_order", "progress_percent", "project_id"],
    fields: [
      { key: "title", label: "Stage title", type: "text", required: true },
      { key: "stage_order", label: "Stage order", type: "number", required: true },
      { key: "progress_percent", label: "Progress (%)", type: "number", required: true },
      { key: "project_id", label: "Project ID (UUID)", type: "text" },
      { key: "house_design_id", label: "House design ID (UUID)", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "image_url", label: "Image URL", type: "url" },
      { key: "video_url", label: "Video URL", type: "url" },
      { key: "model_3d_url", label: "3D model URL", type: "url" },
    ],
  },
  experience: {
    resource: "experience",
    title: "3D Experience",
    description: "Control house model visibility and the model URLs used by the 3D experience.",
    columns: ["id", "name", "slug", "floors", "is_published"],
    fields: [
      { key: "name", label: "House design name", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", required: true },
      { key: "category_id", label: "Category ID (UUID)", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "bedrooms", label: "Bedrooms", type: "number" },
      { key: "bathrooms", label: "Bathrooms", type: "number" },
      { key: "floors", label: "Floors", type: "number", required: true },
      { key: "built_up_area", label: "Built-up area", type: "number" },
      { key: "area_unit", label: "Area unit", type: "text", required: true },
      { key: "required_plot_area", label: "Required plot area", type: "number" },
      { key: "building_width", label: "Building width", type: "number" },
      { key: "building_length", label: "Building length", type: "number" },
      { key: "model_3d_url", label: "3D model URL", type: "url" },
      { key: "thumbnail_url", label: "Thumbnail URL", type: "url" },
      { key: "is_published", label: "Visible on website", type: "checkbox" },
    ],
  },
  homepage: {
    resource: "homepage",
    title: "Homepage",
    description: "Edit homepage banners and content. Featured projects are managed under Projects.",
    columns: ["section_key", "title", "is_visible", "display_order"],
    fields: [
      { key: "section_key", label: "Section key", type: "text", required: true },
      { key: "title", label: "Title", type: "text" },
      { key: "subtitle", label: "Subtitle", type: "textarea" },
      { key: "content", label: "Content (JSON)", type: "json", required: true },
      { key: "image_url", label: "Banner image URL", type: "url" },
      { key: "video_url", label: "Banner video URL", type: "url" },
      { key: "is_visible", label: "Visible on website", type: "checkbox" },
      { key: "display_order", label: "Display order", type: "number", required: true },
    ],
  },
  services: {
    resource: "services",
    title: "Services",
    description: "Create and maintain the services displayed on the public website.",
    columns: ["title", "slug", "display_order", "is_published"],
    fields: [
      { key: "title", label: "Service name", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", required: true },
      { key: "description", label: "Description", type: "textarea", required: true },
      { key: "icon", label: "Icon name", type: "text" },
      { key: "display_order", label: "Display order", type: "number", required: true },
      { key: "is_published", label: "Published", type: "checkbox" },
    ],
  },
  gallery: {
    resource: "gallery",
    title: "Gallery",
    description: "Upload images or videos to Cloudinary and manage public project media.",
    columns: ["title", "media_type", "display_order", "is_published"],
    fields: [
      { key: "project_id", label: "Project ID (UUID)", type: "text", required: true },
      { key: "title", label: "Title", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "media_type", label: "Media type", type: "select", required: true, options: ["image", "video"] },
      { key: "media_url", label: "Media URL", type: "url", required: true },
      { key: "thumbnail_url", label: "Thumbnail URL", type: "url" },
      { key: "display_order", label: "Display order", type: "number", required: true },
      { key: "is_published", label: "Published", type: "checkbox" },
    ],
  },
  settings: {
    resource: "settings",
    title: "Website settings",
    description: "Manage public site identity, contact details, address and social links.",
    columns: ["setting_key", "description", "setting_value"],
    fields: [
      {
        key: "setting_key",
        label: "Setting key",
        type: "text",
        required: true,
        help: "Use site.*, contact.*, social.* or homepage.* keys.",
      },
      { key: "setting_value", label: "Value (JSON)", type: "json", required: true },
      { key: "description", label: "Description", type: "text" },
    ],
  },
  seo: {
    resource: "seo",
    title: "SEO",
    description: "Manage page metadata using seo.<page>.title and seo.<page>.description keys.",
    columns: ["setting_key", "description", "setting_value"],
    fields: [
      { key: "setting_key", label: "SEO key", type: "text", required: true, help: "Example: seo.home.title" },
      { key: "setting_value", label: "Value (JSON)", type: "json", required: true },
      { key: "description", label: "Description", type: "text" },
    ],
  },
};
