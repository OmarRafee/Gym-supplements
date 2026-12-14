import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./Musashi3DViewer.css";

gsap.registerPlugin(ScrollTrigger);

type Props = {
  modelUrl: string;
  fallbackUrl: string;
  label: string;
  scrollTrigger: React.RefObject<HTMLElement | null>;
};

export default function Musashi3DViewer({ modelUrl, fallbackUrl, label, scrollTrigger }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let frame = 0;
    let mixer: THREE.AnimationMixer | undefined;
    let product: THREE.Group | undefined;
    let controls: OrbitControls | undefined;
    let scrollTween: gsap.core.Tween | undefined;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.15, 5.4);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "musashi-3d-canvas";
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x19151a, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 3.3);
    key.position.set(3, 5, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0xff1728, 38, 10);
    rim.position.set(-3, 0.8, -2);
    scene.add(rim);
    const fill = new THREE.PointLight(0xffffff, 12, 9);
    fill.position.set(-3, 1, 4);
    scene.add(fill);

    const resize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 3.1;
    controls.maxDistance = 7.2;
    controls.rotateSpeed = 0.65;
    controls.target.set(0, 0, 0);
    controls.update();

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        product = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(product);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        product.position.sub(center);
        const maxDimension = Math.max(size.x, size.y, size.z) || 1;
        product.scale.setScalar(3.15 / maxDimension);
        product.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.castShadow = true;
            node.receiveShadow = true;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            materials.forEach((material) => {
              if ("map" in material && material.map) material.map.colorSpace = THREE.SRGBColorSpace;
              material.needsUpdate = true;
            });
          }
        });
        scene.add(product);
        if (gltf.animations.length) {
          mixer = new THREE.AnimationMixer(product);
          gltf.animations.forEach((clip) => mixer?.clipAction(clip).play());
        }
        setModelReady(true);
        setModelFailed(false);
        if (scrollTrigger.current) {
          scrollTween = gsap.to(product.rotation, {
            y: Math.PI * 2,
            ease: "none",
            scrollTrigger: {
              trigger: scrollTrigger.current,
              start: "top top",
              end: "bottom top",
              scrub: 1,
              invalidateOnRefresh: true,
            },
          });
        }
      },
      undefined,
      () => {
        if (!disposed) setModelFailed(true);
      },
    );

    const clock = new THREE.Clock();
    const render = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      mixer?.update(delta);
      controls?.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scrollTween?.scrollTrigger?.kill();
      scrollTween?.kill();
      controls?.dispose();
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.geometry.dispose();
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          materials.forEach((material) => {
            Object.values(material).forEach((value) => {
              if (value instanceof THREE.Texture) value.dispose();
            });
            material.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [modelUrl, scrollTrigger]);

  return (
    <div className="musashi-3d-viewer" role="group" aria-label={label}>
      <div className="musashi-3d-aura musashi-3d-aura-one" aria-hidden="true" />
      <div className="musashi-3d-aura musashi-3d-aura-two" aria-hidden="true" />
      <div className="musashi-3d-stage" ref={mountRef}>
        {!modelReady && (
          <img
            className={`musashi-3d-fallback${modelFailed ? " is-fallback" : ""}`}
            src={fallbackUrl}
            alt={label}
            width="720"
            height="840"
            loading="eager"
            decoding="async"
          />
        )}
      </div>
      <div className="musashi-3d-ground" aria-hidden="true" />
      <span className="musashi-3d-caption">360° · DRAG TO EXPLORE · MUSASHI RECOVER</span>
      <span className="musashi-3d-status" aria-live="polite">{modelReady ? "INTERACTIVE 3D MODEL" : modelFailed ? "3D MODEL NOT INSTALLED YET" : "LOADING 3D MODEL…"}</span>
    </div>
  );
}
