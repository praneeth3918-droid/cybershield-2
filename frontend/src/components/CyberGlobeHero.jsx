import { Component, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import CyberShieldLogo from "./CyberShieldLogo.jsx";

const GLOBE_RADIUS = 1.46;

// Simplified real-world [lon, lat] continent polygons (zero external image fetches)
const CONTINENT_POLYGONS = [
  // North America
  [
    [-168, 65], [-162, 70], [-140, 70], [-125, 70], [-110, 68], [-95, 69],
    [-82, 66], [-78, 62], [-64, 60], [-55, 52], [-60, 46], [-70, 43],
    [-75, 36], [-81, 25], [-84, 30], [-90, 29], [-97, 26], [-96, 19],
    [-87, 21], [-83, 14], [-80, 9], [-85, 10], [-92, 15], [-105, 20],
    [-112, 27], [-117, 32], [-124, 42], [-125, 49], [-136, 57], [-149, 61],
    [-162, 59],
  ],
  // Greenland
  [
    [-52, 60], [-42, 60], [-30, 68], [-20, 74], [-22, 81], [-38, 83],
    [-55, 81], [-68, 76], [-58, 68],
  ],
  // South America
  [
    [-80, 9], [-72, 11], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
    [-42, -23], [-48, -28], [-53, -34], [-58, -38], [-65, -43], [-67, -55],
    [-73, -53], [-75, -45], [-72, -33], [-71, -18], [-81, -5], [-78, 2],
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58],
    [5, 61], [12, 66], [20, 70], [31, 70], [42, 67], [52, 68], [58, 60],
    [50, 50], [40, 46], [28, 42], [24, 37], [16, 40], [12, 45], [5, 43],
    [-1, 37],
  ],
  // UK / Ireland
  [[-6, 50], [1, 51], [2, 53], [-2, 58], [-6, 57], [-5, 52]],
  // Africa
  [
    [-17, 15], [-16, 22], [-10, 31], [-5, 36], [10, 37], [12, 33], [22, 32],
    [32, 31], [38, 22], [44, 12], [51, 11], [44, 2], [40, -10], [35, -24],
    [28, -33], [19, -35], [14, -22], [11, -6], [8, 4], [-5, 5], [-12, 7],
  ],
  // Madagascar
  [[44, -25], [47, -25], [50, -13], [46, -15]],
  // Asia + Middle East + India + SE Asia
  [
    [26, 41], [36, 42], [44, 46], [52, 50], [58, 60], [58, 68], [72, 72],
    [95, 74], [118, 73], [140, 71], [168, 67], [176, 62], [160, 55], [142, 54],
    [135, 44], [129, 36], [122, 39], [119, 32], [121, 24], [114, 22], [108, 20],
    [108, 12], [103, 2], [100, 12], [97, 17], [90, 22], [84, 18], [78, 8],
    [72, 19], [66, 25], [56, 27], [58, 21], [50, 15], [43, 13], [36, 26],
    [35, 36], [28, 37],
  ],
  // Japan
  [[130, 31], [136, 34], [141, 38], [145, 44], [141, 45], [136, 37], [129, 34]],
  // Indonesia
  [[96, 5], [105, -6], [118, -8], [126, -7], [118, -4], [105, -2]],
  // Australia
  [
    [114, -22], [123, -16], [132, -12], [142, -11], [149, -20], [153, -28],
    [150, -37], [140, -38], [131, -32], [121, -34], [114, -33], [113, -26],
  ],
  // New Zealand
  [[167, -46], [173, -41], [178, -37], [174, -35], [171, -41], [166, -45]],
];

const NODE_COORDS = [
  [37.77, -122.41],
  [40.71, -74.0],
  [51.5, -0.12],
  [52.52, 13.4],
  [35.67, 139.65],
  [1.35, 103.82],
  [-33.86, 151.2],
  [28.61, 77.2],
  [25.2, 55.27],
  [-23.55, -46.63],
  [55.75, 37.61],
  [37.56, 126.97],
  [19.43, -99.13],
  [-26.2, 28.04],
  [48.85, 2.35],
];

const ARC_PAIRS = [
  [0, 2],
  [1, 3],
  [2, 7],
  [3, 8],
  [7, 5],
  [5, 4],
  [4, 11],
  [5, 6],
  [1, 9],
  [0, 4],
  [2, 10],
  [8, 5],
  [12, 1],
  [13, 8],
  [14, 10],
];

