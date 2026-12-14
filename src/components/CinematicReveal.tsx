import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";

export function CinematicWipe({ pageKey, reducedMotion }: { pageKey: string; reducedMotion: boolean }) {
  const systemReducedMotion = useReducedMotion();
  if (reducedMotion || systemReducedMotion) return null;
  return <motion.div
    aria-hidden="true"
    className="cinematic-wipe"
    initial={{ x: "0%" }}
    key={pageKey}
    animate={{ x: "101%" }}
    transition={{ duration: 0.82, ease: [0.77, 0, 0.175, 1] }}
  />;
}

export function CinematicWords({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  return <span className="cinematic-words">{words.map((word, index) => <span className="cinematic-word-wrap" key={`${word}-${index}`}><span className="cinematic-word" style={{ "--cinematic-word-index": index } as CSSProperties & { "--cinematic-word-index": number }}>{word}</span>{index < words.length - 1 ? " " : null}</span>)}</span>;
}
