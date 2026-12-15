export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<
  Row extends Record<string, unknown>,
  Insert extends Record<string, unknown> = Partial<Row>,
> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Row> & Record<string, unknown>;
  Relationships: [];
};
type AdminUser = {
  id: string;
  auth_user_id: string | null;
  full_name: string;
  email: string;
  password_hash: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
};

type Project = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  location: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  project_type: string;
  status: string;
  cover_image_url: string | null;
  brochure_url: string | null;
  total_plots: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

type ConstructionStage = {
  id: string;
  house_design_id: string | null;
  project_id: string | null;
  title: string;
  description: string | null;
  stage_order: number;
  image_url: string | null;
  video_url: string | null;
  model_3d_url: string | null;
  progress_percent: number;
  created_at: string;
};

type HouseDesign = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floors: number;
  built_up_area: number | null;
  area_unit: string;
  required_plot_area: number | null;
  building_width: number | null;
  building_length: number | null;
  model_3d_url: string | null;
  thumbnail_url: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

type HomepageSection = {
  id: string;
  section_key: string;
  title: string | null;
  subtitle: string | null;
  content: Json;
  image_url: string | null;
  video_url: string | null;
  is_visible: boolean;
  display_order: number;
  updated_at: string;
};

type Service = {
  id: string;
  title: string;
  slug: string;
  description: string;
  icon: string;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type ProjectGalleryItem = {
  id: string;
  project_id: string;
  title: string | null;
  description: string | null;
  media_type: string;
  media_url: string;
  thumbnail_url: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
};

type SiteSetting = {
  id: string;
  setting_key: string;
  setting_value: Json;
  description: string | null;
  updated_at: string;
};

type Enquiry = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  enquiry_type: string;
  project_id: string | null;
  plot_id: string | null;
  house_design_id: string | null;
  message: string | null;
  status: string;
  source: string;
  admin_notes: string;
  created_at: string;
  updated_at: string;
};

type PropertyEnquiry = {
  id: string;
  plot_id: number;
  plot_area: number;
  project_name: string;
  full_name: string;
  mobile_number: string;
  email: string | null;
  enquiry_type: string;
  message: string | null;
  status: string;
  admin_notes: string;
  created_at: string;
};

type SiteVisit = {
  id: string;
  plot_id: number;
  plot_area: number;
  project_name: string;
  full_name: string;
  mobile_number: string;
  visit_date: string;
  visit_time: string;
  visitor_count: number;
  requirements: string | null;
  status: string;
  admin_notes: string;
  created_at: string;
};

