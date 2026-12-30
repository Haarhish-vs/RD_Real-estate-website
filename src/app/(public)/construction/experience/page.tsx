import { Suspense } from "react";
import type { Metadata } from "next";
import { HouseExperience } from "@/features/construction/house-experience";
import { getPublicPageMetadata } from "@/lib/site/metadata";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { responsiveImage } from "@/lib/utils/image";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return getPublicPageMetadata("experience", {
    title: "RD HOMES | Interactive 3D House Experience",
    description:
      "Explore the Mohitha Avenue home through a cinematic construction sequence and interactive 3D walkthrough.",
  });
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

export default function ConstructionExperiencePage() {
  return (
    <>
      <HouseExperience />
      <Suspense fallback={null}>
        <ConstructionContent />
      </Suspense>
    </>
  );
}

async function ConstructionContent() {
  let designs: Array<{
    id: string;
    name: string;
    description: string | null;
    model_3d_url: string | null;
    thumbnail_url: string | null;
    floors: number;
    built_up_area: number | null;
    area_unit: string;
  }> = [];
  let stages: Array<{
    id: string;
    title: string;
    description: string | null;
    progress_percent: number;
    stage_order: number;
    image_url: string | null;
  }> = [];

  try {
    const client = createSupabaseServerClient();
    const requestSignal = AbortSignal.timeout(2500);
    const [designResult, stageResult] = await Promise.all([
      client
        .from("house_designs")
        .select("id, name, description, model_3d_url, thumbnail_url, floors, built_up_area, area_unit")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(6)
        .abortSignal(requestSignal),
      client
        .from("construction_stages")
        .select("id, title, description, progress_percent, stage_order, image_url")
        .order("stage_order")
        .limit(20)
        .abortSignal(requestSignal),
    ]);

    if (designResult.error) {
      console.error("Public 3D experience settings could not be loaded", {
        code: designResult.error.code,
      });
    } else {
      designs = designResult.data ?? [];
    }
    if (stageResult.error) {
      console.error("Public construction progress could not be loaded", {
        code: stageResult.error.code,
      });
    } else {
      stages = stageResult.data ?? [];
    }
  } catch (error) {
    console.error(
      "Public construction content could not be retrieved",
      error instanceof Error ? error.message : "Unknown server error",
    );
  }

  return (
    <>
      {designs.length || stages.length ? (
        <>
          <a className="house-content-jump" href="#house-content">Designs &amp; progress ↓</a>
          <section className="cms-construction-content" id="house-content" aria-label="Published house designs and construction progress">
            <a className="house-content-back" href="#top">↑ Back to 3D</a>
            {designs.length ? (
              <div className="cms-construction-block">
                <p className="eyebrow">RD HOMES · 3D LIBRARY</p>
                <h2>Published house designs</h2>
                <div className="cms-house-grid">
                  {designs.map((design) => {
                    const thumbnail = safeMediaUrl(design.thumbnail_url);
                    const modelUrl = safeMediaUrl(design.model_3d_url);
                    return (
                      <article className="cms-house-card" key={design.id}>
                        {thumbnail ? <img alt="" decoding="async" height={400} loading="lazy" width={640} {...responsiveImage(thumbnail, "(max-width: 760px) 100vw, 420px")} /> : null}
                        <div>
                          <h3>{design.name}</h3>
                          {design.description ? <p>{design.description}</p> : null}
                          <span>{design.floors} floor{design.floors === 1 ? "" : "s"}{design.built_up_area ? ` · ${design.built_up_area} ${design.area_unit}` : ""}</span>
                          {modelUrl ? <a href={modelUrl} rel="noreferrer" target="_blank">Open 3D model</a> : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : null}
            {stages.length ? (
              <div className="cms-construction-block">
                <p className="eyebrow">BUILDING WITH CARE</p>
                <h2>Construction progress</h2>
                <ol className="cms-stage-list">
                  {stages.map((stage) => (
                    <li key={stage.id}>
                      <div className="cms-stage-heading">
                        <div>
                          <h3>{stage.title}</h3>
                          {stage.description ? <p>{stage.description}</p> : null}
                        </div>
                        <strong>{stage.progress_percent}%</strong>
                      </div>
                      <div aria-label={`${stage.title} ${stage.progress_percent}% complete`} className="cms-stage-track">
                        <span style={{ width: `${stage.progress_percent}%` }} />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </>
  );
}
