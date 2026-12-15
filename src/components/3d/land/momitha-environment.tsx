"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { brand, scenePalette } from "@/constants/brand";

const trees = [
  [-21.2, -31], [-21.2, -19], [-21.2, -7], [-21.2, 5], [-21.2, 17], [-21.2, 29],
  [-12.8, -31], [-12.8, -19], [-12.8, -7], [-12.8, 5], [-12.8, 17],
  [11.4, -31], [11.4, -19], [11.4, -7], [11.4, 5], [11.4, 17],
  [19.8, -31], [19.8, -19], [19.8, -7], [19.8, 5], [19.8, 17], [19.8, 29],
  [-45, -48], [-46, -26], [-44, -2], [-47, 20], [-43, 44],
  [44, -46], [46, -22], [45, 2], [47, 24], [43, 45],
  [-28, -57], [-8, -58], [12, -56], [30, -58], [-34, 52], [2, 52], [20, 51], [36, 53],
  [-68, -38], [-72, 14], [66, -32], [70, 20], [-4, -76], [12, 74],
] as const;

const cloudClusters = [
  [-104, 92, -84, 1.15], [-48, 112, 48, 1.2], [10, 106, -118, 1.45],
  [78, 118, 66, 1.3], [138, 94, -18, 1.1], [-158, 108, 16, 1.4],
  [-12, 74, 120, 0.95], [112, 82, 132, 1.1],
] as const;

export function MomithaEnvironment({ introPlaying }: { introPlaying: boolean }) {
  const isMobile = useMemo(() => window.matchMedia("(max-width: 760px)").matches, []);
  const grassTexture = useMemo(() => createSurfaceTexture("#4A5D34", "grass"), []);
  const soilTexture = useMemo(() => createSurfaceTexture("#806044", "soil"), []);
  const verticalRoadTexture = useMemo(() => {
    const texture = createSurfaceTexture("#252A31", "asphalt");
    texture.repeat.set(1.5, 24);
    return texture;
  }, []);
  const horizontalRoadTexture = useMemo(() => {
    const texture = createSurfaceTexture("#252A31", "asphalt");
    texture.repeat.set(10, 1.5);
    return texture;
  }, []);
  const terrainGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(340, 340, 72, 72);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;

    for (let index = 0; index < positions.count; index += 1) {
      const x = positions.getX(index);
      const z = positions.getZ(index);
      const outsideX = Math.max(0, Math.abs(x) - 48);
      const outsideZ = Math.max(0, Math.abs(z + 4) - 62);
      const blend = THREE.MathUtils.smoothstep(Math.hypot(outsideX, outsideZ), 0, 62);
      const elevation =
        Math.sin(x * 0.018) * Math.cos(z * 0.016) * 4.2 +
        Math.sin((x + z) * 0.031) * 1.4;
      positions.setY(index, -0.13 + blend * elevation);
    }

    geometry.computeVertexNormals();
    return geometry;
  }, []);

  useEffect(
    () => () => {
      terrainGeometry.dispose();
      grassTexture.dispose();
      soilTexture.dispose();
      verticalRoadTexture.dispose();
      horizontalRoadTexture.dispose();
    },
    [grassTexture, horizontalRoadTexture, soilTexture, terrainGeometry, verticalRoadTexture],
  );

  return (
    <group>
      <SkyDome />
      <ambientLight intensity={0.72} />
      <hemisphereLight
        args={[scenePalette.skyMid, scenePalette.land, 0.92]}
        position={[0, 120, 0]}
      />
      <directionalLight
        castShadow
        color={scenePalette.skyHorizon}
        intensity={2.25}
        position={[-72, 115, -76]}
        shadow-bias={-0.0002}
        shadow-mapSize={isMobile ? [768, 768] : [1280, 1280]}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />
      <directionalLight
        color={scenePalette.skyMid}
        intensity={0.48}
        position={[65, 48, 72]}
      />

      <mesh
        geometry={terrainGeometry}
        rotation={[0, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial map={grassTexture} color="#FFFFFF" roughness={0.96} />
      </mesh>

      <mesh position={[-0.5, -0.055, -4]} receiveShadow>
        <boxGeometry args={[75.8, 0.16, 94.2]} />
        <meshStandardMaterial map={soilTexture} color="#FFFFFF" roughness={0.92} />
      </mesh>

      <Roadway x={-17} z={2} width={7.6} length={102} texture={verticalRoadTexture} />
      <Roadway x={15.6} z={-6.5} width={7.6} length={74} texture={verticalRoadTexture} />
      <Roadway x={-0.7} z={30.8} width={43} length={7.2} horizontal texture={horizontalRoadTexture} />
      <Roadway x={-0.7} z={-43.2} width={40.2} length={5.8} horizontal texture={horizontalRoadTexture} />

      <Perimeter />
      <EntranceGate />
      <Trees />
      <Hills />
      <CloudBank introPlaying={introPlaying} />
    </group>
  );
}

function SkyDome() {
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(scenePalette.skyZenith) },
      uMid: { value: new THREE.Color(scenePalette.skyMid) },
      uHorizon: { value: new THREE.Color(scenePalette.skyHorizon) },
    }),
    [],
  );

  return (
    <mesh scale={420}>
      <sphereGeometry args={[1, 36, 24]} />
      <shaderMaterial
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        vertexShader={`
          varying vec3 vPosition;
          void main() {
            vPosition = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uZenith;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          varying vec3 vPosition;
          void main() {
            float height = clamp(normalize(vPosition).y, 0.0, 1.0);
            vec3 color = mix(uHorizon, uMid, smoothstep(0.0, 0.34, height));
            color = mix(color, uZenith, smoothstep(0.34, 0.95, height));
            gl_FragColor = vec4(color, 1.0);
          }
        `}
      />
    </mesh>
  );
}

