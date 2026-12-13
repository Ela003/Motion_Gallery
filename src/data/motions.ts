export type MotionKind = "word" | "letter" | "image" | "icon" | "button" | "card" | "background" | "advanced";

export interface MotionPreset {
  id: string;
  name: string;
  category: string;
  kind: MotionKind;
  keyframe: MotionKeyframe;
  description: string;
}

type MotionTuple = readonly [name: string, keyframe: MotionKeyframe];
type MotionGroup = readonly [category: string, kind: MotionKind, entries: readonly MotionTuple[]];

const groups: readonly MotionGroup[] = [
  ["Text / Word Animations", "word", [
    ["Fade In","fadeIn"],["Fade Out","fadeOut"],["Slide Left","slideL"],["Slide Right","slideR"],
    ["Slide Up","slideU"],["Slide Down","slideD"],["Typewriter","type"],["Word Reveal","reveal"],
    ["Zoom In","zoomIn"],["Zoom Out","zoomOut"],["Text Blur In","blurIn"],["Text Blur Out","blurOut"],
    ["Bounce","bounce"],["Shake","shake"],["Rotate","spin"],["Flip","flip"],["Wave","wave"],["Glitch","glitch"],
    ["Neon Glow","neon"],["Color Change","color"],["Gradient Flow","gradient"],["Stretch","stretch"],
    ["Elastic","elastic"],["Morphing Text","morph"],["Letter Spacing","tracking"],["Text Shimmer","shimmer"],
    ["3D Text Rotation","spin3d"],["Text Mask Reveal","circle"],
  ]],
  ["Letter Animations", "letter", [
    ["Letter by Letter / Stagger","assemble"],["Letter Bounce","bounce"],["Letter Rotation","spin"],["Letter Flip","flip"],
    ["Letter Slide","slideU"],["Letter Drop","drop"],["Letter Float","float"],["Letter Wave","wave"],
    ["Letter Shake","shake"],["Letter Zoom","zoomIn"],["Letter Scatter","scatter"],["Letter Assemble","assemble"],
    ["Letter Morph","morph"],["Letter Swing","swing"],["Letter Spin","spin3d"],["Letter Elastic","elastic"],
    ["Letter Glow","glow"],["Letter Fade","fadeIn"],["Letter 3D Flip","rotateX"],
  ]],
  ["Image Animations", "image", [
    ["Image Zoom In","zoomIn"],["Image Zoom Out","zoomOut"],["Pan / Drift","drift"],["Fade In","fadeIn"],
    ["Slide In","slideL"],["Rotate","spin"],["Flip Horizontal","flip"],["3D Rotation","spin3d"],
    ["Blur Reveal","blurIn"],["Mask Reveal","reveal"],["Circular Reveal","circle"],["Glitch","glitch"],
    ["Pixelate Reveal","pixel"],["Ripple / Distortion","rippleImg"],["Light Sweep","sweep"],
    ["Floating Image","float"],["Parallax (CSS preview)","drift"],["Image Shatter (scatter preview)","scatter"],["Image Assemble","assemble"],
  ]],
  ["Icon / Logo Animations", "icon", [
    ["Draw / Stroke Reveal (preview)","reveal"],["Rotate","spin"],["Bounce","bounce"],["Pulse","pulse"],["Shake","shake"],
    ["Spin","spin3d"],["Flip","flip"],["Morph","morph"],["Glow","glow"],["Pop / Elastic","elastic"],
    ["Swing","swing"],["Particle Assemble (preview)","assemble"],["Wobble","wobble"],
  ]],
  ["Button Animations", "button", [
    ["Hover Scale / Pulse","pulse"],["Ripple Click","ripple"],["Press / Bounce","bounce"],["Shake","shake"],
    ["Animated Border","border"],["Gradient Shift","gradient"],["Glow","glow"],["Magnetic Hover (preview)","drift"],
    ["3D Tilt","tilt"],["Shadow Lift","lift"],["Arrow / Slide","slideL"],
  ]],
  ["Card / Container Animations", "card", [
    ["Fade In","fadeIn"],["Slide In","slideU"],["Zoom In","zoomIn"],["Flip Card","flipCard"],
    ["3D Tilt","tilt"],["Expand","expand"],["Collapse","collapse"],["Hover Lift","lift"],
    ["Stagger Reveal","assemble"],["Border Draw (preview)","border"],
  ]],
  ["Background Animations", "background", [
    ["Animated Gradient","gradient"],["Floating Objects","float"],["Liquid / Blob Morph","morph"],
    ["Smoke / Wave (preview)","wave"],["Particle Drift (preview)","drift"],["Aurora / Color Shift","color"],
    ["Moving / Shimmer Grid","shimmer"],["Geometric Movement","spin"],["Noise / Glitch","jitter"],
    ["Light Rays / Sweep","sweep"],
  ]],
  ["Advanced Motion Effects", "advanced", [
    ["Parallax","drift"],["Morphing","morph"],["Stagger","assemble"],["Magnetic Movement (preview)","drift"],
    ["Scroll Reveal","slideU"],["Scroll Scrubbing (preview)","reveal"],["Pinning (preview)","lift"],
    ["Spring Physics","elastic"],["Inertia / Momentum (preview)","drift"],["Motion Blur","blurIn"],
    ["Liquid Transition (preview)","morph"],["Particle System (preview)","scatter"],["3D Perspective","tilt"],
    ["Shared Layout (preview)","expand"],
  ]],
];

