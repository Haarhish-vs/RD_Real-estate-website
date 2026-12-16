"use client";

import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Canvas, invalidate, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { scenePalette } from "@/constants/brand";
import { MomithaEnvironment } from "@/components/3d/land/momitha-environment";
import { PlotParcels } from "@/components/3d/plots/plot-parcels";
import { momithaPlots } from "@/features/projects/momitha-data";

export type CameraPreset = "hero" | "entrance" | "north" | "topdown";

export interface MomithaSceneProps {
  sceneReady: boolean;
  introPlaying: boolean;
  introRunId: number;
  selectedPlotId: number | null;
  viewPreset: CameraPreset;
  resetKey: number;
  zoomStep: number;
  interactionEnabled: boolean;
  onSelectPlot: (plotId: number) => void;
  onIntroComplete: () => void;
  onReady: () => void;
}

const cameraViews: Record<CameraPreset, { position: THREE.Vector3; target: THREE.Vector3 }> = {
  hero: {
    position: new THREE.Vector3(38, 64, 66),
    target: new THREE.Vector3(-0.5, 0, -3.5),
  },
  entrance: {
    position: new THREE.Vector3(-17, 14.5, 58),
    target: new THREE.Vector3(-16.5, 1, 26),
  },
  north: {
    position: new THREE.Vector3(-34, 38, -68),
    target: new THREE.Vector3(0, 0, -24),
  },
  topdown: {
    position: new THREE.Vector3(-0.5, 108, 2.5),
    target: new THREE.Vector3(-0.5, 0, -3.5),
  },
};

const introDuration = 5.5;
const introPositionCurve = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(112, 246, 168),
    new THREE.Vector3(96, 212, 146),
    new THREE.Vector3(74, 156, 118),
    new THREE.Vector3(52, 104, 88),
    new THREE.Vector3(41.5, 72, 71),
    cameraViews.hero.position.clone(),
  ],
  false,
  "centripetal",
  0.45,
);
const introTargetCurve = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(24, 226, 32),
    new THREE.Vector3(16, 128, 18),
    new THREE.Vector3(5, 14, 4),
    new THREE.Vector3(0.5, 2, -2),
    cameraViews.hero.target.clone(),
  ],
  false,
  "centripetal",
  0.45,
);
const introFlightPath = introPositionCurve.getSpacedPoints(36);
const introStartPosition = introPositionCurve.getPoint(0).toArray();
const introStartTarget = introTargetCurve.getPoint(0).toArray();

// Starts and settles gently, with most of the travel in the middle of the flight.
function cinematicEase(progress: number) {
  return 0.5 - Math.cos(Math.PI * progress) / 2;
}

/** Swings the camera around its target instead of cutting straight through the scene. */
function orbitTween(
  camera: THREE.Camera,
  controls: OrbitControlsImpl,
  view: { position: THREE.Vector3; target: THREE.Vector3 },
  duration: number,
) {
  const startTarget = controls.target.clone();
  const start = new THREE.Spherical().setFromVector3(camera.position.clone().sub(startTarget));
  const end = new THREE.Spherical().setFromVector3(view.position.clone().sub(view.target));
  const turn = Math.atan2(Math.sin(end.theta - start.theta), Math.cos(end.theta - start.theta));
  const current = new THREE.Spherical();
  const progress = { value: 0 };
  const apply = () => {
    const t = progress.value;
    current.set(
      THREE.MathUtils.lerp(start.radius, end.radius, t),
      THREE.MathUtils.lerp(start.phi, end.phi, t),
      start.theta + turn * t,
    );
    controls.target.lerpVectors(startTarget, view.target, t);
    camera.position.setFromSpherical(current).add(controls.target);
    camera.lookAt(controls.target);
    invalidate();
  };

  return gsap.to(progress, {
    value: 1,
    duration,
    ease: "power3.inOut",
    onUpdate: apply,
    onComplete: () => {
      apply();
      controls.update();
    },
  });
}

export function MomithaScene(props: MomithaSceneProps) {
  const [pageVisible, setPageVisible] = useState(true);
  const [canvasVisible, setCanvasVisible] = useState(true);
  const [compiled, setCompiled] = useState(false);
  const { onReady } = props;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  const handleCompiled = useCallback(() => {
    setCompiled(true);
    readyRef.current();
  }, []);
  const intersectionObserverRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(
    () => () => intersectionObserverRef.current?.disconnect(),
    [],
  );

  return (
    <Canvas
      shadows="soft"
      dpr={[0.75, 1.3]}
      // Nothing is drawn until shaders are ready; afterwards an idle view is only redrawn on change.
      frameloop={
        !compiled || !pageVisible || !canvasVisible ? "never" : props.introPlaying ? "always" : "demand"
      }
      camera={{ position: introStartPosition, fov: 44, near: 0.1, far: 520 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      fallback={<div className="scene-fallback">This device could not start the 3D view.</div>}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.18;
        if (typeof IntersectionObserver !== "undefined") {
          const observer = new IntersectionObserver(
            (entries) => setCanvasVisible(entries[0]?.isIntersecting ?? true),
            { rootMargin: "120px" },
          );
          observer.observe(gl.domElement);
          intersectionObserverRef.current = observer;
        }
      }}
    >
      <ShaderSettings />
      <SceneContents {...props} />
      {/* Last sibling, so every material and the environment exist before compiling. */}
      <CompileScene onCompiled={handleCompiled} />
      {compiled && pageVisible && canvasVisible && !props.introPlaying ? <CloudDrift /> : null}
    </Canvas>
  );
}

