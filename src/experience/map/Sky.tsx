"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BackSide, Fog, ShaderMaterial } from "three";
import { backdrop } from "./backdrop";
import type { Rig } from "./rig";

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uBackdrop;
varying vec3 vDirection;
void main() {
  float height = normalize(vDirection).y;
  vec3 color = mix(uBackdrop, vec3(0.3, 0.52, 0.68), smoothstep(-0.02, 0.12, height));
  color = mix(color, vec3(0.06, 0.2, 0.36), smoothstep(0.07, 0.34, height));
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

export function Sky({ rig }: { rig: Rig }) {
  const scene = useThree((state) => state.scene);
  const material = useMemo(
    () => new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: BackSide, depthWrite: false, fog: false, uniforms: { uBackdrop: backdrop.uniform } }),
    [],
  );

  useEffect(() => {
    const fog = new Fog(0xffffff, 46, 240);
    fog.color = backdrop.uniform.value;
    scene.fog = fog;
    return () => {
      scene.fog = null;
      material.dispose();
    };
  }, [scene, material]);

  useFrame(() => backdrop.update(rig.pitch));

  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[230, 32, 24]} />
    </mesh>
  );
}
