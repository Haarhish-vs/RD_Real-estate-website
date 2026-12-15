"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Moon,
  RotateCcw,
  Sun,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type {
  HouseCameraPreset,
  HouseExperienceController,
  HouseExperienceMode,
  HouseRoomKey,
  HouseRoomPin,
} from "./house-experience-types";
import { HouseExperienceScene } from "@/components/3d/houses/house-experience-scene";
import "./house-experience.css";

const roomNames: Record<HouseRoomKey, string> = {
  living: "Living Room",
  bedroom1: "Bedroom 1 (Master)",
  bedroom2: "Bedroom 2",
  kitchen: "Modular Kitchen",
  pooja: "Pooja Room",
  bath1: "Toilet 1",
  bath2: "Toilet 2",
  parking: "Car Parking",
};

const activeRoomNames: Record<HouseRoomKey, string> = {
  living: "Living Room",
  bedroom1: "Master Bedroom (Bedroom 1)",
  bedroom2: "Second Bedroom (Bedroom 2)",
  kitchen: "Modular Kitchen",
  pooja: "Pooja Room",
  bath1: "Attached Toilet 1",
  bath2: "Common Toilet 2",
  parking: "Covered Car Parking & Portico",
};

const roomPinNames: Record<HouseRoomKey, string> = {
  living: "Living Room",
  bedroom1: "Master Bedroom",
  bedroom2: "Second Bedroom",
  kitchen: "Modular Kitchen",
  pooja: "Pooja Room",
  bath1: "Attached Toilet 1",
  bath2: "Common Toilet 2",
  parking: "Covered Car Parking & Portico",
};

const cameraPresets: Array<{ key: HouseCameraPreset; label: string }> = [
  { key: "hero", label: "Hero 3/4" },
  { key: "front", label: "Front" },
  { key: "portico", label: "Portico & Parking" },
  { key: "right", label: "Right & Stairs" },
  { key: "left", label: "Left" },
  { key: "rear", label: "Rear" },
];

