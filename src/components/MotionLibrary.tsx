import { useMemo, useState } from "react";
import { Copy, Play, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { gsap } from "gsap";
import { motionGroups, motionKeyframes, motionPresets, type MotionPreset } from "../data/motions";
import type { MotionKeyframe } from "../data/motions";
import { CenterRevealWords } from "./CenterReveal";

interface MotionLibraryProps {
  onUsePreset: (preset: MotionPreset) => void;
}

interface CustomPreset extends MotionPreset {
  custom: true;
}

const customKey = "motion-custom-presets";

function readCustomPresets(): CustomPreset[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(customKey) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is CustomPreset =>
      typeof item === "object" && item !== null &&
      "id" in item && "name" in item && "keyframe" in item &&
      typeof item.id === "string" && typeof item.name === "string" &&
      typeof item.keyframe === "string" && item.keyframe in motionKeyframes
    );
  } catch {
    return [];
  }
}

export function MotionLibrary({ onUsePreset }: MotionLibraryProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [sort, setSort] = useState("featured");
  const [custom, setCustom] = useState(readCustomPresets);

  const filteredGroups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return motionGroups
      .filter((group) => category === "All categories" || group.category === category)
      .map((group) => {
        let presets = group.presets.filter((preset) =>
          `${preset.name} ${preset.category} ${preset.description}`.toLowerCase().includes(needle)
        );
        if (sort === "name") presets = [...presets].sort((a, b) => a.name.localeCompare(b.name));
        if (sort === "recent") presets = [...presets].reverse();
        return { ...group, presets };
      })
      .filter((group) => group.presets.length > 0);
  }, [category, query, sort]);

  const saveCustom = (items: CustomPreset[]) => {
    localStorage.setItem(customKey, JSON.stringify(items));
    setCustom(items);
  };

  const addCustom = () => {
    const name = window.prompt("Name your custom motion preset");
    if (!name?.trim()) return;
    const effect = window.prompt("Enter an existing motion keyframe", "pulse") as MotionKeyframe | null;
    if (!effect || !(effect in motionKeyframes)) {
      window.alert("Enter a keyframe name shown on a library card (for example: pulse).");
      return;
    }
    saveCustom([{
      id: crypto.randomUUID(),
      name: name.trim(),
      category: "Custom presets",
      kind: "advanced",
      keyframe: effect,
      description: `Custom preset using the ${effect} motion.`,
      custom: true,
    }, ...custom]);
  };

  const duplicate = (preset: MotionPreset) => {
    saveCustom([{
      ...preset,
      id: crypto.randomUUID(),
      name: `${preset.name} copy`,
      category: "Custom presets",
      custom: true,
    }, ...custom]);
  };

  return (
    <section className="library-page">
      <header className="page-heading library-heading">
        <div>
          <p className="eyebrow">MOTION CATALOG</p>
          <h1><CenterRevealWords text="Animation library" /></h1>
          <p>Explore and apply all {motionPresets.length} migrated motion examples.</p>
        </div>
        <button className="button button-primary" onClick={addCustom} type="button"><Plus size={17} />Create preset</button>
      </header>

      <div className="library-filterbar">
        <label className="search-field">
          <SlidersHorizontal size={17} />
          <input aria-label="Search animations" onChange={(event) => setQuery(event.target.value)} placeholder="Search effects..." value={query} />
        </label>
        <select aria-label="Filter by category" onChange={(event) => setCategory(event.target.value)} value={category}>
          <option>All categories</option>
          {motionGroups.map((group) => <option key={group.category}>{group.category}</option>)}
        </select>
        <select aria-label="Sort animations" onChange={(event) => setSort(event.target.value)} value={sort}>
          <option value="featured">Featured order</option>
          <option value="name">Name A–Z</option>
          <option value="recent">Reverse order</option>
        </select>
        <span className="result-count">{filteredGroups.reduce((sum, group) => sum + group.presets.length, 0)} effects</span>
      </div>

      {custom.length > 0 && (category === "All categories" || category === "Custom presets") && (
        <section className="motion-category">
          <div className="category-heading"><h2>Custom presets</h2><span>{custom.length}</span></div>
          <div className="preset-grid">
            {custom.filter((preset) => preset.name.toLowerCase().includes(query.toLowerCase())).map((preset) => (
              <PresetCard
                custom
                key={preset.id}
                onDelete={() => saveCustom(custom.filter((item) => item.id !== preset.id))}
                onDuplicate={() => duplicate(preset)}
                onUse={() => onUsePreset(preset)}
                preset={preset}
              />
            ))}
          </div>
        </section>
      )}

      {filteredGroups.map((group) => (
        <section className="motion-category" key={group.category}>
          <div className="category-heading"><h2>{group.category}</h2><span>{group.presets.length}</span></div>
          <div className="preset-grid">
            {group.presets.map((preset) => (
              <PresetCard key={preset.id} onDuplicate={() => duplicate(preset)} onUse={() => onUsePreset(preset)} preset={preset} />
            ))}
          </div>
        </section>
      ))}
      {!filteredGroups.length && !custom.some((preset) => preset.name.toLowerCase().includes(query.toLowerCase())) && (
        <div className="empty-state"><h3>No matching animations</h3><p>Try a different search or category.</p></div>
      )}
    </section>
  );
}

