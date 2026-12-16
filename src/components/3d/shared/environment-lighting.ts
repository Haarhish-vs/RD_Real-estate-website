import * as THREE from "three";

export interface SkyEnvironmentColors {
  zenith: string;
  horizon: string;
  ground: string;
  sun: string;
}

/**
 * Builds a small pre-filtered sky/ground environment map so standard materials
 * pick up soft bounce light and reflections without downloading an HDR file.
 * The caller owns the returned render target and must dispose it.
 */
export function createSkyEnvironment(
  renderer: THREE.WebGLRenderer,
  colors: SkyEnvironmentColors,
): THREE.WebGLRenderTarget {
  const scene = new THREE.Scene();
  const geometry = new THREE.SphereGeometry(10, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(colors.zenith) },
      uHorizon: { value: new THREE.Color(colors.horizon) },
      uGround: { value: new THREE.Color(colors.ground) },
      uSun: { value: new THREE.Color(colors.sun) },
      uSunDirection: { value: new THREE.Vector3(-0.5, 0.7, -0.5).normalize() },
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSun;
      uniform vec3 uSunDirection;
      varying vec3 vDirection;
      void main() {
        vec3 direction = normalize(vDirection);
        vec3 color = direction.y >= 0.0
          ? mix(uHorizon, uZenith, smoothstep(0.0, 0.8, direction.y))
          : mix(uHorizon, uGround, smoothstep(0.0, 0.25, -direction.y));
        color += uSun * pow(max(dot(direction, uSunDirection), 0.0), 48.0) * 2.0;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(geometry, material));

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(scene, 0.02);
  generator.dispose();
  geometry.dispose();
  material.dispose();
  return target;
}