export function HouseExperience() {
  const controllerRef = useRef<HouseExperienceController | null>(null);
  const [mode, setMode] = useState<HouseExperienceMode>("construction");
  const [evening, setEvening] = useState(false);
  const [preset, setPreset] = useState<HouseCameraPreset>("hero");
  const [room, setRoom] = useState<HouseRoomKey>("living");
  const [freeWalk, setFreeWalk] = useState(false);
  const [dollhouseTop, setDollhouseTop] = useState(false);
  const [pins, setPins] = useState<HouseRoomPin[]>([]);
  const [sceneLoading, setSceneLoading] = useState(true);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryError, setEnquiryError] = useState<string | null>(null);
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!enquiryOpen) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setEnquiryOpen(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [enquiryOpen]);

  const setController = useCallback((controller: HouseExperienceController | null) => {
    controllerRef.current = controller;
    setSceneLoading(false);
  }, []);

  const onConstructionComplete = useCallback(() => {
    setMode("exterior");
    setPreset("hero");
  }, []);

  const onPinsChange = useCallback((nextPins: HouseRoomPin[]) => {
    setPins(nextPins);
  }, []);

  const changeMode = (nextMode: HouseExperienceMode) => {
    controllerRef.current?.setMode(nextMode);
    setMode(nextMode);
    if (nextMode === "exterior") setPreset("hero");
    if (nextMode === "construction") {
      controllerRef.current?.setConstructionPlaying(true);
    }
    if (nextMode === "interior") {
      setRoom("living");
      setFreeWalk(false);
    } else {
      setFreeWalk(false);
    }
    if (nextMode === "dollhouse") setDollhouseTop(false);
  };

  const selectPreset = (next: HouseCameraPreset) => {
    setPreset(next);
    controllerRef.current?.setCameraPreset(next);
  };

  const selectRoom = (next: HouseRoomKey) => {
    setRoom(next);
    setFreeWalk(false);
    controllerRef.current?.selectRoom(next);
  };

  const startReplay = () => {
    setMode("construction");
    controllerRef.current?.setConstructionProgress(0);
    controllerRef.current?.setConstructionPlaying(true);
    controllerRef.current?.setMode("construction");
  };

  const toggleFreeWalk = (enabled: boolean) => {
    setFreeWalk(enabled);
    controllerRef.current?.setFreeWalk(enabled);
  };

  const setDollhouseView = (top: boolean) => {
    setDollhouseTop(top);
    controllerRef.current?.setMode("dollhouse");
    controllerRef.current?.setDollhouseTop(top);
  };

  const handleJoystickPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const limit = rect.width * 0.36;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, limit / length);
    const offsetX = dx * scale;
    const offsetY = dy * scale;
    event.currentTarget.style.setProperty("--joystick-x", `${offsetX}px`);
    event.currentTarget.style.setProperty("--joystick-y", `${offsetY}px`);
    controllerRef.current?.setJoystick(offsetX / limit, offsetY / limit);
  };

  const stopJoystick = (element: HTMLDivElement) => {
    element.style.setProperty("--joystick-x", "0px");
    element.style.setProperty("--joystick-y", "0px");
    controllerRef.current?.setJoystick(0, 0);
  };

  const submitEnquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEnquiryError(null);
    setEnquirySuccess(false);
    setWhatsappUrl(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    setEnquiryBusy(true);

    try {
      const response = await fetch("/api/house-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.get("fullName"),
          phoneNumber: formData.get("phoneNumber"),
          interest: formData.get("interest"),
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        whatsappUrl?: string;
      };
      if (!response.ok || !result.whatsappUrl) {
        throw new Error(result.error ?? "We could not prepare your enquiry.");
      }

      setWhatsappUrl(result.whatsappUrl);
      setEnquirySuccess(true);
      form.reset();
      if (popup && !popup.closed) {
        popup.location.replace(result.whatsappUrl);
      }
    } catch (error) {
      popup?.close();
      setEnquiryError(error instanceof Error ? error.message : "We could not send your enquiry.");
    } finally {
      setEnquiryBusy(false);
    }
  };

  return (
    <main className="house-experience">
      <HouseExperienceScene
        onReady={setController}
        onComplete={onConstructionComplete}
        onError={setSceneError}
        onPinsChange={onPinsChange}
      />

      <header className="house-topbar">
        <Link className="house-brand glass-panel" href="/" aria-label="RD HOMES home">
          <HouseHeaderEmblem />
          <span className="house-brand-copy">
            <strong>RD HOMES <span className="house-project-badge">Mohitha Avenue</span></strong>
            <small>Okai, Kudavasal · 1,150 Sq.Ft.</small>
          </span>
        </Link>
        <nav className="house-mode-nav glass-panel" aria-label="Experience modes">
          <ModeButton mode="construction" current={mode} onSelect={changeMode} disabled={sceneLoading}>Build Sequence</ModeButton>
          <ModeButton mode="exterior" current={mode} onSelect={changeMode} disabled={sceneLoading}>Exterior 360°</ModeButton>
          <ModeButton mode="interior" current={mode} onSelect={changeMode} disabled={sceneLoading}>Interior Walkthrough</ModeButton>
          <ModeButton mode="dollhouse" current={mode} onSelect={changeMode} disabled={sceneLoading}>Dollhouse &amp; Plan</ModeButton>
        </nav>
        <div className="house-top-actions">
          <button
            className="house-icon-button glass-panel"
            type="button"
            aria-label={`Switch to ${evening ? "daylight" : "evening"} lighting`}
            disabled={sceneLoading}
            onClick={() => {
              const next = !evening;
              setEvening(next);
              controllerRef.current?.setLighting(next);
            }}
          >
            {evening ? <Moon size={17} /> : <Sun size={17} />}
            <span>{evening ? "Evening" : "Daylight"}</span>
          </button>
          <button
            className="house-icon-button glass-panel"
            type="button"
            aria-label="Reset camera"
            disabled={sceneLoading}
            onClick={() => controllerRef.current?.resetCamera()}
          >
            <RotateCcw size={17} />
          </button>
          <button className="house-enquire-button" type="button" onClick={() => setEnquiryOpen(true)}>
            Enquire <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </header>

      <nav className="house-mobile-mode-nav glass-panel" aria-label="Experience modes">
        <ModeButton mode="construction" current={mode} onSelect={changeMode} disabled={sceneLoading}>Build</ModeButton>
        <ModeButton mode="exterior" current={mode} onSelect={changeMode} disabled={sceneLoading}>Exterior 360°</ModeButton>
        <ModeButton mode="interior" current={mode} onSelect={changeMode} disabled={sceneLoading}>Interior</ModeButton>
        <ModeButton mode="dollhouse" current={mode} onSelect={changeMode} disabled={sceneLoading}>Dollhouse / Plan</ModeButton>
      </nav>

      {sceneError && (
        <div className="house-webgl-fallback" role="alert">
          <div className="glass-panel">
            <h1>3D Graphics Unavailable</h1>
            <p>{sceneError}</p>
            <p>RD HOMES — Mohitha Avenue, Okai, Kudavasal · 1,150 Sq.Ft. built-up · 1,495 Sq.Ft. plot</p>
          </div>
        </div>
      )}

      {sceneLoading && !sceneError && (
        <span className="house-visually-hidden" role="status">
          Preparing the interactive 3D house scene.
        </span>
      )}

      <div className={mode === "interior" ? "house-room-banner is-visible" : "house-room-banner"}>
        <span className="house-pulse-dot" />
        {activeRoomNames[room]}
      </div>

      {mode === "dollhouse" && (
        <div className="house-room-pins" aria-label="Floor plan rooms">
          {pins.filter((pin) => pin.visible).map((pin) => (
            <button
              key={pin.key}
              type="button"
              style={{ left: `${pin.left}px`, top: `${pin.top}px` }}
              onClick={() => {
                changeMode("interior");
                selectRoom(pin.key);
              }}
            >
              {roomPinNames[pin.key]}
            </button>
          ))}
        </div>
      )}

      {mode === "interior" && freeWalk && (
        <>
          <div className="house-walk-hint">
            <strong>Free Walkthrough Active</strong>
            <span>Use W A S D or arrow keys to walk, and drag to look around.</span>
          </div>
          <div className="house-mobile-walk">
            <div
              className="house-joystick"
              role="application"
              aria-label="Movement joystick"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                handleJoystickPointer(event);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) handleJoystickPointer(event);
              }}
              onPointerUp={(event) => stopJoystick(event.currentTarget)}
              onPointerCancel={(event) => stopJoystick(event.currentTarget)}
            >
              <span />
            </div>
            <span>Drag the right side to look around</span>
          </div>
        </>
      )}

      {!sceneError && mode !== "construction" && (
        <footer className="house-control-dock">
          {mode === "exterior" && (
            <section className="glass-panel house-dock-panel" aria-label="Exterior camera controls">
              <div className="house-exterior-controls">
                <div className="house-preset-list">
                  <span className="house-eyebrow">Elevations</span>
                  {cameraPresets.map((item) => (
                    <button
                      key={item.key}
                      className={preset === item.key ? "house-preset is-active" : "house-preset"}
                      type="button"
                      onClick={() => selectPreset(item.key)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="house-dock-actions">
                  <button className="house-secondary-button" type="button" onClick={startReplay}>
                    ↻ Replay Build
                  </button>
                  <button className="house-primary-button" type="button" onClick={() => changeMode("interior")}>
                    Enter Interior <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {mode === "interior" && (
            <section className="glass-panel house-dock-panel" aria-label="Interior walkthrough controls">
              <div className="house-panel-topline">
                <div className="house-submode-list">
                  <button
                    className={!freeWalk ? "house-preset is-active" : "house-preset"}
                    type="button"
                    onClick={() => toggleFreeWalk(false)}
                  >
                    Room Tour
                  </button>
                  <button
                    className={freeWalk ? "house-preset is-active" : "house-preset"}
                    type="button"
                    onClick={() => toggleFreeWalk(true)}
                  >
                    Free Walk (WASD / Touch)
                  </button>
                </div>
                <div className="house-submode-list">
                  <button className="house-preset" type="button" onClick={() => changeMode("dollhouse")}>Floor Plan</button>
                  <button className="house-preset" type="button" onClick={() => changeMode("exterior")}>
                    <ChevronLeft size={14} /> Exterior
                  </button>
                </div>
              </div>
              <div className="house-room-list" aria-label="Select room">
                {(Object.keys(roomNames) as HouseRoomKey[]).map((key) => (
                  <button
                    key={key}
                    className={room === key && !freeWalk ? "house-room-button is-active" : "house-room-button"}
                    type="button"
                    onClick={() => selectRoom(key)}
                  >
                    {roomNames[key]}
                  </button>
                ))}
              </div>
            </section>
          )}

          {mode === "dollhouse" && (
            <section className="glass-panel house-dock-panel" aria-label="Dollhouse and floor plan controls">
              <div className="house-panel-topline">
                <div className="house-submode-list">
                  <button
                    className={!dollhouseTop ? "house-preset is-active" : "house-preset"}
                    type="button"
                    onClick={() => setDollhouseView(false)}
                  >
                    3D Roof-Off Dollhouse
                  </button>
                  <button
                    className={dollhouseTop ? "house-preset is-active" : "house-preset"}
                    type="button"
                    onClick={() => setDollhouseView(true)}
                  >
                    Top Floor Plan View
                  </button>
                </div>
                <div className="house-dock-actions">
                  <span>1,150 Sq.Ft. Built-up · 1,495 Sq.Ft. Plot</span>
                  <button className="house-preset" type="button" onClick={() => changeMode("exterior")}>
                    Restore Roof &amp; Exterior
                  </button>
                </div>
              </div>
              <div className="house-room-list" aria-label="Inspect room">
                <span className="house-eyebrow">Inspect Room</span>
                {(Object.keys(roomNames) as HouseRoomKey[]).map((key) => (
                  <button
                    key={key}
                    className="house-room-button"
                    type="button"
                    onClick={() => {
                      changeMode("interior");
                      selectRoom(key);
                    }}
                  >
                    {roomNames[key]}
                  </button>
                ))}
              </div>
            </section>
          )}
        </footer>
      )}

      {enquiryOpen && (
        <div
          className="house-enquiry-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEnquiryOpen(false);
          }}
        >
          <section className="house-enquiry-modal glass-panel" role="dialog" aria-modal="true" aria-labelledby="house-enquiry-title">
            <button className="house-enquiry-close" type="button" aria-label="Close enquiry" onClick={() => setEnquiryOpen(false)}>
              <X size={19} />
            </button>
            <span className="house-eyebrow">RD HOMES — Real Estate, Construction &amp; Developers</span>
            <h2 id="house-enquiry-title">Mohitha Avenue, Okai, Kudavasal</h2>
            <p className="house-enquiry-subtitle">Independent Contemporary Residential Villa — Ready &amp; Custom Construction</p>
            <div className="house-spec-grid">
              <Spec label="Built-Up Area" value="1,150 Sq.Ft." />
              <Spec label="Plot Area" value="1,495 Sq.Ft." />
              <Spec label="Configuration" value="2 Bed · 2 Bath" />
              <Spec label="Car Parking" value="Covered Portico" />
              <Spec label="Pooja Room" value="Dedicated" />
              <Spec label="Compound" value="4-Side Wall" />
              <Spec label="Water Supply" value="Submersible CRI Bore" />
            </div>
            <form className="house-enquiry-form" onSubmit={submitEnquiry}>
              <label>
                <span>Full Name</span>
                <span className="house-input-wrap"><input name="fullName" autoComplete="name" required minLength={2} maxLength={100} placeholder="Enter your name" /></span>
              </label>
              <label>
                <span>Phone Number</span>
                <span className="house-input-wrap"><input name="phoneNumber" type="tel" inputMode="numeric" autoComplete="tel" required pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" /></span>
              </label>
              <label className="house-enquiry-full">
                <span>Interest / Visit Preference</span>
                <span className="house-input-wrap"><select name="interest">
                  <option value="site_visit">Schedule Site Visit — Mohitha Avenue, Okai, Kudavasal</option>
                  <option value="floor_plan">Request Floor Plan &amp; Pricing Brochure</option>
                  <option value="construction">Custom Turnkey House Construction Enquiry</option>
                </select></span>
              </label>
              {enquiryError && <p className="house-form-error" role="alert">{enquiryError}</p>}
              {enquirySuccess && (
                <div className="house-form-success" role="status">
                  <Check size={17} /> Your enquiry is ready. Continue to WhatsApp to send it.
                  {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noreferrer">Open WhatsApp <ArrowRight size={14} /></a>}
                </div>
              )}
              <div className="house-enquiry-submit-row">
                <div className="house-sales-contact">
                  <strong>Direct Sales Desk</strong>
                  <a href="tel:+919944353041">9944353041</a> · <a href="tel:+919443258645">9443258645</a>
                </div>
                <button className="house-primary-button" type="submit" disabled={enquiryBusy}>
                  {enquiryBusy ? "Preparing..." : "Submit Enquiry"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

function ModeButton({
  mode,
  current,
  onSelect,
  disabled,
  children,
}: {
  mode: HouseExperienceMode;
  current: HouseExperienceMode;
  onSelect: (mode: HouseExperienceMode) => void;
  disabled: boolean;
  children: ReactNode;
}) {
  return (
    <button
      className={current === mode ? "house-mode-button is-active" : "house-mode-button"}
      type="button"
      aria-pressed={current === mode}
      disabled={disabled}
      onClick={() => onSelect(mode)}
    >
      {children}
    </button>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return <div className="house-spec"><span>{label}</span><strong>{value}</strong></div>;
}

function HouseEmblem() {
  return (
    <svg className="house-emblem-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="54" stroke="#C99A38" strokeWidth="2.5" fill="#111C32" />
      <path d="M26 62L60 32L94 62" stroke="#E8C875" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 58L60 38L84 58" stroke="#C99A38" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="46" y="24" width="8" height="16" fill="#C99A38" rx="1" />
      <rect x="57" y="19" width="9" height="21" fill="#E8C875" rx="1" />
      <text x="60" y="80" textAnchor="middle" fill="#F5F2EA" fontFamily="Cormorant Garamond, serif" fontWeight="700" fontSize="27" letterSpacing="1">RD</text>
      <text x="60" y="94" textAnchor="middle" fill="#E8C875" fontFamily="Manrope, sans-serif" fontWeight="600" fontSize="7.5" letterSpacing="2">HOMES</text>
    </svg>
  );
}

function HouseHeaderEmblem() {
  return (
    <svg className="house-brand-emblem" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="54" stroke="#C99A38" strokeWidth="3" fill="#050B1B" />
      <path d="M26 62L60 32L94 62" stroke="#E8C875" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="56" y="21" width="9" height="19" fill="#C99A38" rx="1" />
      <text x="60" y="83" textAnchor="middle" fill="#F5F2EA" fontFamily="Cormorant Garamond, serif" fontWeight="700" fontSize="29">RD</text>
    </svg>
  );
}