export const motionGroups = groups.map(([category, kind, entries]) => ({
  category,
  kind,
  presets: entries.map(([name, keyframe], index): MotionPreset => ({
    id: `${kind}-${index}-${keyframe}`,
    name,
    category,
    kind,
    keyframe,
    description: `${name} effect for ${category.toLowerCase()}.`,
  })),
}));

export const motionPresets = motionGroups.flatMap((group) => group.presets);

export const motionKeyframes = {
  fadeIn: "from{opacity:0}to{opacity:1}",
  fadeOut: "from{opacity:1}to{opacity:0}",
  slideL: "from{transform:translateX(90px);opacity:0}to{transform:translateX(0);opacity:1}",
  slideR: "from{transform:translateX(-90px);opacity:0}to{transform:translateX(0);opacity:1}",
  slideU: "from{transform:translateY(55px);opacity:0}to{transform:translateY(0);opacity:1}",
  slideD: "from{transform:translateY(-55px);opacity:0}to{transform:translateY(0);opacity:1}",
  zoomIn: "from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}",
  zoomOut: "from{transform:scale(1.6);opacity:0}to{transform:scale(1);opacity:1}",
  type: "from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}",
  bounce: "0%,100%{transform:translateY(0)}45%{transform:translateY(-30px)}65%{transform:translateY(-10px)}",
  shake: "0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}",
  spin: "to{transform:rotate(360deg)}",
  flip: "from{perspective(400px) rotateY(90deg)}to{perspective(400px) rotateY(0)}",
  wave: "0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-12px) rotate(-5deg)}75%{transform:translateY(8px) rotate(5deg)}",
  blurIn: "from{filter:blur(12px);opacity:0}to{filter:blur(0);opacity:1}",
  blurOut: "from{filter:blur(0);opacity:1}to{filter:blur(12px);opacity:0}",
  glow: "0%,100%{filter:drop-shadow(0 0 1px #7df)}50%{filter:drop-shadow(0 0 15px #7df)}",
  pulse: "0%,100%{transform:scale(1)}50%{transform:scale(1.15)}",
  elastic: "0%{transform:scale(0)}55%{transform:scale(1.2)}75%{transform:scale(.9)}100%{transform:scale(1)}",
  swing: "20%{transform:rotate(15deg)}40%{transform:rotate(-10deg)}60%{transform:rotate(5deg)}80%{transform:rotate(-5deg)}100%{transform:rotate(0)}",
  drop: "0%{transform:translateY(-90px);opacity:0}70%{transform:translateY(8px)}100%{transform:translateY(0);opacity:1}",
  float: "0%,100%{transform:translateY(5px)}50%{transform:translateY(-12px)}",
  scatter: "0%{transform:translate(0);opacity:0}60%{transform:translate(35px,-25px) rotate(35deg);opacity:1}100%{transform:translate(0)}",
  assemble: "0%{transform:scale(.2) rotate(90deg);opacity:0;filter:blur(8px)}100%{transform:scale(1);opacity:1;filter:blur(0)}",
  glitch: "0%,100%{transform:translate(0);text-shadow:2px 0 #f0f,-2px 0 #0ff}20%{transform:translate(-3px,2px)}40%{transform:translate(3px,-2px)}60%{transform:translate(-2px,-1px)}80%{transform:translate(2px,1px)}",
  color: "0%,100%{filter:hue-rotate(0)}50%{filter:hue-rotate(180deg)}",
  gradient: "0%,100%{background-position:0 50%}50%{background-position:100% 50%}",
  stretch: "0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.5)}",
  morph: "0%,100%{border-radius:12px;transform:rotate(0)}50%{border-radius:50%;transform:rotate(90deg)}",
  tracking: "from{letter-spacing:-8px;opacity:0}to{letter-spacing:3px;opacity:1}",
  shimmer: "0%{background-position:-200% 0}100%{background-position:200% 0}",
  rotateX: "from{transform:perspective(400px) rotateX(90deg)}to{transform:perspective(400px) rotateX(0)}",
  tilt: "0%,100%{transform:perspective(500px) rotateY(-12deg) rotateX(8deg)}50%{transform:perspective(500px) rotateY(12deg) rotateX(-8deg)}",
  lift: "from{transform:translateY(8px)}to{transform:translateY(-8px)}",
  ripple: "0%{box-shadow:0 0 0 0 #73d6ff99}100%{box-shadow:0 0 0 22px #73d6ff00}",
  border: "0%,100%{outline:1px solid #73d6ff;outline-offset:0}50%{outline:3px solid #b17cff;outline-offset:7px}",
  sweep: "0%{background-position:-180% 0}100%{background-position:180% 0}",
  reveal: "from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}",
  circle: "from{clip-path:circle(0 at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}",
  spin3d: "from{transform:perspective(400px) rotateY(0)}to{transform:perspective(400px) rotateY(360deg)}",
  wobble: "0%,100%{transform:rotate(0)}25%{transform:rotate(8deg)}50%{transform:rotate(-8deg)}75%{transform:rotate(4deg)}",
  expand: "from{transform:scale(.5,.2);opacity:.2}to{transform:scale(1);opacity:1}",
  collapse: "from{transform:scale(1)}to{transform:scale(.5,.2);opacity:.2}",
  heartbeat: "0%,100%{transform:scale(1)}15%{transform:scale(1.18)}30%{transform:scale(1)}45%{transform:scale(1.12)}",
  drift: "0%{transform:translate(-25px,10px)}50%{transform:translate(25px,-10px)}100%{transform:translate(-25px,10px)}",
  pixel: "0%{filter:blur(8px) contrast(3);opacity:0}100%{filter:blur(0) contrast(1);opacity:1}",
  rippleImg: "0%,100%{transform:scale(1);filter:saturate(1)}50%{transform:scale(1.08);filter:saturate(1.8)}",
  neon: "0%,100%{text-shadow:0 0 2px #fff,0 0 8px #58dfff}50%{text-shadow:0 0 5px #fff,0 0 22px #58dfff,0 0 35px #a65cff}",
  flipCard: "0%{transform:rotateY(0)}100%{transform:rotateY(180deg)}",
  jitter: "0%,100%{transform:translate(0)}25%{transform:translate(2px,-2px)}50%{transform:translate(-2px,2px)}75%{transform:translate(2px,2px)}",
} as const;

export type MotionKeyframe = keyof typeof motionKeyframes;
