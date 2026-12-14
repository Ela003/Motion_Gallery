import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export interface ScrollMotionSettings {
  enabled: boolean;
  intensity: number;
  speed: number;
  text: boolean;
  headings: boolean;
  buttons: boolean;
  cards: boolean;
  icons: boolean;
  images: boolean;
  background: boolean;
  sensitivity: number;
  stopDelay: number;
}

export const defaultScrollMotionSettings: ScrollMotionSettings = {
  enabled: true, intensity: 45, speed: 100, text: true, headings: true,
  buttons: true, cards: true, icons: true, images: true, background: true,
  sensitivity: 50, stopDelay: 220,
};

const STORAGE_KEY = "motion-scroll-shuffle-settings";
interface ScrollMotionContextValue {
  settings: ScrollMotionSettings;
  updateSettings: (patch: Partial<ScrollMotionSettings>) => void;
  resetSettings: () => void;
}
const ScrollMotionContext = createContext<ScrollMotionContextValue | null>(null);

function loadSettings(): ScrollMotionSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...defaultScrollMotionSettings, ...JSON.parse(stored) } : defaultScrollMotionSettings;
  } catch { return defaultScrollMotionSettings; }
}

type MotionKind = "heading" | "text" | "button" | "card" | "icon" | "image" | "navigation" | "background";
const targetSelector = [
  ".page-heading h1", ".page-heading h2", ".section-title-row h2", ".panel-heading h2", ".settings-card h2",
  ".eyebrow", ".welcome-copy > p", ".nav-letter", ".button", ".icon-button", ".small-icon-button", ".theme-toggle", ".avatar-button", ".nav-item",
  ".welcome-panel", ".recent-project", ".new-project-card", ".empty-project", ".quick-motion", ".preset-card", ".project-card", ".settings-card", ".editor-left-panel", ".inspector", ".three-card",
  ".nav-icon-motion svg", ".quick-motion-icon svg", ".icon-button svg", ".button svg", ".welcome-art img", ".preset-demo-image", ".project-thumb img", ".ambient-atmosphere",
].join(",");

function getMotionKind(element: Element): MotionKind {
  if (element.matches(".ambient-atmosphere")) return "background";
  if (element.matches("img, .welcome-art img, .preset-demo-image, .project-thumb img")) return "image";
  if (element.matches(".nav-letter, .eyebrow, .welcome-copy > p")) return "text";
  if (element.matches(".page-heading h1, .page-heading h2, .section-title-row h2, .panel-heading h2, .settings-card h2")) return "heading";
  if (element.matches(".nav-item")) return "navigation";
  if (element.matches(".nav-icon-motion svg, .quick-motion-icon svg, .icon-button svg, .button svg")) return "icon";
  if (element.matches(".button, .icon-button, .small-icon-button, .theme-toggle, .avatar-button")) return "button";
  return "card";
}

function isMotionEnabled(kind: MotionKind, settings: ScrollMotionSettings) {
  if (kind === "heading") return settings.headings;
  if (kind === "text") return settings.text;
  if (kind === "button") return settings.buttons;
  if (kind === "card") return settings.cards;
  if (kind === "icon") return settings.icons;
  if (kind === "image") return settings.images;
  if (kind === "background") return settings.background;
  return settings.icons;
}

