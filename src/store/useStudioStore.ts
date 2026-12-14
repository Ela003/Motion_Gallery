import { create } from "zustand";
import type { MotionPreset } from "../data/motions";
import { getSetting, listProjects, removeProject, saveProject, saveSetting } from "../lib/database";
import type { BackgroundSettings, ElementKind, MotionProject, SectionId, StudioElement } from "../types";

const defaultBackground: BackgroundSettings = {
  effect: "mesh",
  colorA: "#9b8cff",
  colorB: "#6bd5e7",
  opacity: 0.48,
  speed: 0.7,
  particleCount: 34,
  enabled: true,
};
let projectsLoadPromise: Promise<void> | null = null;
export type IntroSetting = { kind: "default" } | { kind: "custom"; blob: Blob; fileName: string } | { kind: "disabled" };

function createElement(kind: ElementKind, count: number): StudioElement {
  const id = crypto.randomUUID();
  const defaults: Record<ElementKind, Pick<StudioElement, "name" | "text" | "width" | "height" | "color" | "fill" | "radius">> = {
    text: { name: `Text ${count}`, text: "Your words", width: 250, height: 90, color: "#22242a", fill: "transparent", radius: 8 },
    image: { name: `Image ${count}`, text: "", width: 240, height: 180, color: "#22242a", fill: "#f0eee9", radius: 12 },
    button: { name: `Button ${count}`, text: "Click me", width: 180, height: 58, color: "#ffffff", fill: "#7658d5", radius: 16 },
    shape: { name: `Shape ${count}`, text: "", width: 150, height: 120, color: "#ffffff", fill: "#70c6df", radius: 20 },
    icon: { name: `Icon ${count}`, text: "✦", width: 100, height: 100, color: "#7658d5", fill: "transparent", radius: 50 },
  };
  return {
    id, kind, ...defaults[kind], x: Math.min(78, 20 + count * 4), y: Math.min(78, 22 + count * 4),
    scale: 1, rotation: 0, opacity: 1, fontFamily: "Inter, sans-serif", fontSize: 44,
    fontWeight: 750, letterSpacing: 0, lineHeight: 1.1, textAlign: "center",
    shadow: 0, blur: 0, brightness: 1, contrast: 1, saturation: 1, imageFit: "contain",
    buttonState: "default",
    effect: kind === "text" ? "wave" : "fadeIn", duration: 1.4,
    delay: 0, locked: false, hidden: false,
  };
}

function makeProject(name: string): MotionProject {
  const now = Date.now();
  return {
    id: crypto.randomUUID(), name, updatedAt: now, createdAt: now,
    elements: [createElement("text", 1)],
    background: { ...defaultBackground },
  };
}

