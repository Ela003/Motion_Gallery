import { useEffect, useRef, type CSSProperties } from "react";
import * as THREE from "three";
import type { BackgroundSettings } from "../types";

interface AmbientBackgroundProps {
  settings: BackgroundSettings;
  forceReducedMotion: boolean;
  videoEnabled: boolean;
}

export function AmbientBackground({ settings, forceReducedMotion, videoEnabled }: AmbientBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let reducedMotion = forceReducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 90);
    camera.position.set(0, 0, 17);
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.35));

    const particleCount = Math.min(settings.particleCount * 7, window.innerWidth < 700 ? 190 : 420);
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);
    const particleData: { angle: number; radius: number; depth: number; phase: number; speed: number }[] = [];
    const particleColorA = new THREE.Color(settings.colorA);
    const particleColorB = new THREE.Color(settings.colorB);
    for (let index = 0; index < particleCount; index++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2 + Math.random() * 20;
      particleData.push({ angle, radius, depth: (Math.random() - 0.5) * 16, phase: Math.random() * Math.PI * 2, speed: 0.12 + Math.random() * 0.32 });
      particlePositions[index * 3] = Math.cos(angle) * radius;
      particlePositions[index * 3 + 1] = Math.sin(angle) * radius * 0.58;
      particlePositions[index * 3 + 2] = particleData[index].depth;
      const tint = particleColorA.clone().lerp(particleColorB, Math.random());
      particleColors.set([tint.r, tint.g, tint.b], index * 3);
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    particleGeometry.setAttribute("color", new THREE.BufferAttribute(particleColors, 3));
    const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, opacity: settings.opacity * 0.85, sizeAttenuation: true, depthWrite: false }));
    scene.add(particles);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (event: PointerEvent) => {
      pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();

    let frame = 0;
    let running = false;
    const render = (now: number) => {
      if (document.hidden || reducedMotion || !settings.enabled) return;
      const time = now * 0.001 * Math.max(0.15, settings.speed);
      for (let index = 0; index < particleData.length; index++) {
        const particle = particleData[index];
        const radius = particle.radius + Math.sin(time * particle.speed + particle.phase) * 1.7;
        const turn = particle.angle + time * particle.speed * (particle.radius < 10 ? 0.055 : -0.035);
        particlePositions[index * 3] = Math.cos(turn) * radius;
        particlePositions[index * 3 + 1] = Math.sin(turn) * radius * 0.58;
        particlePositions[index * 3 + 2] = particle.depth + Math.sin(time * particle.speed + particle.phase) * 1.1;
      }
      particleGeometry.attributes.position.needsUpdate = true;
      camera.position.x += (pointerX * 0.34 - camera.position.x) * 0.018;
      camera.position.y += (-pointerY * 0.22 - camera.position.y) * 0.018;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(render);
    };

    const start = () => {
      if (running || document.hidden) return;
      if (reducedMotion || !settings.enabled) { renderer.render(scene, camera); return; }
      running = true;
      frame = window.requestAnimationFrame(render);
    };
    const stop = () => { running = false; window.cancelAnimationFrame(frame); };
    const visibility = () => { if (document.hidden) stop(); else start(); };
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motionPreferenceChanged = () => {
      reducedMotion = mediaQuery.matches || forceReducedMotion;
      if (reducedMotion) { stop(); renderer.render(scene, camera); }
      else start();
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    mediaQuery.addEventListener("change", motionPreferenceChanged);
    start();

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", visibility);
      mediaQuery.removeEventListener("change", motionPreferenceChanged);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      particleGeometry.dispose();
      renderer.dispose();
    };
  }, [forceReducedMotion, settings]);

  const atmosphereStyle = {
    "--ambient-a": settings.colorA,
    "--ambient-b": settings.colorB,
    "--ambient-opacity": settings.opacity,
  } as CSSProperties;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPlayback = () => {
      if (document.hidden || forceReducedMotion || preference.matches) video.pause();
      else void video.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", syncPlayback);
    preference.addEventListener("change", syncPlayback);
    syncPlayback();
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      preference.removeEventListener("change", syncPlayback);
      video.pause();
    };
  }, [forceReducedMotion, videoEnabled]);

  return <>
    <div aria-hidden="true" className={`ambient-atmosphere ${settings.enabled ? "ambient-atmosphere-active" : ""}`} style={atmosphereStyle} />
    {videoEnabled && <video aria-hidden="true" autoPlay className="ambient-video" loop muted playsInline ref={videoRef} src="/assets/Smoke_filling_the_screen_df726cf4.mp4" />}
    <canvas aria-hidden="true" className={`ambient-canvas ${settings.enabled ? "" : "ambient-canvas-disabled"}`} ref={canvasRef} />
  </>;
}