function lonLatToCanvas(lon, lat, width, height) {
  return [((lon + 180) / 360) * width, ((90 - lat) / 180) * height];
}

// Matches Three.js SphereGeometry UV mapping (u=0 -> -X, u=0.5 -> +X)
function latLonToVec3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function buildEarthAssets(isDark) {
  const width = 1024;
  const height = 512;

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mctx = maskCanvas.getContext("2d");
  mctx.fillStyle = "#000";
  mctx.fillRect(0, 0, width, height);
  mctx.fillStyle = "#fff";
  CONTINENT_POLYGONS.forEach((poly) => {
    mctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const [x, y] = lonLatToCanvas(lon, lat, width, height);
      if (idx === 0) mctx.moveTo(x, y);
      else mctx.lineTo(x, y);
    });
    mctx.closePath();
    mctx.fill();
  });

  const maskData = mctx.getImageData(0, 0, width, height).data;

  const texCanvas = document.createElement("canvas");
  texCanvas.width = width;
  texCanvas.height = height;
  const ctx = texCanvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);

  // Subtle lat/lon grid lines
  ctx.strokeStyle = isDark
    ? "rgba(56, 189, 248, 0.14)"
    : "rgba(37, 99, 235, 0.16)";
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 20) {
    const [x] = lonLatToCanvas(lon, 0, width, height);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 20) {
    const [, y] = lonLatToCanvas(0, lat, width, height);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Crisp glowing continent silhouettes + thin luminous coastlines
  const landGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isDark) {
    landGrad.addColorStop(0, "rgba(34, 211, 238, 0.34)");
    landGrad.addColorStop(0.55, "rgba(56, 189, 248, 0.28)");
    landGrad.addColorStop(1, "rgba(168, 85, 247, 0.3)");
  } else {
    landGrad.addColorStop(0, "rgba(2, 132, 199, 0.38)");
    landGrad.addColorStop(0.55, "rgba(79, 70, 229, 0.32)");
    landGrad.addColorStop(1, "rgba(124, 58, 237, 0.34)");
  }

  ctx.save();
  ctx.fillStyle = landGrad;
  ctx.strokeStyle = isDark
    ? "rgba(103, 232, 249, 0.82)"
    : "rgba(2, 132, 199, 0.88)";
  ctx.lineWidth = 1.6;
  ctx.shadowColor = isDark ? "#22D3EE" : "#0284C7";
  ctx.shadowBlur = isDark ? 6 : 3;

  CONTINENT_POLYGONS.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const [x, y] = lonLatToCanvas(lon, lat, width, height);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();

  const earthTexture = new THREE.CanvasTexture(texCanvas);
  earthTexture.colorSpace = THREE.SRGBColorSpace;
  earthTexture.anisotropy = 4;

  // Fine dot-matrix inside continents
  const pos = [];
  const col = [];
  const c1 = new THREE.Color(isDark ? "#67E8F9" : "#0284C7");
  const c2 = new THREE.Color(isDark ? "#38BDF8" : "#2563EB");
  const c3 = new THREE.Color(isDark ? "#C084FC" : "#7C3AED");

  for (let lat = -62; lat <= 80; lat += 2.8) {
    const circ = Math.max(12, Math.round(Math.cos((lat * Math.PI) / 180) * 118));
    for (let i = 0; i < circ; i += 1) {
      const lon = (i / circ) * 360 - 180;
      const [px, py] = lonLatToCanvas(lon, lat, width, height);
      const sx = Math.min(width - 1, Math.max(0, Math.floor(px)));
      const sy = Math.min(height - 1, Math.max(0, Math.floor(py)));
      if (maskData[(sy * width + sx) * 4] < 128) continue;

      const v = latLonToVec3(lat, lon, GLOBE_RADIUS * 1.008);
      pos.push(v.x, v.y, v.z);
      const t = (Math.sin(lon * 0.035) + 1) * 0.5;
      const c = t < 0.5 ? c1 : t < 0.8 ? c2 : c3;
      col.push(c.r, c.g, c.b);
    }
  }

  return {
    earthTexture,
    dotPositions: new Float32Array(pos),
    dotColors: new Float32Array(col),
  };
}

