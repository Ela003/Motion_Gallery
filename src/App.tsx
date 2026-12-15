import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { createPortal } from "react-dom";
import { ImagePlus, Menu, Moon, Plus, RotateCcw, Search, Sun, Trash2 } from "lucide-react";
import { motionKeyframes, type MotionPreset } from "./data/motions";
import { Dashboard, ProjectsPage } from "./components/HomePages";
import { MotionLibrary } from "./components/MotionLibrary";
import { NavLetterLabel, navLetterAnimations, Sidebar } from "./components/Sidebar";
import { StudioEditor } from "./components/StudioEditor";
import { CenterReveal, CenterRevealWords } from "./components/CenterReveal";
import { ScrollMotionProvider, useScrollMotion } from "./components/ScrollMotion";
import { useStudioStore, type IntroSetting } from "./store/useStudioStore";
import { useHangingTagStore } from "./store/useHangingTagStore";
import type { ElementKind, SectionId } from "./types";

const sectionTitles: Record<SectionId, string> = {
  dashboard: "Dashboard", library: "Animation library", text: "Text studio", image: "Image studio",
  button: "Button studio", background: "Backgrounds", icons: "Icon & SVG studio", shapes: "Shape studio",
  threeD: "3D motion studio", scroll: "Scroll animation studio", transitions: "Page transitions",
  timeline: "Timeline editor", projects: "Project manager", settings: "Global settings",
};

const editorSections: SectionId[] = ["text", "image", "button", "background", "icons", "shapes", "threeD", "scroll", "transitions", "timeline"];
const AmbientBackground = lazy(() => import("./components/AmbientBackground").then((module) => ({ default: module.AmbientBackground })));
const HangingNameTag = lazy(() => import("./components/HangingNameTag").then((module) => ({ default: module.HangingNameTag })));
const defaultIntroVideo = "/assets/motion-design-studio-brand-intro.mp4";
const isSectionId = (value: unknown): value is SectionId => typeof value === "string" && Object.prototype.hasOwnProperty.call(sectionTitles, value);

