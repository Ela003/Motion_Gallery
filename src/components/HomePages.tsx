import { useMemo, useState } from "react";
import {
  ArrowUpRight, Copy, FolderPlus, Pencil, Plus, Search, Sparkles, Trash2,
} from "lucide-react";
import { motionPresets, motionGroups, type MotionPreset } from "../data/motions";
import { useStudioStore } from "../store/useStudioStore";
import type { SectionId } from "../types";
import { CinematicWords } from "./CinematicReveal";

interface DashboardProps {
  setSection: (section: SectionId) => void;
}

export function Dashboard({ setSection }: DashboardProps) {
  const projects = useStudioStore((state) => state.projects);
  const createProject = useStudioStore((state) => state.createProject);
  const openProject = useStudioStore((state) => state.openProject);
  const setActiveSection = useStudioStore((state) => state.setActiveSection);
  const [creating, setCreating] = useState(false);

  async function newProject() {
    setCreating(true);
    try {
      await createProject(`Motion ${new Date().toLocaleDateString()}`);
      setSection("text");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Could not create this project.");
    } finally {
      setCreating(false);
    }
  }

  function quickStart(preset: MotionPreset) {
    const store = useStudioStore.getState();
    store.setPreset(preset);
    if (projects[0]) openProject(projects[0].id);
    const current = useStudioStore.getState();
    const element = current.projects.find((project) => project.id === current.activeProjectId)?.elements.find((item) => item.id === current.selectedElementId);
    if (element) current.updateElement(element.id, { effect: preset.keyframe });
    else {
      current.addElement(preset.kind === "image" ? "image" : preset.kind === "button" ? "button" : preset.kind === "icon" ? "icon" : "text");
      const selectedId = useStudioStore.getState().selectedElementId;
      if (selectedId) useStudioStore.getState().updateElement(selectedId, { effect: preset.keyframe });
    }
    setActiveSection(preset.kind === "image" ? "image" : preset.kind === "button" ? "button" : "text");
  }

  const recent = [...projects].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  const quickPresets = motionPresets.filter((item) => ["fadeIn", "bounce", "glitch", "spin3d"].includes(item.keyframe)).slice(0, 4);

  return (
    <div className="dashboard-page">
      <section className="welcome-panel">
        <div className="welcome-copy">
          <p className="eyebrow">YOUR MOTION WORKSPACE</p>
          <h1><CinematicWords text="Good ideas deserve" /> <span className="welcome-highlight"><CinematicWords text="great motion." /></span></h1>
          <p>Create, explore, and save animated designs. Projects stay on this device.</p>
          <div className="welcome-actions">
            <button className="button button-primary" disabled={creating} onClick={newProject} type="button"><Plus size={17} />{creating ? "Creating…" : "Create project"}</button>
            <button className="button button-secondary" onClick={() => setSection("library")} type="button">Explore animation library<ArrowUpRight size={16} /></button>
          </div>
        </div>
        <div className="welcome-art">
          <div className="art-glow" /><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div aria-hidden="true" className="welcome-art-orb" />
          <div className="art-card"><Sparkles size={24} /><span>MOVE<br />WITH INTENT</span></div>
        </div>
        <div className="welcome-stats">
          <div><strong>{motionPresets.length}</strong><span>Motion presets</span></div>
          <div><strong>{motionGroups.length}</strong><span>Categories</span></div>
          <div><strong>{projects.length}</strong><span>Saved projects</span></div>
        </div>
      </section>

      <section className="home-section">
        <div className="section-title-row"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>Recent projects</h2></div><button className="text-button" onClick={() => setSection("projects")} type="button">All projects <ArrowUpRight size={15} /></button></div>
        {recent.length ? (
          <div className="recent-grid">
            {recent.map((project) => (
              <button className="recent-project" key={project.id} onClick={() => { openProject(project.id); setSection("text"); }} type="button">
                <div className="recent-thumbnail"><span>{project.elements[0]?.text || "Motion"}</span><small>{project.elements.length} layers</small></div>
                <div className="recent-project-meta"><strong>{project.name}</strong><span>{new Date(project.updatedAt).toLocaleDateString()}</span></div>
              </button>
            ))}
            <button className="new-project-card" onClick={newProject} type="button"><FolderPlus size={22} /><span>Start a new project</span></button>
          </div>
        ) : <button className="empty-project" onClick={newProject} type="button"><FolderPlus size={22} /><span>Create your first motion project</span></button>}
      </section>

      <section className="home-section">
        <div className="section-title-row"><div><p className="eyebrow">QUICK START</p><h2>Start with a motion</h2></div><button className="text-button" onClick={() => setSection("library")} type="button">See all {motionPresets.length} <ArrowUpRight size={15} /></button></div>
        <div className="quick-motion-grid">
          {quickPresets.map((preset) => <button className="quick-motion" key={preset.id} onClick={() => quickStart(preset)} type="button"><span className="quick-motion-icon"><Sparkles size={17} /></span><span><strong>{preset.name}</strong><small>{preset.category}</small></span><ArrowUpRight size={15} /></button>)}
        </div>
      </section>
    </div>
  );
}