interface PresetCardProps {
  preset: MotionPreset;
  onUse: () => void;
  onDuplicate: () => void;
  onDelete?: () => void;
  custom?: boolean;
}

function PresetCard({ preset, onUse, onDuplicate, onDelete, custom = false }: PresetCardProps) {
  const replay = (element: HTMLDivElement | null) => {
    if (!element) return;
    gsap.fromTo(element, { scale: 0.72, opacity: 0.35, rotate: -7 }, {
      scale: 1, opacity: 1, rotate: 0, duration: 0.55, ease: "back.out(1.8)",
      overwrite: true,
    });
  };

  function previewArtwork() {
    if (preset.kind === "image") return <img alt="" className="preset-demo-image" draggable={false} src="/assets/reference-artwork.png" />;
    if (preset.kind === "icon") return <img alt="" aria-hidden="true" className="preset-demo-logo" draggable={false} src="/assets/m-logo.jpg" />;
    if (preset.kind === "word") return <span className="preset-demo-word">Motion</span>;
    if (preset.kind === "letter") return <span className="preset-demo-letters">MOTION</span>;
    if (preset.kind === "button") return <span className="preset-demo-button">Explore <b>↗</b></span>;
    if (preset.kind === "card") return <span className="preset-demo-card"><i /><b>STUDIO</b><small>Motion in focus</small></span>;
    if (preset.kind === "background") return <span className="preset-demo-abstract"><i /><b /><small /></span>;
    return <span className="preset-demo-advanced"><i /><i /><i /></span>;
  }

  return (
    <motion.article className="preset-card" layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <button aria-label={`Customize ${preset.name}`} className="preset-stage" onClick={onUse} type="button">
        <div className={`preset-demo preset-kind-${preset.kind}`} ref={replay} style={{ animation: `${preset.keyframe} 1.3s ease-in-out infinite alternate` }}>{previewArtwork()}</div>
      </button>
      <div className="preset-content">
        <div className="preset-title-row"><div><h3>{preset.name}</h3><p>{preset.category}</p></div><code>{preset.keyframe}</code></div>
        <p className="preset-description">{preset.description}</p>
        <div className="preset-actions">
          <button aria-label={`Replay ${preset.name}`} className="icon-button" onClick={(event) => replay(event.currentTarget.closest(".preset-card")?.querySelector(".preset-demo") as HTMLDivElement | null)} type="button"><Play size={15} /></button>
          <button className="button button-quiet" onClick={onUse} type="button"><SlidersHorizontal size={14} />Customize</button>
          <button aria-label={`Duplicate ${preset.name}`} className="icon-button" onClick={onDuplicate} type="button"><Copy size={15} /></button>
          {custom && onDelete && <button aria-label={`Delete ${preset.name}`} className="icon-button danger-icon" onClick={onDelete} type="button"><Trash2 size={15} /></button>}
        </div>
      </div>
    </motion.article>
  );
}
