import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";

function measureRevealRadius() {
  return Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) / 2 + 32);
}

export function CenterReveal({ reducedMotion }: { reducedMotion: boolean }) {
  const systemReducedMotion = useReducedMotion();
  const [radius, setRadius] = useState(measureRevealRadius);

  useEffect(() => {
    if (reducedMotion || systemReducedMotion) return;
    const measure = () => setRadius(measureRevealRadius());
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [reducedMotion, systemReducedMotion]);

  if (reducedMotion || systemReducedMotion) return null;
  const particleAngles = [8, 53, 101, 147, 194, 238, 282, 327];
  const openingStyle = { "--center-open-radius": "2px" } as CSSProperties & { "--center-open-radius": string };

  return <motion.div
    aria-hidden="true"
    className="center-reveal"
    style={openingStyle}
    initial={{ "--center-open-radius": "2px" } as never}
    animate={{ "--center-open-radius": `${radius}px`, opacity: [1, 1, 0] } as never}
    transition={{
      "--center-open-radius": { duration: 0.4, delay: 0, ease: [0.65, 0, 0.22, 1] },
      opacity: { duration: 0.15, delay: 0.4, ease: "easeOut" },
    } as never}
  >
    <span className="center-reveal-cover" />
    <span className="center-reveal-edge" />
    {particleAngles.map((angle, index) => <span aria-hidden="true" className="center-reveal-particle" key={angle} style={{ "--particle-angle": `${angle}deg`, "--particle-delay": `${index * 24}ms` } as CSSProperties & { "--particle-angle": string; "--particle-delay": string }} />)}
  </motion.div>;
}

export function CenterRevealWords({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  return <span className="center-reveal-words">{words.map((word, index) => <span className="center-reveal-word-wrap" key={`${word}-${index}`}><span className="center-reveal-word" style={{ "--center-word-index": index } as CSSProperties & { "--center-word-index": number }}>{word}</span>{index < words.length - 1 ? " " : null}</span>)}</span>;
}
