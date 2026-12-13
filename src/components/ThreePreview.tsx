import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useStudioStore } from "../store/useStudioStore";

export function ThreePreview() {
  const host = useRef<HTMLDivElement>(null);
  const reducedMotion = useStudioStore((state) => state.reducedMotion);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f0eee9");
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(3.2, 2.4, 4.5);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.append(renderer.domElement);

    const geometry = new THREE.IcosahedronGeometry(1.05, 2);
    const material = new THREE.MeshStandardMaterial({ color: "#8372dd", roughness: 0.28, metalness: 0.24, flatShading: true });
    const shape = new THREE.Mesh(geometry, material);
    scene.add(shape);
    scene.add(new THREE.HemisphereLight("#ffffff", "#7d80b3", 2));
    const keyLight = new THREE.DirectionalLight("#7bdcff", 3);
    keyLight.position.set(2, 4, 3);
    scene.add(keyLight);

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    };
    const shouldReduceMotion = reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const animate = () => {
      if (!shouldReduceMotion) {
        shape.rotation.y += 0.004;
        shape.rotation.x += 0.002;
      }
      renderer.render(scene, camera);
      if (!shouldReduceMotion) frame = requestAnimationFrame(animate);
    };
    window.addEventListener("resize", resize);
    animate();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reducedMotion]);

  return <div aria-label="Rotating 3D preview" className="three-preview" ref={host} />;
}