/** Error checking makes the page wait for each shader link; keep it for development only. */
function ShaderSettings() {
  const gl = useThree((state) => state.gl);
  gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  return null;
}

/** Compiles shaders in the background so the opening flight starts without a freeze. */
function CompileScene({ onCompiled }: { onCompiled: () => void }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    let active = true;
    const finish = () => {
      if (!active) return;
      // One hidden-cost frame: draws the shadow map and uploads textures before motion starts.
      gl.shadowMap.needsUpdate = true;
      gl.render(scene, camera);
      onCompiled();
    };
    Promise.resolve(scene.userData.cloudsReady)
      .then(() => gl.compileAsync(scene, camera))
      .then(finish, finish);
    return () => {
      active = false;
    };
  }, [camera, gl, onCompiled, scene]);

  return null;
}

/** The faint high clouds move very slowly, so ten redraws a second keep them fluid. */
function CloudDrift() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => invalidate(), 100);
    return () => window.clearInterval(timer);
  }, []);

  return null;
}

function SceneContents({
  sceneReady,
  introPlaying,
  introRunId,
  selectedPlotId,
  viewPreset,
  resetKey,
  zoomStep,
  interactionEnabled,
  onSelectPlot,
  onIntroComplete,
}: MomithaSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  return (
    <>
      <fogExp2 attach="fog" args={[scenePalette.skyHorizon, 0.00185]} />
      <AtmosphericFog introPlaying={introPlaying} />
      {/* Measures frame rate only while frames are continuous. */}
      {introPlaying ? <PerformanceQuality /> : null}
      <ResponsiveCameraFov />
      <MomithaEnvironment introPlaying={introPlaying} flightPath={introFlightPath} />
      <PlotParcels
        plots={momithaPlots}
        selectedPlotId={selectedPlotId}
        interactionEnabled={interactionEnabled}
        onSelectPlot={onSelectPlot}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!introPlaying}
        enableDamping
        dampingFactor={0.065}
        rotateSpeed={0.68}
        zoomSpeed={0.85}
        panSpeed={0.72}
        minDistance={22}
        maxDistance={175}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI * 0.48}
        target={introStartTarget}
      />
      <CameraDirector
        controlsRef={controlsRef}
        sceneReady={sceneReady}
        introPlaying={introPlaying}
        introRunId={introRunId}
        selectedPlotId={selectedPlotId}
        viewPreset={viewPreset}
        resetKey={resetKey}
        zoomStep={zoomStep}
        onIntroComplete={onIntroComplete}
      />
    </>
  );
}

function AtmosphericFog({ introPlaying }: { introPlaying: boolean }) {
  useFrame(({ camera, scene }) => {
    const fog = scene.fog;
    if (!(fog instanceof THREE.FogExp2)) return;

    const cloudBankFactor = Math.exp(-Math.pow((camera.position.y - 156) / 45, 2));
    fog.density = 0.00185 + (introPlaying ? cloudBankFactor * 0.0022 : 0);
  });

  return null;
}

function ResponsiveCameraFov() {
  const { camera, size } = useThree();

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const fov = size.width < 760 ? 68 : 44;
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width]);

  return null;
}