function ArcPulse({ curve, speed, phase, color }) {
  const ref = useRef(null);
  const point = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() * speed + phase) % 1;
    curve.getPointAt(t, point);
    ref.current.position.copy(point);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.022, 8, 8]} />
      <meshBasicMaterial color={color} transparent opacity={0.96} />
    </mesh>
  );
}

function RadarSweepRing({ radius, speed, color, tiltX, tiltY, isDark }) {
  const ref = useRef(null);

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.z += Math.min(delta, 0.05) * speed;
  });

  return (
    <mesh ref={ref} rotation={[tiltX, tiltY, 0]}>
      <torusGeometry args={[radius, isDark ? 0.0045 : 0.007, 8, 96, Math.PI * 1.1]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={isDark ? 0.42 : 0.72}
        blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </mesh>
  );
}

function ThreatSphereScene({ reducedMotion, mouseRef, isDark }) {
  const groupRef = useRef(null);
  const orbitRingARef = useRef(null);
  const orbitRingBRef = useRef(null);

  const primary = isDark ? "#22D3EE" : "#0284C7";
  const secondary = isDark ? "#A855F7" : "#6D28D9";
  const deepBlue = isDark ? "#3B82F6" : "#1D4ED8";

  const { earthTexture, dotPositions, dotColors } = useMemo(
    () => buildEarthAssets(isDark),
    [isDark]
  );

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color(isDark ? "#22D3EE" : "#0284C7") },
          uColorB: { value: new THREE.Color(isDark ? "#A855F7" : "#7C3AED") },
          uIntensity: { value: isDark ? 0.85 : 0.4 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          uniform float uIntensity;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float rim = 1.0 - max(0.0, dot(vNormal, viewDir));
            float glow = pow(rim, 2.5) * uIntensity;
            vec3 col = mix(uColorA, uColorB, smoothstep(-0.6, 0.7, vNormal.x));
            gl_FragColor = vec4(col, glow);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    [isDark]
  );

  const { nodes, arcs, spikesGeo, meshEdgesGeo } = useMemo(() => {
    const nodeVecs = NODE_COORDS.map(([lat, lon]) =>
      latLonToVec3(lat, lon, GLOBE_RADIUS * 1.015)
    );

    const arcList = ARC_PAIRS.map(([aIdx, bIdx], idx) => {
      const start = nodeVecs[aIdx];
      const end = nodeVecs[bIdx];
      const dist = start.distanceTo(end);
      const mid = start
        .clone()
        .add(end)
        .multiplyScalar(0.5)
        .normalize()
        .multiplyScalar(GLOBE_RADIUS + Math.min(0.46, dist * 0.22));
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));
      return {
        curve,
        geo,
        color: idx % 2 === 0 ? primary : secondary,
        speed: 0.16 + (idx % 4) * 0.045,
        phase: (idx * 0.21) % 1,
      };
    });

    const spikePts = [];
    nodeVecs.forEach((n, idx) => {
      const len = 1.09 + (idx % 3) * 0.09;
      const tip = n.clone().normalize().multiplyScalar(GLOBE_RADIUS * len);
      spikePts.push(n.x, n.y, n.z, tip.x, tip.y, tip.z);
    });
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute("position", new THREE.Float32BufferAttribute(spikePts, 3));

    const edgePts = [];
    for (let i = 0; i < nodeVecs.length; i += 1) {
      for (let j = i + 1; j < nodeVecs.length; j += 1) {
        if (nodeVecs[i].distanceTo(nodeVecs[j]) < 1.65) {
          edgePts.push(
            nodeVecs[i].x,
            nodeVecs[i].y,
            nodeVecs[i].z,
            nodeVecs[j].x,
            nodeVecs[j].y,
            nodeVecs[j].z
          );
        }
      }
    }
    const meGeo = new THREE.BufferGeometry();
    meGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePts, 3));

    return {
      nodes: nodeVecs,
      arcs: arcList,
      spikesGeo: spGeo,
      meshEdgesGeo: meGeo,
    };
  }, [primary, secondary]);

  useEffect(() => {
    return () => {
      earthTexture.dispose();
      atmosphereMaterial.dispose();
      arcs.forEach((arc) => arc.geo.dispose());
      spikesGeo.dispose();
      meshEdgesGeo.dispose();
    };
  }, [earthTexture, atmosphereMaterial, arcs, spikesGeo, meshEdgesGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      if (!reducedMotion) {
        groupRef.current.rotation.y += dt * 0.16;
      }
      const targetX = mouseRef.current.y * 0.16 + 0.24;
      const targetZ = -mouseRef.current.x * 0.06;
      groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.06;
      groupRef.current.rotation.z += (targetZ - groupRef.current.rotation.z) * 0.06;
    }
    if (!reducedMotion && orbitRingARef.current) {
      orbitRingARef.current.rotation.z += dt * 0.08;
    }
    if (!reducedMotion && orbitRingBRef.current) {
      orbitRingBRef.current.rotation.z -= dt * 0.06;
    }
  });

  const blendMode = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;

  return (
    <group ref={groupRef} position={[-0.22, 0, 0]} rotation={[0.24, -1.2, 0]}>
      {/* Deep ocean base sphere */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS * 0.99, 48, 48]} />
        <meshBasicMaterial
          color={isDark ? "#051024" : "#DBEAFE"}
          transparent
          opacity={isDark ? 0.9 : 0.62}
        />
      </mesh>

      {/* Luminous holographic Earth continents + coastlines */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 48, 48]} />
        <meshBasicMaterial
          map={earthTexture}
          transparent
          opacity={isDark ? 0.98 : 0.94}
          depthWrite={false}
        />
      </mesh>

      {/* Fresnel atmospheric rim glow */}
      <mesh material={atmosphereMaterial}>
        <sphereGeometry args={[GLOBE_RADIUS * 1.025, 48, 48]} />
      </mesh>

      {/* Subtle outer halo */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS * 1.12, 32, 32]} />
        <meshBasicMaterial
          color={isDark ? "#22D3EE" : "#7C3AED"}
          transparent
          opacity={isDark ? 0.09 : 0.06}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Fine continent-accurate dot-matrix mesh */}
      <points key={isDark ? "dots-dark" : "dots-light"}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            array={dotPositions}
            count={dotPositions.length / 3}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            array={dotColors}
            count={dotColors.length / 3}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={isDark ? 0.026 : 0.028}
          vertexColors
          transparent
          opacity={isDark ? 0.88 : 0.72}
          depthWrite={false}
          blending={blendMode}
        />
      </points>

      {/* Constellation mesh edges */}
      <lineSegments geometry={meshEdgesGeo}>
        <lineBasicMaterial
          color={deepBlue}
          transparent
          opacity={isDark ? 0.34 : 0.7}
          blending={blendMode}
        />
      </lineSegments>

      {/* Outward radial threat-interception spikes */}
      <lineSegments geometry={spikesGeo}>
        <lineBasicMaterial
          color={isDark ? "#67E8F9" : "#1D4ED8"}
          transparent
          opacity={isDark ? 0.5 : 0.78}
          blending={blendMode}
        />
      </lineSegments>

      {/* Global telemetry node points */}
      {nodes.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[isDark ? 0.028 : 0.038, 8, 8]} />
          <meshBasicMaterial
            color={idx % 2 === 0 ? primary : secondary}
            transparent
            opacity={0.98}
          />
        </mesh>
      ))}

      {/* Curved data arcs + animated pulses */}
      {arcs.map((arc, idx) => (
        <group key={idx}>
          <line geometry={arc.geo}>
            <lineBasicMaterial
              color={arc.color}
              transparent
              opacity={isDark ? 0.52 : 0.82}
              blending={blendMode}
            />
          </line>
          {!reducedMotion && (
            <ArcPulse
              curve={arc.curve}
              speed={arc.speed}
              phase={arc.phase}
              color={isDark ? "#F0F9FF" : "#1D4ED8"}
            />
          )}
        </group>
      ))}

      {/* Layered thin orbital telemetry rings */}
      <mesh ref={orbitRingARef} rotation={[Math.PI * 0.38, 0.3, 0]}>
        <torusGeometry args={[GLOBE_RADIUS * 1.19, isDark ? 0.005 : 0.0075, 8, 96]} />
        <meshBasicMaterial
          color={primary}
          transparent
          opacity={isDark ? 0.38 : 0.76}
          blending={blendMode}
        />
      </mesh>
      <mesh ref={orbitRingBRef} rotation={[Math.PI * 0.62, -0.45, 0.2]}>
        <torusGeometry args={[GLOBE_RADIUS * 1.28, isDark ? 0.0045 : 0.0068, 8, 96]} />
        <meshBasicMaterial
          color={secondary}
          transparent
          opacity={isDark ? 0.32 : 0.72}
          blending={blendMode}
        />
      </mesh>

      {/* Sweeping radar / scanning arcs */}
      {!reducedMotion && (
        <>
          <RadarSweepRing
            radius={GLOBE_RADIUS * 1.13}
            speed={0.5}
            color={primary}
            tiltX={Math.PI * 0.46}
            tiltY={0.18}
            isDark={isDark}
          />
          <RadarSweepRing
            radius={GLOBE_RADIUS * 1.23}
            speed={-0.36}
            color={secondary}
            tiltX={Math.PI * 0.58}
            tiltY={-0.28}
            isDark={isDark}
          />
        </>
      )}
    </group>
  );
}

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function GlobeFallback({ isDark }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex h-full w-full items-center justify-center"
    >
      <svg
        viewBox="0 0 320 320"
        className={`h-72 w-72 sm:h-80 sm:w-80 ${
          isDark
            ? "drop-shadow-[0_0_45px_rgba(34,211,238,0.35)]"
            : "drop-shadow-[0_0_30px_rgba(2,132,199,0.22)]"
        }`}
        fill="none"
      >
        <defs>
          <radialGradient id="cs-fb-globe" cx="38%" cy="34%" r="65%">
            <stop offset="0%" stopColor={isDark ? "#22D3EE" : "#0284C7"} stopOpacity="0.38" />
            <stop offset="65%" stopColor={isDark ? "#0F172A" : "#BFDBFE"} stopOpacity="0.55" />
            <stop offset="100%" stopColor={isDark ? "#050914" : "#E0F2FE"} stopOpacity="0.8" />
          </radialGradient>
        </defs>
        <circle
          cx="160"
          cy="160"
          r="116"
          fill="url(#cs-fb-globe)"
          stroke={isDark ? "#22D3EE" : "#0284C7"}
          strokeWidth="1.8"
          strokeOpacity="0.65"
        />
        <ellipse cx="160" cy="160" rx="116" ry="42" stroke={isDark ? "#38BDF8" : "#0284C7"} strokeOpacity="0.35" />
        <ellipse cx="160" cy="160" rx="68" ry="116" stroke={isDark ? "#38BDF8" : "#0284C7"} strokeOpacity="0.35" />
        <ellipse cx="160" cy="160" rx="146" ry="44" transform="rotate(-18 160 160)" stroke={isDark ? "#A855F7" : "#7C3AED"} strokeOpacity="0.45" />
        <path
          d="M112 108 L138 100 L152 124 L132 146 L142 178 L128 214 L112 184 L118 152 L98 136 Z M172 106 L210 112 L226 146 L204 166 L192 204 L176 196 L168 158 L156 132 Z"
          fill={isDark ? "rgba(34,211,238,0.28)" : "rgba(2,132,199,0.26)"}
          stroke={isDark ? "#67E8F9" : "#0284C7"}
          strokeWidth="1.4"
        />
      </svg>
    </div>
  );
}

