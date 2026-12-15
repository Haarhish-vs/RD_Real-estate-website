"use client";

import { useEffect, useRef } from "react";
import type {
  HouseExperienceController,
  HouseRoomPin,
} from "@/features/construction/house-experience-types";

type HouseExperienceEngineModule = typeof import("./house-experience-engine");

let engineModulePromise: Promise<HouseExperienceEngineModule> | null = null;

export function preloadHouseExperienceEngine() {
  if (!engineModulePromise) {
    engineModulePromise = import("./house-experience-engine").catch((error: unknown) => {
      engineModulePromise = null;
      throw error;
    });
  }
  return engineModulePromise;
}

interface HouseExperienceSceneProps {
  onReady: (controller: HouseExperienceController | null) => void;
  onComplete: () => void;
  onError: (message: string | null) => void;
  onPinsChange: (pins: HouseRoomPin[]) => void;
}

export function HouseExperienceScene({
  onReady,
  onComplete,
  onError,
  onPinsChange,
}: HouseExperienceSceneProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onComplete, onError, onPinsChange });
  callbacksRef.current = { onComplete, onError, onPinsChange };

  useEffect(() => {
    let disposed = false;
    let controller: HouseExperienceController | null = null;

    void preloadHouseExperienceEngine()
      .then(({ createHouseExperience }) => {
        const viewport = viewportRef.current;
        if (disposed || !viewport) return;

        try {
          controller = createHouseExperience(viewport, {
            onComplete: () => callbacksRef.current.onComplete(),
            onError: (message) => callbacksRef.current.onError(message),
            onPinsChange: (pins) => callbacksRef.current.onPinsChange(pins),
          });
          onReady(controller);
        } catch (error) {
          callbacksRef.current.onError(
            error instanceof Error ? error.message : "The 3D house scene could not be initialized.",
          );
          onReady(null);
        }
      })
      .catch((error: unknown) => {
        if (disposed) return;
        callbacksRef.current.onError(
          error instanceof Error ? error.message : "The 3D house engine failed to load.",
        );
        onReady(null);
      });

    return () => {
      disposed = true;
      if (controller) {
        controller.dispose();
        onReady(null);
      }
    };
  }, [onReady]);

  return <div ref={viewportRef} className="house-scene-viewport" aria-label="Interactive Mohitha Avenue 3D house scene" />;
}
