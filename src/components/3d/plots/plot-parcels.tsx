"use client";

import { invalidate } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { brand, scenePalette } from "@/constants/brand";
import type { PlotRecord } from "@/features/projects/momitha-data";

interface PlotParcelsProps {
  plots: PlotRecord[];
  selectedPlotId: number | null;
  interactionEnabled: boolean;
  onSelectPlot: (plotId: number) => void;
}

export function PlotParcels({
  plots,
  selectedPlotId,
  interactionEnabled,
  onSelectPlot,
}: PlotParcelsProps) {
  const [hoveredPlotId, setHoveredPlotId] = useState<number | null>(null);
  const plotLabels = useMemo(() => createPlotLabels(plots), [plots]);
  const groundBump = useMemo(() => createGroundBump(), []);

  useEffect(() => () => groundBump.dispose(), [groundBump]);

  useEffect(
    () => () => {
      plotLabels.geometry.dispose();
      plotLabels.texture.dispose();
    },
    [plotLabels],
  );

  return (
    <group>
      <mesh geometry={plotLabels.geometry} renderOrder={1}>
        <meshBasicMaterial
          map={plotLabels.texture}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {plots.map((plot) => {
        const selected = plot.id === selectedPlotId;
        const hovered = plot.id === hoveredPlotId && !selected;

        return (
          <PlotParcel
            key={plot.id}
            plot={plot}
            selected={selected}
            hovered={hovered}
            interactionEnabled={interactionEnabled}
            groundBump={groundBump}
            onSelect={onSelectPlot}
            onHover={setHoveredPlotId}
          />
        );
      })}
    </group>
  );
}

const PlotParcel = memo(function PlotParcel({
  plot,
  selected,
  hovered,
  interactionEnabled,
  onSelect,
  onHover,
  groundBump,
}: {
  groundBump: THREE.Texture;
  plot: PlotRecord;
  selected: boolean;
  hovered: boolean;
  interactionEnabled: boolean;
  onSelect: (plotId: number) => void;
  onHover: (plotId: number | null) => void;
}) {
  const padMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ringMaterialRef = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    const padMaterial = padMaterialRef.current;
    const ring = ringRef.current;
    const ringMaterial = ringMaterialRef.current;
    if (!padMaterial || !ring || !ringMaterial) return;

    const padColor = new THREE.Color(
      selected
        ? brand.colors.lightGold
        : hovered
          ? scenePalette.meadowLight
          : scenePalette.soil,
    );
    const emissiveColor = new THREE.Color(selected ? brand.colors.gold : brand.colors.midnight);
    // An invisible ring would still cost a draw call, so it is only shown while needed.
    if (selected || hovered) ring.visible = true;
    const timeline = gsap.timeline({
      onUpdate: () => invalidate(),
      onComplete: () => {
        ring.visible = selected || hovered;
        invalidate();
      },
    });
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.32;

    timeline.to(
      padMaterial.color,
      { r: padColor.r, g: padColor.g, b: padColor.b, duration, ease: "power2.out" },
      0,
    );
    timeline.to(
      padMaterial.emissive,
      {
        r: emissiveColor.r,
        g: emissiveColor.g,
        b: emissiveColor.b,
        duration,
        ease: "power2.out",
      },
      0,
    );
    timeline.to(
      padMaterial,
      { emissiveIntensity: selected ? 0.34 : hovered ? 0.08 : 0, duration },
      0,
    );
    timeline.to(
      ringMaterial,
      { opacity: selected ? 0.92 : hovered ? 0.42 : 0, duration },
      0,
    );
    timeline.to(
      ring.scale,
      {
        x: selected ? 1.12 : hovered ? 1.04 : 0.82,
        y: 1,
        z: selected ? 1.12 : hovered ? 1.04 : 0.82,
        duration: duration === 0 ? 0 : 0.42,
        ease: "back.out(1.7)",
      },
      0,
    );

    return () => {
      timeline.kill();
    };
  }, [hovered, selected]);

  return (
    <group position={[plot.x, 0, plot.z]}>
      <mesh
        position={[0, 0.115, 0]}
        castShadow
        receiveShadow
        onClick={(event) => {
          if (!interactionEnabled) return;
          event.stopPropagation();
          onSelect(plot.id);
        }}
        onPointerOver={(event) => {
          if (!interactionEnabled) return;
          event.stopPropagation();
          onHover(plot.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = "";
        }}
      >
        <boxGeometry args={[plot.width - 0.3, 0.19, plot.depth - 0.3]} />
        <meshStandardMaterial
          ref={padMaterialRef}
          color={scenePalette.soil}
          bumpMap={groundBump}
          bumpScale={1.4}
          roughness={0.9}
        />
      </mesh>

      <mesh
        ref={ringRef}
        visible={false}
        position={[0, 0.22, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.82, 1, 0.82]}
      >
        <ringGeometry args={[Math.min(plot.width, plot.depth) * 0.34, Math.min(plot.width, plot.depth) * 0.38, 40]} />
        <meshBasicMaterial
          ref={ringMaterialRef}
          color={brand.colors.lightGold}
          transparent
          opacity={0}
          side={2}
          depthWrite={false}
        />
      </mesh>

      <PlotEdge width={plot.width} depth={plot.depth} selected={selected} />
    </group>
  );
});

