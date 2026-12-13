import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";

export function Timeline() {
  const project = useStudioStore((state) => state.projects.find((item) => item.id === state.activeProjectId));
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const playhead = useRef<HTMLDivElement>(null);
  const animation = useRef<gsap.core.Tween | null>(null);

  useEffect(() => () => { animation.current?.kill(); }, []);

  function play() {
    if (!playhead.current) return;
    animation.current?.kill();
    document.querySelectorAll<HTMLElement>(".canvas-element").forEach((element) => {
      element.getAnimations().forEach((item) => item.play());
    });
    setPlaying(true);
    animation.current = gsap.fromTo(playhead.current, { left: `${position}%` }, {
      left: "100%",
      duration: Math.max(0.5, (100 - position) / 20),
      ease: "none",
      onUpdate: () => setPosition(Number.parseFloat(gsap.getProperty(playhead.current, "left") as string) || 0),
      onComplete: () => { setPosition(0); setPlaying(false); },
    });
  }

  function pause() {
    animation.current?.pause();
    document.querySelectorAll<HTMLElement>(".canvas-element").forEach((element) => {
      element.getAnimations().forEach((item) => item.pause());
    });
    setPlaying(false);
  }

  function stop() {
    animation.current?.kill();
    animation.current = null;
    document.querySelectorAll<HTMLElement>(".canvas-element").forEach((element) => {
      element.getAnimations().forEach((item) => { item.pause(); item.currentTime = 0; });
    });
    setPosition(0);
    setPlaying(false);
  }

  function scrub(value: number) {
    animation.current?.kill();
    animation.current = null;
    document.querySelectorAll<HTMLElement>(".canvas-element").forEach((element) => {
      element.getAnimations().forEach((item) => { item.pause(); item.currentTime = value * 50; });
    });
    setPosition(value);
    setPlaying(false);
  }

  if (!project) return null;

  return (
    <section className="timeline-panel">
      <header className="timeline-header">
        <div className="timeline-title"><span className="eyebrow">TIMELINE</span><strong>Animation tracks</strong></div>
        <div className="timeline-controls">
          <button aria-label="Stop" className="icon-button" onClick={stop} type="button"><Square size={14} /></button>
          <button aria-label={playing ? "Pause" : "Play"} className="icon-button" onClick={playing ? pause : play} type="button">
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button aria-label="Replay from start" className="icon-button" onClick={() => { stop(); window.setTimeout(play, 0); }} type="button"><RotateCcw size={14} /></button>
          <span>{(position / 20).toFixed(1)}s</span>
        </div>
      </header>
      <div className="timeline-ruler">
        {Array.from({ length: 11 }, (_, index) => <span key={index}>{(index / 2).toFixed(1)}s</span>)}
      </div>
      <div className="timeline-tracks">
        {project.elements.map((element) => (
          <div className="timeline-track" key={element.id}>
            <div className="timeline-track-name"><span className="layer-type layer-type-text" />{element.name}</div>
            <div className="timeline-track-body">
              <div className="timeline-clip" style={{ left: `${Math.min(element.delay * 10, 80)}%`, width: `${Math.max(14, Math.min(100 - element.delay * 10, element.duration * 18))}%` }}>
                <i className="keyframe-dot keyframe-start" /><span>{element.effect}</span><i className="keyframe-dot keyframe-end" />
              </div>
              <div className="timeline-playhead" ref={project.elements[0]?.id === element.id ? playhead : null} style={{ left: `${position}%` }} />
            </div>
          </div>
        ))}
        {!project.elements.length && <p className="empty-inline">Add a layer to create timeline tracks.</p>}
      </div>
      <label className="sr-only" htmlFor="timelineScrubber">Scrub timeline</label>
      <input className="timeline-scrubber" id="timelineScrubber" max="100" min="0" onChange={(event) => scrub(Number(event.target.value))} type="range" value={position} />
    </section>
  );
}
