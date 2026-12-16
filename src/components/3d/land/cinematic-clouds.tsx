"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { scenePalette } from "@/constants/brand";

interface CinematicCloudsProps {
  introPlaying: boolean;
  isMobile: boolean;
  /** Camera positions along the opening flight, ordered from the sky downwards. */
  flightPath: THREE.Vector3[];
  /** Faint high clouds that stay after the opening: x, y, z, scale. */
  ambient: ReadonlyArray<readonly [number, number, number, number]>;
}

interface Puff {
  position: THREE.Vector3;
  width: number;
  variant: number;
  opacity: number;
  speed: number;
  ambient: boolean;
}

const aspect = 0.6;

/**
 * Soft camera-facing cloud layers. Their shapes and self-shadowing are rendered
 * once into a small atlas, so nothing is downloaded and each frame only blends quads.
 */
export function CinematicClouds({ introPlaying, isMobile, flightPath, ambient }: CinematicCloudsProps) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const cloudAtlas = useMemo(() => createCloudAtlas(gl, isMobile ? 512 : 1024), [gl, isMobile]);
  const atlas = cloudAtlas.target;
  const puffs = useMemo(() => createPuffs(flightPath, ambient, isMobile), [ambient, flightPath, isMobile]);
  const reducedMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const deckFade = useRef(reducedMotion ? 0 : 1);
  const order = useRef<Array<{ puff: Puff; depth: number }>>([]);

  const geometry = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const instanced = new THREE.InstancedBufferGeometry();
    instanced.index = quad.index;
    instanced.setAttribute("position", quad.getAttribute("position"));
    instanced.setAttribute("uv", quad.getAttribute("uv"));
    const offsets = new THREE.InstancedBufferAttribute(new Float32Array(puffs.length * 3), 3);
    const data = new THREE.InstancedBufferAttribute(new Float32Array(puffs.length * 3), 3);
    instanced.setAttribute("aOffset", offsets.setUsage(THREE.DynamicDrawUsage));
    instanced.setAttribute("aData", data.setUsage(THREE.DynamicDrawUsage));
    instanced.instanceCount = 0;
    return instanced;
  }, [puffs]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uAtlas: { value: atlas.texture },
          uLit: { value: new THREE.Color(scenePalette.cloud) },
          uShade: { value: new THREE.Color(scenePalette.cloudShade) },
          uHaze: { value: new THREE.Color(scenePalette.skyHorizon) },
        },
        vertexShader: `
          attribute vec3 aOffset;
          attribute vec3 aData;
          varying vec2 vUv;
          varying float vDepth;
          varying float vOpacity;
          void main() {
            vec4 view = viewMatrix * vec4(aOffset, 1.0);
            view.xy += position.xy * vec2(aData.x, aData.x * ${aspect.toFixed(2)});
            vec2 cell = vec2(mod(aData.y, 2.0), floor(aData.y / 2.0));
            vUv = (uv + cell) * 0.5;
            vDepth = -view.z;
            vOpacity = aData.z;
            gl_Position = projectionMatrix * view;
          }
        `,
        fragmentShader: `
          uniform sampler2D uAtlas;
          uniform vec3 uLit;
          uniform vec3 uShade;
          uniform vec3 uHaze;
          varying vec2 vUv;
          varying float vDepth;
          varying float vOpacity;
          void main() {
            vec4 cloud = texture2D(uAtlas, vUv);
            float alpha = cloud.a * vOpacity * smoothstep(6.0, 48.0, vDepth);
            if (alpha < 0.004) discard;
            vec3 color = mix(uShade, uLit, cloud.r);
            color = mix(color, uHaze, (1.0 - exp(-vDepth * 0.0022)) * 0.8);
            gl_FragColor = vec4(color, alpha);
            #include <colorspace_fragment>
          }
        `,
      }),
    [atlas],
  );

  // The scene waits for this promise before it starts drawing.
  useEffect(() => {
    scene.userData.cloudsReady = cloudAtlas.bake();
  }, [cloudAtlas, scene]);
  useEffect(() => () => atlas.dispose(), [atlas]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ camera }, delta) => {
    const step = Math.min(delta, 0.2);
    const target = !reducedMotion && introPlaying ? 1 : 0;
    deckFade.current = THREE.MathUtils.damp(deckFade.current, target, 2.6, step);
    const showDeck = deckFade.current > 0.01;

    const visible = order.current;
    visible.length = 0;
    for (const puff of puffs) {
      if (!reducedMotion) {
        puff.position.x += step * puff.speed;
        if (puff.position.x > 260) puff.position.x = -260;
        if (puff.position.x < -260) puff.position.x = 260;
      }
      if (!puff.ambient && !showDeck) continue;
      visible.push({ puff, depth: camera.position.distanceToSquared(puff.position) });
    }
    // Blend from the farthest cloud to the nearest.
    visible.sort((a, b) => b.depth - a.depth);

    const offsets = geometry.getAttribute("aOffset") as THREE.InstancedBufferAttribute;
    const data = geometry.getAttribute("aData") as THREE.InstancedBufferAttribute;
    visible.forEach(({ puff }, index) => {
      offsets.setXYZ(index, puff.position.x, puff.position.y, puff.position.z);
      data.setXYZ(index, puff.width, puff.variant, puff.opacity * (puff.ambient ? 1 : deckFade.current));
    });
    offsets.needsUpdate = true;
    data.needsUpdate = true;
    geometry.instanceCount = visible.length;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />;
}

