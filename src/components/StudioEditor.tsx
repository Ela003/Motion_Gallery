import { lazy, Suspense, useState, type DragEvent } from "react";
import {
  ArrowDownToLine, ChevronDown, ImagePlus, Plus, Shapes, Type, Trash2, Upload,
} from "lucide-react";
import { motionKeyframes, type MotionKeyframe } from "../data/motions";
import { useStudioStore } from "../store/useStudioStore";
import type { ElementKind, SectionId, StudioElement } from "../types";
import { ElementCanvas } from "./ElementCanvas";
import { Timeline } from "./Timeline";
import { CenterRevealWords } from "./CenterReveal";

const ThreePreview = lazy(() => import("./ThreePreview").then((module) => ({ default: module.ThreePreview })));

const sectionTitles: Partial<Record<SectionId, { title: string; subtitle: string; kind: ElementKind }>> = {
  text: { title: "Text studio", subtitle: "Compose expressive, animated type.", kind: "text" },
  image: { title: "Image studio", subtitle: "Bring an image into your motion composition.", kind: "image" },
  button: { title: "Button studio", subtitle: "Design a button and tune its interaction motion.", kind: "button" },
  icons: { title: "Icon & SVG studio", subtitle: "Build a simple icon layer and animate it.", kind: "icon" },
  shapes: { title: "Shape studio", subtitle: "Create and transform visual shapes.", kind: "shape" },
  scroll: { title: "Scroll animation studio", subtitle: "Preview motion intended for scroll-driven experiences.", kind: "text" },
  transitions: { title: "Page transition studio", subtitle: "Compose an entrance transition for a page or scene.", kind: "shape" },
  timeline: { title: "Timeline editor", subtitle: "Scrub, play, and inspect animation layers.", kind: "text" },
};

interface StudioEditorProps {
  section: SectionId;
}

