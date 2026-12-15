"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Compass,
  LoaderCircle,
  Map,
  Move3D,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CameraPreset } from "@/components/3d/scenes/momitha-scene";
import { momithaPlots } from "@/features/projects/momitha-data";

const MomithaScene = dynamic(
  () => import("@/components/3d/scenes/momitha-scene").then((module) => module.MomithaScene),
  { ssr: false },
);

const phases = [
  { at: 20, label: "High-altitude sky" },
  { at: 50, label: "Descending through clouds" },
  { at: 80, label: "Momitha Avenue reveal" },
  { at: 100, label: "Aerial hero view" },
];

export function PropertyExplorer() {
  const [selectedPlotId, setSelectedPlotId] = useState<number | null>(null);
  const [introPlaying, setIntroPlaying] = useState(false);
  const [introRunId, setIntroRunId] = useState(0);
  const [skipIntroRequested, setSkipIntroRequested] = useState(false);
  const [introProgress, setIntroProgress] = useState(0);
  const [viewPreset, setViewPreset] = useState<CameraPreset>("hero");
  const [resetKey, setResetKey] = useState(0);
  const [zoomStep, setZoomStep] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(true);

  const selectedPlot = useMemo(
    () => momithaPlots.find((plot) => plot.id === selectedPlotId),
    [selectedPlotId],
  );
  const isCinematic = webglAvailable && (!sceneReady || introPlaying);
  const currentPhase = phases.find((phase) => introProgress <= phase.at)?.label ?? phases[3].label;

  useEffect(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    setWebglAvailable(Boolean(context));
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);

  useEffect(() => {
    if (!sceneReady) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroPlaying(false);
      setIntroRunId(0);
      return;
    }

    setIntroRunId(1);
    setIntroPlaying(true);
  }, [sceneReady]);

  useEffect(() => {
    if (!introPlaying) {
      setIntroProgress(0);
      return;
    }

    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      setIntroProgress(Math.min(((performance.now() - startedAt) / 10_000) * 100, 100));
    }, 100);

    return () => window.clearInterval(timer);
  }, [introPlaying, introRunId]);

  const completeIntro = useCallback(() => {
    setIntroProgress(100);
    setSkipIntroRequested(false);
    setIntroPlaying(false);
  }, []);

  const navigatePlot = useCallback(
    (direction: -1 | 1) => {
      const currentIndex = momithaPlots.findIndex((plot) => plot.id === selectedPlotId);
      const nextIndex =
        (currentIndex + direction + momithaPlots.length) % momithaPlots.length;
      setSelectedPlotId(momithaPlots[nextIndex].id);
    },
    [selectedPlotId],
  );

  const handleReplay = () => {
    setSelectedPlotId(null);
    setViewPreset("hero");
    setIntroProgress(0);
    setSkipIntroRequested(false);
    setIntroRunId((runId) => runId + 1);
    setIntroPlaying(true);
  };

  const handleReset = () => {
    setViewPreset("hero");
    setZoomStep(0);
    setResetKey((key) => key + 1);
  };

  const clearSelection = () => {
    setSelectedPlotId(null);
    setViewPreset("hero");
    setResetKey((key) => key + 1);
  };

  return (
    <div className={isCinematic ? "explorer-layout is-cinematic" : "explorer-layout"} id="explore">
      <div className="explorer-stage">
        <div className="scene-viewport" aria-label="Interactive Momitha Avenue 3D plot layout">
          {webglAvailable ? (
            <MomithaScene
              introPlaying={introPlaying}
              introRunId={introRunId}
              skipIntroRequested={skipIntroRequested}
              selectedPlotId={selectedPlotId}
              viewPreset={viewPreset}
              resetKey={resetKey}
              zoomStep={zoomStep}
              interactionEnabled={sceneReady && !introPlaying}
              onSelectPlot={setSelectedPlotId}
              onIntroComplete={completeIntro}
              onReady={() => setSceneReady(true)}
            />
          ) : (
            <SceneFallback />
          )}

          {!sceneReady && webglAvailable && (
            <div className="scene-loading" role="status" aria-live="polite">
              <LoaderCircle className="loading-spinner" size={24} aria-hidden="true" />
              <span>Loading the landscape</span>
              <span className="loading-track">
                <span className="loading-progress" />
              </span>
            </div>
          )}

          <div
            className={introPlaying ? "scene-vignette is-active" : "scene-vignette"}
            aria-hidden="true"
          />

          {introPlaying && (
            <div className="intro-hud">
              <div>
                <span className="eyebrow">A cinematic arrival</span>
                <p aria-live="polite">{currentPhase}</p>
                <span className="intro-progress-track">
                  <span style={{ width: `${introProgress}%` }} />
                </span>
              </div>
              <button
                className="button button-glass button-small"
                onClick={() => setSkipIntroRequested(true)}
                disabled={skipIntroRequested}
              >
                Skip intro <ArrowUp size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          {sceneReady && !introPlaying && webglAvailable && (
            <div className="scene-controls" aria-label="3D camera controls">
              <div className="camera-presets">
                <button
                  className={viewPreset === "hero" ? "camera-button is-active" : "camera-button"}
                  onClick={() => setViewPreset("hero")}
                  aria-pressed={viewPreset === "hero"}
                  disabled={introPlaying}
                >
                  <Compass size={15} aria-hidden="true" />
                  <span>Aerial</span>
                </button>
                <button
                  className={viewPreset === "entrance" ? "camera-button is-active" : "camera-button"}
                  onClick={() => setViewPreset("entrance")}
                  aria-pressed={viewPreset === "entrance"}
                  disabled={introPlaying}
                >
                  <Move3D size={15} aria-hidden="true" />
                  <span>Entrance</span>
                </button>
                <button
                  className={viewPreset === "north" ? "camera-button is-active" : "camera-button"}
                  onClick={() => setViewPreset("north")}
                  aria-pressed={viewPreset === "north"}
                  disabled={introPlaying}
                >
                  <Map size={15} aria-hidden="true" />
                  <span>North</span>
                </button>
                <button
                  className={viewPreset === "topdown" ? "camera-button is-active" : "camera-button"}
                  onClick={() => setViewPreset("topdown")}
                  aria-pressed={viewPreset === "topdown"}
                  disabled={introPlaying}
                >
                  <ArrowUp size={15} aria-hidden="true" />
                  <span>Top view</span>
                </button>
              </div>
              <div className="camera-utilities">
                <button
                  className="camera-icon-button"
                  aria-label="Zoom in"
                  onClick={() => setZoomStep((step) => step + 1)}
                  disabled={introPlaying}
                >
                  <ZoomIn size={17} aria-hidden="true" />
                </button>
                <button
                  className="camera-icon-button"
                  aria-label="Zoom out"
                  onClick={() => setZoomStep((step) => step - 1)}
                  disabled={introPlaying}
                >
                  <ZoomOut size={17} aria-hidden="true" />
                </button>
                <button
                  className="camera-icon-button"
                  aria-label="Reset camera"
                  onClick={handleReset}
                  disabled={introPlaying}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                </button>
                <button
                  className="camera-replay"
                  aria-label="Replay intro"
                  onClick={handleReplay}
                  disabled={introPlaying}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Replay intro</span>
                </button>
              </div>
            </div>
          )}

          <div className="scene-caption">
            <span className="scene-caption-dot" />
            <span>Drag to orbit · Scroll or pinch to zoom · Select a plot</span>
          </div>
        </div>
      </div>

      <aside
        className={selectedPlot ? "plot-inspector is-open" : "plot-inspector"}
        aria-live="polite"
      >
        {selectedPlot && <div className="mobile-drawer-handle" aria-hidden="true" />}
        <div className="inspector-heading">
          <div>
            <span className="eyebrow">Interactive masterplan</span>
            <h2>{selectedPlot ? `Plot No. ${selectedPlot.id}` : "Explore 25 plots"}</h2>
          </div>
          {selectedPlot && (
            <button
              className="mobile-drawer-close"
              type="button"
              aria-label="Close plot details"
              onClick={clearSelection}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
          <span className="inspector-count">{selectedPlot ? "Selected" : "01 — 25"}</span>
        </div>

        {selectedPlot ? (
          <div className="plot-detail">
            <span className="detail-label">Brochure area</span>
            <strong>{selectedPlot.brochureArea.toLocaleString("en-IN")}</strong>
            <p>Unit not specified in the supplied brochure.</p>
            <div className="detail-divider" />
            <p className="detail-note">
              Availability, dimensions and pricing are not shown because verified details were not provided.
            </p>
            <div className="plot-navigation" aria-label="Navigate between plots">
              <button
                className="plot-navigation-button"
                type="button"
                onClick={() => navigatePlot(-1)}
                aria-label="Previous plot"
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </button>
              <span>{selectedPlot.id} / 25</span>
              <button
                className="plot-navigation-button"
                type="button"
                onClick={() => navigatePlot(1)}
                aria-label="Next plot"
              >
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
            <button
              className="text-button"
              onClick={clearSelection}
            >
              Clear selection
            </button>
          </div>
        ) : (
          <p className="inspector-copy">
            Select a plot in the model or choose a number below to view the area listed in the brochure.
          </p>
        )}

        <div className="plot-selector-heading">
          <span>Select a plot</span>
          <span>{selectedPlotId ? `No. ${selectedPlotId}` : "25 in layout"}</span>
        </div>
        <div className="plot-selector" aria-label="Select a plot">
          {momithaPlots.map((plot) => (
            <button
              key={plot.id}
              className={selectedPlotId === plot.id ? "plot-selector-button is-selected" : "plot-selector-button"}
              onClick={() => setSelectedPlotId(plot.id)}
              aria-label={`Select plot ${plot.id}`}
              aria-pressed={selectedPlotId === plot.id}
              disabled={!sceneReady || introPlaying || !webglAvailable}
            >
              {plot.id}
            </button>
          ))}
        </div>
        <p className="conceptual-note">
          Conceptual, brochure-traced visualization only. Not survey-approved or suitable for engineering use.
        </p>
      </aside>
    </div>
  );
}

function SceneFallback() {
  return (
    <div className="scene-fallback">
      <div>
        <span className="eyebrow">3D view unavailable</span>
        <h3>Explore the brochure plan</h3>
        <p>Choose a plot number in the selector to view its brochure area.</p>
      </div>
      <Image
        className="scene-fallback-plan"
        src="/brochure/brochure.jpeg"
        alt="Momitha Avenue brochure plan for the 25-plot development"
        width={1124}
        height={690}
        priority
      />
    </div>
  );
}