interface ProjectsPageProps {
  setSection: (section: SectionId) => void;
}

export function ProjectsPage({ setSection }: ProjectsPageProps) {
  const projects = useStudioStore((state) => state.projects);
  const createProject = useStudioStore((state) => state.createProject);
  const openProject = useStudioStore((state) => state.openProject);
  const renameProject = useStudioStore((state) => state.renameProject);
  const duplicateProject = useStudioStore((state) => state.duplicateProject);
  const deleteProject = useStudioStore((state) => state.deleteProject);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => projects.filter((project) => project.name.toLowerCase().includes(query.toLowerCase())), [projects, query]);

  async function create() {
    const name = window.prompt("Project name", "Untitled motion");
    if (name?.trim()) {
      await createProject(name);
      setSection("text");
    }
  }

  return (
    <section className="projects-page">
      <header className="page-heading">
        <div><p className="eyebrow">LOCAL PROJECTS</p><h1><CinematicWords text="Project manager" /></h1><p>Your creations are saved privately in this browser.</p></div>
        <button className="button button-primary" onClick={create} type="button"><Plus size={16} />New project</button>
      </header>
      <div className="project-toolbar"><label className="search-field"><Search size={16} /><input aria-label="Search projects" onChange={(event) => setQuery(event.target.value)} placeholder="Search projects" value={query} /></label><span>{filtered.length} projects</span></div>
      {filtered.length ? <div className="project-grid">
        {filtered.map((project) => (
          <article className="project-card" key={project.id}>
            <button className="project-open" onClick={() => { openProject(project.id); setSection("text"); }} type="button">
              <div className="project-thumb"><div className="project-thumb-content" style={{ background: `linear-gradient(135deg, ${project.background.colorA}66, ${project.background.colorB}66)` }}>{project.elements[0]?.text || "Your project"}</div><span>{project.elements.length} layers</span></div>
              <div className="project-info"><strong>{project.name}</strong><small>Edited {new Date(project.updatedAt).toLocaleString()}</small></div>
            </button>
            <div className="project-actions">
              <button aria-label={`Rename ${project.name}`} className="icon-button" onClick={() => { const name = window.prompt("Rename project", project.name); if (name?.trim()) void renameProject(project.id, name); }} type="button"><Pencil size={15} /></button>
              <button aria-label={`Duplicate ${project.name}`} className="icon-button" onClick={() => void duplicateProject(project.id)} type="button"><Copy size={15} /></button>
              <button aria-label={`Delete ${project.name}`} className="icon-button danger-icon" onClick={() => { if (window.confirm(`Permanently delete "${project.name}"?`)) void deleteProject(project.id); }} type="button"><Trash2 size={15} /></button>
            </div>
          </article>
        ))}
      </div> : <div className="empty-state"><h2>No projects found</h2><p>Create a project or try a different search.</p></div>}
    </section>
  );
}
