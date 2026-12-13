import { useEffect, useRef } from "react";
import type { BackgroundSettings } from "../types";

interface AmbientBackgroundProps {
  settings: BackgroundSettings;
  forceReducedMotion: boolean;
  videoEnabled: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export function AmbientBackground({ settings, forceReducedMotion, videoEnabled }: AmbientBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reducedMotion = forceReducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      particles = Array.from({ length: Math.min(settings.particleCount, 80) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * settings.speed * 0.28,
        vy: (Math.random() - 0.5) * settings.speed * 0.28,
        radius: Math.random() * 2 + 0.7,
      }));
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      if (!settings.enabled) return;

      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, settings.colorA);
      gradient.addColorStop(1, settings.colorB);
      context.globalAlpha = settings.opacity * 0.16;
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);

      if (settings.effect === "mesh" || settings.effect === "orbs" || settings.effect === "aurora") {
        const time = reducedMotion ? 0 : performance.now() * settings.speed * 0.00006;
        [0.2, 0.52, 0.8].forEach((position, index) => {
          const x = width * position + Math.sin(time + index * 2) * 55;
          const y = height * (index % 2 ? 0.35 : 0.72) + Math.cos(time + index) * 45;
          const glow = context.createRadialGradient(x, y, 0, x, y, Math.max(width, height) * 0.34);
          glow.addColorStop(0, index % 2 ? settings.colorA : settings.colorB);
          glow.addColorStop(1, "transparent");
          context.globalAlpha = settings.opacity * (settings.effect === "mesh" ? 0.18 : 0.25);
          context.fillStyle = glow;
          context.fillRect(0, 0, width, height);
        });
      }

      if (settings.effect === "waves") {
        context.globalAlpha = settings.opacity * 0.22;
        context.strokeStyle = settings.colorA;
        context.lineWidth = 2;
        const time = reducedMotion ? 0 : performance.now() * settings.speed * 0.00035;
        for (let wave = 0; wave < 5; wave++) {
          context.beginPath();
          for (let x = 0; x <= width; x += 8) {
            const y = height * (0.44 + wave * 0.045) + Math.sin(x * 0.008 + time + wave) * (22 + wave * 2);
            if (x === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
          }
          context.stroke();
        }
      } else if (settings.effect === "grid") {
        context.globalAlpha = settings.opacity * 0.16;
        context.strokeStyle = settings.colorA;
        context.lineWidth = 1;
        const offset = reducedMotion ? 0 : (performance.now() * settings.speed * 0.01) % 40;
        for (let x = -40 + offset; x < width; x += 40) {
          context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke();
        }
        for (let y = -40 + offset; y < height; y += 40) {
          context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke();
        }
      } else if (settings.effect === "blobs" || settings.effect === "plasma") {
        const time = reducedMotion ? 0 : performance.now() * settings.speed * 0.00008;
        for (let index = 0; index < 5; index++) {
          const x = width * (0.15 + index * 0.17) + Math.sin(time + index) * 55;
          const y = height * (index % 2 ? 0.37 : 0.68) + Math.cos(time + index) * 36;
          const radius = Math.max(width, height) * (settings.effect === "plasma" ? 0.2 : 0.24);
          const glow = context.createRadialGradient(x, y, 0, x, y, radius);
          glow.addColorStop(0, index % 2 ? settings.colorA : settings.colorB);
          glow.addColorStop(1, "transparent");
          context.globalAlpha = settings.opacity * (settings.effect === "plasma" ? 0.28 : 0.2);
          context.fillStyle = glow;
          context.fillRect(0, 0, width, height);
        }
      }

      if (settings.effect === "particles" || settings.effect === "stars" || settings.effect === "mesh") {
        context.globalAlpha = settings.opacity * 0.48;
        context.fillStyle = settings.colorA;
        particles.forEach((particle, index) => {
          if (!reducedMotion) {
            particle.x += particle.vx;
            particle.y += particle.vy;
            if (particle.x < 0 || particle.x > width) particle.vx *= -1;
            if (particle.y < 0 || particle.y > height) particle.vy *= -1;
          }
          context.beginPath();
          context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
          context.fill();
          if (settings.effect === "mesh") {
            particles.slice(index + 1).forEach((other) => {
              const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
              if (distance < 110) {
                context.strokeStyle = settings.colorB;
                context.globalAlpha = settings.opacity * (1 - distance / 110) * 0.15;
                context.beginPath();
                context.moveTo(particle.x, particle.y);
                context.lineTo(other.x, other.y);
                context.stroke();
              }
            });
          }
        });
      }
      context.globalAlpha = 1;
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [settings]);

  return <>
    {videoEnabled && <video aria-hidden="true" autoPlay className="ambient-video" loop muted playsInline src="/assets/Smoke_filling_the_screen_df726cf4.mp4" />}
    <canvas aria-hidden="true" className="ambient-canvas" ref={canvasRef} />
  </>;
}
