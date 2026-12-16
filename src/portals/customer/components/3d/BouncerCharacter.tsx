
"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";

export default function BouncerCharacter({
  animate = false,
}: {
  animate?: boolean;
}) {
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const target = animate ? 1 : 0;

    if (leftArm.current) {
      leftArm.current.rotation.z = THREE.MathUtils.damp(
        leftArm.current.rotation.z,
        target * 1.45,
        4,
        delta
      );
    }

    if (rightArm.current) {
      rightArm.current.rotation.z = THREE.MathUtils.damp(
        rightArm.current.rotation.z,
        -target * 1.45,
        4,
        delta
      );
    }

    if (body.current) {
      body.current.rotation.y =
        Math.sin(state.clock.elapsedTime * 0.5) * 0.04;
    }
  });

  return (
    <Float speed={1.2} rotationIntensity={0.04} floatIntensity={0.12}>
      <group ref={body} position={[0, -0.5, 0]}>

        {/* HEAD */}
        <mesh position={[0, 2.05, 0]}>
          <sphereGeometry args={[0.34, 32, 32]} />
          <meshStandardMaterial color="#b8794e" roughness={0.75} />
        </mesh>

        {/* NECK */}
        <mesh position={[0, 1.65, 0]}>
          <cylinderGeometry args={[0.17, 0.2, 0.4, 24]} />
          <meshStandardMaterial color="#a96b45" />
        </mesh>

        {/* TORSO */}
        <mesh position={[0, 0.85, 0]}>
          <capsuleGeometry args={[0.48, 0.85, 8, 16]} />
          <meshStandardMaterial color="#111214" roughness={0.55} />
        </mesh>

        {/* CHEST */}
        <mesh position={[0, 1.15, 0.12]} scale={[1.2, 0.65, 0.55]}>
          <sphereGeometry args={[0.48, 32, 24]} />
          <meshStandardMaterial color="#202124" roughness={0.55} />
        </mesh>

        {/* LEFT SHOULDER AND ARM */}
        <group ref={leftArm} position={[-0.57, 1.45, 0]}>
          <mesh>
            <sphereGeometry args={[0.29, 24, 24]} />
            <meshStandardMaterial color="#b8794e" />
          </mesh>

          <mesh position={[-0.12, -0.32, 0]}>
            <capsuleGeometry args={[0.21, 0.48, 8, 16]} />
            <meshStandardMaterial color="#b8794e" />
          </mesh>

          <mesh position={[-0.2, -0.68, 0]}>
            <sphereGeometry args={[0.2, 24, 24]} />
            <meshStandardMaterial color="#a96b45" />
          </mesh>

          <mesh position={[-0.2, -0.91, 0]}>
            <capsuleGeometry args={[0.13, 0.32, 8, 16]} />
            <meshStandardMaterial color="#a96b45" />
          </mesh>
        </group>

        {/* RIGHT SHOULDER AND ARM */}
        <group ref={rightArm} position={[0.57, 1.45, 0]}>
          <mesh>
            <sphereGeometry args={[0.29, 24, 24]} />
            <meshStandardMaterial color="#b8794e" />
          </mesh>

          <mesh position={[0.12, -0.32, 0]}>
            <capsuleGeometry args={[0.21, 0.48, 8, 16]} />
            <meshStandardMaterial color="#b8794e" />
          </mesh>

          <mesh position={[0.2, -0.68, 0]}>
            <sphereGeometry args={[0.2, 24, 24]} />
            <meshStandardMaterial color="#a96b45" />
          </mesh>

          <mesh position={[0.2, -0.91, 0]}>
            <capsuleGeometry args={[0.13, 0.32, 8, 16]} />
            <meshStandardMaterial color="#a96b45" />
          </mesh>
        </group>

        {/* WAIST */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.4, 0.38, 0.35, 24]} />
          <meshStandardMaterial color="#090909" />
        </mesh>

        {/* LEGS */}
        {[-0.23, 0.23].map((x) => (
          <mesh key={x} position={[x, -0.55, 0]}>
            <capsuleGeometry args={[0.2, 0.8, 8, 16]} />
            <meshStandardMaterial color="#151515" />
          </mesh>
        ))}

        {/* SECURITY BADGE */}
        <mesh position={[0, 1.0, 0.39]}>
          <boxGeometry args={[0.35, 0.2, 0.025]} />
          <meshStandardMaterial
            color="#d6a64e"
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>

      </group>
    </Float>
  );
}