// Height-only grain, so the hover and selection colours stay exactly as set.
function createGroundBump() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let seed = 5231;
  for (let index = 0; index < data.length; index += 4) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const value = 90 + Math.floor((seed / 4294967296) * 110);
    data.set([value, value, value, 255], index);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createPlotLabels(plots: PlotRecord[]) {
  const columns = 5;
  const rows = Math.ceil(plots.length / columns);
  const cellSize = 128;
  const canvas = document.createElement("canvas");
  canvas.width = columns * cellSize;
  canvas.height = rows * cellSize;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create the plot label texture.");

  context.textAlign = "center";
  context.textBaseline = "middle";

  plots.forEach((plot, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = column * cellSize;
    const y = row * cellSize;
    context.fillStyle = brand.colors.midnight;
    context.fillRect(x + 6, y + 24, cellSize - 12, cellSize - 48);
    context.strokeStyle = brand.colors.gold;
    context.lineWidth = 2;
    context.strokeRect(x + 6, y + 24, cellSize - 12, cellSize - 48);
    context.fillStyle = brand.colors.ivory;
    context.font = "700 20px Manrope, Arial, sans-serif";
    context.fillText(`PLOT ${plot.id}`, x + cellSize / 2, y + 49);
    context.fillStyle = brand.colors.lightGold;
    context.font = "600 15px Manrope, Arial, sans-serif";
    context.fillText(plot.brochureArea.toLocaleString("en-IN"), x + cellSize / 2, y + 79);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  plots.forEach((plot, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const u0 = column / columns;
    const u1 = (column + 1) / columns;
    const v1 = 1 - row / rows;
    const v0 = 1 - (row + 1) / rows;
    const labelWidth = Math.min(plot.width * 0.58, 7.2);
    const labelDepth = labelWidth / 1.9;
    const x0 = plot.x - labelWidth / 2;
    const x1 = plot.x + labelWidth / 2;
    const z0 = plot.z - labelDepth / 2;
    const z1 = plot.z + labelDepth / 2;
    const y = 0.34;
    const vertexOffset = positions.length / 3;

    positions.push(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0);
    uvs.push(u0, v1, u0, v0, u1, v0, u1, v1);
    indices.push(
      vertexOffset,
      vertexOffset + 1,
      vertexOffset + 2,
      vertexOffset,
      vertexOffset + 2,
      vertexOffset + 3,
    );
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return { geometry, texture };
}

// The four kerbs of a plot are one mesh, so each plot costs one draw instead of four.
function PlotEdge({
  width,
  depth,
  selected,
}: {
  width: number;
  depth: number;
  selected: boolean;
}) {
  const geometry = useMemo(() => {
    const edgeHeight = 0.15;
    const edgeThickness = 0.16;
    const sides = [
      new THREE.BoxGeometry(width, edgeHeight, edgeThickness).translate(0, 0.12, -depth / 2),
      new THREE.BoxGeometry(width, edgeHeight, edgeThickness).translate(0, 0.12, depth / 2),
      new THREE.BoxGeometry(edgeThickness, edgeHeight, depth).translate(-width / 2, 0.12, 0),
      new THREE.BoxGeometry(edgeThickness, edgeHeight, depth).translate(width / 2, 0.12, 0),
    ];
    const merged = mergeGeometries(sides);
    sides.forEach((side) => side.dispose());
    return merged;
  }, [depth, width]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial
        color={selected ? brand.colors.lightGold : scenePalette.curb}
        emissive={selected ? brand.colors.gold : brand.colors.midnight}
        emissiveIntensity={selected ? 0.28 : 0}
        roughness={0.72}
      />
    </mesh>
  );
}