export function StudioEditor({ section }: StudioEditorProps) {
  const project = useStudioStore((state) => state.projects.find((item) => item.id === state.activeProjectId));
  const selectedElementId = useStudioStore((state) => state.selectedElementId);
  const addElement = useStudioStore((state) => state.addElement);
  const updateElement = useStudioStore((state) => state.updateElement);
  const deleteElement = useStudioStore((state) => state.deleteElement);
  const updateBackground = useStudioStore((state) => state.updateBackground);
  const [exportOpen, setExportOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  if (!project) return <div className="loading-state">Preparing your local workspace…</div>;
  const projectData = project as NonNullable<typeof project>;
  const config = sectionTitles[section] ?? sectionTitles.text!;
  const selected = projectData.elements.find((element) => element.id === selectedElementId);

  function uploadImage(file: File) {
    if (!file.type.startsWith("image/")) {
      window.alert("Please choose an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      window.alert("Choose an image smaller than 8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      addElement("image");
      window.setTimeout(() => {
        const latest = useStudioStore.getState();
        if (latest.selectedElementId) latest.updateElement(latest.selectedElementId, { imageData: String(reader.result), name: file.name });
      }, 0);
    };
    reader.onerror = () => window.alert("The selected image could not be read.");
    reader.readAsDataURL(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) uploadImage(file);
  }

  function importImageUrl() {
    try {
      const url = new URL(imageUrl);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Unsupported protocol");
      addElement("image");
      window.setTimeout(() => {
        const latest = useStudioStore.getState();
        if (latest.selectedElementId) latest.updateElement(latest.selectedElementId, { imageData: url.href, name: "Remote image" });
      }, 0);
      setImageUrl("");
    } catch {
      window.alert("Enter a valid http or https image URL.");
    }
  }

  function download(name: string, value: string, type: string) {
    const url = URL.createObjectURL(new Blob([value], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportOpen(false);
  }

  function exportProject(format: string) {
    const element = selected ?? projectData.elements[0];
    if (format === "JSON") {
      download(`${projectData.name}.json`, JSON.stringify(projectData, null, 2), "application/json");
      return;
    }
    if (!element) {
      window.alert("Add an element before exporting a visual.");
      return;
    }
    const safeText = element.text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
    const css = `@keyframes ${element.effect}{${motionKeyframes[element.effect]}}\n.motion{animation:${element.effect} ${element.duration}s ease-in-out infinite alternate;}`;
    if (format === "CSS") {
      download(`${projectData.name}.css`, css, "text/css");
    } else if (format === "JavaScript") {
      download(`${projectData.name}.js`, `export const motionProject = ${JSON.stringify(projectData, null, 2)};`, "text/javascript");
    } else if (format === "React") {
      const reactContent = element.kind === "image" && element.imageData
        ? `<img className="motion" src=${JSON.stringify(element.imageData)} alt=${JSON.stringify(element.name)} />`
        : `<div className="motion" style={{color:${JSON.stringify(element.color)}}}>{${JSON.stringify(element.text)}}</div>`;
      download(`${projectData.name}.jsx`, `export default function MotionExport(){return <><style>{${JSON.stringify(`@keyframes ${element.effect}{${motionKeyframes[element.effect]}} .motion{animation:${element.effect} ${element.duration}s ease-in-out infinite alternate;}`)}}</style>${reactContent}</>}`, "text/plain");
    } else if (format === "SVG") {
      const svgContent = element.kind === "image" && element.imageData
        ? `<image href="${element.imageData}" x="150" y="75" width="900" height="525" preserveAspectRatio="xMidYMid meet"/>`
        : `<text x="600" y="350" text-anchor="middle" fill="${element.color}" font-size="72" font-family="Arial">${safeText}</text>`;
      download(`${projectData.name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675"><rect width="1200" height="675" fill="#f0eee9"/><g class="motion">${svgContent}</g><style>${css}</style></svg>`, "image/svg+xml");
    } else {
      const content = element.kind === "image" && element.imageData
        ? `<img class="motion" src="${element.imageData}" alt="${element.name}">`
        : `<div class="motion">${safeText}</div>`;
      download(`${projectData.name}.html`, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${projectData.name}</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f0eee9;font:700 72px system-ui}.motion{color:${element.color};max-width:90vw;max-height:85vh;${element.kind === "image" ? "width:100%;object-fit:contain;" : ""}}${css}</style>${content}`, "text/html");
    }
  }

  function update(patch: Partial<StudioElement>) {
    if (selected) updateElement(selected.id, patch);
  }

  return (
    <div className="editor-page">
      <header className="page-heading editor-heading">
        <div><p className="eyebrow">{projectData.name}</p><h1><CenterRevealWords text={config.title} /></h1><p>{config.subtitle}</p></div>
        <div className="editor-heading-actions">
          {section === "image" && (
            <label className="button button-secondary file-button">
              <ImagePlus size={16} />Upload image<input accept="image/*" onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) uploadImage(file);
                event.currentTarget.value = "";
              }} type="file" />
            </label>
          )}
          {section === "image" && <div className="url-import"><input aria-label="Image URL" onChange={(event) => setImageUrl(event.target.value)} placeholder="Paste image URL" value={imageUrl} /><button className="button button-secondary" onClick={importImageUrl} type="button">Import URL</button></div>}
          <div className="export-wrap">
            <button className="button button-primary" onClick={() => setExportOpen((open) => !open)} type="button"><ArrowDownToLine size={16} />Export<ChevronDown size={15} /></button>
            {exportOpen && <div className="export-menu">{["HTML","CSS","JavaScript","React","SVG","JSON"].map((format) => <button key={format} onClick={() => exportProject(format)} type="button">{format}</button>)}</div>}
          </div>
        </div>
      </header>

      <div className="editor-layout" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
        <aside className="editor-left-panel">
          <div className="panel-heading"><div><p className="eyebrow">COMPOSITION</p><h2>Elements</h2></div><span className="count-pill">{projectData.elements.length}</span></div>
          <div className="add-element-grid">
            {(["text", "image", "button", "shape", "icon"] as ElementKind[]).map((kind) => {
              const Icon = kind === "text" ? Type : kind === "image" ? ImagePlus : kind === "shape" ? Shapes : Plus;
              return <button className="add-element" key={kind} onClick={() => addElement(kind)} type="button"><Icon size={16} /><span>Add {kind}</span></button>;
            })}
          </div>
          {section === "background" && (
            <div className="background-settings">
              <h3>Animated background</h3>
              <label className="setting-label">Effect<select onChange={(event) => updateBackground({ effect: event.target.value })} value={projectData.background.effect}>{["mesh","orbs","aurora","particles","stars","waves","blobs","grid","plasma"].map((value) => <option key={value}>{value}</option>)}</select></label>
              <div className="color-row"><label>Primary<input onChange={(event) => updateBackground({ colorA: event.target.value })} type="color" value={projectData.background.colorA} /></label><label>Secondary<input onChange={(event) => updateBackground({ colorB: event.target.value })} type="color" value={projectData.background.colorB} /></label></div>
              <label className="setting-label">Opacity<input max="1" min="0" onChange={(event) => updateBackground({ opacity: Number(event.target.value) })} step=".05" type="range" value={projectData.background.opacity} /></label>
              <label className="setting-label">Speed<input max="2" min=".1" onChange={(event) => updateBackground({ speed: Number(event.target.value) })} step=".1" type="range" value={projectData.background.speed} /></label>
              <label className="setting-label">Particles<input max="80" min="0" onChange={(event) => updateBackground({ particleCount: Number(event.target.value) })} step="1" type="range" value={projectData.background.particleCount} /></label>
            </div>
          )}
          {section === "image" && (
            <div className="background-settings">
              <h3>Drop an image</h3>
              <label className="dropzone"><Upload size={19} /><span>Choose or drag an image file</span><input accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) uploadImage(file); }} type="file" /></label>
              <p className="subtle-copy">Images are stored in this browser with your local project. Maximum file size: 8 MB.</p>
            </div>
          )}
          <p className="panel-footnote">Select a layer on the canvas to edit its properties.</p>
        </aside>

        <div className="editor-center">
          {section === "threeD" ? (
            <div className="three-card"><div className="three-card-copy"><p className="eyebrow">THREE.JS PREVIEW</p><h2>3D motion workspace</h2><p>Interactive 3D preview initialized locally in WebGL.</p></div><Suspense fallback={<div className="loading-state">Loading 3D scene…</div>}><ThreePreview /></Suspense></div>
          ) : (
            <ElementCanvas section={section} />
          )}
          <Timeline />
        </div>

        <aside className="inspector">
          <div className="panel-heading"><div><p className="eyebrow">PROPERTIES</p><h2>{selected?.name ?? "No selection"}</h2></div></div>
          {selected ? (
            <div className="inspector-fields">
              <label className="setting-label">Layer name<input onChange={(event) => update({ name: event.target.value })} value={selected.name} /></label>
              {selected.kind !== "image" && <label className="setting-label">Content<textarea onChange={(event) => update({ text: event.target.value })} value={selected.text} /></label>}
              {selected.kind === "text" && <>
                <label className="setting-label">Font family<select onChange={(event) => update({ fontFamily: event.target.value })} value={selected.fontFamily ?? "Inter, sans-serif"}>{["Inter, sans-serif","Arial, sans-serif","Georgia, serif","Verdana, sans-serif","monospace","system-ui, sans-serif"].map((font) => <option key={font}>{font}</option>)}</select></label>
                <div className="field-pair"><label className="setting-label">Font size<input max="180" min="8" onChange={(event) => update({ fontSize: Number(event.target.value) })} type="number" value={selected.fontSize ?? 44} /></label><label className="setting-label">Weight<input max="900" min="100" onChange={(event) => update({ fontWeight: Number(event.target.value) })} step="100" type="number" value={selected.fontWeight ?? 750} /></label></div>
                <div className="field-pair"><label className="setting-label">Letter spacing<input max="20" min="-5" onChange={(event) => update({ letterSpacing: Number(event.target.value) })} step=".5" type="number" value={selected.letterSpacing ?? 0} /></label><label className="setting-label">Line height<input max="3" min=".5" onChange={(event) => update({ lineHeight: Number(event.target.value) })} step=".1" type="number" value={selected.lineHeight ?? 1.1} /></label></div>
                <label className="setting-label">Text alignment<select onChange={(event) => update({ textAlign: event.target.value as StudioElement["textAlign"] })} value={selected.textAlign ?? "center"}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
              </>}
              {selected.kind === "button" && <label className="setting-label">Interaction state<select onChange={(event) => update({ buttonState: event.target.value as StudioElement["buttonState"] })} value={selected.buttonState ?? "default"}>{["default","hover","active","disabled","loading"].map((state) => <option key={state}>{state}</option>)}</select></label>}
              <div className="field-pair">
                <label className="setting-label">X %<input max="100" min="0" onChange={(event) => update({ x: Number(event.target.value) })} type="number" value={Math.round(selected.x)} /></label>
                <label className="setting-label">Y %<input max="100" min="0" onChange={(event) => update({ y: Number(event.target.value) })} type="number" value={Math.round(selected.y)} /></label>
              </div>
              <div className="field-pair">
                <label className="setting-label">Width<input max="900" min="30" onChange={(event) => update({ width: Number(event.target.value) })} type="number" value={selected.width} /></label>
                <label className="setting-label">Height<input max="550" min="24" onChange={(event) => update({ height: Number(event.target.value) })} type="number" value={selected.height} /></label>
              </div>
              <div className="field-pair">
                <label className="setting-label">Rotation<input max="360" min="-360" onChange={(event) => update({ rotation: Number(event.target.value) })} type="number" value={selected.rotation} /></label>
                <label className="setting-label">Scale<input max="3" min=".1" onChange={(event) => update({ scale: Number(event.target.value) })} step=".1" type="number" value={selected.scale} /></label>
              </div>
              <div className="color-row"><label>Text / icon<input onChange={(event) => update({ color: event.target.value })} type="color" value={selected.color} /></label><label>Fill<input onChange={(event) => update({ fill: event.target.value })} type="color" value={selected.fill === "transparent" ? "#ffffff" : selected.fill} /></label></div>
              <label className="setting-label">Opacity<input max="1" min="0" onChange={(event) => update({ opacity: Number(event.target.value) })} step=".05" type="range" value={selected.opacity} /></label>
              <label className="setting-label">Border radius<input max="100" min="0" onChange={(event) => update({ radius: Number(event.target.value) })} type="range" value={selected.radius} /></label>
              {selected.kind === "image" && <>
                <label className="setting-label">Image fit<select onChange={(event) => update({ imageFit: event.target.value as StudioElement["imageFit"] })} value={selected.imageFit ?? "contain"}><option value="contain">Contain</option><option value="cover">Cover</option></select></label>
                <label className="setting-label">Blur<input max="20" min="0" onChange={(event) => update({ blur: Number(event.target.value) })} type="range" value={selected.blur ?? 0} /></label>
                <label className="setting-label">Brightness<input max="2" min="0" onChange={(event) => update({ brightness: Number(event.target.value) })} step=".05" type="range" value={selected.brightness ?? 1} /></label>
                <label className="setting-label">Contrast<input max="2" min="0" onChange={(event) => update({ contrast: Number(event.target.value) })} step=".05" type="range" value={selected.contrast ?? 1} /></label>
                <label className="setting-label">Saturation<input max="2" min="0" onChange={(event) => update({ saturation: Number(event.target.value) })} step=".05" type="range" value={selected.saturation ?? 1} /></label>
              </>}
              <label className="setting-label">Animation<select onChange={(event) => update({ effect: event.target.value as MotionKeyframe })} value={selected.effect}>{Object.keys(motionKeyframes).map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
              <div className="field-pair">
                <label className="setting-label">Duration<input max="20" min=".1" onChange={(event) => update({ duration: Number(event.target.value) })} step=".1" type="number" value={selected.duration} /></label>
                <label className="setting-label">Delay<input max="10" min="0" onChange={(event) => update({ delay: Number(event.target.value) })} step=".1" type="number" value={selected.delay} /></label>
              </div>
              {selected.kind === "image" && selected.imageData && <img alt="Selected layer preview" className="inspector-image" src={selected.imageData} />}
              <button className="button button-danger" onClick={() => deleteElement(selected.id)} type="button"><Trash2 size={15} />Delete layer</button>
            </div>
          ) : <p className="empty-inline">Choose a layer to edit its properties.</p>}
        </aside>
      </div>
    </div>
  );
}
