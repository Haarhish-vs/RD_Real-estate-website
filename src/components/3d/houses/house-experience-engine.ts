import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createSkyEnvironment } from "@/components/3d/shared/environment-lighting";
import { mergeGroupMeshes, splitBoxFace } from "@/components/3d/houses/merge-meshes";

import type {
  HouseCameraPreset,
  HouseExperienceController,
  HouseExperienceMode,
  HouseRoomKey,
  HouseRoomPin,
} from "@/features/construction/house-experience-types";

type Vector3Tuple = [number, number, number];

interface HouseExperienceCallbacks {
  onComplete: () => void;
  onError: (message: string | null) => void;
  onPinsChange: (pins: HouseRoomPin[]) => void;
}

interface RoomConfig {
  name: string;
  cameraPosition: Vector3Tuple;
  target: Vector3Tuple;
  pin: THREE.Vector3;
}

const constructionDuration = 12.5;

const cameraPresets: Record<HouseCameraPreset, { position: Vector3Tuple; target: Vector3Tuple }> = {
  hero: { position: [5.4, 3.8, 14.8], target: [0, 2.3, 0.8] },
  front: { position: [0, 2.9, 15.6], target: [0, 2.4, 0.5] },
  portico: { position: [2.2, 2.2, 9.6], target: [1.5, 1.9, 3.2] },
  right: { position: [14.5, 4.2, 3.5], target: [0, 2.2, 0] },
  left: { position: [-14.5, 4.2, 3.5], target: [0, 2.2, 0] },
  rear: { position: [-2.5, 4.4, -15.2], target: [0, 2.2, -0.5] },
};
const dollhouseCamera = {
  position: [6.8, 11.8, 10.6] as Vector3Tuple,
  target: [-0.1, 0.8, -0.2] as Vector3Tuple,
};
const topCamera = {
  position: [0.01, 15.5, 0.6] as Vector3Tuple,
  target: [-0.1, 0.5, -0.2] as Vector3Tuple,
};

const roomConfigs: Record<HouseRoomKey, RoomConfig> = {
  living: {
    name: "Living Room",
    cameraPosition: [-1.45, 1.85, 4.15],
    target: [-2.65, 1.35, 1.85],
    pin: new THREE.Vector3(-2.3, 1.4, 2.1),
  },
  bedroom1: {
    name: "Master Bedroom (Bedroom 1)",
    cameraPosition: [-3.35, 1.85, -2.65],
    target: [-1.35, 1.25, -4.15],
    pin: new THREE.Vector3(-1.8, 1.4, -3.8),
  },
  bedroom2: {
    name: "Second Bedroom (Bedroom 2)",
    cameraPosition: [0.65, 1.85, -2.65],
    target: [2.25, 1.25, -4.15],
    pin: new THREE.Vector3(2.1, 1.4, -3.8),
  },
  kitchen: {
    name: "Modular Kitchen",
    cameraPosition: [1.55, 1.85, -0.15],
    target: [2.85, 1.35, 0.85],
    pin: new THREE.Vector3(2.6, 1.4, 0.5),
  },
  pooja: {
    name: "Pooja Room",
    cameraPosition: [0.35, 1.75, 0.65],
    target: [0.35, 1.35, -0.85],
    pin: new THREE.Vector3(0.35, 1.4, -0.6),
  },
  bath1: {
    name: "Attached Toilet 1",
    cameraPosition: [-2.75, 1.8, -3.85],
    target: [-3.55, 1.25, -4.65],
    pin: new THREE.Vector3(-3.2, 1.4, -4.4),
  },
  bath2: {
    name: "Common Toilet 2",
    cameraPosition: [2.55, 1.8, -0.95],
    target: [3.45, 1.25, -1.75],
    pin: new THREE.Vector3(3, 1.4, -1.4),
  },
  parking: {
    name: "Covered Car Parking & Portico",
    cameraPosition: [1.85, 1.95, 6.45],
    target: [1.45, 1.65, 2.15],
    pin: new THREE.Vector3(1.7, 1.4, 3),
  },
};

const collisionBoxes = [
  { minX: -4.4, maxX: -3.85, minZ: -5.4, maxZ: 5.1 },
  { minX: -4.4, maxX: 4.1, minZ: -5.45, maxZ: -4.95 },
  { minX: 3.6, maxX: 4.1, minZ: -5.4, maxZ: 1.5 },
  { minX: -4.4, maxX: -3.85, minZ: 4.55, maxZ: 5.1 },
  { minX: -0.85, maxX: -0.35, minZ: 1.2, maxZ: 5 },
  { minX: -0.85, maxX: 0.65, minZ: 1.15, maxZ: 1.55 },
  { minX: 1.95, maxX: 4.05, minZ: 1.15, maxZ: 1.55 },
  { minX: -6, maxX: -4.95, minZ: -7, maxZ: 7 },
  { minX: 4.95, maxX: 6, minZ: -7, maxZ: 7 },
  { minX: -6, maxX: 6, minZ: -7, maxZ: -6.15 },
  { minX: -3.95, maxX: -2.95, minZ: 0.9, maxZ: 3.65 },
  { minX: -2.05, maxX: -0.45, minZ: -4.95, maxZ: -3.05 },
  { minX: 1.35, maxX: 2.95, minZ: -4.95, maxZ: -3.05 },
  { minX: 1.25, maxX: 3.75, minZ: 0.55, maxZ: 1.25 },
];