function useIntroSource(setting: IntroSetting) {
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  useEffect(() => {
    if (setting.kind !== "custom") { setCustomUrl(null); return; }
    const url = URL.createObjectURL(setting.blob);
    setCustomUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [setting]);
  if (setting.kind === "custom") return { src: customUrl, isVideo: setting.blob.type.startsWith("video/") };
  if (setting.kind === "default") return { src: defaultIntroVideo, isVideo: true };
  return { src: null, isVideo: false };
}

function WebIntro({ setting, onEnter }: { setting: IntroSetting; onEnter: () => void }) {
  const media = useIntroSource(setting);
  return <main className="web-intro" aria-label="Website introduction">
    {media.src && (media.isVideo
      ? <video aria-label="Tap to skip the intro and open the dashboard" autoPlay className="web-intro-media" muted onClick={onEnter} onEnded={onEnter} onError={onEnter} playsInline preload="auto" src={media.src} />
      : <img alt="Motion Design Studio introduction" className="web-intro-media" src={media.src} />)}
    {!media.isVideo && <button className="web-intro-enter" onClick={onEnter} type="button">Enter studio</button>}
  </main>;
}

function WaveLetters({ text, className = "" }: { text: string; className?: string }) {
  return <span aria-label={text} className={`topbar-wave-letters ${className}`}>{Array.from(text).map((letter, index) => <span aria-hidden="true" key={`${letter}-${index}`} style={{ animationDelay: `${index * 45}ms` }}>{letter === " " ? "\u00a0" : letter}</span>)}</span>;
}

function SettingsPage() {
  const { settings: scrollMotion, updateSettings: updateScrollMotion, resetSettings: resetScrollMotion } = useScrollMotion();
  const introSetting = useStudioStore((state) => state.introSetting);
  const setIntroSetting = useStudioStore((state) => state.setIntroSetting);
  const introMedia = useIntroSource(introSetting);
  const theme = useStudioStore((state) => state.theme);
  const setTheme = useStudioStore((state) => state.setTheme);
  const reducedMotion = useStudioStore((state) => state.reducedMotion);
  const doubleTapThemeEnabled = useStudioStore((state) => state.doubleTapThemeEnabled);
  const setDoubleTapThemeEnabled = useStudioStore((state) => state.setDoubleTapThemeEnabled);
  const setReducedMotion = useStudioStore((state) => state.setReducedMotion);
  const videoBackgroundEnabled = useStudioStore((state) => state.videoBackgroundEnabled);
  const setVideoBackgroundEnabled = useStudioStore((state) => state.setVideoBackgroundEnabled);
  const project = useStudioStore((state) => state.projects.find((item) => item.id === state.activeProjectId));
  const updateBackground = useStudioStore((state) => state.updateBackground);
  const background = project?.background;
  const hangingTagExists = useHangingTagStore((state) => state.exists);
  const hangingTagName = useHangingTagStore((state) => state.name);
  const createHangingTag = useHangingTagStore((state) => state.createTag);
  const updateHangingTagName = useHangingTagStore((state) => state.updateName);
  const deleteHangingTag = useHangingTagStore((state) => state.deleteTag);
  const [hangingTagDraft, setHangingTagDraft] = useState(hangingTagName);
  useEffect(() => setHangingTagDraft(hangingTagName), [hangingTagName]);
  return (
    <section className="settings-page">
      <header className="page-heading"><div><p className="eyebrow">PREFERENCES</p><h1><CenterRevealWords text="Global settings" /></h1><p>Set the look and motion preferences for this browser.</p></div></header>
      <div className="settings-grid-page">
        <article className="settings-card intro-media-settings">
          <div className="settings-card-heading"><div><h2>Website intro media</h2><p>Shown full screen when the website opens. Videos play once, then open the dashboard.</p></div></div>
          <div className="intro-media-preview">{introMedia.src ? (introMedia.isVideo ? <video controls muted playsInline src={introMedia.src} /> : <img alt="Intro preview" src={introMedia.src} />) : <span>Intro is disabled</span>}</div>
          <div className="intro-media-actions">
            <label className="button button-secondary intro-upload-button"><ImagePlus size={15} />{introSetting.kind === "disabled" ? "Add image or video" : "Replace media"}<input accept="image/*,video/*" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (!file) return; void setIntroSetting({ kind: "custom", blob: file, fileName: file.name }).catch(() => window.alert("This media could not be saved on this device.")); }} type="file" /></label>
            <button className="button button-secondary" onClick={() => void setIntroSetting({ kind: "default" })} type="button"><RotateCcw size={15} />Use default</button>
            {introSetting.kind !== "disabled" && <button className="button button-secondary intro-remove-button" onClick={() => void setIntroSetting({ kind: "disabled" })} type="button"><Trash2 size={15} />Remove</button>}
          </div>
        </article>
        <article className="settings-card">
          <div className="settings-card-heading"><div><h2>Hanging name tag</h2><p>Create, rename, or remove the floating badge.</p></div></div>
          <p className="hint-text">Status: {hangingTagExists ? "Active" : "Deleted"}{hangingTagExists ? ` · Current name: ${hangingTagName}` : ""}</p>
          {hangingTagExists ? <>
            <label className="setting-label">Badge name<input maxLength={22} onChange={(event) => setHangingTagDraft(event.target.value)} value={hangingTagDraft} /></label>
            <div className="intro-media-actions">
              <button className="button button-primary" disabled={!hangingTagDraft.trim() || hangingTagDraft.trim() === hangingTagName} onClick={() => updateHangingTagName(hangingTagDraft)} type="button">Save name</button>
              <button className="button button-secondary intro-remove-button" onClick={deleteHangingTag} type="button"><Trash2 size={15} />Delete tag</button>
            </div>
          </> : <button className="button button-primary" onClick={() => { createHangingTag("ELA"); setHangingTagDraft("ELA"); }} type="button"><Plus size={15} />Create tag</button>}
        </article>
        <article className="settings-card">
          <div className="settings-card-heading"><div><h2>Appearance</h2><p>Cloud Dancer light theme is the default.</p></div></div>
          <div className="theme-options">
            <button className={`theme-option ${theme === "light" ? "selected" : ""}`} onClick={() => setTheme("light")} type="button"><span className="theme-swatch light-swatch" /><strong>Cloud Dancer</strong><small>Light · Pantone 11-4201</small></button>
            <button className={`theme-option ${theme === "dark" ? "selected" : ""}`} onClick={() => setTheme("dark")} type="button"><span className="theme-swatch dark-swatch" /><strong>Midnight</strong><small>Dark interface</small></button>
          </div>
          <div className="gesture-setting"><p className="hint-text">Double-click or double-tap anywhere to switch themes.</p><button className="button button-secondary" onClick={() => setDoubleTapThemeEnabled(!doubleTapThemeEnabled)} type="button">{doubleTapThemeEnabled ? "Disable" : "Enable"} double tap</button></div>
        </article>
        <article className="settings-card">
          <div className="settings-card-heading"><div><h2>Accessibility</h2><p>Reduce motion and continuous effects.</p></div></div>
          <label className="switch-row"><span><strong>Reduce motion</strong><small>Honor this preference across the editor.</small></span><input checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} type="checkbox" /></label>
        </article>
        <article className="settings-card scroll-motion-settings">
          <div className="settings-card-heading"><div><h2>Scroll Motion Settings</h2><p>Adjust temporary motion while scrolling. Elements return to rest when scrolling stops.</p></div></div>
          <label className="switch-row"><span><strong>Enable Scroll Shuffle</strong><small>Apply subtle motion across visible interface elements.</small></span><input checked={scrollMotion.enabled} onChange={(event) => updateScrollMotion({ enabled: event.target.checked })} type="checkbox" /></label>
          <label className="setting-label scroll-range">Master intensity <output>{scrollMotion.intensity}% · {scrollMotion.intensity < 34 ? "Low" : scrollMotion.intensity < 68 ? "Medium" : "High"}</output><input max="100" min="0" onChange={(event) => updateScrollMotion({ intensity: Number(event.target.value) })} type="range" value={scrollMotion.intensity} /></label>
          <label className="setting-label scroll-range">Animation speed <output>{scrollMotion.speed}%</output><input max="160" min="50" onChange={(event) => updateScrollMotion({ speed: Number(event.target.value) })} step="5" type="range" value={scrollMotion.speed} /></label>
          <div className="scroll-motion-toggle-grid">
            {([["text", "Text animation"], ["headings", "Heading animation"], ["buttons", "Button animation"], ["cards", "Card animation"], ["icons", "Icon animation"], ["images", "Image parallax"], ["background", "Background motion"]] as const).map(([key, label]) => <label className="switch-row" key={key}><span><strong>{label}</strong></span><input checked={scrollMotion[key]} onChange={(event) => updateScrollMotion({ [key]: event.target.checked })} type="checkbox" /></label>)}
          </div>
          <label className="setting-label scroll-range">Scroll direction sensitivity <output>{scrollMotion.sensitivity}%</output><input max="100" min="10" onChange={(event) => updateScrollMotion({ sensitivity: Number(event.target.value) })} type="range" value={scrollMotion.sensitivity} /></label>
          <label className="setting-label scroll-range">Stop animation delay <output>{scrollMotion.stopDelay} ms</output><input max="250" min="180" onChange={(event) => updateScrollMotion({ stopDelay: Number(event.target.value) })} step="10" type="range" value={scrollMotion.stopDelay} /></label>
          <button className="button button-secondary" onClick={resetScrollMotion} type="button"><RotateCcw size={15} />Reset scroll motion defaults</button>
        </article>
        {background && (
          <article className="settings-card">
            <div className="settings-card-heading"><div><h2>Ambient background</h2><p>The background layer persists as you switch sections.</p></div></div>
            <label className="switch-row"><span><strong>Animated backdrop</strong><small>Mesh glow and light particles</small></span><input checked={background.enabled} onChange={(event) => updateBackground({ enabled: event.target.checked })} type="checkbox" /></label>
            <label className="switch-row"><span><strong>Looping video background</strong><small>Smoke video across the app backdrop</small></span><input checked={videoBackgroundEnabled} onChange={(event) => setVideoBackgroundEnabled(event.target.checked)} type="checkbox" /></label>
            <div className="settings-control-row"><label>Effect<select onChange={(event) => updateBackground({ effect: event.target.value })} value={background.effect}>{["mesh","orbs","aurora","particles","stars","waves","blobs","grid","plasma"].map((item) => <option key={item}>{item}</option>)}</select></label></div>
            <div className="color-row"><label>Primary color<input onChange={(event) => updateBackground({ colorA: event.target.value })} type="color" value={background.colorA} /></label><label>Secondary color<input onChange={(event) => updateBackground({ colorB: event.target.value })} type="color" value={background.colorB} /></label></div>
            <label className="settings-control-row">Opacity<input max="1" min="0" onChange={(event) => updateBackground({ opacity: Number(event.target.value) })} step=".05" type="range" value={background.opacity} /></label>
            <label className="settings-control-row">Speed<input max="2" min=".1" onChange={(event) => updateBackground({ speed: Number(event.target.value) })} step=".1" type="range" value={background.speed} /></label>
            <label className="settings-control-row">Particles<input max="80" min="0" onChange={(event) => updateBackground({ particleCount: Number(event.target.value) })} type="range" value={background.particleCount} /></label>
          </article>
        )}
        <article className="settings-card"><h2>Local data</h2><p>Projects and uploaded artwork are stored in IndexedDB on this device. Theme and accessibility preferences use local storage.</p><button className="button button-secondary" onClick={() => window.alert("Your local project data stays in this browser. Use the project manager to export or delete projects.")} type="button"><Search size={15} />Storage information</button></article>
      </div>
    </section>
  );
}

