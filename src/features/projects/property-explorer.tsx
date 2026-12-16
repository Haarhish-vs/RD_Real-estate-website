"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import {
  ArrowUp,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Map,
  MessageCircle,
  Move3D,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import type { CameraPreset, MomithaSceneProps } from "@/components/3d/scenes/momitha-scene";
import { momithaPlots } from "@/features/projects/momitha-data";
import type { PlotLeadKind } from "@/features/projects/plot-lead-modal";

// The enquiry form and its validation libraries are only needed once a plot is chosen.
const loadPlotLeadModal = () => import("@/features/projects/plot-lead-modal");
const PlotLeadModal = dynamic(() => loadPlotLeadModal().then((module) => module.PlotLeadModal), {
  ssr: false,
});

export function PropertyExplorer() {
  const [MomithaScene, setMomithaScene] = useState<ComponentType<MomithaSceneProps> | null>(null);
  const [selectedPlotId, setSelectedPlotId] = useState<number | null>(null);
  const [introPlaying, setIntroPlaying] = useState(false);
  const [introRunId, setIntroRunId] = useState(1);
  const [viewPreset, setViewPreset] = useState<CameraPreset>("hero");
  const [resetKey, setResetKey] = useState(0);
  const [zoomStep, setZoomStep] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneLoadError, setSceneLoadError] = useState<string | null>(null);
  const [leadKind, setLeadKind] = useState<PlotLeadKind | null>(null);

  useEffect(() => {
    let active = true;

    import("@/components/3d/scenes/momitha-scene")
      .then((module) => {
        if (active) setMomithaScene(() => module.MomithaScene);
      })
      .catch((error: unknown) => {
        if (active) {
          setSceneLoadError(error instanceof Error ? error.message : "The 3D scene failed to load.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedPlot = useMemo(
    () => momithaPlots.find((plot) => plot.id === selectedPlotId),
    [selectedPlotId],
  );
  const isCinematic = introPlaying;

  useEffect(() => {
    if (selectedPlotId !== null) void loadPlotLeadModal().catch(() => undefined);
  }, [selectedPlotId]);

  const completeIntro = useCallback(() => {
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
          {MomithaScene ? (
            <MomithaScene
              sceneReady={sceneReady}
              introPlaying={introPlaying}
              introRunId={introRunId}
              selectedPlotId={selectedPlotId}
              viewPreset={viewPreset}
              resetKey={resetKey}
              zoomStep={zoomStep}
              interactionEnabled={sceneReady && !introPlaying}
              onSelectPlot={setSelectedPlotId}
              onIntroComplete={completeIntro}
              onReady={() => {
                setSceneReady(true);
                setIntroPlaying(true);
              }}
            />
          ) : sceneLoadError ? (
            <SceneFallback reason={sceneLoadError} />
          ) : (
            <div className="scene-loading" role="status">
              <span className="scene-loading-mark" aria-hidden="true">RD</span>
              <span>Preparing the interactive masterplan</span>
            </div>
          )}

          {sceneReady && !introPlaying && (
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

          {sceneReady && !introPlaying && (
            <div className="scene-caption">
              <span className="scene-caption-dot" />
              <span>Drag to orbit · Scroll or pinch to zoom · Select a plot</span>
            </div>
          )}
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
            <div className="plot-lead-actions">
              <button
                className="plot-lead-button is-primary"
                type="button"
                onClick={() => setLeadKind("enquiry")}
              >
                <MessageCircle size={17} aria-hidden="true" />
                Enquire About This Plot
              </button>
              <button
                className="plot-lead-button"
                type="button"
                onClick={() => setLeadKind("visit")}
              >
                <CalendarDays size={17} aria-hidden="true" />
                Schedule a Site Visit
              </button>
            </div>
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
              disabled={introPlaying}
            >
              {plot.id}
            </button>
          ))}
        </div>
        <p className="conceptual-note">
          Conceptual, brochure-traced visualization only. Not survey-approved or suitable for engineering use.
        </p>
      </aside>
      {leadKind && selectedPlot && (
        <PlotLeadModal
          key={`${leadKind}-${selectedPlot.id}`}
          kind={leadKind}
          plot={selectedPlot}
          onClose={() => setLeadKind(null)}
        />
      )}
    </div>
  );
}

function SceneFallback({ reason }: { reason: string }) {
  return (
    <div className="scene-fallback">
      <div>
        <span className="eyebrow">3D view unavailable</span>
        <h3>Explore the brochure plan</h3>
        <p>{reason}</p>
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