function createProceduralTextures() {
  const soilCanvas = document.createElement("canvas");
  soilCanvas.width = 512;
  soilCanvas.height = 512;
  const soilContext = soilCanvas.getContext("2d");
  if (!soilContext) throw new Error("Could not create the soil texture.");
  soilContext.fillStyle = "#8C4E32";
  soilContext.fillRect(0, 0, 512, 512);
  const soilTones = ["#733C24", "#9E5A3B", "#B06A49", "#61321E", "#C27E5B"];
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = Math.random() * 2.4 + 0.5;
    soilContext.fillStyle = soilTones[Math.floor(Math.random() * soilTones.length)];
    soilContext.fillRect(x, y, size, size);
  }
  const soil = new THREE.CanvasTexture(soilCanvas);
  soil.wrapS = soil.wrapT = THREE.RepeatWrapping;
  soil.repeat.set(14, 14);
  soil.colorSpace = THREE.SRGBColorSpace;

  const woodCanvas = document.createElement("canvas");
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const woodContext = woodCanvas.getContext("2d");
  if (!woodContext) throw new Error("Could not create the wood texture.");
  const woodPlankColors = ["#9A522C", "#A95C33", "#8B4623", "#B4673B"];
  const plankHeight = 512 / 8;
  for (let plank = 0; plank < 8; plank++) {
    const y = plank * plankHeight;
    woodContext.fillStyle = woodPlankColors[plank % woodPlankColors.length];
    woodContext.fillRect(0, y, 512, plankHeight);
    for (let grain = 0; grain < 45; grain++) {
      woodContext.strokeStyle = grain % 2 === 0 ? "rgba(58,25,10,.24)" : "rgba(225,150,95,.16)";
      woodContext.lineWidth = Math.random() * 2 + 0.6;
      woodContext.beginPath();
      const grainY = y + Math.random() * plankHeight;
      woodContext.moveTo(0, grainY);
      woodContext.bezierCurveTo(
        170, grainY + (Math.random() - 0.5) * 6,
        340, grainY + (Math.random() - 0.5) * 6,
        512, grainY,
      );
      woodContext.stroke();
    }
    woodContext.fillStyle = "rgba(35,14,5,.55)";
    woodContext.fillRect(0, y + plankHeight - 2, 512, 2);
  }
  const wood = new THREE.CanvasTexture(woodCanvas);
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.colorSpace = THREE.SRGBColorSpace;

  const compoundCanvas = document.createElement("canvas");
  compoundCanvas.width = compoundCanvas.height = 256;
  const compoundContext = compoundCanvas.getContext("2d");
  if (!compoundContext) throw new Error("Could not create the compound wall texture.");
  compoundContext.fillStyle = "#E4D2A4";
  compoundContext.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 28) {
    compoundContext.fillStyle = "rgba(130,105,65,.35)";
    compoundContext.fillRect(0, y, 256, 3);
    compoundContext.fillStyle = "rgba(255,248,228,.45)";
    compoundContext.fillRect(0, y + 3, 256, 2);
  }
  const compound = new THREE.CanvasTexture(compoundCanvas);
  compound.wrapS = compound.wrapT = THREE.RepeatWrapping;
  compound.repeat.set(6, 1);
  compound.colorSpace = THREE.SRGBColorSpace;

  const brickCanvas = document.createElement("canvas");
  brickCanvas.width = brickCanvas.height = 256;
  const brickContext = brickCanvas.getContext("2d");
  if (!brickContext) throw new Error("Could not create the brick texture.");
  brickContext.fillStyle = "#B8AFA6";
  brickContext.fillRect(0, 0, 256, 256);
  const brickColors = ["#A64B35", "#963F2B", "#B8563E", "#8C3927"];
  const brickHeight = 256 / 12;
  const brickWidth = 256 / 4;
  for (let row = 0; row < 12; row++) {
    const offset = (row % 2) * brickWidth * 0.5;
    for (let column = -1; column <= 4; column++) {
      brickContext.fillStyle = brickColors[(row + column + 4) % brickColors.length];
      brickContext.fillRect(column * brickWidth + offset + 2, row * brickHeight + 2, brickWidth - 4, brickHeight - 4);
    }
  }
  // Fired-clay speckle so neighbouring bricks do not read as flat blocks.
  for (let index = 0; index < 5200; index++) {
    brickContext.fillStyle = Math.random() > 0.5 ? "rgba(52,18,8,.2)" : "rgba(255,220,196,.14)";
    brickContext.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const brick = new THREE.CanvasTexture(brickCanvas);
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.colorSpace = THREE.SRGBColorSpace;

  const tileCanvas = document.createElement("canvas");
  tileCanvas.width = tileCanvas.height = 256;
  const tileContext = tileCanvas.getContext("2d");
  if (!tileContext) throw new Error("Could not create the floor tile texture.");
  tileContext.fillStyle = "#EAE4D7";
  tileContext.fillRect(0, 0, 256, 256);
  tileContext.strokeStyle = "#CFC6B4";
  tileContext.lineWidth = 3;
  [1.5, 129.5].forEach((x) => [1.5, 129.5].forEach((y) => tileContext.strokeRect(x, y, 125, 125)));
  const floorTile = new THREE.CanvasTexture(tileCanvas);
  floorTile.wrapS = floorTile.wrapT = THREE.RepeatWrapping;
  floorTile.repeat.set(6, 7);
  floorTile.colorSpace = THREE.SRGBColorSpace;

  const createGrain = (contrast: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not create the surface grain texture.");
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, 256, 256);
    for (let index = 0; index < 9000; index++) {
      const shade = Math.round(255 - Math.random() * contrast);
      context.fillStyle = `rgb(${shade},${shade},${shade})`;
      const size = Math.random() * 2.6 + 0.6;
      context.fillRect(Math.random() * 256, Math.random() * 256, size, size);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const concreteGrain = createGrain(46);
  const plasterGrain = createGrain(22);
  [soil, wood, brick, floorTile, compound].forEach((texture) => {
    texture.anisotropy = 8;
  });

  return { soil, wood, compound, brick, floorTile, concreteGrain, plasterGrain };
}

/** Sizes box UVs by the face dimensions so masonry keeps a real-world scale. */
function tileBoxUvs(geometry: THREE.BoxGeometry) {
  const { width, height, depth } = geometry.parameters;
  const faces = [
    [depth, height], [depth, height], [width, depth],
    [width, depth], [width, height], [width, height],
  ];
  const uv = geometry.attributes.uv;
  faces.forEach(([faceWidth, faceHeight], face) => {
    for (let vertex = face * 4; vertex < face * 4 + 4; vertex++) {
      uv.setXY(vertex, (uv.getX(vertex) * faceWidth) / 1.6, (uv.getY(vertex) * faceHeight) / 1.5);
    }
  });
}

export function createHouseExperience(
  container: HTMLDivElement,
  callbacks: HouseExperienceCallbacks,
): HouseExperienceController | null {
  const isMobile = window.innerWidth < 760;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      powerPreference: "high-performance",
    });
  } catch (error) {
    callbacks.onError(error instanceof Error ? error.message : "The 3D renderer could not be initialized.");
    return null;
  }

  callbacks.onError(null);
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1 : 1.25));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  // Shadows are redrawn only when the model changes, not on every camera move.
  renderer.shadowMap.autoUpdate = false;
  // Error checking makes the page wait for each shader link; keep it for development only.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#C8DCF0");
  scene.fog = new THREE.FogExp2("#C8DCF0", 0.0085);

  const camera = new THREE.PerspectiveCamera(
    46,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    220,
  );
  camera.position.set(11.5, 6.2, 16.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 2;
  controls.maxDistance = 36;
  controls.target.set(0, 2.2, 0);

  const environmentTarget = createSkyEnvironment(renderer, {
    zenith: "#4C86C6",
    horizon: "#D6E4F0",
    ground: "#8A6A50",
    sun: "#FFE6C0",
  });
  scene.environment = environmentTarget.texture;
  scene.environmentIntensity = 0.5;

  const skyUniforms = {
    uZenith: { value: new THREE.Color("#4F8FD0") },
    uHorizon: { value: new THREE.Color("#C8DCF0") },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(150, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        varying vec3 vDirection;
        void main() {
          float height = clamp(normalize(vDirection).y, 0.0, 1.0);
          gl_FragColor = vec4(mix(uHorizon, uZenith, smoothstep(0.0, 0.5, height)), 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  const textures = createProceduralTextures();
  const materials = {
    soil: new THREE.MeshStandardMaterial({ map: textures.soil, color: "#D8CEC8", bumpMap: textures.soil, bumpScale: 2.2, roughness: 0.96 }),
    concrete: new THREE.MeshStandardMaterial({ map: textures.concreteGrain, bumpMap: textures.concreteGrain, bumpScale: 1.4, color: "#BDB9B1", roughness: 0.9 }),
    rccDark: new THREE.MeshStandardMaterial({ map: textures.concreteGrain, bumpMap: textures.concreteGrain, bumpScale: 1.8, color: "#918E88", roughness: 0.92 }),
    brick: new THREE.MeshStandardMaterial({ map: textures.brick, bumpMap: textures.brick, bumpScale: -1.6, roughness: 0.9 }),
    whitePlaster: new THREE.MeshStandardMaterial({ map: textures.plasterGrain, bumpMap: textures.plasterGrain, bumpScale: 0.6, color: "#F3F2EE", roughness: 0.72 }),
    slateCharcoal: new THREE.MeshStandardMaterial({ color: "#28393E", roughness: 0.48, metalness: 0.12 }),
    darkTrim: new THREE.MeshStandardMaterial({ color: "#2F363A", roughness: 0.45, metalness: 0.18 }),
    woodCladding: new THREE.MeshStandardMaterial({ map: textures.wood, bumpMap: textures.wood, bumpScale: 0.8, roughness: 0.46, metalness: 0.04 }),
    terracottaAccent: new THREE.MeshStandardMaterial({ color: "#B45D49", roughness: 0.52 }),
    stairTreadRed: new THREE.MeshStandardMaterial({ color: "#9E4234", roughness: 0.45 }),
    mintInteriorWall: new THREE.MeshStandardMaterial({ bumpMap: textures.plasterGrain, bumpScale: 0.5, color: "#CFE3DC", roughness: 0.78 }),
    warmCreamWall: new THREE.MeshStandardMaterial({ bumpMap: textures.plasterGrain, bumpScale: 0.5, color: "#F6EFE0", roughness: 0.8 }),
    compoundSlats: new THREE.MeshStandardMaterial({ map: textures.compound, roughness: 0.62 }),
    msGrill: new THREE.MeshStandardMaterial({ color: "#2B3136", roughness: 0.35, metalness: 0.78 }),
    chromeSteel: new THREE.MeshStandardMaterial({ color: "#D4D9DE", roughness: 0.22, metalness: 0.88 }),
    // Reflective tint without transmission, which would render the scene a second time.
    windowGlass: new THREE.MeshStandardMaterial({
      color: "#2A4350",
      roughness: 0.04,
      metalness: 0.65,
      transparent: true,
      opacity: 0.62,
      envMapIntensity: 1.8,
      emissive: "#FFB969",
      emissiveIntensity: 0,
    }),
    lampGlow: new THREE.MeshStandardMaterial({ color: "#F4E6C4", emissive: "#FFD089", emissiveIntensity: 0.4 }),
    floorTile: new THREE.MeshStandardMaterial({ map: textures.floorTile, roughness: 0.2, metalness: 0.08 }),
    teakFurniture: new THREE.MeshStandardMaterial({ color: "#6E3B1E", roughness: 0.38, metalness: 0.05 }),
    sofaFabric: new THREE.MeshStandardMaterial({ color: "#D6CEC0", roughness: 0.85 }),
    accentCushion: new THREE.MeshStandardMaterial({ color: "#8C4A32", roughness: 0.8 }),
    bedSheet: new THREE.MeshStandardMaterial({ color: "#FAF8F3", roughness: 0.78 }),
    bedBlanket: new THREE.MeshStandardMaterial({ color: "#394D59", roughness: 0.82 }),
    graniteCounter: new THREE.MeshStandardMaterial({ color: "#1F2428", roughness: 0.22, metalness: 0.15 }),
    cabinetCream: new THREE.MeshStandardMaterial({ color: "#E8DFCE", roughness: 0.35 }),
    cabinetWalnut: new THREE.MeshStandardMaterial({ color: "#59331D", roughness: 0.4 }),
    brassGold: new THREE.MeshStandardMaterial({ color: "#D4AF37", roughness: 0.25, metalness: 0.88 }),
    waterTankWhite: new THREE.MeshStandardMaterial({ color: "#F4F6F8", roughness: 0.35 }),
  };

  const hemiLight = new THREE.HemisphereLight("#EBF4FF", "#8A563B", 0.6);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight("#FFEBCB", 2.3);
  sunLight.position.set(14, 22, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(sunLight.shadow.camera, { near: 2, far: 55, left: -14, right: 14, top: 14, bottom: -14 });
  sunLight.shadow.bias = -0.0003;
  sunLight.shadow.normalBias = 0.025;
  sunLight.shadow.radius = 3;
  scene.add(sunLight);

  const pointLights = {
    portico1: new THREE.PointLight("#FFBE6B", 1.4, 8, 1.6),
    portico2: new THREE.PointLight("#FFBE6B", 1.2, 8, 1.6),
    facade: new THREE.PointLight("#FFAE52", 1.1, 6, 1.7),
    living: new THREE.PointLight("#FFE2B0", 1.3, 10, 1.5),
    bedroom1: new THREE.PointLight("#FFE4BA", 1, 8, 1.6),
    bedroom2: new THREE.PointLight("#FFE4BA", 1, 8, 1.6),
    pooja: new THREE.PointLight("#FF9D2E", 1.2, 4, 1.8),
    kitchen: new THREE.PointLight("#FFEBCB", 1, 6, 1.6),
  };
  pointLights.portico1.position.set(1.6, 2.75, 4.4);
  pointLights.portico2.position.set(3.2, 2.75, 4.4);
  pointLights.facade.position.set(-1.3, 2.75, 5.15);
  pointLights.living.position.set(-1.4, 2.6, 2.2);
  pointLights.bedroom1.position.set(-1.8, 2.6, -2.5);
  pointLights.bedroom2.position.set(1.8, 2.6, -2.5);
  pointLights.pooja.position.set(0.3, 1.5, 0.2);
  pointLights.kitchen.position.set(2.2, 2.7, 0.1);
  scene.add(...Object.values(pointLights));

  const stageGroups = {
    site: new THREE.Group(),
    foundation: new THREE.Group(),
    structure: new THREE.Group(),
    facadeDetails: new THREE.Group(),
    finishes: new THREE.Group(),
    compound: new THREE.Group(),
    interior: new THREE.Group(),
  };
  Object.values(stageGroups).forEach((group) => scene.add(group));
  const roofCutawayGroup = new THREE.Group();
  stageGroups.structure.add(roofCutawayGroup);
  const makeMesh = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: Vector3Tuple = [0, 0, 0],
    rotation: Vector3Tuple = [0, 0, 0],
    castShadow = true,
    receiveShadow = true,
  ) => {
    if (
      geometry instanceof THREE.BoxGeometry &&
      (material === materials.brick || material === materials.concrete ||
        material === materials.rccDark || material === materials.whitePlaster)
    ) {
      tileBoxUvs(geometry);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  };

  const buildStage1Site = () => {
    stageGroups.site.add(
      makeMesh(new THREE.PlaneGeometry(90, 90), materials.soil, [0, 0, 0], [-Math.PI / 2, 0, 0], false, true),
      makeMesh(new THREE.BoxGeometry(10.6, 0.08, 13.4), materials.soil, [0, 0.04, 0.2], [0, 0, 0], false, true),
      makeMesh(new THREE.BoxGeometry(18, 0.06, 4.2), materials.concrete, [0, 0.03, 9], [0, 0, 0], false, true),
    );
    const pebbles = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.08, 0), materials.rccDark, 140);
    const dummy = new THREE.Object3D();
    for (let index = 0; index < 140; index++) {
      const angle = (index / 140) * Math.PI * 2;
      const radius = 5.6 + Math.random() * 6.5;
      dummy.position.set(Math.cos(angle) * radius, 0.04, Math.sin(angle) * radius);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const scale = 0.5 + Math.random() * 1.3;
      dummy.scale.set(scale, scale * 0.6, scale);
      dummy.updateMatrix();
      pebbles.setMatrixAt(index, dummy.matrix);
    }
    stageGroups.site.add(pebbles);
    [[-5.2, 0.35, -6.4], [5.2, 0.35, -6.4], [-5.2, 0.35, 6.8], [5.2, 0.35, 6.8]].forEach((position) => {
      stageGroups.site.add(makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), materials.woodCladding, position as Vector3Tuple));
    });
  };

  const buildStage2Foundation = () => {
    stageGroups.foundation.add(
      makeMesh(new THREE.BoxGeometry(8.6, 0.25, 10.6), materials.rccDark, [-0.15, 0.12, -0.2]),
      makeMesh(new THREE.BoxGeometry(8.3, 0.26, 10.3), materials.concrete, [-0.15, 0.36, -0.2]),
      makeMesh(new THREE.BoxGeometry(7.9, 0.02, 9.9), materials.floorTile, [-0.15, 0.495, -0.2], [0, 0, 0], false, true),
      makeMesh(new THREE.BoxGeometry(9.8, 0.14, 1.85), materials.concrete, [0, 0.11, 5.85]),
      makeMesh(new THREE.CylinderGeometry(0.36, 0.38, 0.05, 24), materials.darkTrim, [-2.55, 0.19, 5.8]),
      makeMesh(new THREE.CylinderGeometry(0.36, 0.38, 0.05, 24), materials.darkTrim, [-0.95, 0.19, 5.8]),
      makeMesh(new THREE.BoxGeometry(3.75, 0.22, 1.85), materials.concrete, [2.15, 0.24, 5.82], [-0.14, 0, 0]),
      makeMesh(new THREE.BoxGeometry(1.15, 0.16, 0.55), materials.darkTrim, [-0.28, 0.22, 5.25]),
      makeMesh(new THREE.BoxGeometry(1.15, 0.32, 0.35), materials.darkTrim, [-0.28, 0.3, 4.95]),
    );
  };

  // Brick walls get plaster on their room-facing side once the finishing stage starts.
  let plasterFaces: THREE.Mesh[] = [];
  const setPlastered = (plastered: boolean) => {
    plasterFaces.forEach((mesh) => {
      mesh.material = plastered ? materials.warmCreamWall : materials.brick;
    });
  };

  const buildStage3Structure = () => {
    const columns: Vector3Tuple[] = [
      [-4.1, 2, 4.8], [-0.6, 2, 4.8], [3.85, 2, 4.8],
      [-4.1, 2, 1.2], [-0.6, 2, 1.2], [3.85, 2, 1.2],
      [-4.1, 2, -2], [0, 2, -2], [3.85, 2, -2],
      [-4.1, 2, -5.2], [0, 2, -5.2], [3.85, 2, -5.2],
    ];
    columns.forEach((position) => {
      stageGroups.structure.add(makeMesh(new THREE.BoxGeometry(0.28, 3.05, 0.28), materials.rccDark, position));
    });
    const addWall = (
      size: Vector3Tuple,
      position: Vector3Tuple,
      material = materials.brick,
      roomFace?: number,
    ) => {
      const mesh = makeMesh(new THREE.BoxGeometry(...size), material, position);
      stageGroups.structure.add(mesh);
      if (roomFace !== undefined) stageGroups.structure.add(splitBoxFace(mesh, roomFace));
    };
    addWall([0.24, 3, 10], [-4.1, 2, -0.2], materials.brick, 0);
    addWall([8.15, 3, 0.24], [-0.12, 2, -5.2], materials.brick, 4);
    addWall([0.24, 3, 6.6], [3.85, 2, -1.9], materials.brick, 1);
    addWall([3.5, 0.85, 0.24], [-2.35, 0.92, 4.8], materials.brick, 5);
    addWall([3.5, 0.65, 0.24], [-2.35, 3.17, 4.8], materials.brick, 5);
    addWall([1.35, 1.5, 0.24], [-3.42, 2.1, 4.8], materials.brick, 5);
    addWall([1.15, 1.5, 0.24], [-1.17, 2.1, 4.8], materials.brick, 5);
    addWall([0.24, 3, 3.45], [-0.6, 2, 3.07], materials.brick, 1);
    addWall([1.3, 3, 0.24], [0.05, 2, 1.35], materials.mintInteriorWall);
    addWall([1.9, 3, 0.24], [2.9, 2, 1.35], materials.mintInteriorWall);
    addWall([1.3, 0.85, 0.24], [1.3, 3.07, 1.35], materials.mintInteriorWall);
    addWall([2.6, 3, 0.16], [-2.8, 2, -1.2], materials.warmCreamWall);
    addWall([0.16, 3, 1.4], [-0.35, 2, -0.5], materials.warmCreamWall);
    addWall([0.16, 3, 1.4], [1.05, 2, -0.5], materials.warmCreamWall);
    addWall([1.4, 3, 0.16], [0.35, 2, -1.2], materials.warmCreamWall);
    addWall([0.16, 3, 3], [0, 2, -3.7], materials.warmCreamWall);
    addWall([2.8, 3, 0.16], [-2.7, 2, -2.2], materials.warmCreamWall);
    addWall([2.6, 3, 0.16], [2.55, 2, -2.2], materials.warmCreamWall);
    addWall([0.15, 3, 1.6], [-2.4, 2, -4.4], materials.warmCreamWall);
    addWall([1.6, 3, 0.15], [-3.2, 2, -3.6], materials.warmCreamWall);
    addWall([0.15, 3, 1.6], [2.2, 2, -1.4], materials.warmCreamWall);
    addWall([1.6, 3, 0.15], [3, 2, -0.6], materials.warmCreamWall);
    roofCutawayGroup.add(makeMesh(new THREE.BoxGeometry(8.5, 0.22, 10.4), materials.whitePlaster, [-0.1, 3.6, -0.15]));
  };

  buildStage1Site();
  buildStage2Foundation();
  buildStage3Structure();

  const buildStage4FacadeDetails = () => {
    for (let index = 0; index < 14; index++) {
      const y = 0.55 + index * 0.22;
      const z = 4.55 - index * 0.24;
      stageGroups.facadeDetails.add(
        makeMesh(new THREE.BoxGeometry(0.95, 0.22, 0.24), materials.whitePlaster, [4.25, y, z]),
        makeMesh(new THREE.BoxGeometry(0.97, 0.035, 0.27), materials.stairTreadRed, [4.25, y + 0.11, z + 0.01]),
      );
    }

    const stringerShape = new THREE.Shape();
    stringerShape.moveTo(0, 0);
    stringerShape.lineTo(3.5, 3.2);
    stringerShape.lineTo(3.5, 3.65);
    stringerShape.lineTo(0, 0.45);
    stringerShape.closePath();
    stageGroups.facadeDetails.add(
      makeMesh(
        new THREE.ExtrudeGeometry(stringerShape, { depth: 0.14, bevelEnabled: false }),
        materials.whitePlaster,
        [4.72, 0.45, 4.65],
        [0, Math.PI / 2, 0],
      ),
    );

    stageGroups.facadeDetails.add(
      makeMesh(new THREE.BoxGeometry(1.35, 5.05, 0.22), materials.whitePlaster, [-3.72, 2.95, 4.95]),
      makeMesh(new THREE.BoxGeometry(0.12, 5.05, 0.3), materials.whitePlaster, [-4.34, 2.95, 4.98]),
      makeMesh(new THREE.BoxGeometry(0.12, 5.05, 0.3), materials.whitePlaster, [-3.1, 2.95, 4.98]),
      makeMesh(new THREE.BoxGeometry(1.36, 0.14, 0.3), materials.whitePlaster, [-3.72, 5.42, 4.98]),
      makeMesh(new THREE.BoxGeometry(1.36, 0.14, 0.3), materials.whitePlaster, [-3.72, 0.48, 4.98]),
    );
    const addDiagonalBar = (x1: number, y1: number, x2: number, y2: number) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      stageGroups.facadeDetails.add(
        makeMesh(
          new THREE.BoxGeometry(Math.hypot(dx, dy), 0.065, 0.08),
          materials.slateCharcoal,
          [(x1 + x2) / 2, (y1 + y2) / 2, 5.08],
          [0, 0, Math.atan2(dy, dx)],
        ),
      );
    };
    const diagonalBars: Array<[number, number, number, number]> = [
      [-4.28, 5.35, -3.16, 3.85],
      [-3.16, 5.35, -4.28, 3.85],
      [-4.28, 3.85, -3.16, 2.35],
      [-3.16, 3.85, -4.28, 2.35],
      [-4.28, 2.35, -3.16, 0.65],
      [-3.16, 2.35, -4.28, 0.65],
    ];
    diagonalBars.forEach((bar) => addDiagonalBar(...bar));

    roofCutawayGroup.add(
      makeMesh(new THREE.BoxGeometry(3.15, 1.85, 0.25), materials.whitePlaster, [-1.52, 4.55, 4.92]),
      makeMesh(new THREE.BoxGeometry(2.65, 1.45, 0.3), materials.slateCharcoal, [-1.55, 4.58, 4.96]),
      makeMesh(new THREE.BoxGeometry(1.75, 0.95, 0.34), materials.woodCladding, [-1.42, 4.65, 4.99]),
      makeMesh(new THREE.BoxGeometry(3.85, 1.45, 0.24), materials.whitePlaster, [1.95, 4.35, 4.85]),
      makeMesh(new THREE.BoxGeometry(2.35, 0.62, 0.28), materials.darkTrim, [2.72, 4.78, 4.88]),
      makeMesh(new THREE.BoxGeometry(1.35, 0.92, 0.3), materials.woodCladding, [3.22, 4.08, 4.9]),
      makeMesh(new THREE.BoxGeometry(0.2, 0.95, 10.2), materials.whitePlaster, [-4.1, 4.15, -0.2]),
      makeMesh(new THREE.BoxGeometry(8.2, 0.95, 0.2), materials.whitePlaster, [-0.1, 4.15, -5.2]),
      makeMesh(new THREE.BoxGeometry(0.2, 0.95, 7.2), materials.whitePlaster, [3.85, 4.15, -1.6]),
      makeMesh(new THREE.CylinderGeometry(0.55, 0.55, 1.05, 24), materials.waterTankWhite, [-2.55, 4.35, 2.2]),
      makeMesh(new THREE.CylinderGeometry(0.32, 0.35, 0.12, 20), materials.darkTrim, [-2.55, 4.92, 2.2]),
    );
    for (let index = 0; index < 3; index++) {
      roofCutawayGroup.add(
        makeMesh(
          new THREE.BoxGeometry(0.14, 1.75, 0.14),
          materials.terracottaAccent,
          [0.55 + index * 0.26, 4.38, 4.98],
          [0, 0, 0.56],
        ),
      );
    }
    stageGroups.facadeDetails.add(
      makeMesh(new THREE.BoxGeometry(1.06, 1.54, 0.28), materials.teakFurniture, [-2.25, 2.1, 4.84]),
      makeMesh(new THREE.BoxGeometry(0.92, 1.38, 0.04), materials.windowGlass, [-2.25, 2.1, 4.85]),
      makeMesh(new THREE.BoxGeometry(0.05, 1.38, 0.08), materials.teakFurniture, [-2.25, 2.1, 4.86]),
      makeMesh(new THREE.BoxGeometry(1.36, 2.22, 0.28), materials.teakFurniture, [1.3, 1.6, 1.35]),
      makeMesh(new THREE.BoxGeometry(1.22, 2.12, 0.08), materials.woodCladding, [1.3, 1.58, 1.36]),
      makeMesh(new THREE.BoxGeometry(0.04, 0.24, 0.08), materials.brassGold, [1.75, 1.55, 1.42]),
    );
    for (let index = 0; index < 7; index++) {
      stageGroups.facadeDetails.add(
        makeMesh(new THREE.BoxGeometry(0.9, 0.022, 0.022), materials.msGrill, [-2.25, 1.52 + index * 0.19, 4.92]),
      );
    }
  };

  const buildStage5Finishes = () => {
    stageGroups.finishes.add(
      makeMesh(new THREE.BoxGeometry(0.68, 2.88, 0.04), materials.woodCladding, [-3.08, 1.98, 4.94]),
      makeMesh(new THREE.BoxGeometry(1.05, 2.88, 0.04), materials.woodCladding, [-1.22, 1.98, 4.94]),
      makeMesh(new THREE.BoxGeometry(1.12, 0.84, 0.04), materials.woodCladding, [-2.25, 0.92, 4.94]),
      makeMesh(new THREE.BoxGeometry(1.12, 0.56, 0.04), materials.woodCladding, [-2.25, 3.14, 4.94]),
      makeMesh(new THREE.BoxGeometry(0.36, 3.12, 0.42), materials.slateCharcoal, [-0.68, 2.02, 4.96]),
      makeMesh(new THREE.BoxGeometry(5.12, 0.38, 0.44), materials.slateCharcoal, [1.69, 3.45, 4.96]),
      makeMesh(new THREE.BoxGeometry(4.65, 0.2, 3.65), materials.whitePlaster, [1.65, 3.45, 3.15]),
      makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), materials.lampGlow, [1.6, 3.34, 4.4]),
      makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), materials.lampGlow, [3.2, 3.34, 4.4]),
      makeMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), materials.lampGlow, [-1.3, 3.34, 5.05]),
    );
  };

  const buildStage6Compound = () => {
    const wallHeight = 1.65;
    const wallY = wallHeight / 2 + 0.05;
    const addWall = (size: Vector3Tuple, position: Vector3Tuple) => {
      stageGroups.compound.add(makeMesh(new THREE.BoxGeometry(...size), materials.compoundSlats, position));
    };
    addWall([0.22, wallHeight, 13.15], [-5.2, wallY, 0.17]);
    addWall([0.22, wallHeight, 13.15], [5.2, wallY, 0.17]);
    addWall([10.6, wallHeight, 0.22], [0, wallY, -6.4]);
    addWall([2.05, wallHeight, 0.22], [-4.18, wallY, 6.75]);
    addWall([1.1, wallHeight, 0.22], [4.68, wallY, 6.75]);
    const pillarCoords: Array<[number, number]> = [
      [-5.2, 6.75], [-4.35, 6.75], [-3.18, 6.75],
      [4.12, 6.75], [5.2, 6.75],
      [-5.2, 1.5], [-5.2, -3.5], [-5.2, -6.4],
      [5.2, 1.5], [5.2, -3.5], [5.2, -6.4],
      [0, -6.4],
    ];
    pillarCoords.forEach(([x, z]) => {
      stageGroups.compound.add(
        makeMesh(new THREE.BoxGeometry(0.32, wallHeight + 0.16, 0.32), materials.slateCharcoal, [x, wallY + 0.05, z]),
      );
    });
    const gate = new THREE.Group();
    const gateWidth = 4.22;
    const gateHeight = 2.65;
    const gateCenterX = 1.68;
    const gateZ = 4.76;
    gate.add(
      makeMesh(new THREE.BoxGeometry(gateWidth, 0.06, 0.05), materials.chromeSteel, [gateCenterX, 0.55 + gateHeight, gateZ]),
      makeMesh(new THREE.BoxGeometry(gateWidth, 0.05, 0.05), materials.chromeSteel, [gateCenterX, 0.55 + gateHeight * 0.52, gateZ]),
      makeMesh(new THREE.BoxGeometry(gateWidth, 0.06, 0.05), materials.chromeSteel, [gateCenterX, 0.56, gateZ]),
    );
    for (let index = 0; index <= 26; index++) {
      const x = gateCenterX - gateWidth * 0.5 + (index / 26) * gateWidth;
      const major = index % 6 === 0;
      gate.add(
        makeMesh(
          new THREE.BoxGeometry(major ? 0.045 : 0.022, gateHeight, 0.03),
          major ? materials.msGrill : materials.chromeSteel,
          [x, 0.55 + gateHeight * 0.5, gateZ],
        ),
      );
    }
    stageGroups.compound.add(gate);
  };

  buildStage4FacadeDetails();
  buildStage5Finishes();
  buildStage6Compound();

  let interiorBuilt = false;
  const ensureInteriorBuilt = () => {
    if (interiorBuilt) return;
    interiorBuilt = true;
    const floorY = 0.5;
    const addInteriorMesh = (
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      position: Vector3Tuple,
      rotation: Vector3Tuple = [0, 0, 0],
    ) => stageGroups.interior.add(makeMesh(geometry, material, position, rotation));
    const box = (size: Vector3Tuple, material: THREE.Material, position: Vector3Tuple, rotation?: Vector3Tuple) =>
      addInteriorMesh(new THREE.BoxGeometry(...size), material, position, rotation);

    box([2.1, 0.015, 2.7], materials.accentCushion, [-2.25, floorY + 0.01, 1.9]);
    box([0.85, 0.42, 2.4], materials.sofaFabric, [-3.45, floorY + 0.21, 2.1]);
    box([0.18, 0.82, 2.4], materials.sofaFabric, [-3.8, floorY + 0.41, 2.1]);
    box([1.65, 0.42, 0.85], materials.sofaFabric, [-3.05, floorY + 0.21, 3.25]);
    box([0.15, 0.35, 0.35], materials.accentCushion, [-3.65, floorY + 0.55, 1.4], [0, 0.2, -0.2]);
    box([0.15, 0.35, 0.35], materials.accentCushion, [-3.65, floorY + 0.55, 2.5], [0, -0.1, -0.2]);
    box([0.65, 0.36, 1.15], materials.teakFurniture, [-2.35, floorY + 0.18, 2.05]);
    box([0.42, 0.48, 1.85], materials.cabinetWalnut, [-0.95, floorY + 0.24, 2.15]);
    box([0.06, 0.78, 1.35], materials.darkTrim, [-0.76, floorY + 1.25, 2.15]);

    box([0.95, 0.75, 0.55], materials.teakFurniture, [0.35, floorY + 0.375, -0.82]);
    box([0.85, 0.95, 0.45], materials.woodCladding, [0.35, floorY + 1.22, -0.86]);
    addInteriorMesh(new THREE.CylinderGeometry(0.08, 0.14, 0.42, 16), materials.brassGold, [0.12, floorY + 0.96, -0.72]);
    addInteriorMesh(new THREE.CylinderGeometry(0.08, 0.14, 0.42, 16), materials.brassGold, [0.58, floorY + 0.96, -0.72]);
    addInteriorMesh(new THREE.SphereGeometry(0.11, 16, 16), materials.brassGold, [0.35, floorY + 0.92, -0.8]);

    box([2.45, 0.84, 0.62], materials.cabinetCream, [2.48, floorY + 0.42, 0.92]);
    box([2.5, 0.05, 0.66], materials.graniteCounter, [2.48, floorY + 0.86, 0.92]);
    box([0.62, 0.84, 1.45], materials.cabinetCream, [3.42, floorY + 0.42, 0.25]);
    box([0.66, 0.05, 1.5], materials.graniteCounter, [3.42, floorY + 0.86, 0.25]);
    box([2.2, 0.65, 0.36], materials.cabinetWalnut, [2.55, floorY + 2.05, 1.04]);
    box([0.55, 0.03, 0.42], materials.chromeSteel, [2.05, floorY + 0.89, 0.92]);
    box([0.65, 0.05, 0.45], materials.darkTrim, [3.42, floorY + 0.9, 0.35]);
    box([0.68, 1.72, 0.68], materials.chromeSteel, [1.45, floorY + 0.86, 0.85]);

    box([1.75, 0.38, 2.05], materials.teakFurniture, [-1.25, floorY + 0.19, -4.02]);
    box([1.66, 0.18, 1.96], materials.bedSheet, [-1.25, floorY + 0.46, -4.02]);
    box([1.68, 0.19, 1.15], materials.bedBlanket, [-1.25, floorY + 0.47, -3.55]);
    box([1.8, 1.15, 0.12], materials.teakFurniture, [-1.25, floorY + 0.58, -5.02]);
    box([0.55, 0.12, 0.35], materials.bedSheet, [-1.62, floorY + 0.59, -4.75]);
    box([0.55, 0.12, 0.35], materials.bedSheet, [-0.88, floorY + 0.59, -4.75]);
    box([1.45, 2.1, 0.55], materials.cabinetWalnut, [-3.15, floorY + 1.05, -2.62]);

    box([1.65, 0.38, 2], materials.teakFurniture, [2.15, floorY + 0.19, -4.05]);
    box([1.56, 0.18, 1.92], materials.bedSheet, [2.15, floorY + 0.46, -4.05]);
    box([1.58, 0.19, 1.1], materials.accentCushion, [2.15, floorY + 0.47, -3.58]);
    box([1.72, 1.08, 0.12], materials.teakFurniture, [2.15, floorY + 0.55, -5.02]);
    box([0.52, 0.12, 0.34], materials.bedSheet, [1.8, floorY + 0.59, -4.76]);
    box([0.52, 0.12, 0.34], materials.bedSheet, [2.5, floorY + 0.59, -4.76]);
    box([0.55, 2.05, 1.35], materials.cabinetCream, [0.42, floorY + 1.02, -4.25]);
    box([0.55, 0.75, 1.05], materials.teakFurniture, [3.42, floorY + 0.375, -2.95]);

    box([0.45, 0.42, 0.58], materials.waterTankWhite, [-3.65, floorY + 0.21, -4.72]);
    box([0.55, 0.78, 0.45], materials.cabinetWalnut, [-2.85, floorY + 0.39, -4.82]);
    addInteriorMesh(new THREE.CylinderGeometry(0.18, 0.14, 0.12, 16), materials.waterTankWhite, [-2.85, floorY + 0.82, -4.82]);
    box([0.45, 0.42, 0.58], materials.waterTankWhite, [3.45, floorY + 0.21, -1.82]);
    box([0.55, 0.78, 0.45], materials.cabinetCream, [2.65, floorY + 0.39, -1.92]);
    addInteriorMesh(new THREE.CylinderGeometry(0.18, 0.14, 0.12, 16), materials.waterTankWhite, [2.65, floorY + 0.82, -1.92]);
  };

  const stageDescriptions = [
    { max: 0.18, title: "Stage 1: Empty Reddish-Brown Residential Plot (1,495 Sq.Ft.)" },
    { max: 0.36, title: "Stage 2: Excavation, Concrete Plinth & Submersible CRI Bore" },
    { max: 0.58, title: "Stage 3: RCC Columns, Brick Masonry & Roof Slab" },
    { max: 0.78, title: "Stage 4: Staircase, Geometric X-Lattice Tower & Parapet" },
    { max: 0.92, title: "Stage 5: Teak Wood Cladding, Slate Portico & Exterior Finishes" },
    { max: 1.01, title: "Stage 6: Four-Side Compound Wall, MS Gate & Final Reveal" },
  ];

  let currentMode: HouseExperienceMode = "construction";
  let selectedRoom: HouseRoomKey = "living";
  let constructionTime = 0;
  let constructionPlaying = true;
  let evening = false;
  let freeWalk = false;
  let disposed = false;
  let compiled = false;
  let frameId = 0;
  let frameScheduled = false;
  let pageVisible = document.visibilityState === "visible";
  let canvasVisible = true;
  let pinUpdateTime = 0;
  let pinsAreActive = false;
  let cameraTween: {
    startPosition: THREE.Vector3;
    endPosition: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    elapsed: number;
    duration: number;
  } | null = null;
  const walk = {
    yaw: 0,
    pitch: 0,
    keys: new Set<string>(),
    joystickX: 0,
    joystickY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  };
  const preferredReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new THREE.Clock();

  const canRender = () => compiled && !disposed && pageVisible && canvasVisible;
  const cancelFrame = () => {
    if (!frameScheduled) return;
    cancelAnimationFrame(frameId);
    frameScheduled = false;
  };
  const scheduleFrame = () => {
    if (!canRender() || frameScheduled) return;
    frameScheduled = true;
    frameId = requestAnimationFrame(animate);
  };

  const setGroupScaleY = (group: THREE.Group, value: number) => {
    const clamped = THREE.MathUtils.clamp(value, 0, 1);
    group.visible = clamped > 0.001;
    group.scale.y = Math.max(0.001, clamped);
  };

  const applyConstructionProgress = (value: number) => {
    const progress = THREE.MathUtils.clamp(value, 0, 1);
    stageGroups.site.visible = true;
    setGroupScaleY(stageGroups.foundation, (progress - 0.14) / 0.2);
    setGroupScaleY(stageGroups.structure, (progress - 0.32) / 0.24);
    setGroupScaleY(stageGroups.facadeDetails, (progress - 0.54) / 0.22);
    setGroupScaleY(stageGroups.finishes, (progress - 0.74) / 0.16);
    setGroupScaleY(stageGroups.compound, (progress - 0.88) / 0.12);
    setPlastered(progress >= 0.74);
    renderer.shadowMap.needsUpdate = true;
    if (currentMode === "construction") {
      const paced = THREE.MathUtils.lerp(progress, THREE.MathUtils.smoothstep(progress, 0, 1), 0.6);
      const angle = THREE.MathUtils.lerp(-0.68, 0.38, paced);
      const radius = THREE.MathUtils.lerp(18.5, 15.2, paced);
      const height = THREE.MathUtils.lerp(8.5, 4.4, paced);
      camera.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
      controls.target.set(0, THREE.MathUtils.lerp(0.8, 2.35, paced), 0.5);
      camera.lookAt(controls.target);
      controls.update();
    }
  };

  const flyCameraTo = (position: Vector3Tuple, target: Vector3Tuple, duration = 1.05) => {
    cameraTween = {
      startPosition: camera.position.clone(),
      endPosition: new THREE.Vector3(...position),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...target),
      elapsed: 0,
      duration: preferredReducedMotion ? 0 : duration,
    };
    scheduleFrame();
  };

  const selectRoom = (room: HouseRoomKey) => {
    const config = roomConfigs[room];
    if (!config) return;
    ensureInteriorBuilt();
    if (freeWalk) setFreeWalk(false);
    selectedRoom = room;
    flyCameraTo(config.cameraPosition, config.target, 0.95);
  };

  const applyLighting = () => {
    const backdrop = evening ? "#0B152B" : "#C8DCF0";
    const indoors = currentMode === "interior" || currentMode === "dollhouse";
    const room = indoors ? 1.3 : 1;
    scene.background = new THREE.Color(backdrop);
    if (scene.fog instanceof THREE.FogExp2) scene.fog.color.set(backdrop);
    skyUniforms.uHorizon.value.set(evening ? "#1C2C50" : "#C8DCF0");
    skyUniforms.uZenith.value.set(evening ? "#050B1B" : "#4F8FD0");
    scene.environmentIntensity = evening ? 0.14 : 0.5;
    hemiLight.color.set(evening ? "#3A5385" : "#EBF4FF");
    hemiLight.groundColor.set(evening ? "#2B1B12" : "#8A563B");
    hemiLight.intensity = evening ? 0.4 : 0.6;
    sunLight.color.set(evening ? "#7393D6" : "#FFEBCB");
    sunLight.intensity = evening ? 0.5 : 2.3;
    pointLights.portico1.intensity = evening ? 3.2 : 1.2;
    pointLights.portico2.intensity = evening ? 3 : 1.1;
    pointLights.facade.intensity = evening ? 2.8 : 0.9;
    pointLights.living.intensity = (evening ? 2.6 : 1.3) * room;
    pointLights.bedroom1.intensity = (evening ? 2.1 : 1.1) * room;
    pointLights.bedroom2.intensity = (evening ? 2.1 : 1.1) * room;
    pointLights.pooja.intensity = (evening ? 2.2 : 1.2) * room;
    pointLights.kitchen.intensity = (evening ? 2.1 : 0.9) * room;
    materials.windowGlass.emissiveIntensity = evening ? 0.55 : 0;
    materials.lampGlow.emissiveIntensity = evening ? 2.4 : 0.4;
    renderer.toneMappingExposure = evening ? 1.18 : indoors ? 1.12 : 1.05;
  };

  const setLighting = (isEvening: boolean) => {
    evening = isEvening;
    applyLighting();
    scheduleFrame();
  };

  const setFreeWalk = (enabled: boolean) => {
    freeWalk = enabled;
    walk.keys.clear();
    walk.dragging = false;
    walk.joystickX = 0;
    walk.joystickY = 0;
    controls.enabled = !enabled;
    if (!enabled) {
      const direction = new THREE.Vector3();
      camera.getWorldDirection(direction);
      controls.target.copy(camera.position).add(direction.multiplyScalar(2.5));
      controls.update();
      scheduleFrame();
      return;
    }

    cameraTween = null;
    if (camera.position.z > 6.5 || camera.position.y > 4) {
      camera.position.set(1.3, 1.72, 2.6);
      walk.yaw = 0.25;
      walk.pitch = -0.04;
    } else {
      camera.position.y = 1.72;
      const direction = new THREE.Vector3();
      camera.getWorldDirection(direction);
      walk.yaw = Math.atan2(-direction.x, -direction.z);
      walk.pitch = Math.asin(THREE.MathUtils.clamp(direction.y, -0.8, 0.8));
    }
    scheduleFrame();
  };

  const setMode = (mode: HouseExperienceMode) => {
    currentMode = mode;
    applyLighting();
    renderer.shadowMap.needsUpdate = true;
    if (mode === "dollhouse") pinUpdateTime = 0;
    if (mode !== "interior" && freeWalk) setFreeWalk(false);
    if (mode === "construction") {
      roofCutawayGroup.visible = true;
      stageGroups.interior.visible = false;
      controls.maxPolarAngle = Math.PI * 0.485;
      if (constructionTime >= constructionDuration) constructionTime = 0;
      constructionPlaying = true;
      applyConstructionProgress(constructionTime / constructionDuration);
      scheduleFrame();
      return;
    }

    constructionTime = constructionDuration;
    constructionPlaying = false;
    applyConstructionProgress(1);
    ensureInteriorBuilt();
    stageGroups.interior.visible = true;

    if (mode === "exterior") {
      roofCutawayGroup.visible = true;
      controls.maxPolarAngle = Math.PI * 0.485;
      flyCameraTo(cameraPresets.hero.position, cameraPresets.hero.target);
    } else if (mode === "interior") {
      roofCutawayGroup.visible = true;
      controls.maxPolarAngle = Math.PI * 0.55;
      selectRoom("living");
    } else {
      roofCutawayGroup.visible = false;
      controls.maxPolarAngle = Math.PI * 0.48;
      flyCameraTo(dollhouseCamera.position, dollhouseCamera.target);
    }
    scheduleFrame();
  };

  const setDollhouseTop = (top: boolean) => {
    if (currentMode !== "dollhouse") setMode("dollhouse");
    const view = top ? topCamera : dollhouseCamera;
    flyCameraTo(view.position, view.target);
  };

  const resetCamera = () => {
    if (currentMode === "dollhouse") setDollhouseTop(false);
    else if (currentMode === "interior") selectRoom("living");
    else setMode("exterior");
  };

  const isBlocked = (x: number, z: number) => {
    const radius = 0.32;
    return collisionBoxes.some(
      (box) =>
        x + radius > box.minX &&
        x - radius < box.maxX &&
        z + radius > box.minZ &&
        z - radius < box.maxZ,
    );
  };

  const updateFreeWalk = (delta: number) => {
    if (!freeWalk) return;
    const speed = 3.2 * delta;
    let forward = 0;
    let strafe = 0;
    if (walk.keys.has("KeyW") || walk.keys.has("ArrowUp")) forward += 1;
    if (walk.keys.has("KeyS") || walk.keys.has("ArrowDown")) forward -= 1;
    if (walk.keys.has("KeyA") || walk.keys.has("ArrowLeft")) strafe -= 1;
    if (walk.keys.has("KeyD") || walk.keys.has("ArrowRight")) strafe += 1;
    forward -= walk.joystickY;
    strafe += walk.joystickX;

    if (Math.abs(forward) > 0.01 || Math.abs(strafe) > 0.01) {
      const sinYaw = Math.sin(walk.yaw);
      const cosYaw = Math.cos(walk.yaw);
      const dx = (-sinYaw * forward + cosYaw * strafe) * speed;
      const dz = (-cosYaw * forward - sinYaw * strafe) * speed;
      const nextX = camera.position.x + dx;
      const nextZ = camera.position.z + dz;
      if (!isBlocked(nextX, camera.position.z)) camera.position.x = nextX;
      if (!isBlocked(camera.position.x, nextZ)) camera.position.z = nextZ;
    }

    camera.position.y = 1.72;
    camera.quaternion.setFromEuler(new THREE.Euler(walk.pitch, walk.yaw, 0, "YXZ"));
  };

  const updatePlanPins = (now: number) => {
    if (currentMode !== "dollhouse") {
      if (pinsAreActive) {
        pinsAreActive = false;
        callbacks.onPinsChange([]);
      }
      return;
    }
    pinsAreActive = true;
    if (now - pinUpdateTime < 100) return;
    pinUpdateTime = now;
    const width = container.clientWidth;
    const height = container.clientHeight;
    const pins = (Object.keys(roomConfigs) as HouseRoomKey[]).map((key) => {
      const projected = roomConfigs[key].pin.clone().project(camera);
      return {
        key,
        left: (projected.x * 0.5 + 0.5) * width,
        top: (-projected.y * 0.5 + 0.5) * height,
        visible: projected.z < 1 && projected.x >= -1.2 && projected.x <= 1.2 && projected.y >= -1.2 && projected.y <= 1.2,
      };
    });
    callbacks.onPinsChange(pins);
  };

  const onResize = () => {
    const nextIsMobile = window.innerWidth < 760;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, nextIsMobile ? 1 : 1.25));
    renderer.setSize(width, height);
    sunLight.shadow.mapSize.set(nextIsMobile ? 1024 : 2048, nextIsMobile ? 1024 : 2048);
    sunLight.shadow.map?.dispose();
    sunLight.shadow.map = null;
    scheduleFrame();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!freeWalk) return;
    walk.dragging = true;
    walk.lastX = event.clientX;
    walk.lastY = event.clientY;
    renderer.domElement.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!freeWalk || !walk.dragging) return;
    const dx = event.clientX - walk.lastX;
    const dy = event.clientY - walk.lastY;
    walk.lastX = event.clientX;
    walk.lastY = event.clientY;
    walk.yaw -= dx * 0.0042;
    walk.pitch = THREE.MathUtils.clamp(walk.pitch - dy * 0.0038, -0.75, 0.75);
    scheduleFrame();
  };
  const onPointerEnd = () => {
    walk.dragging = false;
    scheduleFrame();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!freeWalk || event.repeat) return;
    const target = event.target;
    if (target instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
      event.preventDefault();
      walk.keys.add(event.code);
      scheduleFrame();
    }
  };
  const onKeyUp = (event: KeyboardEvent) => {
    walk.keys.delete(event.code);
    scheduleFrame();
  };
  const onVisibilityChange = () => {
    pageVisible = document.visibilityState === "visible";
    if (pageVisible) {
      clock.getDelta();
      scheduleFrame();
    } else {
      cancelFrame();
    }
  };
  const onIntersectionChange: IntersectionObserverCallback = (entries) => {
    canvasVisible = entries[0]?.isIntersecting ?? true;
    if (canvasVisible) {
      clock.getDelta();
      scheduleFrame();
    } else {
      cancelFrame();
    }
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    callbacks.onError("The WebGL graphics context was lost. Reload this page or try a browser with hardware acceleration enabled.");
  };
  const cancelCameraTween = () => {
    cameraTween = null;
  };
  const onControlsStart = () => {
    cancelCameraTween();
    scheduleFrame();
  };
  const onControlsChange = () => scheduleFrame();

  const animate = (now: number) => {
    frameScheduled = false;
    if (!canRender()) return;
    const delta = Math.min(clock.getDelta(), 0.05);

    if (currentMode === "construction" && constructionPlaying) {
      constructionTime = Math.min(constructionDuration, constructionTime + delta);
      const progress = constructionTime / constructionDuration;
      applyConstructionProgress(progress);
      if (progress >= 1) {
        constructionPlaying = false;
        setMode("exterior");
        callbacks.onComplete();
      }
    }

    if (cameraTween) {
      cameraTween.elapsed += delta;
      const rawProgress = cameraTween.duration === 0
        ? 1
        : THREE.MathUtils.clamp(cameraTween.elapsed / cameraTween.duration, 0, 1);
      const eased = rawProgress < 0.5
        ? 4 * rawProgress * rawProgress * rawProgress
        : 1 - Math.pow(-2 * rawProgress + 2, 3) / 2;
      const { startPosition, endPosition } = cameraTween;
      camera.position.lerpVectors(startPosition, endPosition, eased);
      const startRadius = Math.hypot(startPosition.x, startPosition.z);
      const endRadius = Math.hypot(endPosition.x, endPosition.z);
      if (startRadius > 7.5 && endRadius > 7.5) {
        const startAngle = Math.atan2(startPosition.x, startPosition.z);
        const difference = Math.atan2(endPosition.x, endPosition.z) - startAngle;
        const angle = startAngle + Math.atan2(Math.sin(difference), Math.cos(difference)) * eased;
        const radius = THREE.MathUtils.lerp(startRadius, endRadius, eased);
        camera.position.x = Math.sin(angle) * radius;
        camera.position.z = Math.cos(angle) * radius;
      }
      controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, eased);
      if (rawProgress >= 1) cameraTween = null;
    }

    const freeWalkIsMoving = freeWalk && (
      walk.keys.size > 0 ||
      Math.abs(walk.joystickX) > 0.01 ||
      Math.abs(walk.joystickY) > 0.01 ||
      walk.dragging
    );
    if (freeWalk) updateFreeWalk(delta);
    else controls.update();
    updatePlanPins(now);
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
    if (
      (currentMode === "construction" && constructionPlaying) ||
      cameraTween !== null ||
      freeWalkIsMoving
    ) {
      scheduleFrame();
    }
  };

  const observer = typeof ResizeObserver !== "undefined"
    ? new ResizeObserver(onResize)
    : null;
  const visibilityObserver = typeof IntersectionObserver !== "undefined"
    ? new IntersectionObserver(onIntersectionChange, { rootMargin: "120px" })
    : null;
  observer?.observe(container);
  visibilityObserver?.observe(container);
  window.addEventListener("resize", onResize);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  document.addEventListener("visibilitychange", onVisibilityChange);
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);
  controls.addEventListener("start", onControlsStart);
  controls.addEventListener("change", onControlsChange);

  const setConstructionProgress = (progress: number) => {
    constructionTime = THREE.MathUtils.clamp(progress, 0, 1) * constructionDuration;
    applyConstructionProgress(progress);
    scheduleFrame();
  };
  const controller: HouseExperienceController = {
    setMode,
    setConstructionProgress,
    setConstructionPlaying: (playing) => {
      constructionPlaying = playing;
      scheduleFrame();
    },
    setLighting,
    setCameraPreset: (preset) => {
      flyCameraTo(cameraPresets[preset].position, cameraPresets[preset].target, 1.35);
    },
    setDollhouseTop,
    selectRoom,
    setFreeWalk,
    setJoystick: (x, y) => {
      walk.joystickX = THREE.MathUtils.clamp(x, -1, 1);
      walk.joystickY = THREE.MathUtils.clamp(y, -1, 1);
      scheduleFrame();
    },
    resetCamera,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      cancelFrame();
      observer?.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controls.removeEventListener("start", onControlsStart);
      controls.removeEventListener("change", onControlsChange);
      controls.dispose();
      const geometries = new Set<THREE.BufferGeometry>();
      const usedMaterials = new Set<THREE.Material>();
      const usedTextures = new Set<THREE.Texture>(Object.values(textures));
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh)) return;
        geometries.add(object.geometry);
        const materialList = Array.isArray(object.material) ? object.material : [object.material];
        materialList.forEach((material) => {
          Object.values(material).forEach((value) => {
            if (value instanceof THREE.Texture) usedTextures.add(value);
          });
          usedMaterials.add(material);
        });
      });
      // Some materials may be swapped off their meshes at this moment.
      Object.values(materials).forEach((material) => usedMaterials.add(material));
      environmentTarget.dispose();
      geometries.forEach((geometry) => geometry.dispose());
      usedMaterials.forEach((material) => material.dispose());
      usedTextures.forEach((texture) => texture.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      callbacks.onPinsChange([]);
    },
  };

  // Build the interior up front so its shaders compile now, not on the first visit indoors.
  ensureInteriorBuilt();
  // Combine pieces that share a material, keeping each construction stage separate.
  const gates = stageGroups.compound.children.filter((child) => child instanceof THREE.Group);
  [...Object.values(stageGroups), roofCutawayGroup, ...gates].forEach((group) => mergeGroupMeshes(group as THREE.Group));
  plasterFaces = stageGroups.structure.children.filter(
    (child): child is THREE.Mesh => child instanceof THREE.Mesh && child.userData.plaster === true,
  );
  stageGroups.interior.visible = false;
  applyConstructionProgress(0);
  constructionTime = 0;
  // Shaders compile in the background; the build sequence starts once they are ready.
  const start = () => {
    if (disposed) return;
    compiled = true;
    renderer.shadowMap.needsUpdate = true;
    clock.getDelta();
    scheduleFrame();
  };
  renderer.compileAsync(scene, camera).then(start, start);
  return controller;
}
