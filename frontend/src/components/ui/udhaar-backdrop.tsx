"use client";

import { useEffect, useMemo, useRef } from "react";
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

const PARTICLE_COUNT = 2600;
const COIN_COUNT = 16;

function generateCoins() {
  const coins = [];
  for (let i = 0; i < COIN_COUNT; i++) {
    const isGold = i % 3 === 0;
    coins.push({
      baseX: (Math.random() - 0.5) * 14,
      baseY: (Math.random() - 0.5) * 7.5,
      baseZ: -1.5 - Math.random() * 4.5,
      vx: 0,
      vy: 0,
      vz: 0,
      x: 0,
      y: 0,
      z: 0,
      rotX: Math.random() * Math.PI,
      rotY: Math.random() * Math.PI,
      rotZ: Math.random() * Math.PI,
      spinSpeed: 0.35 + Math.random() * 0.65,
      floatOffset: Math.random() * Math.PI * 2,
      scale: 0.22 + Math.random() * 0.16,
      isGold,
    });
  }
  return coins;
}

function InteractiveUdhaarScene({
  pointerRef,
}: {
  pointerRef: React.MutableRefObject<PointerState>;
}) {
  const { camera } = useThree();
  const pointsRef = useRef<THREE.Points>(null);
  const coinsGroupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const coins = useMemo(() => generateCoins(), []);

  // Precompute 3D particle wave field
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

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p = pointerRef.current;

    // Smooth 3D camera parallax following cursor
    const targetCamX = p.ndcX * 0.85;
    const targetCamY = p.ndcY * 0.55;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, delta * 3);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, delta * 3);
    camera.lookAt(0, 0, -2);

    // Cursor in approximate world coordinates at z = -2
    const worldCursorX = p.ndcX * 7.5;
    const worldCursorY = p.ndcY * 4.2;
    const timeSincePulse = performance.now() * 0.001 - p.pulseTime;
    const pulseActive = timeSincePulse >= 0 && timeSincePulse < 1.6;
    const pulseWorldX = p.pulseX * 7.5;
    const pulseWorldY = p.pulseY * 4.2;

    // Animate 3D ripple ring on click
    if (ringRef.current) {
      if (pulseActive) {
        ringRef.current.visible = true;
        ringRef.current.position.set(pulseWorldX, pulseWorldY, -1.5);
        const s = 0.3 + timeSincePulse * 5.2;
        ringRef.current.scale.set(s, s, 1);
        const mat = ringRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (1 - timeSincePulse / 1.6) * 0.42);
      } else {
        ringRef.current.visible = false;
      }
    }

    // Update 3D particles with wave + cursor repulsion + click shockwave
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

        // Gentle 3D sine wave
        let x = bx + Math.sin(t * 0.35 + by * 0.5) * 0.16;
        let y = by + Math.cos(t * 0.4 + bx * 0.4) * 0.16;
        let z = bz + Math.sin(t * 0.3 + bx * 0.3) * 0.2;

        // Cursor magnetic repulsion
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

        // Click shockwave ripple
        if (pulseActive) {
          const pdx = x - pulseWorldX;
          const pdy = y - pulseWorldY;
          const pDist = Math.sqrt(pdx * pdx + pdy * pdy);
          const waveRadius = timeSincePulse * 6.5;
          const ringDiff = Math.abs(pDist - waveRadius);
          if (ringDiff < 1.2 && pDist > 0.001) {
            const waveForce = (1 - ringDiff / 1.2) * (1 - timeSincePulse / 1.6) * 0.9;
            x += (pdx / pDist) * waveForce;
            y += (pdy / pDist) * waveForce;
            z += waveForce * 0.8;
          }
        }

        arr[ix] = THREE.MathUtils.lerp(arr[ix], x, delta * 8);
        arr[ix + 1] = THREE.MathUtils.lerp(arr[ix + 1], y, delta * 8);
        arr[ix + 2] = THREE.MathUtils.lerp(arr[ix + 2], z, delta * 8);
      }
      attr.needsUpdate = true;
    }

    // Update playable 3D Rupee coins & ledger tokens
    if (coinsGroupRef.current) {
      coinsGroupRef.current.children.forEach((child, idx) => {
        const coin = coins[idx];
        if (!coin) return;

        const targetX = coin.baseX + Math.sin(t * 0.45 + coin.floatOffset) * 0.35;
        const targetY = coin.baseY + Math.cos(t * 0.55 + coin.floatOffset) * 0.35;
        const targetZ = coin.baseZ + Math.sin(t * 0.35 + coin.floatOffset) * 0.25;

        // Cursor push force
        const dx = (coin.x || targetX) - worldCursorX;
        const dy = (coin.y || targetY) - worldCursorY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 2.6 && dist > 0.01) {
          const push = (1 - dist / 2.6) * 2.2 * delta;
          coin.vx += (dx / dist) * push;
          coin.vy += (dy / dist) * push;
        }

        // Click impulse burst
        if (pulseActive && timeSincePulse < 0.08) {
          const pdx = (coin.x || targetX) - pulseWorldX;
          const pdy = (coin.y || targetY) - pulseWorldY;
          const pDist = Math.max(0.4, Math.sqrt(pdx * pdx + pdy * pdy));
          if (pDist < 5.5) {
            const kick = (1 - pDist / 5.5) * 0.35;
            coin.vx += (pdx / pDist) * kick;
            coin.vy += (pdy / pDist) * kick;
            coin.vz += kick * 0.4;
          }
        }

        // Spring back to base + damping
        coin.vx += (targetX - (coin.x || targetX)) * 2.4 * delta;
        coin.vy += (targetY - (coin.y || targetY)) * 2.4 * delta;
        coin.vz += (targetZ - (coin.z || targetZ)) * 2.4 * delta;

        coin.vx *= 0.92;
        coin.vy *= 0.92;
        coin.vz *= 0.92;

        coin.x = (coin.x || targetX) + coin.vx;
        coin.y = (coin.y || targetY) + coin.vy;
        coin.z = (coin.z || targetZ) + coin.vz;

        const speedBoost = (Math.abs(coin.vx) + Math.abs(coin.vy)) * 6;
        coin.rotX += delta * coin.spinSpeed * (1 + speedBoost);
        coin.rotY += delta * coin.spinSpeed * 1.3 * (1 + speedBoost);

        child.position.set(coin.x, coin.y, coin.z);
        child.rotation.set(coin.rotX, coin.rotY, coin.rotZ);
      });
    }
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 8, 6]} intensity={1.6} color="#ffffff" />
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

      {/* Playable 3D Rupee Coins & Acoustic Voice Rings */}
      <group ref={coinsGroupRef}>
        {coins.map((coin, idx) => (
          <mesh key={idx} scale={coin.scale}>
            {idx % 4 === 0 ? (
              <torusGeometry args={[1, 0.24, 16, 32]} />
            ) : (
              <cylinderGeometry args={[1, 1, 0.22, 28]} />
            )}
            <meshStandardMaterial
              color={coin.isGold ? "#f59e0b" : "#10b981"}
              emissive={coin.isGold ? "#78350f" : "#064e3b"}
              emissiveIntensity={0.45}
              metalness={0.78}
              roughness={0.22}
            />
          </mesh>
        ))}
      </group>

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
  const pointerRef = useRef<PointerState>({
    ndcX: 0,
    ndcY: 0,
    pulseTime: -10,
    pulseX: 0,
    pulseY: 0,
  });

  useEffect(() => {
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
  }, []);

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
      {/* Interactive 3D Three.js Scene */}
      <div className="absolute inset-0 w-full h-full">
        <Canvas
          camera={{ position: [0, 0, 6.5], fov: 50 }}
          dpr={[1, 1.75]}
          gl={{ alpha: true, antialias: true }}
        >
          <InteractiveUdhaarScene pointerRef={pointerRef} />
        </Canvas>
      </div>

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