export default function CyberGlobeHero({
  onOpenCommandCenter,
  heroShieldRef,
  shieldVisible = true,
  isDark = true,
  backgroundMode = false,
}) {
  const containerRef = useRef(null);
  const shieldOrbitRef = useRef(null);
  const shieldTiltRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef(false);
  const orbitAngleRef = useRef(0.15);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      setReducedMotion(mq.matches);
      const onChange = (e) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", onChange);
      return () => mq.removeEventListener?.("change", onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl") ||
        testCanvas.getContext("experimental-webgl");
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
  }, []);

  // Smooth elliptical orbital path so the shield continuously revolves around the Earth
  useEffect(() => {
    if (reducedMotion || !shieldVisible) return undefined;
    let rafId = null;
    let lastTime = performance.now();

    const rx = backgroundMode ? 245 : 178;
    const ry = backgroundMode ? 62 : 44;
    const speed = backgroundMode ? 0.34 : 0.42;

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!hoveredRef.current || backgroundMode) {
        orbitAngleRef.current += dt * speed;
      }

      const el = shieldOrbitRef.current;
      if (el) {
        const a = orbitAngleRef.current;
        const x = Math.cos(a) * rx;
        const y = Math.sin(a) * ry;
        const depth = (Math.sin(a) + 1) * 0.5; // 0 = behind Earth, 1 = in front
        const scale = 0.72 + depth * 0.34;
        const opacity = 0.62 + depth * 0.38;

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = depth >= 0.42 ? "20" : "0";
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, shieldVisible, backgroundMode]);

  function handlePointerMove(event) {
    if (backgroundMode) return;
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const nx = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    const ny = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    mouseRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };

    if (shieldTiltRef.current && !reducedMotion) {
      shieldTiltRef.current.style.transform = `perspective(900px) rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg)`;
    }
  }

  function handlePointerLeave() {
    if (backgroundMode) return;
    hoveredRef.current = false;
    mouseRef.current = { x: 0, y: 0 };
    if (shieldTiltRef.current) {
      shieldTiltRef.current.style.transform =
        "perspective(900px) rotateY(0deg) rotateX(0deg)";
    }
  }

  const shieldContent = (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-4 rounded-full blur-2xl transition-opacity duration-500 ${
          isDark
            ? "bg-gradient-to-br from-cyan-400/22 via-indigo-500/24 to-purple-500/22"
            : "bg-gradient-to-br from-sky-400/25 via-indigo-400/18 to-violet-500/20"
        } ${shieldVisible ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={heroShieldRef}
        className={`relative transition-opacity duration-200 ${
          shieldVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <CyberShieldLogo
          className="h-auto w-full drop-shadow-[0_0_26px_rgba(99,102,241,0.48)]"
          isDark={isDark}
          idPrefix={backgroundMode ? "cs-bg-shield" : "cs-hero-shield"}
        />
      </div>
    </>
  );

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative flex w-full items-center justify-center overflow-visible ${
        backgroundMode
          ? "h-[680px] max-w-[920px] pointer-events-none"
          : "h-[400px] sm:h-[490px] lg:h-[540px]"
      }`}
    >
      {/* Soft frosted backing halo behind the sphere in Light Mode so arcs & pulses pop */}
      {!isDark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[320px] w-[320px] rounded-full bg-indigo-200/35 blur-3xl sm:h-[400px] sm:w-[400px]"
        />
      )}

      {/* Full-canvas Revolving 3D Earth (depth layer z-10 so orbiting shield passes behind & in front) */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-visible">
        {webglReady ? (
          <CanvasErrorBoundary fallback={<GlobeFallback isDark={isDark} />}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: [0, 0, backgroundMode ? 5.6 : 6.2], fov: 40 }}
              gl={{
                alpha: true,
                antialias: true,
                powerPreference: "high-performance",
              }}
              onCreated={({ gl }) => {
                gl.domElement.addEventListener("webglcontextlost", (e) => {
                  e.preventDefault();
                  setWebglReady(false);
                });
              }}
            >
              <ThreatSphereScene
                reducedMotion={reducedMotion}
                mouseRef={mouseRef}
                isDark={isDark}
              />
            </Canvas>
          </CanvasErrorBoundary>
        ) : (
          <GlobeFallback isDark={isDark} />
        )}
      </div>

      {/* Orbiting Shield (passes behind & in front of the Earth continuously) */}
      <div
        ref={shieldOrbitRef}
        className="pointer-events-none relative z-20 will-change-transform"
      >
        {backgroundMode ? (
          <div className="w-[155px] sm:w-[180px]">{shieldContent}</div>
        ) : (
          <button
            ref={shieldTiltRef}
            type="button"
            onClick={onOpenCommandCenter}
            onPointerEnter={() => {
              hoveredRef.current = true;
            }}
            onPointerLeave={() => {
              hoveredRef.current = false;
            }}
            aria-label="Open investigation"
            className="pointer-events-auto relative w-[138px] cursor-pointer rounded-2xl bg-transparent p-1 transition-transform duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:w-[158px] lg:w-[172px]"
          >
            {shieldContent}
          </button>
        )}
      </div>
    </div>
  );
}
