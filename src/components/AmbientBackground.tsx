import { useEffect, useRef, type CSSProperties } from "react";
import * as THREE from "three";
import type { BackgroundSettings } from "../types";

interface AmbientBackgroundProps {
  settings: BackgroundSettings;
  forceReducedMotion: boolean;
  videoEnabled: boolean;
}

interface Floater {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  phase: number;
  speed: number;
  scale: number;
  drift: THREE.Vector3;
  spin: THREE.Vector3;
}

interface Ripple {
  group: THREE.Group;
  materials: THREE.MeshBasicMaterial[];
  startedAt: number;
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
    scene.add(new THREE.AmbientLight(0xb8c9ff, 1.25));
    const keyLight = new THREE.PointLight(0x68dfff, 16, 36);
    keyLight.position.set(-5, 5, 8);
    scene.add(keyLight);
    const fillLight = new THREE.PointLight(0xa66cff, 11, 34);
    fillLight.position.set(6, -4, 5);
    scene.add(fillLight);
    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 90);
    camera.position.set(0, 0, 17);
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.35));

    const colorA = new THREE.Color(settings.colorA);
    const colorB = new THREE.Color(settings.colorB);
    const floaters: Floater[] = [];
    const addFloater = (geometry: THREE.BufferGeometry, color: THREE.Color, scale: number, wire = false) => {
      const material = wire
        ? new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: settings.opacity * 0.34, depthWrite: false })
        : new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: settings.opacity * 0.42, roughness: 0.18, metalness: 0.25, transmission: 0.58, thickness: 0.8, clearcoat: 0.8, clearcoatRoughness: 0.14, depthWrite: false });
      const mesh = new THREE.Mesh(geometry, material);
      const origin = new THREE.Vector3((Math.random() - 0.5) * 25, (Math.random() - 0.5) * 13, (Math.random() - 0.5) * 10);
      mesh.position.copy(origin);
      const size = scale * (0.68 + Math.random() * 0.7);
      mesh.scale.setScalar(size);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      scene.add(mesh);
      floaters.push({
        mesh, origin, phase: Math.random() * Math.PI * 2, speed: 0.12 + Math.random() * 0.18, scale: size,
        drift: new THREE.Vector3(0.3 + Math.random() * 0.5, 0.25 + Math.random() * 0.45, 0.35 + Math.random() * 0.5),
        spin: new THREE.Vector3(0.08 + Math.random() * 0.14, 0.1 + Math.random() * 0.16, 0.04 + Math.random() * 0.1),
      });
    };

    addFloater(new THREE.SphereGeometry(1, 24, 18), colorB, 1.18);
    addFloater(new THREE.SphereGeometry(1, 22, 16), colorA, 0.8);
    addFloater(new THREE.IcosahedronGeometry(1, 1), new THREE.Color("#9d71ff"), 0.8, true);
    addFloater(new THREE.TorusGeometry(1, 0.018, 8, 64), new THREE.Color("#75e9ff"), 1.4, true);
    addFloater(new THREE.TorusGeometry(0.82, 0.026, 8, 56), new THREE.Color("#ba7cff"), 0.92, true);
    addFloater(new THREE.OctahedronGeometry(1, 0), new THREE.Color("#52dfff"), 0.62, true);

    const particleCount = Math.min(settings.particleCount * 7, window.innerWidth < 700 ? 190 : 420);
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);
    const particleData: { angle: number; radius: number; depth: number; phase: number; speed: number }[] = [];
    const particleColorA = new THREE.Color("#b28bff");
    const particleColorB = new THREE.Color("#53e8ff");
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

    const rippleList: Ripple[] = [];
    const addRipple = (event: PointerEvent) => {
      if (reducedMotion || !settings.enabled) return;
      const target = event.target;
      if (target instanceof Element && target.closest("button,a,input,select,textarea,[role='button'],.topbar,.sidebar,.welcome-panel,.settings-card,.preset-card,.project-card")) return;
      const ndc = new THREE.Vector3((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2, 0.5).unproject(camera);
      const ray = new THREE.Raycaster(camera.position, ndc.sub(camera.position).normalize());
      const hit = new THREE.Vector3();
      if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit)) return;
      const group = new THREE.Group();
      const materials: THREE.MeshBasicMaterial[] = [];
      for (let ring = 0; ring < 3; ring++) {
        const material = new THREE.MeshBasicMaterial({ color: ring % 2 ? colorA : colorB, transparent: true, opacity: 0.46 - ring * 0.08, side: THREE.DoubleSide, depthWrite: false });
        materials.push(material);
        const mesh = new THREE.Mesh(new THREE.TorusGeometry(1 + ring * 0.24, 0.012, 6, 72), material);
        group.add(mesh);
      }
      group.position.copy(hit);
      scene.add(group);
      rippleList.push({ group, materials, startedAt: performance.now() });
    };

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
      floaters.forEach((item, index) => {
        const { mesh, origin, phase, speed, drift, spin } = item;
        const t = time * speed + phase;
        mesh.position.set(origin.x + Math.sin(t * 0.7) * drift.x, origin.y + Math.sin(t) * drift.y, origin.z + Math.cos(t * 0.8) * drift.z);
        mesh.rotation.x += spin.x * 0.005;
        mesh.rotation.y += spin.y * 0.005;
        mesh.rotation.z += spin.z * 0.005;
        const breath = 1 + Math.sin(t * 0.8 + index) * 0.035;
        mesh.scale.setScalar(item.scale * breath);
      });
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
      rippleList.forEach((ripple, index) => {
        const progress = Math.min(1, (now - ripple.startedAt) / 1350);
        ripple.group.scale.setScalar(0.04 + progress * 4.3);
        ripple.materials.forEach((material, ring) => { material.opacity = (1 - progress) * (0.46 - ring * 0.08); });
        if (progress >= 1) {
          scene.remove(ripple.group);
          ripple.group.children.forEach((child) => {
            if (child instanceof THREE.Mesh) { child.geometry.dispose(); (child.material as THREE.Material).dispose(); }
          });
          rippleList.splice(index, 1);
        }
      });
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
    window.addEventListener("pointerdown", addRipple);
    document.addEventListener("visibilitychange", visibility);
    mediaQuery.addEventListener("change", motionPreferenceChanged);
    start();

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", addRipple);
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