function Roadway({
  x,
  z,
  width,
  length,
  horizontal = false,
  texture,
}: {
  x: number;
  z: number;
  width: number;
  length: number;
  horizontal?: boolean;
  texture: THREE.Texture;
}) {
  const dashCount = Math.max(5, Math.floor((horizontal ? width : length) / 5));

  return (
    <group>
      <mesh position={[x, 0.07, z]} receiveShadow>
        <boxGeometry args={[width, 0.12, length]} />
        <meshStandardMaterial map={texture} color="#FFFFFF" roughness={0.9} />
      </mesh>
      {Array.from({ length: dashCount }, (_, index) => {
        const distance = -((horizontal ? width : length) / 2) + 2.4 + index * 5;
        const position: [number, number, number] = horizontal
          ? [x + distance, 0.137, z]
          : [x, 0.137, z + distance];
        const args: [number, number, number] = horizontal ? [2.4, 0.025, 0.14] : [0.14, 0.025, 2.4];

        return (
          <mesh key={index} position={position}>
            <boxGeometry args={args} />
            <meshBasicMaterial color={scenePalette.roadMarking} />
          </mesh>
        );
      })}
      <mesh
        position={horizontal ? [x, 0.08, z - length / 2 - 0.12] : [x - width / 2 - 0.12, 0.08, z]}
        receiveShadow
      >
        <boxGeometry args={horizontal ? [width, 0.18, 0.24] : [0.24, 0.18, length]} />
        <meshStandardMaterial color={scenePalette.curb} roughness={0.78} />
      </mesh>
      <mesh
        position={horizontal ? [x, 0.08, z + length / 2 + 0.12] : [x + width / 2 + 0.12, 0.08, z]}
        receiveShadow
      >
        <boxGeometry args={horizontal ? [width, 0.18, 0.24] : [0.24, 0.18, length]} />
        <meshStandardMaterial color={scenePalette.curb} roughness={0.78} />
      </mesh>
    </group>
  );
}

function Perimeter() {
  const wallColor = scenePalette.curb;

  return (
    <group>
      <mesh position={[0, 0.48, -49.6]} castShadow receiveShadow>
        <boxGeometry args={[74, 0.95, 0.4]} />
        <meshStandardMaterial color={wallColor} roughness={0.78} />
      </mesh>
      <mesh position={[-37.4, 0.48, -4]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.95, 91.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.78} />
      </mesh>
      <mesh position={[36.4, 0.48, -4]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.95, 91.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.78} />
      </mesh>
      <mesh position={[-29.6, 0.48, 41.6]} castShadow receiveShadow>
        <boxGeometry args={[15.6, 0.95, 0.4]} />
        <meshStandardMaterial color={wallColor} roughness={0.78} />
      </mesh>
      <mesh position={[12.1, 0.48, 41.6]} castShadow receiveShadow>
        <boxGeometry args={[48.6, 0.95, 0.4]} />
        <meshStandardMaterial color={wallColor} roughness={0.78} />
      </mesh>
    </group>
  );
}