function CameraDirector({
  controlsRef,
  sceneReady,
  introPlaying,
  introRunId,
  selectedPlotId,
  viewPreset,
  resetKey,
  zoomStep,
  onIntroComplete,
}: {
  controlsRef: RefObject<OrbitControlsImpl | null>;
  sceneReady: boolean;
  introPlaying: boolean;
  introRunId: number;
  selectedPlotId: number | null;
  viewPreset: CameraPreset;
  resetKey: number;
  zoomStep: number;
  onIntroComplete: () => void;
}) {
  const { camera } = useThree();
  const previousZoomStep = useRef(zoomStep);
  const viewTween = useRef<gsap.core.Tween | null>(null);
  const hasPlayedIntro = useRef(false);
  const prefersReducedMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  useLayoutEffect(() => {
    if (!sceneReady) return;
    const controls = controlsRef.current;
    if (!controls) return;

    if (!introPlaying) {
      controls.enabled = true;
      camera.position.copy(cameraViews.hero.position);
      controls.target.copy(cameraViews.hero.target);
      camera.lookAt(controls.target);
      controls.update();
      invalidate();
      return;
    }

    controls.enabled = false;
    if (prefersReducedMotion) {
      camera.position.copy(cameraViews.hero.position);
      controls.target.copy(cameraViews.hero.target);
      camera.lookAt(controls.target);
      controls.enabled = true;
      controls.update();
      onIntroComplete();
      return;
    }

    const progress = { value: 0 };
    const isReplay = hasPlayedIntro.current;
    hasPlayedIntro.current = true;
    const timeline = gsap.timeline({
      onComplete: () => {
        camera.position.copy(cameraViews.hero.position);
        controls.target.copy(cameraViews.hero.target);
        camera.lookAt(controls.target);
        controls.enabled = true;
        controls.update();
        onIntroComplete();
      },
    });

    if (isReplay) {
      timeline.to(
        camera.position,
        { ...introPositionCurve.getPoint(0), duration: 1.4, ease: "power2.inOut" },
        0,
      );
      timeline.to(
        controls.target,
        {
          ...introTargetCurve.getPoint(0),
          duration: 1.4,
          ease: "power2.inOut",
          onUpdate: () => camera.lookAt(controls.target),
        },
        0,
      );
    }

    timeline.to(progress, {
      value: 1,
      duration: introDuration,
      ease: "none",
      onUpdate: () => {
        const easedProgress = cinematicEase(progress.value);
        camera.position.copy(introPositionCurve.getPoint(easedProgress));
        controls.target.copy(introTargetCurve.getPoint(easedProgress));
        camera.lookAt(controls.target);
      },
    }, isReplay ? 1.4 : 0);
    return () => {
      timeline.kill();
    };
  }, [
    camera,
    controlsRef,
    sceneReady,
    introPlaying,
    introRunId,
    onIntroComplete,
    prefersReducedMotion,
  ]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const cancelCameraMotion = () => {
      viewTween.current?.kill();
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(controls.target);
    };
    controls.addEventListener("start", cancelCameraMotion);
    return () => controls.removeEventListener("start", cancelCameraMotion);
  }, [camera, controlsRef]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !sceneReady || introPlaying) return;

    const view = cameraViews[viewPreset];
    if (prefersReducedMotion) {
      camera.position.copy(view.position);
      controls.target.copy(view.target);
      camera.lookAt(controls.target);
      controls.update();
      return;
    }
    const tween = orbitTween(camera, controls, view, 1.35);
    viewTween.current = tween;

    return () => {
      tween.kill();
    };
  }, [
    camera,
    controlsRef,
    sceneReady,
    introPlaying,
    introRunId,
    prefersReducedMotion,
    resetKey,
    viewPreset,
  ]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !sceneReady || introPlaying || zoomStep === previousZoomStep.current) return;

    const zoomingIn = zoomStep > previousZoomStep.current;
    previousZoomStep.current = zoomStep;
    const target = controls.target.clone();
    const offset = camera.position.clone().sub(target);
    offset.multiplyScalar(zoomingIn ? 0.78 : 1.28);
    offset.setLength(THREE.MathUtils.clamp(offset.length(), 22, 175));
    const destination = target.clone().add(offset);
    const timeline = gsap.timeline({ onUpdate: () => invalidate() });
    timeline.to(camera.position, {
      x: destination.x,
      y: destination.y,
      z: destination.z,
      duration: prefersReducedMotion ? 0 : 0.45,
      ease: "power2.out",
      onUpdate: () => camera.lookAt(controls.target),
    });

    return () => {
      timeline.kill();
    };
  }, [
    camera,
    controlsRef,
    sceneReady,
    introPlaying,
    introRunId,
    prefersReducedMotion,
    zoomStep,
  ]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !sceneReady || introPlaying || selectedPlotId === null) return;
    const plot = momithaPlots.find((candidate) => candidate.id === selectedPlotId);
    if (!plot) return;
    viewTween.current?.kill();

    const target = new THREE.Vector3(plot.x, 0.2, plot.z);
    const offset = camera.position.clone().sub(controls.target);
    if (offset.length() > 54) offset.setLength(54);
    const destination = target.clone().add(offset);
    destination.y = Math.max(destination.y, 20);
    const timeline = gsap.timeline({ onUpdate: () => invalidate() });
    timeline.to(
      camera.position,
      {
        x: destination.x,
        y: destination.y,
        z: destination.z,
        duration: prefersReducedMotion ? 0 : 0.9,
        ease: "power3.inOut",
        onUpdate: () => camera.lookAt(controls.target),
      },
      0,
    );
    timeline.to(
      controls.target,
      {
        x: target.x,
        y: target.y,
        z: target.z,
        duration: prefersReducedMotion ? 0 : 0.9,
        ease: "power3.inOut",
        onUpdate: () => camera.lookAt(controls.target),
        onComplete: () => controls.update(),
      },
      0,
    );

    return () => {
      timeline.kill();
    };
  }, [
    camera,
    controlsRef,
    sceneReady,
    introPlaying,
    introRunId,
    prefersReducedMotion,
    selectedPlotId,
  ]);

  return null;
}

function PerformanceQuality() {
  const setDpr = useThree((state) => state.setDpr);
  const updateQuality = useCallback(
    ({ factor }: { factor: number }) => setDpr(Math.min(1.3, Math.max(0.75, factor * 1.3))),
    [setDpr],
  );

  return (
    <PerformanceMonitor
      onDecline={updateQuality}
      onIncline={updateQuality}
      onFallback={() => setDpr(0.8)}
    />
  );
}