function App() {
  const activeSection = useStudioStore((state) => state.activeSection);
  const setActiveSection = useStudioStore((state) => state.setActiveSection);
  const theme = useStudioStore((state) => state.theme);
  const setTheme = useStudioStore((state) => state.setTheme);
  const reducedMotion = useStudioStore((state) => state.reducedMotion);
  const videoBackgroundEnabled = useStudioStore((state) => state.videoBackgroundEnabled);
  const doubleTapThemeEnabled = useStudioStore((state) => state.doubleTapThemeEnabled);
  const projects = useStudioStore((state) => state.projects);
  const activeProjectId = useStudioStore((state) => state.activeProjectId);
  const loadProjects = useStudioStore((state) => state.loadProjects);
  const introSetting = useStudioStore((state) => state.introSetting);
  const introSettingsLoaded = useStudioStore((state) => state.introSettingsLoaded);
  const loadIntroSetting = useStudioStore((state) => state.loadIntroSetting);
  const saveActiveProject = useStudioStore((state) => state.saveActiveProject);
  const addElement = useStudioStore((state) => state.addElement);
  const updateElement = useStudioStore((state) => state.updateElement);
  const selectedElementId = useStudioStore((state) => state.selectedElementId);
  const setPreset = useStudioStore((state) => state.setPreset);
  const isLoading = useStudioStore((state) => state.isLoading);
  const loadError = useStudioStore((state) => state.loadError);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [introComplete, setIntroComplete] = useState(false);
  const lastTap = useRef(0);
  const lastTouchThemeToggle = useRef(0);
  const mainContentRef = useRef<HTMLElement>(null);
  const skipHistoryPush = useRef(false);
  const initializedHistory = useRef(false);

  useEffect(() => { void loadProjects(); }, [loadProjects]);
  useEffect(() => { void loadIntroSetting(); }, [loadIntroSetting]);
  useEffect(() => {
    if (!initializedHistory.current) {
      initializedHistory.current = true;
      const restored = window.history.state?.motionDesignSection;
      if (isSectionId(restored) && restored !== activeSection) {
        skipHistoryPush.current = true;
        setActiveSection(restored);
      } else window.history.replaceState({ ...window.history.state, motionDesignSection: activeSection }, "");
      return;
    }
    if (skipHistoryPush.current) { skipHistoryPush.current = false; return; }
    if (window.history.state?.motionDesignSection !== activeSection) window.history.pushState({ ...window.history.state, motionDesignSection: activeSection }, "");
  }, [activeSection, setActiveSection]);
  useEffect(() => {
    const restoreSection = (event: PopStateEvent) => {
      const candidate = event.state?.motionDesignSection;
      const section = isSectionId(candidate) ? candidate : "dashboard";
      if (section !== useStudioStore.getState().activeSection) {
        skipHistoryPush.current = true;
        setActiveSection(section);
      }
    };
    window.addEventListener("popstate", restoreSection);
    return () => window.removeEventListener("popstate", restoreSection);
  }, [setActiveSection]);
  useEffect(() => {
    if (mainContentRef.current) mainContentRef.current.scrollTop = 0;
  }, [activeSection]);
  useEffect(() => {
    const resetMainScroll = () => {
      window.requestAnimationFrame(() => {
        if (mainContentRef.current) mainContentRef.current.scrollTop = 0;
      });
    };
    window.addEventListener("resize", resetMainScroll);
    window.visualViewport?.addEventListener("resize", resetMainScroll);
    return () => {
      window.removeEventListener("resize", resetMainScroll);
      window.visualViewport?.removeEventListener("resize", resetMainScroll);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle("theme-dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  useEffect(() => {
    if (!activeProjectId || !projects.length) return;
    const timer = window.setTimeout(() => { void saveActiveProject(); }, 600);
    return () => window.clearTimeout(timer);
  }, [projects, activeProjectId, saveActiveProject]);
  useEffect(() => {
    document.documentElement.classList.toggle("force-reduced-motion", reducedMotion);
  }, [reducedMotion]);

  const activeProject = projects.find((project) => project.id === activeProjectId);
  const ambient = activeProject?.background ?? {
    effect: "mesh", colorA: "#9b8cff", colorB: "#6bd5e7",
    opacity: 0.48, speed: 0.7, particleCount: 34, enabled: true,
  };
  const filteredProjects = useMemo(() => projects.filter((project) => project.name.toLowerCase().includes(projectSearch.toLowerCase())), [projects, projectSearch]);

  function applyPreset(preset: MotionPreset) {
    setPreset(preset);
    const kind: ElementKind = preset.kind === "image" ? "image" : preset.kind === "button" ? "button" : preset.kind === "icon" ? "icon" : "text";
    const currentProject = useStudioStore.getState().projects.find((item) => item.id === useStudioStore.getState().activeProjectId);
    if (!selectedElementId || !currentProject?.elements.some((element) => element.id === selectedElementId)) addElement(kind);
    const nextSelected = useStudioStore.getState().selectedElementId;
    if (nextSelected) updateElement(nextSelected, { effect: preset.keyframe });
    const section: SectionId = preset.kind === "image" ? "image" : preset.kind === "button" ? "button" : preset.kind === "icon" ? "icons" : "text";
    setActiveSection(section);
  }

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  function handleDoubleClick() {
    if (!doubleTapThemeEnabled) return;
    if (Date.now() - lastTouchThemeToggle.current < 700) return;
    toggleTheme();
  }

  function handleTouchEnd() {
    if (!doubleTapThemeEnabled) return;
    const current = Date.now();
    if (current - lastTap.current < 320) {
      toggleTheme();
      lastTouchThemeToggle.current = current;
      lastTap.current = 0;
    } else {
      lastTap.current = current;
    }
  }

  function renderTopbarContents() {
    return <>
      <div className="topbar-brand"><span aria-label="M logo" className="brand-symbol brand-image-logo"><img alt="" src="/assets/m-logo.jpg" /></span><strong><WaveLetters text="Motion" /><WaveLetters className="topbar-wave-accent" text="Design" /></strong></div>
      <button aria-label="Toggle navigation" className="mobile-menu-button" onClick={() => setMobileMenuOpen((open) => !open)} type="button"><Menu size={19} /></button>
      <div className="topbar-project">
        <span className="project-breadcrumb"><WaveLetters text="Workspace" /></span><span className="breadcrumb-divider">/</span>
        <select aria-label="Active project" onChange={(event) => useStudioStore.getState().openProject(event.target.value)} value={activeProjectId ?? ""}>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <button aria-label="Create new project" className="small-icon-button" onClick={() => { void useStudioStore.getState().createProject(); setActiveSection("text"); }} type="button"><Plus size={16} /></button>
      </div>
      <div className="topbar-actions">
        <label className="topbar-search"><Search size={16} /><input aria-label="Search projects" onChange={(event) => setProjectSearch(event.target.value)} placeholder="" value={projectSearch} />{!projectSearch && <span aria-hidden="true" className="animated-search-placeholder">{"Search projects".split("").map((letter, index) => <span key={index} style={{ animationDelay: `${index * 45}ms` }}>{letter === " " ? "\u00a0" : letter}</span>)}</span>}<span className="search-shortcut">⌘ K</span></label>
        <button aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} className="theme-toggle" onClick={toggleTheme} type="button">{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
        <button className="avatar-button" onClick={() => setActiveSection("settings")} type="button">E</button>
      </div>
    </>;
  }

  if (isLoading || !introSettingsLoaded) return <div className="app-loading"><div className="loading-mark">M</div><span>Opening your studio…</span></div>;
  if (!introComplete && introSetting.kind !== "disabled") return <WebIntro onEnter={() => setIntroComplete(true)} setting={introSetting} />;

  return (
    <ScrollMotionProvider reducedMotion={reducedMotion}><div className="app-frame" onDoubleClick={handleDoubleClick} onTouchEnd={handleTouchEnd}>
      <style>{Object.entries(motionKeyframes).map(([name, keyframes]) => `@keyframes ${name}{${keyframes}}`).join("\n")}</style>
      <Suspense fallback={null}><AmbientBackground forceReducedMotion={reducedMotion} settings={ambient} videoEnabled={videoBackgroundEnabled} /></Suspense>
      <header className="topbar">
        <div className="topbar-marquee"><div className="topbar-marquee-track">
          <div className="topbar-content-group">{renderTopbarContents()}</div>
          <div aria-hidden="true" className="topbar-content-group topbar-marquee-copy" inert>{renderTopbarContents()}</div>
        </div></div>
      </header>
      {createPortal(<Suspense fallback={<div aria-hidden="true" className="topbar-tag-loading" />}><div className="topbar-tag-slot"><HangingNameTag isDashboard={activeSection === "dashboard"} /></div></Suspense>, document.body)}
      {projectSearch && <div className="project-search-results">{filteredProjects.length ? filteredProjects.map((project) => <button key={project.id} onClick={() => { useStudioStore.getState().openProject(project.id); setProjectSearch(""); }} type="button">{project.name}<small>{new Date(project.updatedAt).toLocaleDateString()}</small></button>) : <span>No matching projects</span>}</div>}

      <Sidebar active={activeSection} instanceId="desktop" setActive={setActiveSection} collapsed={sidebarCollapsed} toggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)} />
      {mobileMenuOpen && <div className="mobile-menu-overlay" onClick={() => setMobileMenuOpen(false)}><div className="mobile-menu-content" onClick={(event) => event.stopPropagation()}><Sidebar active={activeSection} instanceId="mobile" setActive={(section) => { setActiveSection(section); setMobileMenuOpen(false); }} collapsed={false} toggleCollapsed={() => setMobileMenuOpen(false)} /></div></div>}

      <main className={`main-content ${sidebarCollapsed ? "main-content-wide" : ""}`} ref={mainContentRef}>
        <div className="content-topline"><span>{sectionTitles[activeSection]}</span><div><span className="save-status"><i />Autosaved</span><span className="cloud-note">Saved on this device</span></div></div>
        {loadError && <div className="error-banner" role="alert">{loadError}<button onClick={() => useStudioStore.setState({ loadError: null })} type="button">Dismiss</button></div>}
        <AnimatePresence mode="wait">
          <motion.div className="page-content" key={activeSection} initial={false} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
            {activeSection === "dashboard" && <Dashboard setSection={setActiveSection} />}
            {activeSection === "library" && <MotionLibrary onUsePreset={applyPreset} />}
            {activeSection === "projects" && <ProjectsPage setSection={setActiveSection} />}
            {activeSection === "settings" && <SettingsPage />}
            {editorSections.includes(activeSection) && <StudioEditor section={activeSection} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <nav aria-label="Quick navigation" className="mobile-bottom-nav">
        {(["dashboard", "library", "text", "projects", "settings"] as SectionId[]).map((section) => (
          <button aria-current={activeSection === section ? "page" : undefined} aria-label={sectionTitles[section]} className={`nav-letter-effect ${activeSection === section ? "mobile-nav-active" : ""}`} data-letter-animation={navLetterAnimations[section]} key={section} onClick={() => setActiveSection(section)} type="button">
            <span aria-hidden="true">{section === "dashboard" ? "⌂" : section === "library" ? "✦" : section === "text" ? "T" : section === "projects" ? "▤" : "⚙"}</span><small><NavLetterLabel label={sectionTitles[section].replace("Animation ", "")} /></small>
          </button>
        ))}
      </nav>
      <CenterReveal reducedMotion={reducedMotion} />
    </div></ScrollMotionProvider>
  );
}

export default App;