function EntranceGate() {
  return (
    <group>
      {[-21.4, -12.6].map((x) => (
        <group key={x} position={[x, 0, 41.6]}>
          <mesh position={[0, 1.65, 0]} castShadow>
            <boxGeometry args={[1.1, 3.3, 1.1]} />
            <meshStandardMaterial color={scenePalette.curb} roughness={0.62} />
          </mesh>
          <mesh position={[0, 3.75, 0]} castShadow>
            <boxGeometry args={[1.35, 0.26, 1.35]} />
            <meshStandardMaterial color={brand.colors.gold} metalness={0.18} roughness={0.45} />
          </mesh>
        </group>
      ))}
      <mesh position={[-17, 3.72, 41.6]} castShadow>
        <boxGeometry args={[10.2, 0.68, 0.92]} />
        <meshStandardMaterial color={brand.colors.deepNavy} roughness={0.56} />
      </mesh>
    </group>
  );
}

function Trees() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const branchRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);
  const crownLeftRef = useRef<THREE.InstancedMesh>(null);
  const crownRightRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const treeData = useMemo(
    () =>
      trees.map(([x, z], index) => ({
        x,
        z,
        scale: Math.abs(x) < 35 && Math.abs(z) < 39 ? 0.72 : 1.08 + (index % 4) * 0.12,
        rotation: index * 0.44,
      })),
    [],
  );

  useEffect(() => {
    const instances = [
      trunkRef.current,
      branchRef.current,
      crownRef.current,
      crownLeftRef.current,
      crownRightRef.current,
    ];
    if (instances.some((instance) => !instance)) return;

    treeData.forEach(({ x, z, scale, rotation }, index) => {
      const place = (
        mesh: THREE.InstancedMesh,
        offset: [number, number, number],
        meshScale: [number, number, number],
        rotationZ = 0,
      ) => {
        const [offsetX, offsetY, offsetZ] = offset;
        const rotatedX = offsetX * Math.cos(rotation) + offsetZ * Math.sin(rotation);
        const rotatedZ = -offsetX * Math.sin(rotation) + offsetZ * Math.cos(rotation);
        dummy.position.set(x + rotatedX, offsetY * scale, z + rotatedZ);
        dummy.rotation.set(0, rotation, rotationZ);
        dummy.scale.set(
          meshScale[0] * scale,
          meshScale[1] * scale,
          meshScale[2] * scale,
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      };

      place(trunkRef.current!, [0, 1.25, 0], [0.8, 1.35, 0.8]);
      place(branchRef.current!, [0, 2.05, 0], [0.55, 0.65, 0.55], 0.72);
      place(crownRef.current!, [0, 3.05, 0], [1.3, 1.35, 1.15]);
      place(crownLeftRef.current!, [-0.62, 3.35, 0.08], [0.88, 0.92, 0.86]);
      place(crownRightRef.current!, [0.58, 3.28, -0.26], [0.8, 0.84, 0.8]);
    });

    instances.forEach((instance) => {
      instance!.instanceMatrix.needsUpdate = true;
      instance!.computeBoundingSphere();
    });
  }, [dummy, treeData]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treeData.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.34, 2.5, 7]} />
        <meshStandardMaterial color={scenePalette.treeTrunk} roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={branchRef} args={[undefined, undefined, treeData.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.18, 1.6, 6]} />
        <meshStandardMaterial color={scenePalette.treeTrunk} roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, treeData.length]} castShadow>
        <icosahedronGeometry args={[1.25, 2]} />
        <meshStandardMaterial color={scenePalette.foliage} roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={crownLeftRef} args={[undefined, undefined, treeData.length]} castShadow>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial color={scenePalette.foliageLight} roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={crownRightRef} args={[undefined, undefined, treeData.length]} castShadow>
        <icosahedronGeometry args={[0.95, 2]} />
        <meshStandardMaterial color={scenePalette.foliage} roughness={0.86} />
      </instancedMesh>
    </group>
  );
}