interface StudioState {
  activeSection: SectionId;
  setActiveSection: (section: SectionId) => void;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  reducedMotion: boolean;
  setReducedMotion: (enabled: boolean) => void;
  doubleTapThemeEnabled: boolean;
  setDoubleTapThemeEnabled: (enabled: boolean) => void;
  videoBackgroundEnabled: boolean;
  setVideoBackgroundEnabled: (enabled: boolean) => void;
  introSetting: IntroSetting;
  introSettingsLoaded: boolean;
  loadIntroSetting: () => Promise<void>;
  setIntroSetting: (setting: IntroSetting) => Promise<void>;
  projects: MotionProject[];
  activeProjectId: string | null;
  selectedElementId: string | null;
  selectedPreset: MotionPreset | null;
  isLoading: boolean;
  loadError: string | null;
  loadProjects: () => Promise<void>;
  createProject: (name?: string) => Promise<string>;
  openProject: (id: string) => void;
  renameProject: (id: string, name: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  saveActiveProject: () => Promise<void>;
  updateElement: (id: string, patch: Partial<StudioElement>) => void;
  addElement: (kind: ElementKind) => void;
  deleteElement: (id: string) => void;
  selectElement: (id: string | null) => void;
  setPreset: (preset: MotionPreset) => void;
  updateBackground: (patch: Partial<BackgroundSettings>) => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  activeSection: "dashboard",
  setActiveSection: (activeSection) => set({ activeSection }),
  theme: localStorage.getItem("motion-theme") === "dark" ? "dark" : "light",
  setTheme: (theme) => {
    localStorage.setItem("motion-theme", theme);
    set({ theme });
  },
  reducedMotion: localStorage.getItem("motion-reduced") === "true",
  setReducedMotion: (reducedMotion) => {
    localStorage.setItem("motion-reduced", String(reducedMotion));
    set({ reducedMotion });
  },
  doubleTapThemeEnabled: localStorage.getItem("motion-double-tap-theme") !== "false",
  setDoubleTapThemeEnabled: (enabled) => {
    localStorage.setItem("motion-double-tap-theme", String(enabled));
    set({ doubleTapThemeEnabled: enabled });
  },
  videoBackgroundEnabled: localStorage.getItem("motion-video-background") !== "false",
  setVideoBackgroundEnabled: (enabled) => {
    localStorage.setItem("motion-video-background", String(enabled));
    set({ videoBackgroundEnabled: enabled });
  },
  introSetting: { kind: "default" },
  introSettingsLoaded: false,
  loadIntroSetting: async () => {
    try {
      const stored = await getSetting<IntroSetting>("web-intro");
      set({ introSetting: stored ?? { kind: "default" }, introSettingsLoaded: true });
    } catch {
      set({ introSettingsLoaded: true });
    }
  },
  setIntroSetting: async (introSetting) => {
    await saveSetting("web-intro", introSetting);
    set({ introSetting });
  },
  projects: [],
  activeProjectId: null,
  selectedElementId: null,
  selectedPreset: null,
  isLoading: true,
  loadError: null,
  loadProjects: async () => {
    if (projectsLoadPromise) return projectsLoadPromise;
    projectsLoadPromise = (async () => {
      try {
        const stored = await listProjects();
        const projects: MotionProject[] = [];
        for (const project of stored) {
          let migrated = false;
          const elements = project.elements.map((element) => {
            const x = element.x > 100 ? element.x / 9 : element.x;
            const y = element.y > 100 ? element.y / 5.06 : element.y;
            if (x === element.x && y === element.y) return element;
            migrated = true;
            const missingStyles = !("fontSize" in element);
            if (missingStyles) migrated = true;
            return {
              ...element,
              x: Math.max(0, Math.min(100, x)),
              y: Math.max(0, Math.min(100, y)),
              fontFamily: element.fontFamily ?? "Inter, sans-serif",
              fontSize: element.fontSize ?? 44,
              fontWeight: element.fontWeight ?? 750,
              letterSpacing: element.letterSpacing ?? 0,
              lineHeight: element.lineHeight ?? 1.1,
              textAlign: element.textAlign ?? "center",
              shadow: element.shadow ?? 0,
              blur: element.blur ?? 0,
              brightness: element.brightness ?? 1,
              contrast: element.contrast ?? 1,
              saturation: element.saturation ?? 1,
              imageFit: element.imageFit ?? "contain",
              buttonState: element.buttonState ?? "default",
            };
          });
          const normalized = migrated ? { ...project, elements } : project;
          if (migrated) await saveProject(normalized);
          projects.push(normalized);
        }
        set({ projects, isLoading: false, loadError: null });
        if (projects.length && !get().activeProjectId) {
          set({ activeProjectId: projects[0].id, selectedElementId: projects[0].elements[0]?.id ?? null });
        } else if (!projects.length) {
          const id = await get().createProject("Untitled motion");
          set({ activeProjectId: id });
        }
      } catch (error) {
        set({ isLoading: false, loadError: error instanceof Error ? error.message : "Could not load local projects." });
      } finally {
        projectsLoadPromise = null;
      }
    })();
    return projectsLoadPromise;
  },
  createProject: async (name = "Untitled motion") => {
    const project = makeProject(name.trim() || "Untitled motion");
    try {
      await saveProject(project);
      set((state) => ({
        projects: [project, ...state.projects],
        activeProjectId: project.id,
        selectedElementId: project.elements[0]?.id ?? null,
      }));
      return project.id;
    } catch (error) {
      set({ loadError: error instanceof Error ? error.message : "Could not save this project." });
      throw error;
    }
  },
  openProject: (id) => {
    const project = get().projects.find((item) => item.id === id);
    if (project) set({ activeProjectId: id, selectedElementId: project.elements[0]?.id ?? null, activeSection: "text" });
  },
  renameProject: async (id, name) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    set((state) => ({ projects: state.projects.map((project) => project.id === id ? { ...project, name: cleanName, updatedAt: Date.now() } : project) }));
    await get().saveActiveProject();
    const updated = get().projects.find((project) => project.id === id);
    if (updated) await saveProject(updated);
  },
  duplicateProject: async (id) => {
    const original = get().projects.find((project) => project.id === id);
    if (!original) return;
    const copy: MotionProject = { ...original, id: crypto.randomUUID(), name: `${original.name} copy`, createdAt: Date.now(), updatedAt: Date.now(), elements: original.elements.map((element) => ({ ...element, id: crypto.randomUUID() })) };
    await saveProject(copy);
    set((state) => ({ projects: [copy, ...state.projects] }));
  },
  deleteProject: async (id) => {
    await removeProject(id);
    set((state) => {
      const projects = state.projects.filter((project) => project.id !== id);
      const activeProjectId = state.activeProjectId === id ? projects[0]?.id ?? null : state.activeProjectId;
      const active = projects.find((project) => project.id === activeProjectId);
      return { projects, activeProjectId, selectedElementId: active?.elements[0]?.id ?? null };
    });
    if (!get().projects.length) await get().createProject("Untitled motion");
  },
  saveActiveProject: async () => {
    const { projects, activeProjectId } = get();
    const active = projects.find((project) => project.id === activeProjectId);
    if (!active) return;
    try {
      await saveProject(active);
    } catch (error) {
      set({ loadError: error instanceof Error ? error.message : "Autosave failed. Your changes are still in this session." });
    }
  },
  updateElement: (id, patch) => set((state) => ({
    projects: state.projects.map((project) => project.id === state.activeProjectId
      ? { ...project, updatedAt: Date.now(), elements: project.elements.map((element) => element.id === id ? { ...element, ...patch } : element) }
      : project),
  })),
  addElement: (kind) => set((state) => {
    const project = state.projects.find((item) => item.id === state.activeProjectId);
    if (!project) return {};
    const element = createElement(kind, project.elements.length + 1);
    return {
      selectedElementId: element.id,
      projects: state.projects.map((item) => item.id === project.id ? { ...item, updatedAt: Date.now(), elements: [...item.elements, element] } : item),
    };
  }),
  deleteElement: (id) => set((state) => {
    const project = state.projects.find((item) => item.id === state.activeProjectId);
    if (!project) return {};
    const elements = project.elements.filter((element) => element.id !== id);
    return {
      selectedElementId: state.selectedElementId === id ? elements[0]?.id ?? null : state.selectedElementId,
      projects: state.projects.map((item) => item.id === project.id ? { ...item, updatedAt: Date.now(), elements } : item),
    };
  }),
  selectElement: (selectedElementId) => set({ selectedElementId }),
  setPreset: (selectedPreset) => set({ selectedPreset }),
  updateBackground: (patch) => set((state) => ({
    projects: state.projects.map((project) => project.id === state.activeProjectId
      ? { ...project, updatedAt: Date.now(), background: { ...project.background, ...patch } }
      : project),
  })),
}));
