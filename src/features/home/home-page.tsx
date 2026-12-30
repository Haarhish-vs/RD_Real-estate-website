import { Suspense } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ProjectLocation } from "@/features/projects/project-location";
import { PropertyExplorer } from "@/features/projects/property-explorer";
import { SiteHeader } from "@/components/navigation/site-header";
import { MagilzhShowcase } from "@/features/magilzh/magilzh-showcase";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { responsiveImage } from "@/lib/utils/image";
import type { Database, Json } from "@/types/database";

type HomepageSection = Pick<
  Database["public"]["Tables"]["homepage_sections"]["Row"],
  "section_key" | "title" | "subtitle" | "content" | "image_url" | "video_url"
>;
type Project = Pick<
  Database["public"]["Tables"]["projects"]["Row"],
  "id" | "name" | "project_type" | "location" | "description" | "cover_image_url" | "updated_at"
>;
type Service = Pick<
  Database["public"]["Tables"]["services"]["Row"],
  "id" | "title" | "description" | "icon"
>;
type GalleryItem = Pick<
  Database["public"]["Tables"]["project_gallery"]["Row"],
  "id" | "title" | "media_type" | "media_url" | "thumbnail_url"
>;
type SiteSetting = Pick<
  Database["public"]["Tables"]["site_settings"]["Row"],
  "setting_key" | "setting_value"
>;

type HomepageContentData = {
  sections: HomepageSection[];
  projects: Project[];
  services: Service[];
  gallery: GalleryItem[];
  settings: SiteSetting[];
};

const emptyHomepageContent: HomepageContentData = {
  sections: [],
  projects: [],
  services: [],
  gallery: [],
  settings: [],
};

function jsonString(value: Json, key: string): string | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const field = value[key];
  return typeof field === "string" ? field : null;
}

function safeMediaUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

async function loadHomepageContent() {
  try {
    const client = createSupabaseServerClient();
    const requestSignal = AbortSignal.timeout(2500);
    const [sections, projects, services, gallery, settings] = await Promise.all([
      client
        .from("homepage_sections")
        .select("section_key,title,subtitle,content,image_url,video_url")
        .eq("is_visible", true)
        .order("display_order")
        .limit(20)
        .abortSignal(requestSignal),
      client
        .from("projects")
        .select("id,name,project_type,location,description,cover_image_url,updated_at")
        .eq("is_featured", true)
        .order("updated_at", { ascending: false })
        .limit(6)
        .abortSignal(requestSignal),
      client
        .from("services")
        .select("id,title,description,icon")
        .eq("is_published", true)
        .order("display_order")
        .limit(12)
        .abortSignal(requestSignal),
      client
        .from("project_gallery")
        .select("id,title,media_type,media_url,thumbnail_url")
        .eq("is_published", true)
        .order("display_order")
        .limit(8)
        .abortSignal(requestSignal),
      client
        .from("site_settings")
        .select("setting_key,setting_value")
        .in("setting_key", [
          "site.name",
          "site.logo_url",
          "contact.phone",
          "contact.email",
          "contact.address",
          "social.facebook",
          "social.instagram",
          "social.youtube",
        ])
        .abortSignal(requestSignal),
    ]);

    if (sections.error) console.error("Public homepage sections could not be loaded", { code: sections.error.code });
    if (projects.error) console.error("Public featured projects could not be loaded", { code: projects.error.code });
    if (services.error) console.error("Public services could not be loaded", { code: services.error.code });
    if (gallery.error) console.error("Public gallery items could not be loaded", { code: gallery.error.code });
    if (settings.error) console.error("Public website settings could not be loaded", { code: settings.error.code });

    return {
      sections: sections.data ?? emptyHomepageContent.sections,
      projects: projects.data ?? emptyHomepageContent.projects,
      services: services.data ?? emptyHomepageContent.services,
      gallery: gallery.data ?? emptyHomepageContent.gallery,
      settings: settings.data ?? emptyHomepageContent.settings,
    };
  } catch (error) {
    console.error(
      "Public homepage content could not be retrieved",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return emptyHomepageContent;
  }
}

function settingText(settings: SiteSetting[], key: string): string | null {
  const value = settings.find((setting) => setting.setting_key === key)?.setting_value;
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const text = value.value;
    return typeof text === "string" ? text.trim() || null : null;
  }
  return null;
}

export function HomePage() {
  return (
    <Suspense fallback={<HomeContent cms={emptyHomepageContent} />}>
      <LoadedHomePage />
    </Suspense>
  );
}

async function LoadedHomePage() {
  const cms = await loadHomepageContent();
  return <HomeContent cms={cms} />;
}