type MediaAsset = {
  id: string;
  name: string;
  asset_type: string;
  file_url: string;
  storage_provider: string;
  folder: string | null;
  file_size: number | null;
  mime_type: string | null;
  alt_text: string | null;
  metadata: Json;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      admin_users: Table<AdminUser, {
        id: string;
        full_name: string;
        email: string;
        password_hash: string;
        is_active: boolean;
        created_at: string;
        updated_at: string;
        auth_user_id?: string | null;
        last_login_at?: string | null;
      }>;
      admin_sessions: Table<{
        id: string;
        admin_user_id: string;
        token_hash: string;
        created_at: string;
        expires_at: string;
        revoked_at: string | null;
      }, {
        admin_user_id: string;
        token_hash: string;
        expires_at: string;
        id?: string;
        created_at?: string;
        revoked_at?: string | null;
      }>;
      admin_login_attempts: Table<{
        key_hash: string;
        window_started_at: string;
        attempt_count: number;
        blocked_until: string | null;
        updated_at: string;
      }>;
      projects: Table<Project, {
        name: string;
        slug: string;
        project_type: string;
        status: string;
        total_plots: number;
        is_featured: boolean;
        id?: string;
        description?: string | null;
        location?: string | null;
        address?: string | null;
        latitude?: number | null;
        longitude?: number | null;
        cover_image_url?: string | null;
        brochure_url?: string | null;
        created_at?: string;
        updated_at?: string;
      }>;
      construction_stages: Table<ConstructionStage, {
        title: string;
        stage_order: number;
        id?: string;
        house_design_id?: string | null;
        project_id?: string | null;
        description?: string | null;
        image_url?: string | null;
        video_url?: string | null;
        model_3d_url?: string | null;
        progress_percent?: number;
        created_at?: string;
      }>;
      house_designs: Table<HouseDesign, {
        name: string;
        slug: string;
        floors: number;
        area_unit: string;
        is_published: boolean;
        id?: string;
        category_id?: string | null;
        description?: string | null;
        bedrooms?: number | null;
        bathrooms?: number | null;
        built_up_area?: number | null;
        required_plot_area?: number | null;
        building_width?: number | null;
        building_length?: number | null;
        model_3d_url?: string | null;
        thumbnail_url?: string | null;
        created_at?: string;
        updated_at?: string;
      }>;
      homepage_sections: Table<HomepageSection, {
        section_key: string;
        content: Json;
        is_visible: boolean;
        display_order: number;
        id?: string;
        title?: string | null;
        subtitle?: string | null;
        image_url?: string | null;
        video_url?: string | null;
        updated_at?: string;
      }>;
      services: Table<Service, {
        title: string;
        slug: string;
        description: string;
        icon: string;
        is_published: boolean;
        display_order: number;
        id?: string;
        created_at?: string;
        updated_at?: string;
      }>;
      project_gallery: Table<ProjectGalleryItem, {
        project_id: string;
        media_type: string;
        media_url: string;
        display_order: number;
        is_published: boolean;
        id?: string;
        title?: string | null;
        description?: string | null;
        thumbnail_url?: string | null;
        created_at?: string;
      }>;
      site_settings: Table<SiteSetting, {
        setting_key: string;
        setting_value: Json;
        id?: string;
        description?: string | null;
        updated_at?: string;
      }>;
      enquiries: Table<Enquiry, {
        full_name: string;
        phone: string;
        enquiry_type: string;
        status: string;
        source: string;
        id?: string;
        email?: string | null;
        project_id?: string | null;
        plot_id?: string | null;
        house_design_id?: string | null;
        message?: string | null;
        admin_notes?: string;
        created_at?: string;
        updated_at?: string;
      }>;
      property_enquiries: Table<PropertyEnquiry, {
        plot_id: number;
        plot_area: number;
        project_name: string;
        full_name: string;
        mobile_number: string;
        enquiry_type: string;
        id?: string;
        email?: string | null;
        message?: string | null;
        status?: string;
        admin_notes?: string;
        created_at?: string;
      }>;
      site_visits: Table<SiteVisit, {
        plot_id: number;
        plot_area: number;
        project_name: string;
        full_name: string;
        mobile_number: string;
        visit_date: string;
        visit_time: string;
        visitor_count: number;
        id?: string;
        requirements?: string | null;
        status?: string;
        admin_notes?: string;
        created_at?: string;
      }>;
      media_assets: Table<MediaAsset, {
        name: string;
        asset_type: string;
        file_url: string;
        storage_provider: string;
        metadata: Json;
        id?: string;
        folder?: string | null;
        file_size?: number | null;
        mime_type?: string | null;
        alt_text?: string | null;
        created_at?: string;
      }>;
      plots: Table<{
        id: string;
        project_id: string;
        plot_number: number;
        area: number;
        area_unit: string;
        width: number | null;
        length: number | null;
        dimension_unit: string | null;
        price: number | null;
        status: string;
        description: string | null;
        boundary_coordinates: Json;
        building_footprint_limit: number | null;
        facing_direction: string | null;
        is_published: boolean;
        created_at: string;
        updated_at: string;
      }>;
      house_categories: Table<{
        id: string;
        name: string;
        slug: string;
        description: string | null;
        display_order: number;
        is_active: boolean;
        created_at: string;
      }>;
      house_floor_plans: Table<{
        id: string;
        house_design_id: string;
        floor_name: string;
        floor_number: number;
        image_url: string | null;
        document_url: string | null;
        description: string | null;
        created_at: string;
      }>;
      plot_media: Table<{
        id: string;
        plot_id: string;
        media_type: string;
        media_url: string;
        title: string | null;
        display_order: number;
        created_at: string;
      }>;
      plot_house_compatibility: Table<{
        id: string;
        plot_id: string;
        house_design_id: string;
        is_compatible: boolean;
        notes: string | null;
        verified_at: string;
      }>;
      whatsapp_contacts: Table<{
        id: string;
        label: string;
        phone_number: string;
        enquiry_type: string;
        is_active: boolean;
        display_order: number;
        created_at: string;
      }>;
      enquiry_items: Table<{
        id: string;
        enquiry_id: string;
        item_type: string;
        item_id: string;
        notes: string | null;
        created_at: string;
      }>;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consume_admin_login_attempt: {
        Args: {
          p_key_hash: string;
          p_max_attempts: number;
          p_window_seconds: number;
          p_block_seconds: number;
        };
        Returns: {
          allowed: boolean;
          retry_after_seconds: number;
        }[];
      };
      clear_admin_login_attempt: {
        Args: {
          p_key_hash: string;
        };
        Returns: undefined;
      };
      is_active_admin: {
        Args: {};
        Returns: boolean;
      };
    };

    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
