import { useRef } from "react";
import { LockKeyhole, Unlock, Eye, EyeOff } from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";
import type { MotionKeyframe } from "../data/motions";
import type { SectionId, StudioElement } from "../types";

interface ElementCanvasProps {
  section: SectionId;
}

export function ElementCanvas({ section }: ElementCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const projects = useStudioStore((state) => state.projects);
  const activeProjectId = useStudioStore((state) => state.activeProjectId);
  const selectedElementId = useStudioStore((state) => state.selectedElementId);
  const selectElement = useStudioStore((state) => state.selectElement);
  const updateElement = useStudioStore((state) => state.updateElement);
  const project = projects.find((item) => item.id === activeProjectId);

  const sectionName: Record<string, string> = {
    text: "Text canvas", image: "Image canvas", button: "Button canvas", icons: "Icon & SVG canvas",
    shapes: "Shape canvas", scroll: "Scroll motion canvas", transitions: "Page transition canvas",
    timeline: "Timeline composition",
  };

  function dragStart(event: React.PointerEvent<HTMLElement>, element: StudioElement) {
    if (element.locked || !stageRef.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    selectElement(element.id);
  }

  function dragMove(event: React.PointerEvent<HTMLElement>, element: StudioElement) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !stageRef.current || element.locked) return;
    const bounds = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100));
    updateElement(element.id, { x, y });
  }

  function toggle(element: StudioElement, patch: Partial<StudioElement>) {
    updateElement(element.id, patch);
  }

  return (
    <div className="canvas-shell">
      <div className="canvas-titlebar">
        <div><p className="eyebrow">CANVAS</p><strong>{sectionName[section] ?? "Motion canvas"}</strong></div>
        <div className="canvas-resolution"><span className="status-dot" />1920 × 1080</div>
      </div>
      <div className="canvas-workspace">
        <div aria-label="Interactive motion canvas" className="motion-canvas" ref={stageRef}>
          <div className="canvas-grid" />
          {project?.elements.map((element) => {
            const isSelected = selectedElementId === element.id;
            const content = element.kind === "image" && element.imageData
              ? <img alt={element.name} draggable={false} src={element.imageData} style={{ objectFit: element.imageFit ?? "contain", filter: `blur(${element.blur ?? 0}px) brightness(${element.brightness ?? 1}) contrast(${element.contrast ?? 1}) saturate(${element.saturation ?? 1})` }} />
              : element.text;
            return (
              <div
                aria-label={`${element.name}${element.locked ? ", locked" : ""}`}
                aria-selected={isSelected}
                className={`canvas-element ${element.kind} ${element.kind === "text" && element.effect === "wave" ? "letter-wave" : ""} ${element.kind === "button" ? `button-state-${element.buttonState ?? "default"}` : ""} ${isSelected ? "element-selected" : ""}`}
                key={element.id}
                onPointerDown={(event) => dragStart(event, element)}
                onPointerMove={(event) => dragMove(event, element)}
                onClick={(event) => { event.stopPropagation(); selectElement(element.id); }}
                role="button"
                style={{
                  left: `${element.x}%`, top: `${element.y}%`,
                  width: `${element.width}px`, minHeight: `${element.height}px`,
                  color: element.color, background: element.fill,
                  borderRadius: `${element.radius}px`, opacity: element.opacity,
                  fontFamily: element.fontFamily ?? "Inter, sans-serif",
                  fontSize: `${element.fontSize ?? 44}px`,
                  fontWeight: element.fontWeight ?? 750,
                  letterSpacing: `${element.letterSpacing ?? 0}px`,
                  lineHeight: element.lineHeight ?? 1.1,
                  textAlign: element.textAlign ?? "center",
                  boxShadow: element.shadow ? `0 ${element.shadow}px ${element.shadow * 2}px rgba(24,22,32,.22)` : undefined,
                  transform: `translate(-50%, -50%) scale(${element.scale}) rotate(${element.rotation}deg)`,
                  animation: `${element.effect} ${element.duration}s ease-in-out infinite alternate`,
                  animationDelay: `${element.delay}s`,
                  display: element.hidden ? "none" : undefined,
                }}
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") selectElement(element.id);
                }}
              >
                {content}
                {isSelected && <span className="selection-badge">{element.name}</span>}
              </div>
            );
          })}
          {!project?.elements.length && (
            <div className="canvas-empty"><span>+</span><strong>Your canvas is clear</strong><small>Add an element to begin creating.</small></div>
          )}
        </div>
      </div>
      {!!project?.elements.length && (
        <div className="layer-strip">
          <div className="layer-strip-label"><span>LAYERS</span><span>{project.elements.length}</span></div>
          <div className="layer-list">
            {[...project.elements].reverse().map((element) => (
              <div className={`layer-row ${element.id === selectedElementId ? "layer-selected" : ""}`} key={element.id}>
                <button className="layer-name" onClick={() => selectElement(element.id)} type="button">
                  <span className={`layer-type layer-type-${element.kind}`} />
                  <span>{element.name}</span>
                </button>
                <button aria-label={`${element.locked ? "Unlock" : "Lock"} ${element.name}`} className="layer-action" onClick={() => toggle(element, { locked: !element.locked })} type="button">
                  {element.locked ? <LockKeyhole size={14} /> : <Unlock size={14} />}
                </button>
                <button aria-label={`${element.hidden ? "Show" : "Hide"} ${element.name}`} className="layer-action" onClick={() => toggle(element, { hidden: !element.hidden })} type="button">
                  {element.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function keyframeFromValue(value: string): MotionKeyframe {
  const valid: MotionKeyframe[] = [
    "fadeIn","fadeOut","slideL","slideR","slideU","slideD","zoomIn","zoomOut","type","bounce","shake","spin","flip",
    "wave","blurIn","blurOut","glow","pulse","elastic","swing","drop","float","scatter","assemble","glitch","color",
    "gradient","stretch","morph","tracking","shimmer","rotateX","tilt","lift","ripple","border","sweep","reveal",
    "circle","spin3d","wobble","expand","collapse","heartbeat","drift","pixel","rippleImg","neon","flipCard","jitter",
  ];
  return valid.includes(value as MotionKeyframe) ? value as MotionKeyframe : "fadeIn";
}
