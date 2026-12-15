# RD Construction & Promoters

The project is organized for a Next.js App Router application using TypeScript and Tailwind CSS, with separate locations for public pages, admin pages, reusable UI, 3D scenes, and backend integrations.

## Project layout

```text
public/                 Static images, videos, 3D models, textures, fonts, and icons
src/
  app/                  App Router layouts, route pages, and global route states
    (public)/           Public-facing routes (route group; does not add a URL segment)
    admin/              Supabase Auth login and protected management routes
    api/                Server-side API route handlers
  components/
    ui/                 Reusable, framework-agnostic interface primitives
    layout/             Page and application layout components
    navigation/         Navigation components
    sections/           Reusable page sections
    forms/              Shared form components
    shared/             Components shared across features
    3d/                 Three.js and React Three Fiber components and scenes
  features/             Feature-specific components and domain logic
  hooks/                Reusable React hooks
  lib/                  Integration clients and small shared utilities
    supabase/           Supabase client setup
    admin/              Admin authorization, login rate-limit, and resource validation
    cloudinary/         Server-only Cloudinary setup and upload signing
    whatsapp/           WhatsApp link and integration helpers
    utils/              General-purpose utilities
  services/             Business-operation boundaries and data access
  types/                Shared TypeScript types
  constants/            Shared application constants
  config/               Application configuration
supabase/
  migrations/           Versioned database schema changes
  seed/                 Deliberate seed scripts and data
  functions/            Supabase Edge Functions
```

## Conventions

- Route files stay in `src/app`; feature-specific implementation belongs in `src/features`.
- Keep ordinary interface components in `src/components` and all Three.js/R3F code in `src/components/3d`.
- Public routes use the `(public)` route group. Admin routes live under `src/app/admin`; folder separation alone does not provide authorization.
- `/construction/experience` hosts the standalone Mohitha Avenue interactive Three.js house experience; its procedural geometry and rendering lifecycle live under `src/components/3d/houses`.
- Protected admin pages use the `(protected)` route group and verify the Supabase Auth user and active `admin_users` profile on each request. Middleware refreshes HttpOnly Auth cookies; admin API routes independently authorize every operation.
- Put static assets in the corresponding `public` subdirectory and reference them by their public URL.
- Keep server-only secrets out of client code. Use `.env.local.example` as the key-name reference and provide real values only in an untracked local environment file or deployment environment.

## Backend setup

- Server configuration uses `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Supabase service-role and Cloudinary API secrets are read only by server modules.
- Apply the migrations in `supabase/migrations` in timestamp order before using admin login or dashboard management. The dashboard migration links `admin_users` to Supabase Auth, limits active admin profiles to one, adds the `services` relation and required progress/notes fields, and installs admin/public RLS policies on the existing content tables.
- Seed the single admin through Supabase Auth using `npm run bootstrap:admin` after setting `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_FULL_NAME`, and `BOOTSTRAP_ADMIN_PASSWORD` in the untracked `.env.local`. The script updates a matching profile or reuses the sole unlinked legacy profile; it refuses to overwrite linked profiles or choose among multiple profiles. It stores a legacy Argon2id hash for schema compatibility and removes the temporary bootstrap values after success. Never put these credentials in frontend code or commit them.
- Admin login uses the database-backed attempt limiter from the auth migration. If that RPC is missing, login falls back to Supabase Auth's built-in limits and logs the missing migration; apply all migrations to restore the stricter per-email and per-IP limits.
- Admin database operations use the server-only service-role client after the request has been verified against Supabase Auth and the active admin profile. RLS independently blocks unauthenticated writes and limits public reads to published website content.
- The signed Cloudinary upload endpoint requires an authenticated admin and signs constrained image or video uploads in the `rd-construction` folder. Gallery records are stored in the existing `project_gallery` table; deletion removes the managed Cloudinary asset before deleting its record.
- Homepage sections, featured projects, services, project gallery, website settings, page SEO, published house designs and construction progress are rendered from Supabase. Settings are stored as JSON values in the existing `site_settings` table; use `site.*`, `contact.*`, `social.*`, `homepage.*`, or `seo.*` keys.
- `/api/health/supabase` checks the database using the service-role client. It returns a generic unavailable status when configuration or connectivity fails.
- Apply `supabase/migrations/20261215160000_property_enquiries_site_visits.sql` in the Supabase SQL Editor (or through an authorized migration workflow) before using plot enquiries or site-visit booking. The health endpoint checks connectivity, not whether these lead tables exist.
- Migrations are local SQL files and are not applied automatically to the hosted Supabase project. Apply them in the Supabase SQL Editor or through an authorized migration workflow before running the bootstrap script.