function createPuffs(
  flightPath: THREE.Vector3[],
  ambient: CinematicCloudsProps["ambient"],
  isMobile: boolean,
): Puff[] {
  let seed = 9137;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const between = (min: number, max: number) => min + random() * (max - min);
  const puffs: Puff[] = [];
  const add = (position: THREE.Vector3, width: number, opacity: number, isAmbient = false) => {
    puffs.push({
      position,
      width,
      opacity,
      ambient: isAmbient,
      variant: Math.floor(random() * 4),
      speed: (random() > 0.5 ? 1 : -0.6) * between(0.3, 0.9),
    });
  };

  // A veil on the sight lines between the first camera position and the layout.
  const start = flightPath[0];
  const columns = isMobile ? 3 : 4;
  const rows = isMobile ? 4 : 5;
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      const ground = new THREE.Vector3(
        -46 + (column / (columns - 1)) * 92,
        0,
        -56 + (row / (rows - 1)) * 108,
      );
      const height = between(150, 172);
      const along = (start.y - height) / start.y;
      const position = start.clone().lerp(ground, along);
      position.x += between(-7, 7);
      position.z += between(-7, 7);
      add(position, isMobile ? between(52, 68) : between(44, 62), between(0.75, 0.95));
    }
  }

  // A broken sea of cloud reaching towards the horizon.
  const seaCount = isMobile ? 28 : 60;
  for (let index = 0; index < seaCount; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 70 + Math.sqrt(random()) * 190;
    add(
      new THREE.Vector3(Math.cos(angle) * radius, between(122, 162), Math.sin(angle) * radius),
      between(70, 124),
      between(0.75, 0.98),
    );
  }

  // Smaller wisps beside the flight path, so the camera brushes through them.
  const passing = flightPath.filter((point) => point.y > 112 && point.y < 212);
  const stride = isMobile ? 2 : 1;
  for (let index = 0; index < passing.length; index += stride) {
    const side = index % (stride * 2) === 0 ? 1 : -1;
    const position = passing[index].clone();
    position.x += side * between(9, 22);
    position.z -= side * between(9, 22);
    position.y -= between(4, 18);
    add(position, between(22, 36), between(0.45, 0.7));
  }

  for (const [x, y, z, scale] of ambient) {
    add(new THREE.Vector3(x, y, z), 36 * scale, 0.16, true);
  }

  return puffs;
}

/**
 * Renders four lit cumulus shapes into a 2x2 atlas: red = sunlight, alpha = density.
 * Shape and lighting are separate passes so each shader stays small and quick to compile.
 */