export function ScrollMotionProvider({ children, reducedMotion }: { children: ReactNode; reducedMotion: boolean }) {
  const [settings, setSettings] = useState(loadSettings);
  const settingsRef = useRef(settings);
  const reducedMotionRef = useRef(reducedMotion);
  settingsRef.current = settings;
  reducedMotionRef.current = reducedMotion;
  const updateSettings = useCallback((patch: Partial<ScrollMotionSettings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSettings(next);
  }, []);
  const resetSettings = useCallback(() => {
    settingsRef.current = defaultScrollMotionSettings;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultScrollMotionSettings));
    setSettings(defaultScrollMotionSettings);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.scrollMotionActive = "false";
    root.style.setProperty("--scroll-motion-duration", `${Math.max(80, 24000 / Math.max(25, settings.speed))}ms`);
    root.style.setProperty("--scroll-background-y", "0px");
    document.querySelectorAll<HTMLElement>("[data-scroll-motion-target]").forEach((element) => {
      element.style.setProperty("--scroll-motion-x", "0px");
      element.style.setProperty("--scroll-motion-y", "0px");
      element.style.setProperty("--scroll-motion-rotate", "0deg");
      element.style.setProperty("--scroll-motion-scale", "1");
      element.style.setProperty("--scroll-motion-blur", "0px");
    });
  }, [settings, reducedMotion]);

  useEffect(() => {
    const root = document.documentElement;
    const visible = new Set<Element>();
    const kinds = new WeakMap<Element, MotionKind>();
    let frame = 0;
    let stopTimer = 0;
    let sequence = 0;
    let suppressed = false;
    let lastScrollAt = 0;
    const previousPositions = new WeakMap<EventTarget, number>();
    const targetIndices = new WeakMap<Element, number>();
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else {
          visible.delete(entry.target);
          const style = (entry.target as HTMLElement).style;
          style.setProperty("--scroll-motion-x", "0px");
          style.setProperty("--scroll-motion-y", "0px");
          style.setProperty("--scroll-motion-rotate", "0deg");
          style.setProperty("--scroll-motion-scale", "1");
          style.setProperty("--scroll-motion-blur", "0px");
        }
      }
    }, { rootMargin: "80px 0px" });

    const observeTargets = (node: ParentNode) => {
      if (node instanceof Element && node.matches(targetSelector)) {
        const kind = getMotionKind(node);
        if (kind !== "background" && node.closest(".canvas-workspace, .timeline, .inspector-fields, form, [contenteditable='true']")) return;
        kinds.set(node, kind);
        if (!targetIndices.has(node)) targetIndices.set(node, sequence++ % 7);
        node.setAttribute("data-scroll-motion-target", kind);
        observer.observe(node);
      }
      node.querySelectorAll?.(targetSelector).forEach((element) => {
        const kind = getMotionKind(element);
        if (kind !== "background" && element.closest(".canvas-workspace, .timeline, .inspector-fields, form, [contenteditable='true']")) return;
        kinds.set(element, kind);
        if (!targetIndices.has(element)) targetIndices.set(element, sequence++ % 7);
        element.setAttribute("data-scroll-motion-target", kind);
        observer.observe(element);
      });
    };
    document.querySelectorAll("[data-scroll-motion-target]").forEach((element) => element.removeAttribute("data-scroll-motion-target"));
    observeTargets(document.body);
    root.dataset.scrollMotionActive = "false";
    const mutationObserver = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node instanceof Element) observeTargets(node);
    })));
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    const setResting = () => {
      root.dataset.scrollMotionActive = "false";
      root.style.setProperty("--scroll-motion-duration", `${Math.max(80, 24000 / Math.max(25, settingsRef.current.speed))}ms`);
      root.style.setProperty("--scroll-background-y", "0px");
      visible.forEach((element) => {
        const style = (element as HTMLElement).style;
        style.setProperty("--scroll-motion-x", "0px");
        style.setProperty("--scroll-motion-y", "0px");
        style.setProperty("--scroll-motion-rotate", "0deg");
        style.setProperty("--scroll-motion-scale", "1");
        style.setProperty("--scroll-motion-blur", "0px");
      });
    };
    const onFrame = (delta: number, velocity: number) => {
      frame = 0;
      const current = settingsRef.current;
      if (document.hidden || suppressed || reducedMotionRef.current || motionPreference.matches || !current.enabled) return;
      const intensity = current.intensity / 100;
      const velocityFactor = Math.min(1.6, Math.abs(velocity) / (1.45 - current.sensitivity / 100));
      const strength = intensity * Math.max(0.16, velocityFactor) * Math.min(1.35, current.speed / 100);
      const direction = Math.sign(delta) || 1;
      root.dataset.scrollMotionActive = "true";
      root.style.setProperty("--scroll-motion-duration", "0ms");
      root.style.setProperty("--scroll-background-y", current.background ? `${-direction * strength * 4}px` : "0px");
      visible.forEach((element) => {
        const kind = kinds.get(element);
        if (!kind || !isMotionEnabled(kind, current)) return;
        const index = targetIndices.get(element) ?? 0;
        let x = 0, y = 0, rotate = 0, scale = 1;
        const amplitude = strength * 5;
        if (kind === "heading") { x = -direction * amplitude * 0.45; y = -direction * amplitude * 0.2; rotate = direction * strength * 0.35; }
        else if (kind === "text") { y = -direction * amplitude * (0.14 + index * 0.025); }
        else if (kind === "button") { y = -direction * amplitude * 0.4; rotate = direction * strength * (index % 2 ? 0.42 : -0.42); }
        else if (kind === "card") { y = -direction * amplitude * (0.35 + (index % 3) * 0.13); x = (index % 2 ? 1 : -1) * strength * 1.4; rotate = direction * strength * (index % 2 ? 0.28 : -0.28); }
        else if (kind === "icon") { rotate = direction * strength * (index % 2 ? 2 : -2); scale = 1 + strength * 0.012; }
        else if (kind === "image") { y = -direction * amplitude * 0.35; scale = 1 + strength * 0.008; }
        else if (kind === "navigation") { y = -direction * strength * 1.1; }
        const style = (element as HTMLElement).style;
        style.setProperty("--scroll-motion-x", `${x}px`);
        style.setProperty("--scroll-motion-y", `${y}px`);
        style.setProperty("--scroll-motion-rotate", `${rotate}deg`);
        style.setProperty("--scroll-motion-scale", `${scale}`);
        style.setProperty("--scroll-motion-blur", kind === "heading" || kind === "text" ? `${Math.min(0.28, strength * 0.12)}px` : "0px");
      });
      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(setResting, settingsRef.current.stopDelay);
    };
    const onScroll = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const scroller = target.closest(".main-content, .sidebar-scroll") ?? target;
      if (scroller.closest("input, textarea, select, [contenteditable='true'], .motion-canvas, .timeline")) return;
      const position = scroller.scrollTop;
      const previous = previousPositions.get(scroller) ?? position;
      const delta = position - previous;
      previousPositions.set(scroller, position);
      if (!delta) return;
      const now = performance.now();
      const velocity = delta / Math.max(8, now - lastScrollAt || 16);
      lastScrollAt = now;
      if (document.hidden || suppressed || reducedMotionRef.current || motionPreference.matches || !settingsRef.current.enabled) return;
      if (!frame) frame = window.requestAnimationFrame(() => onFrame(delta, velocity));
      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(setResting, settingsRef.current.stopDelay);
    };
    const onPointerDown = (event: PointerEvent) => { suppressed = event.target instanceof Element && !!event.target.closest("input, textarea, select, [contenteditable='true'], .canvas-workspace, .timeline"); };
    const onPointerUp = () => { suppressed = false; };
    const onVisibility = () => { if (document.hidden) { window.cancelAnimationFrame(frame); frame = 0; window.clearTimeout(stopTimer); setResting(); } };
    const onMotionPreference = () => { if (motionPreference.matches) { window.cancelAnimationFrame(frame); frame = 0; window.clearTimeout(stopTimer); setResting(); } };
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerUp, true);
    document.addEventListener("pointercancel", onPointerUp, true);
    document.addEventListener("visibilitychange", onVisibility);
    motionPreference.addEventListener("change", onMotionPreference);
    return () => {
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
      document.removeEventListener("pointercancel", onPointerUp, true);
      document.removeEventListener("visibilitychange", onVisibility);
      motionPreference.removeEventListener("change", onMotionPreference);
      observer.disconnect();
      mutationObserver.disconnect();
      window.cancelAnimationFrame(frame);
      window.clearTimeout(stopTimer);
      delete root.dataset.scrollMotionActive;
      root.style.removeProperty("--scroll-motion-duration");
      root.style.removeProperty("--scroll-background-y");
      document.querySelectorAll("[data-scroll-motion-target]").forEach((element) => {
        element.removeAttribute("data-scroll-motion-target");
        (element as HTMLElement).style.removeProperty("--scroll-motion-x");
        (element as HTMLElement).style.removeProperty("--scroll-motion-y");
        (element as HTMLElement).style.removeProperty("--scroll-motion-rotate");
        (element as HTMLElement).style.removeProperty("--scroll-motion-scale");
        (element as HTMLElement).style.removeProperty("--scroll-motion-blur");
      });
      visible.clear();
    };
  }, []);

  const value = useMemo(() => ({ settings, updateSettings, resetSettings }), [settings, updateSettings, resetSettings]);
  return <ScrollMotionContext.Provider value={value}>{children}</ScrollMotionContext.Provider>;
}

export function useScrollMotion() {
  const value = useContext(ScrollMotionContext);
  if (!value) throw new Error("useScrollMotion must be used inside ScrollMotionProvider");
  return value;
}
