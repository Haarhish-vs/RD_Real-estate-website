export type HouseExperienceMode = "construction" | "exterior" | "interior" | "dollhouse";
export type HouseCameraPreset = "hero" | "front" | "portico" | "right" | "left" | "rear";
export type HouseRoomKey =
  | "living"
  | "bedroom1"
  | "bedroom2"
  | "kitchen"
  | "pooja"
  | "bath1"
  | "bath2"
  | "parking";

export interface HouseRoomPin {
  key: HouseRoomKey;
  left: number;
  top: number;
  visible: boolean;
}

export interface HouseExperienceController {
  setMode: (mode: HouseExperienceMode) => void;
  setConstructionProgress: (progress: number) => void;
  setConstructionPlaying: (playing: boolean) => void;
  setLighting: (evening: boolean) => void;
  setCameraPreset: (preset: HouseCameraPreset) => void;
  setDollhouseTop: (top: boolean) => void;
  selectRoom: (room: HouseRoomKey) => void;
  setFreeWalk: (enabled: boolean) => void;
  setJoystick: (x: number, y: number) => void;
  resetCamera: () => void;
  dispose: () => void;
}
