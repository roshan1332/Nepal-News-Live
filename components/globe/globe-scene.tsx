"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  BackSide,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { LAND_DOTS_B64 } from "@/lib/globe-land";
import { site } from "@/lib/site";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useIsDark } from "@/lib/use-theme";

const DEG = Math.PI / 180;
const SPIN_SPEED = 0.045; // rad/s: one full turn every ~2⅓ minutes
const BASE_TILT = 0.4; // tips the north toward the viewer so the home city sits near centre
const Z_AXIS = new Vector3(0, 0, 1);

const HOME = site.home;
const CITIES = [
  { name: "London", lat: 51.507, lon: -0.128 },
  { name: "New York", lat: 40.713, lon: -74.006 },
  { name: "Tokyo", lat: 35.676, lon: 139.65 },
  { name: "Sydney", lat: -33.869, lon: 151.209 },
  { name: "Nairobi", lat: -1.292, lon: 36.822 },
  { name: "São Paulo", lat: -23.551, lon: -46.633 },
  { name: "Dubai", lat: 25.205, lon: 55.271 },
  { name: "Singapore", lat: 1.352, lon: 103.82 },
];

// Quiet palette: the globe is grey on grey, with red only on the home marker.
const PALETTE = {
  dark: {
    dot: "#ece7dc",
    ocean: "#121210",
    rim: "#2c2b27",
    halo: "#f1ede4",
    haloStrength: 0.05,
    arc: "#b9b4a8",
    accent: "#ff4b2b",
    grid: "#f1ede4",
    gridOpacity: 0.05,
    city: "#f1ede4",
  },
  light: {
    dot: "#1f1d18",
    ocean: "#e3dccb",
    rim: "#f1ece1",
    halo: "#16150f",
    haloStrength: 0.03,
    arc: "#6b665a",
    accent: "#c62b16",
    grid: "#16150f",
    gridOpacity: 0.07,
    city: "#16150f",
  },
};

// ── Geometry helpers ──────────────────────────────────────────────────────

