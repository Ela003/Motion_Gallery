import type { MotionKeyframe } from "./data/motions";

export type SectionId =
  | "dashboard" | "library" | "text" | "image" | "button" | "background"
  | "icons" | "shapes" | "threeD" | "scroll" | "transitions" | "timeline"
  | "projects" | "settings";

export type ElementKind = "text" | "image" | "button" | "shape" | "icon";
export type ButtonState = "default" | "hover" | "active" | "disabled" | "loading";

export interface StudioElement {
  id: string;
  name: string;
  kind: ElementKind;
  text: string;
  imageData?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
  rotation: number;
  opacity: number;
  color: string;
  fill: string;
  radius: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  letterSpacing: number;
  lineHeight: number;
  textAlign: "left" | "center" | "right";
  shadow: number;
  blur: number;
  brightness: number;
  contrast: number;
  saturation: number;
  imageFit: "contain" | "cover";
  buttonState: ButtonState;
  effect: MotionKeyframe;
  duration: number;
  delay: number;
  locked: boolean;
  hidden: boolean;
}

export interface BackgroundSettings {
  effect: string;
  colorA: string;
  colorB: string;
  opacity: number;
  speed: number;
  particleCount: number;
  enabled: boolean;
}

export interface MotionProject {
  id: string;
  name: string;
  updatedAt: number;
  createdAt: number;
  elements: StudioElement[];
  background: BackgroundSettings;
}