function createSurfaceTexture(baseColor: string, type: "grass" | "soil" | "asphalt") {
  const resolution = 256;
  const canvas = document.createElement("canvas");
  canvas.width = resolution;
  canvas.height = resolution;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create the procedural surface texture.");

  const base = new THREE.Color(baseColor);
  const image = context.createImageData(resolution, resolution);
  let seed = type === "grass" ? 8731 : type === "soil" ? 4139 : 2819;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let index = 0; index < image.data.length; index += 4) {
    const noise = (random() - 0.5) * (type === "asphalt" ? 18 : 30);
    image.data[index] = THREE.MathUtils.clamp(base.r * 255 + noise, 0, 255);
    image.data[index + 1] = THREE.MathUtils.clamp(base.g * 255 + noise, 0, 255);
    image.data[index + 2] = THREE.MathUtils.clamp(base.b * 255 + noise, 0, 255);
    image.data[index + 3] = 255;
  }
  context.putImageData(image, 0, 0);

  if (type !== "asphalt") {
    for (let index = 0; index < 900; index += 1) {
      const x = random() * resolution;
      const y = random() * resolution;
      context.globalAlpha = 0.12 + random() * 0.2;
      context.strokeStyle =
        type === "grass"
          ? random() > 0.5
            ? "#A0A66B"
            : "#293A25"
          : random() > 0.5
            ? "#D5B68C"
            : "#4A3828";
      context.lineWidth = type === "grass" ? 1 : 2;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + (random() - 0.5) * 3, y - 2 - random() * 5);
      context.stroke();
    }
  } else {
    context.globalAlpha = 0.1;
    context.strokeStyle = "#C4C1B8";
    for (let index = 0; index < 320; index += 1) {
      const y = random() * resolution;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(resolution, y + (random() - 0.5) * 3);
      context.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function Hills() {
  const hills = [
    [-112, -5, -105, 46, 13, 30],
    [120, -6, -78, 48, 18, 34],
    [-92, -6, 98, 56, 20, 40],
    [110, -5, 112, 52, 17, 36],
  ] as const;

  return (
    <group>
      {hills.map(([x, y, z, sx, sy, sz], index) => (
        <mesh key={index} position={[x, y, z]} scale={[sx, sy, sz]} receiveShadow>
          <sphereGeometry args={[1, 28, 20]} />
          <meshStandardMaterial
            color={index % 2 === 0 ? scenePalette.hill : scenePalette.meadow}
            roughness={0.98}
          />
        </mesh>
      ))}
    </group>
  );
}

function CloudBank({ introPlaying }: { introPlaying: boolean }) {
  return (
    <group>
      {cloudClusters.map(([x, y, z, scale], index) => (
        <CloudCluster
          key={index}
          position={[x, y, z]}
          scale={scale}
          introPlaying={introPlaying}
          index={index}
        />
      ))}
    </group>
  );
}

function CloudCluster({
  position,
  scale,
  introPlaying,
  index,
}: {
  position: [number, number, number];
  scale: number;
  introPlaying: boolean;
  index: number;
}) {
  const clusterRef = useRef<THREE.Group>(null);
  const materialRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const motionAllowed = useMemo(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  useFrame(({ camera }, delta) => {
    const cluster = clusterRef.current;
    if (!cluster) return;

    if (motionAllowed) {
      cluster.position.x += delta * (index % 2 === 0 ? 0.55 : -0.3);
      if (cluster.position.x > 205) cluster.position.x = -205;
      if (cluster.position.x < -205) cluster.position.x = 205;
    }

    const distance = camera.position.distanceTo(cluster.position);
    const opacity = introPlaying
      ? THREE.MathUtils.smoothstep(distance, 14, 46) * 0.25
      : 0.1;
    materialRefs.current.forEach((material) => {
      if (material) material.opacity = opacity;
    });
  });

  return (
    <group ref={clusterRef} position={position} scale={scale}>
      {[
        [0, 0, 0, 12],
        [-8, -1.5, -1, 9],
        [7, 0.5, 1.5, 10],
        [0.5, 2.8, 0, 8],
      ].map(([x, y, z, radius], puffIndex) => (
        <mesh key={puffIndex} position={[x, y, z]} scale={[1.45, 0.72, 1]}>
          <sphereGeometry args={[radius, 16, 12]} />
          <meshStandardMaterial
            ref={(material) => {
              materialRefs.current[puffIndex] = material;
            }}
            color={puffIndex === 2 ? scenePalette.cloudShade : scenePalette.cloud}
            transparent
            opacity={introPlaying ? 0.25 : 0.1}
            roughness={1}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
