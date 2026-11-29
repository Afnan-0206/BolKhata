"use client";

import { Component, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface UdhaarBackdropProps {
  className?: string;
}

interface PointerState {
  ndcX: number;
  ndcY: number;
  pulseTime: number;
  pulseX: number;
  pulseY: number;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function isWebGLSupported(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

const PARTICLE_COUNT = 2600;
const SWARM_COUNT = 180;

interface SwarmAgent {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  cluster: number;
  phase: number;
  speed: number;
  scale: number;
}

function generateSwarmAgents(): SwarmAgent[] {
  const agents: SwarmAgent[] = [];
  for (let i = 0; i < SWARM_COUNT; i++) {
    const cluster = i % 3;
    const angle = Math.random() * Math.PI * 2;
    const spread = 1.5 + Math.random() * 4.5;
    agents.push({
      x: Math.cos(angle) * spread,
      y: (Math.random() - 0.5) * 6,
      z: -1.5 - Math.random() * 4.5,
      vx: (Math.random() - 0.5) * 0.04,
      vy: (Math.random() - 0.5) * 0.04,
      vz: (Math.random() - 0.5) * 0.02,
      cluster,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.7,
      scale: 0.055 + Math.random() * 0.055,
    });
  }
  return agents;
}

function InteractiveUdhaarScene({
  pointerRef,
}: {
  pointerRef: React.MutableRefObject<PointerState>;
}) {
  const { camera } = useThree();
  const pointsRef = useRef<THREE.Points>(null);
  const swarmRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const agents = useMemo(() => generateSwarmAgents(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const interactionPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 2),
    []
  );
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const cursorWorld = useMemo(() => new THREE.Vector3(), []);
  const pulseWorld = useMemo(() => new THREE.Vector3(), []);

  // Precompute 3D background particle field
  const { basePositions, colors } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const col = new Float32Array(PARTICLE_COUNT * 3);
    const palette = [
      new THREE.Color("#10b981"),
      new THREE.Color("#34d399"),
      new THREE.Color("#2dd4bf"),
      new THREE.Color("#f59e0b"),
      new THREE.Color("#a1a1aa"),
    ];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;

      const c = palette[Math.floor(Math.random() * palette.length)];
      const brightness = 0.55 + Math.random() * 0.45;
      col[i * 3] = c.r * brightness;
      col[i * 3 + 1] = c.g * brightness;
      col[i * 3 + 2] = c.b * brightness;
    }
    return { basePositions: pos, colors: col };
  }, []);

  const livePositions = useMemo(
    () => new Float32Array(basePositions),
    [basePositions]
  );

  // Assign per-instance swarm colors once
  useEffect(() => {
    if (!swarmRef.current) return;
    const swarmColors = [
      new THREE.Color("#34d399"),
      new THREE.Color("#2dd4bf"),
      new THREE.Color("#fbbf24"),
    ];
    for (let i = 0; i < SWARM_COUNT; i++) {
      swarmRef.current.setColorAt(i, swarmColors[agents[i].cluster]);
    }
    if (swarmRef.current.instanceColor) {
      swarmRef.current.instanceColor.needsUpdate = true;
    }
  }, [agents]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const p = pointerRef.current;

    // Smooth 3D camera parallax following cursor
    const targetCamX = p.ndcX * 0.85;
    const targetCamY = p.ndcY * 0.55;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, dt * 3);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, dt * 3);
    camera.lookAt(0, 0, -2);

    // Project pointer and click NDC rays onto the z = -2 interaction plane
    ndcVec.set(p.ndcX, p.ndcY);
    raycaster.setFromCamera(ndcVec, camera);
    raycaster.ray.intersectPlane(interactionPlane, cursorWorld);
    const worldCursorX = cursorWorld.x;
    const worldCursorY = cursorWorld.y;

    const timeSincePulse = performance.now() * 0.001 - p.pulseTime;
    const pulseActive = timeSincePulse >= 0 && timeSincePulse < 1.6;
    ndcVec.set(p.pulseX, p.pulseY);
    raycaster.setFromCamera(ndcVec, camera);
    raycaster.ray.intersectPlane(interactionPlane, pulseWorld);
    const pulseWorldX = pulseWorld.x;
    const pulseWorldY = pulseWorld.y;

    // Animate 3D ripple ring on click
    if (ringRef.current) {
      if (pulseActive) {
        ringRef.current.visible = true;
        ringRef.current.position.set(pulseWorldX, pulseWorldY, -2);
        const s = 0.3 + timeSincePulse * 5.2;
        ringRef.current.scale.set(s, s, 1);
        const mat = ringRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (1 - timeSincePulse / 1.6) * 0.42);
      } else {
        ringRef.current.visible = false;
      }
    }

    // Update 3D ambient particles with wave + cursor swirl + click shockwave
    if (pointsRef.current) {
      const attr = pointsRef.current.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const ix = i * 3;
        const bx = basePositions[ix];
        const by = basePositions[ix + 1];
        const bz = basePositions[ix + 2];

        let x = bx + Math.sin(t * 0.35 + by * 0.5) * 0.16;
        let y = by + Math.cos(t * 0.4 + bx * 0.4) * 0.16;
        let z = bz + Math.sin(t * 0.3 + bx * 0.3) * 0.2;

        const dx = x - worldCursorX;
        const dy = y - worldCursorY;
        const distSq = dx * dx + dy * dy;
        if (distSq < 5.5 && distSq > 0.001) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / 2.35) * 0.75;
          x += (dx / dist) * force;
          y += (dy / dist) * force;
          z += force * 0.5;
        }

        if (pulseActive) {
          const pdx = x - pulseWorldX;
          const pdy = y - pulseWorldY;
          const pDist = Math.sqrt(pdx * pdx + pdy * pdy);
          const waveRadius = timeSincePulse * 6.5;
          const ringDiff = Math.abs(pDist - waveRadius);
          if (ringDiff < 1.2 && pDist > 0.001) {
            const waveForce =
              (1 - ringDiff / 1.2) * (1 - timeSincePulse / 1.6) * 0.9;
            x += (pdx / pDist) * waveForce;
            y += (pdy / pDist) * waveForce;
            z += waveForce * 0.8;
          }
        }

        arr[ix] = THREE.MathUtils.lerp(arr[ix], x, dt * 8);
        arr[ix + 1] = THREE.MathUtils.lerp(arr[ix + 1], y, dt * 8);
        arr[ix + 2] = THREE.MathUtils.lerp(arr[ix + 2], z, dt * 8);
      }
      attr.needsUpdate = true;
    }

    // Update 3D Swarms (flocking figure-eight attractors + cursor swirl + click burst)
    if (swarmRef.current) {
      for (let i = 0; i < SWARM_COUNT; i++) {
        const a = agents[i];
        const clusterOffset = a.cluster * ((Math.PI * 2) / 3);
        const flowT = t * 0.48 * a.speed + clusterOffset;

        // Moving 3D attractor per swarm cluster
        const targetX =
          Math.sin(flowT + a.phase * 0.18) * 4.8 + Math.cos(flowT * 0.5) * 1.4;
        const targetY =
          Math.sin(flowT * 1.4 + a.phase * 0.25) * 2.4;
        const targetZ =
          -2.4 + Math.cos(flowT * 0.9 + a.phase * 0.2) * 1.8;

        // Cohesion / steering toward swarm flow target
        a.vx += (targetX - a.x) * 1.35 * dt;
        a.vy += (targetY - a.y) * 1.35 * dt;
        a.vz += (targetZ - a.z) * 1.35 * dt;

        // Interactive cursor swirl (swarms orbit & part around cursor)
        const cdx = worldCursorX - a.x;
        const cdy = worldCursorY - a.y;
        const cDist = Math.sqrt(cdx * cdx + cdy * cdy);
        if (cDist < 3.6 && cDist > 0.15) {
          const pull = (1 - cDist / 3.6) * 4.2 * dt;
          // Tangential swirl + gentle attraction
          a.vx += (-cdy / cDist) * pull * 1.6 + (cdx / cDist) * pull * 0.45;
          a.vy += (cdx / cDist) * pull * 1.6 + (cdy / cDist) * pull * 0.45;
        }

        // Playable click burst scatters nearby swarm agents
        if (pulseActive && timeSincePulse < 0.12) {
          const pdx = a.x - pulseWorldX;
          const pdy = a.y - pulseWorldY;
          const pDist = Math.max(0.35, Math.sqrt(pdx * pdx + pdy * pdy));
          if (pDist < 5.2) {
            const burst = (1 - pDist / 5.2) * 0.22;
            a.vx += (pdx / pDist) * burst;
            a.vy += (pdy / pDist) * burst;
            a.vz += burst * 0.4;
          }
        }

        // Clamp max speed & apply damping
        const speedSq = a.vx * a.vx + a.vy * a.vy + a.vz * a.vz;
        const maxSpeed = 0.18;
        if (speedSq > maxSpeed * maxSpeed) {
          const s = maxSpeed / Math.sqrt(speedSq);
          a.vx *= s;
          a.vy *= s;
          a.vz *= s;
        }

        a.vx *= 0.975;
        a.vy *= 0.975;
        a.vz *= 0.975;

        a.x += a.vx;
        a.y += a.vy;
        a.z += a.vz;

        // Orient each 3D swarm agent along its flight direction
        dummy.position.set(a.x, a.y, a.z);
        lookTarget.set(a.x + a.vx, a.y + a.vy, a.z + a.vz);
        dummy.lookAt(lookTarget);
        dummy.scale.set(a.scale * 0.75, a.scale * 0.75, a.scale * 2.1);
        dummy.updateMatrix();
        swarmRef.current.setMatrixAt(i, dummy.matrix);
      }
      swarmRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[6, 8, 6]} intensity={1.5} color="#ffffff" />
      <pointLight position={[-5, -3, 2]} intensity={1.2} color="#10b981" />
      <pointLight position={[5, -4, 2]} intensity={0.9} color="#f59e0b" />

      {/* 3D Particle Field */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={PARTICLE_COUNT}
            array={livePositions}
            itemSize={3}
            args={[livePositions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            count={PARTICLE_COUNT}
            array={colors}
            itemSize={3}
            args={[colors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.045}
          vertexColors
          transparent
          opacity={0.75}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Playable 3D Swarms (InstancedMesh) */}
      <instancedMesh ref={swarmRef} args={[undefined, undefined, SWARM_COUNT]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#10b981"
          emissiveIntensity={0.35}
          metalness={0.45}
          roughness={0.25}
          transparent
          opacity={0.9}
        />
      </instancedMesh>

      {/* Click Ripple Ring */}
      <mesh ref={ringRef} visible={false}>
        <ringGeometry args={[0.85, 1, 48]} />
        <meshBasicMaterial
          color="#34d399"
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export function UdhaarBackdrop({ className }: UdhaarBackdropProps) {
  const [webglReady, setWebglReady] = useState(() => isWebGLSupported());
  const pointerRef = useRef<PointerState>({
    ndcX: 0,
    ndcY: 0,
    pulseTime: -10,
    pulseX: 0,
    pulseY: 0,
  });

  useEffect(() => {
    if (!webglReady) return;
    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current.ndcX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.ndcY = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerRef.current.pulseX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.pulseY = -((e.clientY / window.innerHeight) * 2 - 1);
      pointerRef.current.pulseTime = performance.now() * 0.001;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [webglReady]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      aria-hidden="true"
      className={cn(
        "fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050507]",
        className
      )}
    >
      {/* Interactive 3D Three.js Swarms Scene */}
      {webglReady && (
        <div className="absolute inset-0 w-full h-full">
          <WebGLErrorBoundary fallback={null}>
            <Canvas
              camera={{ position: [0, 0, 6.5], fov: 50 }}
              dpr={[1, 1.75]}
              gl={{ alpha: true, antialias: true }}
              fallback={null}
              onCreated={({ gl }) => {
                gl.domElement.addEventListener(
                  "webglcontextlost",
                  (e) => {
                    e.preventDefault();
                    setWebglReady(false);
                  },
                  { once: true }
                );
              }}
            >
              <InteractiveUdhaarScene pointerRef={pointerRef} />
            </Canvas>
          </WebGLErrorBoundary>
        </div>
      )}

      {/* Curved Emerald-Saffron Horizon Glow at the Bottom */}
      <div className="absolute -bottom-52 sm:-bottom-60 left-1/2 -translate-x-1/2 w-[160vw] max-w-[1900px] h-[420px] sm:h-[500px] pointer-events-none">
        <div
          className="w-full h-full rounded-[100%]"
          style={{
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(16, 185, 129, 0.45) 0%, rgba(245, 158, 11, 0.22) 24%, rgba(20, 184, 166, 0.14) 46%, rgba(6, 78, 59, 0.06) 66%, transparent 82%)",
            filter: "blur(42px)",
          }}
        />
        <div
          className="absolute inset-0 rounded-[100%] opacity-35 mix-blend-screen"
          style={{
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(52, 211, 153, 0.4) 0%, rgba(251, 191, 36, 0.2) 32%, transparent 65%)",
            filter: "blur(54px)",
          }}
        />
      </div>
    </motion.div>
  );
}
