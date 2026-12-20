"use client";

/** 프레임을 재서 느리면 품질을 낮춘다(lib/quality.ts). 화면에는 아무것도 그리지 않는다 */

import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import { meterSecond, startMeter, type QualityMeter } from "@/lib/quality";
import { setOutlineLevel } from "./outline";
import { setLookLevel } from "./toon";

const q = { meter: null as QualityMeter | null, frames: 0, secondAt: 0, applied: -1, frame: 0, gl: null as THREE.WebGLRenderer | null };

export default function QualityGuard() {
  useEffect(() => {
    q.meter = startMeter(0);
    q.frames = 0;
    q.secondAt = performance.now();
    q.applied = -1;
    return () => {
      if (q.gl) q.gl.shadowMap.autoUpdate = true;
      q.gl = null;
    };
  }, []);

  useFrame(({ gl, scene, setDpr }) => {
    q.gl = gl;
    const m = q.meter;
    if (!m) return;
    const now = performance.now();
    q.frames++;
    q.frame++;
    const gap = now - q.secondAt;
    if (gap >= 1000) {
      // 화면이 숨었다 돌아온 초(길게 멈춘 초)는 세지 않는다
      const hidden = document.visibilityState === "hidden" || gap > 1600;
      q.meter = meterSecond(m, hidden ? null : (q.frames * 1000) / gap);
      q.frames = 0;
      q.secondAt = now;
    }
    const level = q.meter!.level;
    if (level !== q.applied) {
      q.applied = level;
      setLookLevel(level);
      setOutlineLevel(level);
      if (level >= 1) {
        setDpr(1);
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
      }
      if (level >= 2) {
        scene.traverse((o) => {
          if (o instanceof THREE.DirectionalLight) o.castShadow = false;
        });
      }
    }
    // 1단계: 그림자는 3프레임마다만 다시 그린다
    if (level === 1 && q.frame % 3 === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}