function HomeContent({ cms }: { cms: HomepageContentData }) {
  const brandName = settingText(cms.settings, "site.name") ?? "RD HOMES";
  const logoUrl = safeMediaUrl(settingText(cms.settings, "site.logo_url"));
  const phone = settingText(cms.settings, "contact.phone");
  const email = settingText(cms.settings, "contact.email");
  const address = settingText(cms.settings, "contact.address");
  const socialLinks = [
    ["Facebook", settingText(cms.settings, "social.facebook")],
    ["Instagram", settingText(cms.settings, "social.instagram")],
    ["YouTube", settingText(cms.settings, "social.youtube")],
  ].filter((entry): entry is [string, string] => typeof entry[1] === "string" && safeMediaUrl(entry[1]) !== null);
  const hero = cms.sections.find((section) => section.section_key === "hero" || section.section_key === "banner");
  const heroTitle = hero?.title || "Find your place to call home.";
  const heroEyebrow = hero ? jsonString(hero.content, "eyebrow") : null;
  const heroButtonText = hero ? jsonString(hero.content, "button_label") : null;
  const heroButtonHref = hero ? jsonString(hero.content, "button_href") : null;
  const heroImage = safeMediaUrl(hero?.image_url ?? null);
  const heroVideo = safeMediaUrl(hero?.video_url ?? null);

  return (
    <>
      <SiteHeader brandName={brandName} logoUrl={logoUrl} />
      <main>
        <section
          className="hero-section"
          id="home"
          aria-label="Momitha Avenue 3D property explorer"
          style={heroImage ? { backgroundImage: `linear-gradient(90deg, rgba(10, 14, 14, .88), rgba(10, 14, 14, .32)), url("${heroImage}")` } : undefined}
        >
          {heroVideo ? <video aria-hidden="true" className="home-cms-video" autoPlay loop muted playsInline src={heroVideo} /> : null}
          <div className="hero-heading">
            <span className="eyebrow">{heroEyebrow ?? hero?.subtitle ?? "MOMITHA AVENUE · 25 RESIDENTIAL PLOTS"}</span>
            <h1>{heroTitle}</h1>
            <div className="hero-actions">
              <Link className="button button-gold hero-primary-link" href={heroButtonHref?.startsWith("/") || heroButtonHref?.startsWith("#") ? heroButtonHref : "#explore"}>
                {heroButtonText ?? "Explore the masterplan"} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <PropertyExplorer />
        </section>
        <ProjectLocation />
        <Suspense fallback={null}>
          <MagilzhShowcase />
        </Suspense>
        {cms.projects.length ? (
          <section aria-labelledby="featured-projects-title" className="cms-home-section">
            <div className="cms-home-section-inner">
              <p className="eyebrow">RD HOMES · SELECTED DEVELOPMENTS</p>
              <h2 id="featured-projects-title">Featured projects</h2>
              <div className="cms-project-grid">
                {cms.projects.map((project) => {
                  const image = safeMediaUrl(project.cover_image_url);
                  return (
                    <article className="cms-project-card" key={project.id}>
                      {image ? <img alt="" decoding="async" height={500} loading="lazy" width={800} {...responsiveImage(image, "(max-width: 760px) 100vw, 420px")} /> : null}
                      <div>
                        <p>{project.project_type}</p>
                        <h3>{project.name}</h3>
                        {project.location ? <span>{project.location}</span> : null}
                        {project.description ? <p className="cms-card-description">{project.description}</p> : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}
        {cms.services.length ? (
          <section aria-labelledby="services-title" className="cms-home-section cms-home-section-alt">
            <div className="cms-home-section-inner">
              <p className="eyebrow">OUR EXPERTISE</p>
              <h2 id="services-title">Services</h2>
              <div className="cms-service-grid">
                {cms.services.map((service) => (
                  <article className="cms-service-card" key={service.id}>
                    <span>{service.icon || "RD"}</span>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        {cms.gallery.length ? (
          <section aria-labelledby="gallery-title" className="cms-home-section">
            <div className="cms-home-section-inner">
              <p className="eyebrow">A CLOSER LOOK</p>
              <h2 id="gallery-title">From our projects</h2>
              <div className="cms-gallery-grid">
                {cms.gallery.map((item) => {
                  const url = safeMediaUrl(item.media_url);
                  if (!url) return null;
                  return (
                    <article className="cms-gallery-card" key={item.id}>
                      {item.media_type === "video" ? (
                        <video controls preload="none" poster={safeMediaUrl(item.thumbnail_url ?? null) ?? undefined} src={url} />
                      ) : (
                        <img alt={item.title ?? "RD Homes project"} decoding="async" height={600} loading="lazy" width={800} {...responsiveImage(url, "(max-width: 760px) 100vw, 420px")} />
                      )}
                      {item.title ? <p>{item.title}</p> : null}
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <footer className="site-footer">
        <a className="footer-brand" href="#home">{brandName}</a>
        <span>{address ?? `${cms.projects[0]?.name ?? "Momitha Avenue"} · RD HOMES`}</span>
        <div className="cms-footer-links">
          {phone ? <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a> : null}
          {email ? <a href={`mailto:${email}`}>{email}</a> : null}
          {socialLinks.map(([label, url]) => (
            <a href={url} key={label} rel="noreferrer" target="_blank">{label}</a>
          ))}
          <a href="#explore">Explore plots <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </footer>
    </>
  );
}