function toVector(lat: number, lon: number, radius = 1, target = new Vector3()) {
  const phi = (90 - lat) * DEG;
  const theta = (lon + 180) * DEG;
  return target.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function surfaceQuaternion(position: Vector3) {
  return new Quaternion().setFromUnitVectors(Z_AXIS, position.clone().normalize());
}

/** Land dots decoded from lib/globe-land.ts (generated from Natural Earth). */
function buildDots() {
  const binary = atob(LAND_DOTS_B64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const pairs = new Int16Array(bytes.buffer);
  const count = pairs.length / 2;

  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const v = new Vector3();
  for (let i = 0; i < count; i++) {
    toVector(pairs[i * 2] / 10, pairs[i * 2 + 1] / 10, 1, v);
    positions.set([v.x, v.y, v.z], i * 3);
    const s = Math.sin(i * 12.9898) * 43758.5453;
    seeds[i] = s - Math.floor(s);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new Float32BufferAttribute(seeds, 1));
  return geometry;
}

/** Latitude and longitude lines every 30°. */
function buildGraticule() {
  const points: number[] = [];
  const a = new Vector3();
  const b = new Vector3();
  const r = 1.001;
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let lon = -180; lon < 180; lon += 3) {
      toVector(lat, lon, r, a);
      toVector(lat, lon + 3, r, b);
      points.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  for (let lon = -180; lon < 180; lon += 30) {
    for (let lat = -90; lat < 90; lat += 3) {
      toVector(lat, lon, r, a);
      toVector(lat + 3, lon, r, b);
      points.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  return geometry;
}

/** Great-circle arcs from the home city, lifted off the surface. */
function buildArcs() {
  const positions: number[] = [];
  const progress: number[] = [];
  const offsets: number[] = [];
  const start = toVector(HOME.lat, HOME.lon);
  const point = new Vector3();
  const previous = new Vector3();
  const steps = 80;

  CITIES.forEach((city, index) => {
    const end = toVector(city.lat, city.lon);
    const omega = start.angleTo(end);
    const sinOmega = Math.sin(omega);
    const lift = 0.05 + 0.22 * (omega / Math.PI);
    const offset = index / CITIES.length;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wa = Math.sin((1 - t) * omega) / sinOmega;
      const wb = Math.sin(t * omega) / sinOmega;
      point
        .copy(start)
        .multiplyScalar(wa)
        .addScaledVector(end, wb)
        .multiplyScalar(1 + lift * Math.sin(Math.PI * t));
      if (i > 0) {
        positions.push(previous.x, previous.y, previous.z, point.x, point.y, point.z);
        progress.push((i - 1) / steps, t);
        offsets.push(offset, offset);
      }
      previous.copy(point);
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aProgress", new Float32BufferAttribute(progress, 1));
  geometry.setAttribute("aOffset", new Float32BufferAttribute(offsets, 1));
  return geometry;
}

// ── Shaders ───────────────────────────────────────────────────────────────

const DOT_VERTEX = /* glsl */ `
  uniform float uScale;
  attribute float aSeed;
  varying float vFacing;
  varying float vSeed;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 normal = normalize(normalMatrix * position);
    vFacing = dot(normal, normalize(-mv.xyz));
    vSeed = aSeed;
    gl_PointSize = 7.0 * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const DOT_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying float vFacing;
  varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.3, d);
    float facing = smoothstep(0.0, 0.6, vFacing);
    float shimmer = 0.85 + 0.15 * sin(uTime * 1.3 + vSeed * 6.2831);
    gl_FragColor = vec4(uColor, edge * (0.2 + 0.8 * facing) * shimmer);
    #include <colorspace_fragment>
  }
`;

const FRESNEL_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const OCEAN_FRAGMENT = /* glsl */ `
  uniform vec3 uOcean;
  uniform vec3 uRim;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), 2.4);
    gl_FragColor = vec4(mix(uOcean, uRim, fresnel * 0.9), 1.0);
    #include <colorspace_fragment>
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float facing = -dot(normalize(vNormal), normalize(vView));
    float glow = pow(smoothstep(0.0, 0.62, facing), 1.8);
    gl_FragColor = vec4(uColor, glow * uStrength);
    #include <colorspace_fragment>
  }
`;

const ARC_VERTEX = /* glsl */ `
  attribute float aProgress;
  attribute float aOffset;
  varying float vProgress;
  varying float vOffset;
  void main() {
    vProgress = aProgress;
    vOffset = aOffset;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ARC_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying float vProgress;
  varying float vOffset;
  void main() {
    float head = fract(uTime * 0.14 + vOffset) * 1.7 - 0.35;
    float behind = head - vProgress;
    float comet = smoothstep(0.3, 0.0, behind) * step(0.0, behind);
    gl_FragColor = vec4(uColor, 0.08 + comet * 0.5);
    #include <colorspace_fragment>
  }
`;

// ── Scene ─────────────────────────────────────────────────────────────────

type Pointer = RefObject<{ x: number; y: number }>;

function Globe({ dark, reduced, pointer }: { dark: boolean; reduced: boolean; pointer: Pointer }) {
  const tilt = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const palette = dark ? PALETTE.dark : PALETTE.light;

  // Geometry is built once and never mutated; R3F disposes it on unmount.
  const geometry = useMemo(
    () => ({ dots: buildDots(), graticule: buildGraticule(), arcs: buildArcs() }),
    [],
  );

  // Initial uniform objects. Per-frame and theme updates go through the
  // material refs below, the usual React Three Fiber pattern.
  const uniforms = useMemo(
    () => ({
      dots: {
        uColor: { value: new Color() },
        uTime: { value: 0 },
        uScale: { value: 1 },
      },
      ocean: { uOcean: { value: new Color() }, uRim: { value: new Color() } },
      halo: { uColor: { value: new Color() }, uStrength: { value: 0 } },
      arcs: { uColor: { value: new Color() }, uTime: { value: 0 } },
    }),
    [],
  );

  const dotMaterial = useRef<ShaderMaterial>(null);
  const oceanMaterial = useRef<ShaderMaterial>(null);
  const haloMaterial = useRef<ShaderMaterial>(null);
  const arcMaterial = useRef<ShaderMaterial>(null);

  // Start facing the home city, tilted slightly toward the viewer.
  useLayoutEffect(() => {
    if (spin.current) spin.current.rotation.y = -(HOME.lon + 90) * DEG;
    if (tilt.current) tilt.current.rotation.x = BASE_TILT;
  }, []);

  useLayoutEffect(() => {
    const dots = dotMaterial.current;
    const ocean = oceanMaterial.current;
    const halo = haloMaterial.current;
    const arcs = arcMaterial.current;
    if (!dots || !ocean || !halo || !arcs) return;
    dots.uniforms.uColor.value.set(palette.dot);
    ocean.uniforms.uOcean.value.set(palette.ocean);
    ocean.uniforms.uRim.value.set(palette.rim);
    halo.uniforms.uColor.value.set(palette.halo);
    halo.uniforms.uStrength.value = palette.haloStrength;
    arcs.uniforms.uColor.value.set(palette.arc);
    invalidate();
  }, [palette, invalidate]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    if (dotMaterial.current) {
      dotMaterial.current.uniforms.uTime.value = time;
      dotMaterial.current.uniforms.uScale.value = state.viewport.dpr * (state.size.height / 520);
    }
    if (arcMaterial.current) arcMaterial.current.uniforms.uTime.value = time;

    if (spin.current && !reduced) spin.current.rotation.y += Math.min(delta, 0.1) * SPIN_SPEED;

    // Gentle parallax toward the pointer.
    if (tilt.current && pointer.current) {
      const { x, y } = pointer.current;
      tilt.current.rotation.x += (BASE_TILT + y * 0.14 - tilt.current.rotation.x) * 0.045;
      tilt.current.rotation.y += (x * 0.3 - tilt.current.rotation.y) * 0.045;
    }
  });

  return (
    <group ref={tilt}>
      <mesh>
        <sphereGeometry args={[1.2, 64, 64]} />
        <shaderMaterial
          ref={haloMaterial}
          uniforms={uniforms.halo}
          vertexShader={FRESNEL_VERTEX}
          fragmentShader={HALO_FRAGMENT}
          side={BackSide}
          transparent
          depthWrite={false}
        />
      </mesh>
      <group ref={spin}>
        <mesh>
          <sphereGeometry args={[0.995, 64, 64]} />
          <shaderMaterial
            ref={oceanMaterial}
            uniforms={uniforms.ocean}
            vertexShader={FRESNEL_VERTEX}
            fragmentShader={OCEAN_FRAGMENT}
          />
        </mesh>
        <lineSegments geometry={geometry.graticule}>
          <lineBasicMaterial color={palette.grid} opacity={palette.gridOpacity} transparent depthWrite={false} />
        </lineSegments>
        <points geometry={geometry.dots}>
          <shaderMaterial
            ref={dotMaterial}
            uniforms={uniforms.dots}
            vertexShader={DOT_VERTEX}
            fragmentShader={DOT_FRAGMENT}
            transparent
            depthWrite={false}
          />
        </points>
        <lineSegments geometry={geometry.arcs}>
          <shaderMaterial
            ref={arcMaterial}
            uniforms={uniforms.arcs}
            vertexShader={ARC_VERTEX}
            fragmentShader={ARC_FRAGMENT}
            transparent
            depthWrite={false}
          />
        </lineSegments>
        <CityMarkers color={palette.city} />
        <HomeBeacon color={palette.accent} />
      </group>
    </group>
  );
}

function CityMarkers({ color }: { color: string }) {
  const markers = useMemo(
    () =>
      CITIES.map((city) => {
        const position = toVector(city.lat, city.lon, 1.003);
        return { name: city.name, position, quaternion: surfaceQuaternion(position) };
      }),
    [],
  );
  return (
    <>
      {markers.map((m) => (
        <mesh key={m.name} position={m.position} quaternion={m.quaternion}>
          <circleGeometry args={[0.009, 16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </>
  );
}

/** Pulsing rings over the home city. */
function HomeBeacon({ color }: { color: string }) {
  const position = useMemo(() => toVector(HOME.lat, HOME.lon, 1.004), []);
  const quaternion = useMemo(() => surfaceQuaternion(position), [position]);
  const rings = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    rings.current.forEach((ring, k) => {
      if (!ring) return;
      const t = (clock.elapsedTime * 0.45 + k * 0.5) % 1;
      ring.scale.setScalar(1 + t * 2.6);
      (ring.material as MeshBasicMaterial).opacity = (1 - t) * 0.9;
    });
  });

  return (
    <group position={position} quaternion={quaternion}>
      <mesh>
        <circleGeometry args={[0.016, 32]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {[0, 1].map((k) => (
        <mesh
          key={k}
          ref={(el) => {
            rings.current[k] = el;
          }}
        >
          <ringGeometry args={[0.02, 0.026, 48]} />
          <meshBasicMaterial color={color} transparent depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

export default function GlobeScene({
  active,
  onReady,
  className,
}: {
  active: boolean;
  onReady: () => void;
  className?: string;
}) {
  const dark = useIsDark();
  const reduced = useReducedMotion();
  const wrapper = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => {
      const el = wrapper.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const clamp = (n: number) => Math.max(-1, Math.min(1, n));
      pointer.current.x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1);
      pointer.current.y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div ref={wrapper} className={className} aria-hidden>
      <Canvas
        flat
        dpr={[1, 2]}
        camera={{ position: [0, 0, 3.6], fov: 40, near: 0.1, far: 20 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        frameloop={active && !reduced ? "always" : "demand"}
        onCreated={() => requestAnimationFrame(onReady)}
      >
        <Globe dark={dark} reduced={reduced} pointer={pointer} />
      </Canvas>
    </div>
  );
}
