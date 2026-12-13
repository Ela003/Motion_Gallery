import {
  AudioLines, Box, BriefcaseBusiness, ChevronLeft, ChevronRight,
  Clapperboard, Home, Image, Layers3, MousePointer2, Palette, PanelTop, Settings2,
  Shapes, Type, WandSparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SectionId } from "../types";

interface NavigationItem {
  id: SectionId;
  label: string;
  icon: LucideIcon;
}

type LetterAnimation = "shake" | "wave" | "glitch" | "neon-glow" | "stretch" | "letter-slide";

export const navLetterAnimations: Partial<Record<SectionId, LetterAnimation>> = {
  dashboard: "shake",
  library: "wave",
  text: "glitch",
  image: "neon-glow",
  button: "stretch",
  background: "letter-slide",
};

export function NavLetterLabel({ label }: { label: string }) {
  return (
    <span aria-hidden="true" className="nav-letter-label">
      {Array.from(label, (letter, index) => (
        <span className="nav-letter" key={index} style={{ animationDelay: `${index * 22}ms` }}>
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </span>
  );
}

const navigation: { heading: string; items: NavigationItem[] }[] = [
  { heading: "Workspace", items: [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "library", label: "Animation library", icon: Clapperboard },
    { id: "text", label: "Text studio", icon: Type },
    { id: "image", label: "Image studio", icon: Image },
    { id: "button", label: "Button studio", icon: MousePointer2 },
    { id: "background", label: "Backgrounds", icon: Palette },
  ] },
  { heading: "More studios", items: [
    { id: "icons", label: "Icon & SVG", icon: WandSparkles },
    { id: "shapes", label: "Shape studio", icon: Shapes },
    { id: "threeD", label: "3D motion", icon: Box },
    { id: "scroll", label: "Scroll motion", icon: AudioLines },
    { id: "transitions", label: "Transitions", icon: PanelTop },
    { id: "timeline", label: "Timeline", icon: Layers3 },
  ] },
  { heading: "Manage", items: [
    { id: "projects", label: "Projects", icon: BriefcaseBusiness },
    { id: "settings", label: "Settings", icon: Settings2 },
  ] },
];

interface SidebarProps {
  active: SectionId;
  setActive: (section: SectionId) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
}

export function Sidebar({ active, setActive, collapsed, toggleCollapsed }: SidebarProps) {
  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
      <div className="sidebar-scroll">
        {navigation.map((group) => (
          <div className="nav-group" key={group.heading}>
            {!collapsed && <p className="nav-heading">{group.heading}</p>}
            {group.items.map(({ id, label, icon: Icon }) => (
              <button
                aria-current={active === id ? "page" : undefined}
                aria-label={label}
                className={`nav-item nav-letter-effect ${active === id ? "nav-item-active" : ""}`}
                data-letter-animation={navLetterAnimations[id]}
                key={id}
                onClick={() => setActive(id)}
                title={collapsed ? label : undefined}
                type="button"
              >
                <Icon size={18} strokeWidth={1.8} />
                {!collapsed && <NavLetterLabel label={label} />}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="sidebar-bottom">
        <button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="collapse-button" onClick={toggleCollapsed} type="button">
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          {!collapsed && <span>Collapse menu</span>}
        </button>
      </div>
    </aside>
  );
}