function createCloudAtlas(gl: THREE.WebGLRenderer, size: number) {
  const shape = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false });
  const atlas = new THREE.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new THREE.PlaneGeometry(2, 2);
  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;
  const shapeMaterial = new THREE.ShaderMaterial({
    blending: THREE.NoBlending,
    vertexShader,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
      }
      float fbm(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < 5; i++) {
          value += amplitude * noise(p);
          p = p * 2.03 + 17.1;
          amplitude *= 0.54;
        }
        return value;
      }
      // Rounded cells give the cauliflower edge of a cumulus cloud.
      float billow(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        float nearest = 1.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 cell = vec2(float(x), float(y));
            vec2 point = vec2(hash(i + cell), hash(i + cell + 31.7));
            nearest = min(nearest, length(cell + point - f));
          }
        }
        return 1.0 - nearest;
      }

      void main() {
        vec2 cell = floor(vUv * 2.0);
        float seed = cell.x * 13.7 + cell.y * 29.3 + 4.0;
        vec2 p = fract(vUv * 2.0) * 2.0 - 1.0;
        vec2 warp = vec2(fbm(p * 2.1 + seed), fbm(p * 2.1 + seed + 9.2)) - 0.5;
        vec2 q = p + warp * 0.34;
        float body = 1.0 - length(vec2(q.x * 1.08, (q.y + 0.08) * (q.y > -0.08 ? 1.35 : 2.1)));
        float detail = (billow(q * 3.2 + seed) - 0.45) * 0.55
          + (billow(q * 7.0 + seed) - 0.45) * 0.24
          + (fbm(q * 6.0 + seed) - 0.5) * 0.85;
        float edge = 1.0 - smoothstep(0.72, 0.98, max(abs(p.x), abs(p.y)));
        gl_FragColor = vec4(smoothstep(0.02, 0.62, body + detail) * edge);
      }
    `,
  });
  const lightMaterial = new THREE.ShaderMaterial({
    blending: THREE.NoBlending,
    uniforms: { uShape: { value: shape.texture } },
    vertexShader,
    fragmentShader: `
      uniform sampler2D uShape;
      varying vec2 vUv;
      void main() {
        vec2 toSun = normalize(vec2(-0.45, 0.9)) * 0.0225;
        float blocked = 0.0;
        for (int i = 1; i <= 5; i++) {
          blocked += texture2D(uShape, vUv + toSun * float(i)).a;
        }
        float height = fract(vUv.y * 2.0) * 2.0 - 1.0;
        float light = clamp(
          0.22 + exp(-blocked * 0.55) * 0.72 + smoothstep(-0.5, 0.6, height) * 0.16, 0.0, 1.0);
        gl_FragColor = vec4(vec3(light), texture2D(uShape, vUv).a);
      }
    `,
  });
  const quad = new THREE.Mesh(geometry, shapeMaterial);
  scene.add(quad);

  const draw = () => {
    const previous = gl.getRenderTarget();
    quad.material = shapeMaterial;
    gl.setRenderTarget(shape);
    gl.render(scene, camera);
    quad.material = lightMaterial;
    gl.setRenderTarget(atlas);
    gl.render(scene, camera);
    gl.setRenderTarget(previous);
  };

  let baking: Promise<void> | null = null;
  const bake = () => {
    if (baking) return baking;
    // Compile both passes in the background, then render them once.
    const passes = new THREE.Scene();
    passes.add(new THREE.Mesh(geometry, shapeMaterial), new THREE.Mesh(geometry, lightMaterial));
    const finish = () => {
      draw();
      geometry.dispose();
      shapeMaterial.dispose();
      lightMaterial.dispose();
      shape.dispose();
    };
    // Programs differ per output, so compile while a render target is bound.
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(atlas);
    const compiling = gl.compileAsync(passes, camera);
    gl.setRenderTarget(previous);
    baking = compiling.then(finish, finish);
    return baking;
  };

  return { target: atlas, bake };
}
