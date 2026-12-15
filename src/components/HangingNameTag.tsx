import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Settings2 } from "lucide-react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useHangingTagStore } from "../store/useHangingTagStore";

interface TagSettings {
  speed: number;
  angle: number;
  length: number;
  shake: number;
  gravity: number;
  damping: number;
  metal: number;
  thickness: number;
}

const initialSettings: TagSettings = {
  speed: 1, angle: 25, length: 2.45, shake: 0.22, gravity: 9.8,
  damping: 0.23, metal: 1.15, thickness: 0.07,
};

interface HangingRangeProps {
  label: string;
  setting: keyof TagSettings;
  min: number;
  max: number;
  step?: number;
  value: number;
  suffix?: string;
  onChange: (setting: keyof TagSettings, value: number) => void;
}

function HangingRange({ label, setting, min, max, step = 1, value, suffix = "", onChange }: HangingRangeProps) {
  return <label className="hanging-control-range"><span>{label}</span><output>{value}{suffix}</output><input max={max} min={min} onChange={(event) => onChange(setting, Number(event.target.value))} step={step} type="range" value={value} /></label>;
}

function makeNameTexture(name: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.clearRect(0, 0, 512, 512);
  context.textAlign = "center";
  context.textBaseline = "middle";
  const value = (name.trim() || "MOTION DESIGN").toUpperCase().slice(0, 22);
  context.font = `700 250px Georgia, serif`;
  context.fillStyle = "#21170f";
  context.fillText(value, 256, 175, 440);
  context.fillStyle = "#80694b";
  context.fillRect(156, 258, 200, 3);
  context.fillStyle = "#342719";
  context.font = "700 34px Georgia, serif";
  context.fillText("THREE CLICKS TO", 256, 315, 440);
  context.fillText("HIDE THE ROPE", 256, 365, 440);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeRopeFiberTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#a98255";
  context.fillRect(0, 0, 128, 128);
  for (let index = 0; index < 270; index++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    context.strokeStyle = index % 3 ? "rgba(68,43,24,.22)" : "rgba(247,220,172,.32)";
    context.lineWidth = Math.random() * 1.4 + 0.35;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.random() * 2, y + 2 + Math.random() * 9);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function roundedTagShape(width: number, height: number, radius: number) {
  const left = -width / 2, right = width / 2, bottom = -height / 2, top = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(left + radius, bottom);
  shape.lineTo(right - radius, bottom);
  shape.quadraticCurveTo(right, bottom, right, bottom + radius);
  shape.lineTo(right, top - radius);
  shape.quadraticCurveTo(right, top, right - radius, top);
  shape.lineTo(left + radius, top);
  shape.quadraticCurveTo(left, top, left, top - radius);
  shape.lineTo(left, bottom + radius);
  shape.quadraticCurveTo(left, bottom, left + radius, bottom);
  return shape;
}

export function HangingNameTag({ isDashboard }: { isDashboard: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const tagName = useHangingTagStore((state) => state.name);
  const tagExists = useHangingTagStore((state) => state.exists);
  const tagNameRef = useRef(tagName);
  const tagExistsRef = useRef(tagExists);
  const refreshNameRef = useRef<((name: string) => void) | null>(null);
  const visibilityRef = useRef<((exists: boolean, dashboardActive: boolean) => void) | null>(null);
  tagNameRef.current = tagName;
  tagExistsRef.current = tagExists;
  const dashboardActiveRef = useRef(isDashboard);
  dashboardActiveRef.current = isDashboard;
  const settingsRef = useRef(initialSettings);
  const swingRef = useRef({ angle: 0, velocity: 0, kick: 0, hover: false, dragging: false, pointerX: 0, lastDelta: 0, moved: false });
  const [settings, setSettings] = useState(initialSettings);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  settingsRef.current = settings;

  const updateSettings = useCallback((patch: Partial<TagSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      settingsRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => { refreshNameRef.current?.(tagName); }, [tagName]);
  useEffect(() => { visibilityRef.current?.(tagExists, isDashboard); }, [tagExists, isDashboard]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(host.clientWidth || 220, host.clientHeight || 300);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(37, Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight), 0.1, 40);
    camera.position.set(0, 0.8, 7.2);
    camera.lookAt(0, 0.65, 0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    room.dispose();
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xfff1db, 0x47372b, 1.6));
    const keyLight = new THREE.DirectionalLight(0xffe4ba, 3.3);
    keyLight.position.set(-3, 4, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x8edcff, 7, 12);
    rimLight.position.set(3, 1.2, 3.2);
    scene.add(rimLight);
    const fillLight = new THREE.PointLight(0xd39a5f, 3, 10);
    fillLight.position.set(-2.4, -1.2, 2.4);
    scene.add(fillLight);

    const pivot = new THREE.Group();
    pivot.position.set(0, 2.85, 0);
    scene.add(pivot);
    const topAnchorMaterial = new THREE.MeshPhysicalMaterial({ color: "#c6b998", metalness: 0.84, roughness: 0.26, envMapIntensity: 1.2 });
    const topAnchor = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 32), topAnchorMaterial);
    topAnchor.position.set(0, 2.87, 0.02);
    topAnchor.rotation.x = Math.PI / 2;
    scene.add(topAnchor);
    const ropeGroup = new THREE.Group();
    pivot.add(ropeGroup);
    const baseLength = 2.45;
    const fiberTexture = makeRopeFiberTexture();
    const ropeMaterials = [
      new THREE.MeshStandardMaterial({ color: "#a98255", map: fiberTexture, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ color: "#8f6944", map: fiberTexture, roughness: 0.96 }),
      new THREE.MeshStandardMaterial({ color: "#c09a68", map: fiberTexture, roughness: 0.9 }),
    ];
    const coreMaterial = new THREE.MeshStandardMaterial({ color: "#694a2d", map: fiberTexture, roughness: 1 });
    const corePath = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, -baseLength, 0)]);
    const core = new THREE.Mesh(new THREE.TubeGeometry(corePath, 64, 0.024, 8, false), coreMaterial);
    core.castShadow = true;
    ropeGroup.add(core);
    const strandCount = 3;
    for (let strand = 0; strand < strandCount; strand++) {
      const points: THREE.Vector3[] = [];
      const phase = (strand / strandCount) * Math.PI * 2;
      for (let step = 0; step <= 96; step++) {
        const t = step / 96;
        const theta = phase + t * Math.PI * 2 * 7;
        const centerRadius = 0.025;
        points.push(new THREE.Vector3(Math.cos(theta) * centerRadius, -t * baseLength, Math.sin(theta) * centerRadius));
      }
      const curve = new THREE.CatmullRomCurve3(points);
      const strandMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 320, 0.021, 6, false), ropeMaterials[strand]);
      strandMesh.castShadow = true;
      ropeGroup.add(strandMesh);
    }

    const knot = new THREE.Group();
    knot.position.y = -baseLength - 0.09;
    pivot.add(knot);
    for (let index = 0; index < 3; index++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.018, 6, 16), ropeMaterials[index]);
      loop.rotation.x = Math.PI / 2 + index * 0.55;
      loop.rotation.z = index * 0.9;
      loop.position.set((index - 1) * 0.018, index * -0.025, 0.018);
      loop.castShadow = true;
      knot.add(loop);
    }

    const connectorMaterial = new THREE.MeshPhysicalMaterial({ color: "#b99864", metalness: 0.88, roughness: 0.24, envMapIntensity: 1.2 });
    const connector = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 12, 40), connectorMaterial);
    connector.position.set(0, -baseLength - 0.32, 0.02);
    connector.castShadow = true;
    pivot.add(connector);

    const tagGroup = new THREE.Group();
    tagGroup.position.y = -baseLength - 0.93;
    pivot.add(tagGroup);
    const tagWidth = 0.88;
    const tagHeight = 1.02;
    const tagDepth = 0.085;
    const tagGeometry = new THREE.ExtrudeGeometry(roundedTagShape(tagWidth, tagHeight, 0.095), {
      depth: tagDepth, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.045, bevelThickness: 0.045, curveSegments: 10,
    });
    tagGeometry.center();
    const tagMaterial = new THREE.MeshPhysicalMaterial({
      color: "#c9bda8", metalness: 0.88, roughness: 0.29, clearcoat: 0.8, clearcoatRoughness: 0.22,
      envMapIntensity: settingsRef.current.metal,
    });
    const tagPlate = new THREE.Mesh(tagGeometry, tagMaterial);
    tagPlate.castShadow = true;
    tagPlate.receiveShadow = true;
    tagGroup.add(tagPlate);
    const faceTexture = makeNameTexture(tagNameRef.current);
    const faceMaterial = new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, toneMapped: false, side: THREE.DoubleSide });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.88), faceMaterial);
    face.position.z = tagDepth / 2 + 0.055;
    tagGroup.add(face);
    const tagEyelet = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 28), connectorMaterial);
    tagEyelet.position.set(0, tagHeight / 2 - 0.085, tagDepth / 2 + 0.065);
    tagGroup.add(tagEyelet);

    let ropeLength = baseLength;
    const tagHalfWidth = tagWidth / 2 + 0.055;
    const tagHalfHeight = tagHeight / 2 + 0.055;
    const getSafeSwingLimit = () => {
      camera.updateMatrixWorld(true);
      const viewportWidth = Math.max(1, document.documentElement.clientWidth);
      const safeInset = Math.max(18, Math.min(30, viewportWidth * 0.045));
      const fits = (angle: number) => {
        for (const direction of [-1, 1]) {
          for (const xSign of [-1, 1]) {
            for (const ySign of [-1, 1]) {
              const corner = new THREE.Vector3(
                xSign * tagHalfWidth,
                tagGroup.position.y + ySign * tagHalfHeight,
                0,
              ).applyAxisAngle(new THREE.Vector3(0, 0, 1), angle * direction).add(pivot.position).project(camera);
              const screenX = (corner.x + 1) * viewportWidth / 2;
              if (screenX < safeInset || screenX > viewportWidth - safeInset) return false;
            }
          }
        }
        return true;
      };
      let low = 0;
      let high = THREE.MathUtils.degToRad(50);
      for (let iteration = 0; iteration < 18; iteration++) {
        const middle = (low + high) / 2;
        if (fits(middle)) low = middle;
        else high = middle;
      }
      const requested = viewportWidth <= 480 ? 12 : viewportWidth <= 1024 ? 18 : 25;
      return Math.min(low, THREE.MathUtils.degToRad(requested));
    };
    let maxSafeAngle = getSafeSwingLimit();
    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15));
      renderer.setSize(width, height, false);
      maxSafeAngle = getSafeSwingLimit();
      if (Math.abs(swingRef.current.angle) > maxSafeAngle) {
        swingRef.current.angle = Math.sign(swingRef.current.angle) * maxSafeAngle;
        swingRef.current.velocity *= 0.55;
      }
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    type DisplayMode = "visible" | "pulling" | "hidden" | "returning";
    let displayMode: DisplayMode = tagExistsRef.current && dashboardActiveRef.current ? "visible" : "hidden";
    let clickCount = 0;
    let lastClickAt = 0;
    let lastClickX = 0;
    let lastClickY = 0;
    const resetClickSequence = () => {
      clickCount = 0;
      lastClickAt = 0;
    };
    const registerClick = (event: PointerEvent, requireSameSpot: boolean) => {
      const now = performance.now();
      const withinTime = now - lastClickAt <= 800;
      const clickTolerance = event.pointerType === "touch" ? 120 : 56;
      const withinDistance = !requireSameSpot || Math.hypot(event.clientX - lastClickX, event.clientY - lastClickY) <= clickTolerance;
      if (!withinTime || !withinDistance) clickCount = 0;
      clickCount += 1;
      lastClickAt = now;
      lastClickX = event.clientX;
      lastClickY = event.clientY;
      return clickCount;
    };
    let transitionStarted = 0;
    const transitionDuration = 1500;
    const sceneParts: THREE.Object3D[] = [topAnchor, pivot];
    let lastTime = 0;
    let elapsed = 0;
    let frame = 0;
    let running = false;
    const tick = (now: number) => {
      if (!running) return;
      const dt = lastTime ? Math.min(0.032, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;
      elapsed += dt;
      const current = settingsRef.current;
      const motion = swingRef.current;
      let ropeRatio = 1;
      if (displayMode === "pulling") {
        const progress = THREE.MathUtils.clamp((now - transitionStarted) / transitionDuration, 0, 1);
        ropeRatio = 1 - (1 - Math.pow(1 - progress, 3));
        if (progress >= 1) {
          displayMode = "hidden";
          resetClickSequence();
          sceneParts.forEach((part) => { part.visible = false; });
          renderer.render(scene, camera);
          running = false;
          if (tagExistsRef.current && dashboardActiveRef.current) beginReturn();
          return;
        }
      } else if (displayMode === "returning") {
        const progress = THREE.MathUtils.clamp((now - transitionStarted) / 1900, 0, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        ropeRatio = ease + Math.max(0, Math.sin(progress * Math.PI * 3)) * 0.035 * (1 - progress);
        if (progress >= 1) {
          displayMode = "visible";
          resetClickSequence();
          swingRef.current.angle = 0;
          swingRef.current.velocity = 0;
          swingRef.current.kick = 0;
          if (!tagExistsRef.current || !dashboardActiveRef.current) beginPullUp();
        }
      }
      ropeGroup.scale.set(current.thickness / 0.07, current.length / baseLength * ropeRatio, current.thickness / 0.07);
      if (Math.abs(current.length - ropeLength) > 0.001) {
        ropeLength = current.length;
      }
      knot.position.y = -ropeLength * ropeRatio - 0.09 * ropeRatio;
      connector.position.y = -ropeLength * ropeRatio - 0.32 * ropeRatio;
      tagGroup.position.y = -ropeLength * ropeRatio - 0.93 * ropeRatio;
      tagMaterial.envMapIntensity = current.metal;
      if (displayMode === "visible") {
        const maxAngle = Math.min(THREE.MathUtils.degToRad(current.angle), maxSafeAngle);
        const speed = current.speed;
        const gravity = current.gravity / Math.max(0.75, current.length);
        const continuousDrive = 0.52 * Math.sin(elapsed * 2.35);
        const acceleration = -gravity * Math.sin(motion.angle) * speed * speed - current.damping * motion.velocity + continuousDrive + motion.kick;
        motion.velocity += acceleration * dt;
        motion.angle += motion.velocity * dt;
        motion.kick *= Math.exp(-8 * dt);
        const limit = maxAngle;
        if (motion.angle > limit) { motion.angle = limit; motion.velocity *= -0.72; }
        if (motion.angle < -limit) { motion.angle = -limit; motion.velocity *= -0.72; }
      }
      pivot.rotation.z = motion.angle;
      tagGroup.rotation.z = -motion.angle * 0.045 + motion.velocity * 0.018;
      tagMaterial.roughness = Math.max(0.18, 0.42 - current.metal * 0.12 - (motion.hover ? 0.06 : 0));
      tagMaterial.emissive.set(motion.hover ? 0x30200d : 0x000000);
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      lastTime = 0;
      frame = window.requestAnimationFrame(tick);
    };
    const stop = () => { running = false; window.cancelAnimationFrame(frame); };
    refreshNameRef.current = (name) => {
      const nextTexture = makeNameTexture(name);
      if (!nextTexture) return;
      faceMaterial.map?.dispose();
      faceMaterial.map = nextTexture;
      faceMaterial.needsUpdate = true;
      renderer.render(scene, camera);
    };
    const beginPullUp = () => {
      if (displayMode !== "visible") return;
      resetClickSequence();
      displayMode = "pulling";
      transitionStarted = performance.now();
      swingRef.current.velocity = 0;
      swingRef.current.kick = 0;
      start();
    };
    const beginReturn = () => {
      if (displayMode !== "hidden") return;
      displayMode = "returning";
      resetClickSequence();
      transitionStarted = performance.now();
      sceneParts.forEach((part) => { part.visible = true; });
      start();
    };
    visibilityRef.current = (exists, dashboardActive) => {
      resetClickSequence();
      if (!exists) {
        displayMode = "hidden";
        sceneParts.forEach((part) => { part.visible = false; });
        stop();
        renderer.render(scene, camera);
      } else if (dashboardActive && displayMode === "hidden") {
        beginReturn();
      } else if (!dashboardActive && displayMode === "visible") {
        beginPullUp();
      }
    };
    const shouldShow = tagExistsRef.current && dashboardActiveRef.current;
    sceneParts.forEach((part) => { part.visible = shouldShow; });
    renderer.render(scene, camera);
    if (shouldShow) start();
    const hitTargets: THREE.Object3D[] = [ropeGroup, knot, connector, tagGroup];
    const hitTest = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObjects(hitTargets, true).length > 0) return true;

      const tagCorners = [
        [-0.5, -0.56], [0.5, -0.56], [0.5, 0.56], [-0.5, 0.56],
      ].map(([x, y]) => {
        const projected = tagGroup.localToWorld(new THREE.Vector3(x, y, 0)).project(camera);
        return { x: rect.left + (projected.x + 1) * rect.width / 2, y: rect.top + (1 - projected.y) * rect.height / 2 };
      });
      const badgeHitPadding = 24;
      const withinBadge = event.clientX >= Math.min(...tagCorners.map((point) => point.x)) - badgeHitPadding
        && event.clientX <= Math.max(...tagCorners.map((point) => point.x)) + badgeHitPadding
        && event.clientY >= Math.min(...tagCorners.map((point) => point.y)) - badgeHitPadding
        && event.clientY <= Math.max(...tagCorners.map((point) => point.y)) + badgeHitPadding;
      const projectWorldPoint = (point: THREE.Vector3) => {
        const projected = point.project(camera);
        return { x: rect.left + (projected.x + 1) * rect.width / 2, y: rect.top + (1 - projected.y) * rect.height / 2 };
      };
      const ropeStart = projectWorldPoint(pivot.getWorldPosition(new THREE.Vector3()));
      const ropeEnd = projectWorldPoint(connector.getWorldPosition(new THREE.Vector3()));
      const dx = ropeEnd.x - ropeStart.x, dy = ropeEnd.y - ropeStart.y;
      const lengthSquared = dx * dx + dy * dy || 1;
      const t = THREE.MathUtils.clamp(((event.clientX - ropeStart.x) * dx + (event.clientY - ropeStart.y) * dy) / lengthSquared, 0, 1);
      const distance = Math.hypot(event.clientX - (ropeStart.x + t * dx), event.clientY - (ropeStart.y + t * dy));
      return withinBadge || distance <= 30;
    };
    let previousCursor: string | null = null;
    const onDocumentPointerMove = (event: PointerEvent) => {
      if (!tagExistsRef.current) return;
      if (displayMode !== "visible") {
        swingRef.current.hover = false;
        if (previousCursor !== null) {
          document.documentElement.style.cursor = previousCursor;
          previousCursor = null;
        }
        return;
      }
      const hovering = hitTest(event);
      swingRef.current.hover = hovering;
      if (hovering) {
        if (previousCursor === null) previousCursor = document.documentElement.style.cursor;
        document.documentElement.style.cursor = swingRef.current.dragging ? "grabbing" : "grab";
      } else if (previousCursor !== null) {
        document.documentElement.style.cursor = previousCursor;
        previousCursor = null;
      }
    };
    const onDocumentPointerDown = (event: PointerEvent) => {
      if (!tagExistsRef.current) return;
      if (displayMode === "hidden") {
        if (!dashboardActiveRef.current) return;
        if (registerClick(event, false) >= 3) beginReturn();
        return;
      }
      if (displayMode !== "visible") return;
      const hitTag = hitTest(event);
      const clickTolerance = event.pointerType === "touch" ? 120 : 56;
      const continuingSequence = clickCount > 0
        && performance.now() - lastClickAt <= 800
        && Math.hypot(event.clientX - lastClickX, event.clientY - lastClickY) <= clickTolerance;
      if (!hitTag && !continuingSequence) {
        resetClickSequence();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (registerClick(event, true) >= 3) beginPullUp();
    };
    document.addEventListener("pointermove", onDocumentPointerMove, true);
    document.addEventListener("pointerdown", onDocumentPointerDown, true);

    return () => {
      stop();
      refreshNameRef.current = null;
      visibilityRef.current = null;
      document.removeEventListener("pointermove", onDocumentPointerMove, true);
      document.removeEventListener("pointerdown", onDocumentPointerDown, true);
      if (previousCursor !== null) document.documentElement.style.cursor = previousCursor;
      resizeObserver.disconnect();
      faceMaterial.map?.dispose();
      fiberTexture?.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
          else material.dispose();
        }
      });
      environment.texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const reset = () => {
    swingRef.current.angle = 0;
    swingRef.current.velocity = 0;
    swingRef.current.kick = 0;
    updateSettings(initialSettings);
  };

  const setRange = (setting: keyof TagSettings, value: number) => updateSettings({ [setting]: value });

  return <div className="hanging-tag-widget">
    <div className={`hanging-tag-scene ${webglFailed ? "hanging-tag-fallback" : ""}`} ref={hostRef}>
      {webglFailed && isDashboard && tagExists && <>
        <span aria-hidden="true" className="hanging-fallback-rope" />
        <button aria-label={`${tagName} name tag. Three clicks to hide the rope.`} className="hanging-fallback-tag" type="button"><span>{tagName}</span><small>Three clicks to hide the rope</small></button>
      </>}
    </div>
    <button aria-expanded={controlsOpen} aria-label="Hanging tag animation settings" className="hanging-settings-button" onClick={() => setControlsOpen((open) => !open)} type="button"><Settings2 size={15} /></button>
    {controlsOpen && <div className="hanging-controls" onPointerDown={(event) => event.stopPropagation()}>
      <div className="hanging-controls-heading"><strong>Tag motion</strong><span>ELA</span></div>
      <p className="hint-text">On Dashboard, triple-tap or triple-click the badge to pull it up; repeat to bring it back.</p>
      <HangingRange label="Swing speed" setting="speed" min={0.4} max={1.8} step={0.1} value={settings.speed} suffix="×" onChange={setRange} />
      <HangingRange label="Swing angle" setting="angle" min={2} max={30} value={settings.angle} suffix="°" onChange={setRange} />
      <HangingRange label="Rope length" setting="length" min={0.95} max={2.8} step={0.05} value={settings.length} suffix=" m" onChange={setRange} />
      <HangingRange label="Shake" setting="shake" min={0} max={1} step={0.05} value={settings.shake} onChange={setRange} />
      <HangingRange label="Gravity" setting="gravity" min={3} max={16} step={0.5} value={settings.gravity} onChange={setRange} />
      <HangingRange label="Damping" setting="damping" min={0.05} max={0.8} step={0.05} value={settings.damping} onChange={setRange} />
      <HangingRange label="Metal brightness" setting="metal" min={0.3} max={2} step={0.05} value={settings.metal} onChange={setRange} />
      <HangingRange label="Rope thickness" setting="thickness" min={0.7} max={1.45} step={0.05} value={settings.thickness} suffix="×" onChange={setRange} />
      <div className="hanging-control-actions"><button aria-label="Reset hanging tag motion" onClick={reset} type="button"><RotateCcw size={13} />Reset</button></div>
    </div>}
  </div>;
}
