import {
  AudioLines, Box, BriefcaseBusiness, ChevronLeft,
  Clapperboard, Home, Image, Layers3, MousePointer2, Palette, PanelTop, Settings2,
  Shapes, Type, WandSparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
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

function MorphingSidebarHeading({ label }: { label: string }) {
  return <>{Array.from(label).map((letter, index) => <span className="sidebar-heading-morph-letter" key={`${letter}-${index}`} style={{ animationDelay: `${index * 48}ms` }}>{letter === " " ? "\u00a0" : letter}</span>)}</>;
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
  instanceId?: string;
}

const sidebarVariants: Variants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.035, delayChildren: 0.04 } },
};
const groupVariants: Variants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.055 } },
};
const groupContentVariants: Variants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { delayChildren: 0.62, staggerChildren: 0.045 } },
};
const groupBarVariants: Variants = {
  hidden: { scaleX: 0, opacity: 0 },
  visible: { scaleX: [0, 1, 0], opacity: [1, 1, 0], transition: { duration: 0.58, times: [0, 0.72, 1], ease: "easeInOut" } },
};
const groupLabelVariants: Variants = {
  hidden: { opacity: 0, x: -5 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.22, ease: "easeOut" } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 7 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.24, ease: "easeOut" } },
  hover: { x: 3, transition: { duration: 0.2, ease: "easeOut" } },
};
const iconVariants: Record<SectionId, Variants> = {
  dashboard: { hidden: { y: 0 }, visible: { y: 0 }, hover: { y: [0, -3, 0], transition: { duration: 0.38 } } },
  library: { hidden: { rotate: 0 }, visible: { rotate: 0 }, hover: { rotate: [0, -7, 7, 0], transition: { duration: 0.4 } } },
  text: { hidden: { scale: 1 }, visible: { scale: 1 }, hover: { scale: [1, 1.14, 1], transition: { duration: 0.36 } } },
  image: { hidden: { scale: 1 }, visible: { scale: 1 }, hover: { scale: [1, 1.18, 1], transition: { duration: 0.38 } } },
  button: { hidden: { x: 0, y: 0 }, visible: { x: 0, y: 0 }, hover: { x: [0, 2, -1, 0], y: [0, -1, 0], transition: { duration: 0.36 } } },
  background: { hidden: { rotate: 0 }, visible: { rotate: 0 }, hover: { rotate: 8, transition: { duration: 0.28 } } },
  icons: { hidden: { scale: 1 }, visible: { scale: 1 }, hover: { scale: 1.12, rotate: 5, transition: { duration: 0.28 } } },
  shapes: { hidden: { rotate: 0 }, visible: { rotate: 0 }, hover: { rotate: 8, transition: { duration: 0.28 } } },
  threeD: { hidden: { rotateY: 0 }, visible: { rotateY: 0 }, hover: { rotateY: 22, transition: { duration: 0.3 } } },
  scroll: { hidden: { y: 0 }, visible: { y: 0 }, hover: { y: [0, -2, 2, 0], transition: { duration: 0.34 } } },
  transitions: { hidden: { x: 0 }, visible: { x: 0 }, hover: { x: 3, transition: { duration: 0.25 } } },
  timeline: { hidden: { scale: 1 }, visible: { scale: 1 }, hover: { scale: 1.12, transition: { duration: 0.25 } } },
  projects: { hidden: { y: 0 }, visible: { y: 0 }, hover: { y: -2, transition: { duration: 0.25 } } },
  settings: { hidden: { rotate: 0 }, visible: { rotate: 0 }, hover: { rotate: 24, transition: { duration: 0.32 } } },
};

export function Sidebar({ active, setActive, collapsed, toggleCollapsed, instanceId = "main" }: SidebarProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.aside animate="visible" className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`} initial={reduceMotion ? false : "hidden"} variants={sidebarVariants}>
      <div className="sidebar-scroll">
        {navigation.map((group) => (
          <motion.div className="nav-group" key={group.heading} variants={groupVariants}>
            {!reduceMotion && <motion.span aria-hidden="true" className="nav-group-reveal-bar" initial="hidden" variants={groupBarVariants} />}
            <motion.div className="nav-group-content" variants={groupContentVariants}>
              <AnimatePresence initial={false}>{!collapsed && <motion.p className="nav-heading" exit={{ opacity: 0, x: -6 }} variants={groupLabelVariants}><MorphingSidebarHeading label={group.heading} /></motion.p>}</AnimatePresence>
              {group.items.map(({ id, label, icon: Icon }) => (
              <motion.button
                aria-current={active === id ? "page" : undefined}
                aria-label={label}
                className={`nav-item nav-letter-effect ${active === id ? "nav-item-active" : ""}`}
                data-letter-animation={navLetterAnimations[id]}
                key={id}
                onClick={() => setActive(id)}
                title={collapsed ? label : undefined}
                type="button"
                variants={itemVariants}
                whileHover={reduceMotion ? undefined : "hover"}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
              >
                {active === id && <motion.span className="nav-active-indicator" layoutId={`sidebar-active-${instanceId}`} transition={reduceMotion ? { duration: 0 } : { duration: 0.35, ease: [0.22, 0.8, 0.22, 1] }} />}
                <motion.span className="nav-icon-motion" variants={iconVariants[id]}><Icon size={18} strokeWidth={1.8} /></motion.span>
                <AnimatePresence initial={false}>
                  {!collapsed && <motion.span className="nav-label-motion" initial={reduceMotion ? false : { opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -5 }} transition={{ duration: reduceMotion ? 0 : 0.18 }}><NavLetterLabel label={label} /></motion.span>}
                </AnimatePresence>
              </motion.button>
              ))}
            </motion.div>
          </motion.div>
        ))}
      </div>
      <div className="sidebar-bottom">
        <motion.button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="collapse-button" onClick={toggleCollapsed} type="button" whileTap={reduceMotion ? undefined : { scale: 0.97 }}>
          <motion.span animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: reduceMotion ? 0 : 0.35 }}><ChevronLeft size={17} /></motion.span>
          <AnimatePresence initial={false}>{!collapsed && <motion.span animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }} initial={reduceMotion ? false : { opacity: 0, x: -6 }} transition={{ duration: reduceMotion ? 0 : 0.18 }}>Collapse menu</motion.span>}</AnimatePresence>
        </motion.button>
      </div>
    </motion.aside>
  );
}
