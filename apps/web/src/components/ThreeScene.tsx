import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type {
  CharacterState,
  PersonalActionState,
  WorldEncounterState,
  WorldFactionState,
  WorldRegionState,
} from "../../../../packages/domain-common/src/index.js";

type SceneStatus = "loading" | "ready" | "fallback";

export interface ThreeWorldSceneProps {
  regions: WorldRegionState[];
  factions: WorldFactionState[];
  encounters: WorldEncounterState[];
  year: number;
  month: number;
  day?: number;
  selectedRegionId?: string;
  onSelectRegion?: (regionId: string) => void;
}

export interface ThreeLifeDioramaProps {
  region: WorldRegionState;
  person: CharacterState;
  action?: PersonalActionState;
  month: number;
  day: number;
}

const REGION_COLORS = [0x5c8f86, 0x6d8d65, 0x9a7a55, 0x706c9d, 0x7d6d61];
const ACTION_COLORS: Record<string, number> = {
  work: 0xc8953f,
  martial_training: 0xe26d57,
  cultivate: 0x67c4b7,
  socialize: 0xd78db2,
  investigate: 0x86a8d4,
  travel: 0xd2bd6d,
  rest: 0x9aa6b6,
};

function canUseWebGL(): boolean {
  if (typeof window === "undefined") return false;
  return "WebGLRenderingContext" in window || "WebGL2RenderingContext" in window;
}

function disposeScene(scene: THREE.Scene): void {
  scene.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach(item => item.dispose());
    else if (material) material.dispose();
  });
}

function positionForRegion(region: WorldRegionState): THREE.Vector3 {
  return new THREE.Vector3((region.x - 50) * 0.16, 0.18, (region.y - 50) * 0.09);
}

function daylight(month: number, day: number): number {
  const seasonal = Math.cos((((month - 1) * 30 + day) / 360) * Math.PI * 2);
  return 0.52 + seasonal * 0.22;
}

function addAmbientParticles(scene: THREE.Scene, count: number, seed: number, color: number): THREE.Points {
  const positions = new Float32Array(count * 3);
  let value = seed >>> 0;
  for (let index = 0; index < count; index += 1) {
    value = (value * 1664525 + 1013904223) >>> 0;
    positions[index * 3] = ((value / 0xffffffff) - 0.5) * 17;
    value = (value * 1664525 + 1013904223) >>> 0;
    positions[index * 3 + 1] = 0.25 + (value / 0xffffffff) * 1.6;
    value = (value * 1664525 + 1013904223) >>> 0;
    positions[index * 3 + 2] = ((value / 0xffffffff) - 0.5) * 9;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color, size: 0.045, transparent: true, opacity: 0.45 });
  return new THREE.Points(geometry, material);
}

export function buildWorldThreeScene(data: ThreeWorldSceneProps): {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  target: THREE.Vector3;
  interactive: THREE.Object3D[];
  animate: (elapsed: number) => void;
} {
  const scene = new THREE.Scene();
  const recentThreats = data.encounters.filter(item => item.outcome === "negative").length;
  scene.fog = new THREE.FogExp2(0x0b1118, 0.045 + Math.min(0.025, recentThreats * 0.002));
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 9.4, 9.8);
  const target = new THREE.Vector3(0, 0.3, 0);
  camera.lookAt(target);
  const interactive: THREE.Object3D[] = [];
  const animated: THREE.Object3D[] = [];

  scene.add(new THREE.HemisphereLight(0x9bc9d0, 0x17221f, 1.45));
  const sun = new THREE.DirectionalLight(0xffe5b2, daylight(data.month, data.day ?? 1) * 2.1);
  sun.position.set(-4, 9, 5);
  scene.add(sun);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10, 32, 16),
    new THREE.MeshStandardMaterial({ color: 0x17252a, roughness: 1, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(2.35, 48),
    new THREE.MeshStandardMaterial({ color: 0x254f62, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.8 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(2.8, 0.02, -0.75);
  water.scale.set(1.55, 0.7, 1);
  scene.add(water);

  const mountainGroup = new THREE.Group();
  for (let index = 0; index < 7; index += 1) {
    const mountain = new THREE.Mesh(
      new THREE.ConeGeometry(0.35 + (index % 3) * 0.12, 1 + (index % 4) * 0.35, 6),
      new THREE.MeshStandardMaterial({ color: 0x304842, roughness: 1 }),
    );
    mountain.position.set(-6 + index * 0.65, mountain.geometry.parameters.height / 2, -2.8 - (index % 2) * 0.35);
    mountainGroup.add(mountain);
  }
  scene.add(mountainGroup);

  data.regions.forEach((region, index) => {
    const position = positionForRegion(region);
    const selected = data.selectedRegionId === region.id;
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8 + region.prosperity * 0.035, 1, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: REGION_COLORS[index % REGION_COLORS.length], roughness: 0.92 }),
    );
    island.position.copy(position);
    island.rotation.y = index * 0.4;
    island.userData.regionId = region.id;
    island.userData.kind = "region";
    scene.add(island);
    interactive.push(island);

    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(selected ? 0.24 : 0.16, 0),
      new THREE.MeshStandardMaterial({ color: selected ? 0xf0c35c : 0xbddbd0, emissive: selected ? 0x755a1f : 0x18322f, emissiveIntensity: selected ? 0.8 : 0.25 }),
    );
    beacon.position.set(position.x, 0.75, position.z);
    beacon.userData.regionId = region.id;
    beacon.userData.kind = "region";
    scene.add(beacon);
    interactive.push(beacon);
    animated.push(beacon);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(selected ? 0.63 : 0.48, selected ? 0.69 : 0.52, 32),
      new THREE.MeshBasicMaterial({ color: selected ? 0xf0c35c : 0x92bdb4, transparent: true, opacity: selected ? 0.8 : 0.28, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(position.x, 0.33, position.z);
    scene.add(ring);
    animated.push(ring);
  });

  Object.values(data.factions).forEach(faction => {
    const region = data.regions.find(item => item.id === faction.regionId);
    if (!region) return;
    const position = positionForRegion(region);
    const marker = new THREE.Mesh(
      faction.kind === "immortal_clan" ? new THREE.TetrahedronGeometry(0.14, 0) : new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshStandardMaterial({
        color: faction.kind === "immortal_clan" ? 0x7ce0cb : 0xdd9d58,
        emissive: faction.kind === "immortal_clan" ? 0x1b5b52 : 0x432b17,
        emissiveIntensity: faction.kind === "immortal_clan" ? 0.85 : 0.35,
      }),
    );
    marker.position.set(position.x + 0.45, 0.58, position.z + 0.28);
    marker.userData.regionId = region.id;
    marker.userData.kind = "faction";
    scene.add(marker);
    interactive.push(marker);
    animated.push(marker);
  });

  data.encounters.slice(0, 6).forEach((encounter, index) => {
    const faction = data.factions.find(item => item.id === encounter.factionId);
    const region = faction ? data.regions.find(item => item.id === faction.regionId) : undefined;
    if (!region) return;
    const position = positionForRegion(region);
    const signal = new THREE.Mesh(
      new THREE.TorusGeometry(0.23 + index * 0.012, 0.025, 8, 28),
      new THREE.MeshBasicMaterial({
        color: encounter.outcome === "positive" ? 0x73d2a1 : encounter.outcome === "negative" ? 0xec7666 : 0xe0be68,
        transparent: true,
        opacity: 0.72,
      }),
    );
    signal.rotation.x = Math.PI / 2;
    signal.position.set(position.x - 0.42, 0.62 + index * 0.035, position.z - 0.25);
    signal.userData.regionId = region.id;
    signal.userData.kind = "encounter";
    scene.add(signal);
    interactive.push(signal);
    animated.push(signal);
  });

  const particles = addAmbientParticles(scene, 70, data.year * 31 + data.month, 0x9fd8c7);
  scene.add(particles);
  animated.push(particles);
  scene.userData = {
    mode: "world",
    regionCount: data.regions.length,
    factionCount: data.factions.length,
    encounterSignalCount: Math.min(6, data.encounters.filter(encounter => data.factions.some(faction => faction.id === encounter.factionId)).length),
    features: ["terrain", "day-night", "fog", "spirit-particles"],
  };

  return {
    scene,
    camera,
    target,
    interactive,
    animate: elapsed => {
      animated.forEach((object, index) => {
        if (object === particles) {
          object.rotation.y = elapsed * 0.012;
          return;
        }
        object.position.y += Math.sin(elapsed * 1.4 + index) * 0.0007;
        object.rotation.y += 0.003;
      });
      water.material.opacity = 0.68 + Math.sin(elapsed * 0.8) * 0.08;
      sun.position.set(Math.cos(elapsed * 0.025) * 7, 7 + Math.sin(elapsed * 0.025) * 2, Math.sin(elapsed * 0.025) * 7);
      sun.intensity = daylight(data.month, data.day ?? 1) * (1.75 + Math.sin(elapsed * 0.025) * 0.35);
    },
  };
}

export function buildLifeThreeScene(data: ThreeLifeDioramaProps): {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  target: THREE.Vector3;
  animate: (elapsed: number) => void;
} {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c131a, 0.075);
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  camera.position.set(6.6, 5.6, 7.2);
  const target = new THREE.Vector3(0, 0.7, 0);
  camera.lookAt(target);
  const actionColor = ACTION_COLORS[data.action?.type ?? "rest"];
  const light = daylight(data.month, data.day);

  scene.add(new THREE.HemisphereLight(0xb9d9db, 0x1b2529, 1.15));
  const sun = new THREE.DirectionalLight(0xffe0a5, light * 2.2);
  sun.position.set(-4, 7, 4);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(4.8, 48),
    new THREE.MeshStandardMaterial({ color: 0x263a34, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x715b45, roughness: 1 }),
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0.9, 0.015, -0.3);
  path.rotation.z = -0.2;
  scene.add(path);

  const house = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, 1.65), new THREE.MeshStandardMaterial({ color: 0x866b55, roughness: 0.9 }));
  walls.position.y = 0.64;
  house.add(walls);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.95, 4), new THREE.MeshStandardMaterial({ color: 0x4e3d3c, roughness: 0.95 }));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.72;
  house.add(roof);
  house.position.set(-1.7, 0, -0.9);
  scene.add(house);

  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 32),
    new THREE.MeshStandardMaterial({ color: 0x2c6970, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 }),
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(2.15, 0.03, -1.45);
  pond.scale.set(1.25, 0.65, 1);
  scene.add(pond);

  const character = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.78, 5, 10), new THREE.MeshStandardMaterial({ color: data.person.cultivation ? 0x72cbbd : 0xd99c59, roughness: 0.7 }));
  body.position.y = 0.72;
  character.add(body);
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: actionColor, transparent: true, opacity: 0.8 }),
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.08;
  character.add(aura);
  character.position.set(0.35, 0, 0.9);
  scene.add(character);

  const lanterns = new THREE.Group();
  for (const x of [-3.4, 3.35]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x392c25 }));
    pole.position.set(x, 0.55, 1.6);
    lanterns.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf4bf60 }));
    lamp.position.set(x, 1.18, 1.6);
    lanterns.add(lamp);
  }
  scene.add(lanterns);

  const particles = addAmbientParticles(scene, data.person.cultivation ? 42 : 24, data.region.danger * 37 + data.day, data.person.cultivation ? 0x7de0cb : 0xd9be79);
  scene.add(particles);
  scene.userData = {
    mode: "life",
    regionId: data.region.id,
    characterId: data.person.id,
    action: data.action?.type,
    features: ["diorama", "day-night", "action-aura", data.person.cultivation ? "spirit-particles" : "ambient-particles"],
  };

  return {
    scene,
    camera,
    target,
    animate: elapsed => {
      character.position.y = Math.sin(elapsed * 1.35) * 0.025;
      aura.rotation.z += 0.014;
      aura.scale.setScalar(1 + Math.sin(elapsed * 2.1) * 0.04);
      pond.material.opacity = 0.78 + Math.sin(elapsed * 0.9) * 0.08;
      particles.rotation.y = elapsed * 0.01;
      sun.position.set(Math.cos(elapsed * 0.035) * 6, 5.5 + Math.sin(elapsed * 0.035) * 2, Math.sin(elapsed * 0.035) * 6);
      sun.intensity = light * (1.7 + Math.sin(elapsed * 0.035) * 0.42);
    },
  };
}

function ThreeCanvas({
  ariaLabel,
  build,
  fallback,
  onSelect,
}: {
  ariaLabel: string;
  build: () => { scene: THREE.Scene; camera: THREE.PerspectiveCamera; target?: THREE.Vector3; interactive?: THREE.Object3D[]; animate: (elapsed: number) => void };
  fallback: string;
  onSelect?: (regionId: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<SceneStatus>("loading");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canUseWebGL()) {
      setStatus("fallback");
      return;
    }
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setStatus("fallback");
      return;
    }
    const built = build();
    const { scene, camera, target = new THREE.Vector3(), interactive = [], animate } = built;
    const resize = () => {
      const width = canvas.clientWidth || 680;
      const height = canvas.clientHeight || 360;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    setStatus("ready");
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
    const syncCamera = () => {
      spherical.phi = THREE.MathUtils.clamp(spherical.phi, 0.28, Math.PI / 2.12);
      spherical.radius = THREE.MathUtils.clamp(spherical.radius, 6, 19);
      camera.position.copy(new THREE.Vector3().setFromSpherical(spherical).add(target));
      camera.lookAt(target);
      renderer.render(scene, camera);
    };
    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      moved = false;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      spherical.theta -= dx * 0.006;
      spherical.phi += dy * 0.005;
      lastX = event.clientX;
      lastY = event.clientY;
      syncCamera();
    };
    const onPointerUp = (event: PointerEvent) => {
      dragging = false;
      canvas.releasePointerCapture?.(event.pointerId);
      if (moved || !onSelect || !interactive.length) return;
      const bounds = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(interactive, false)[0]?.object;
      const regionId = hit?.userData.regionId;
      if (typeof regionId === "string") onSelect(regionId);
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      spherical.radius += event.deltaY * 0.012;
      syncCamera();
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(resize);
    observer?.observe(canvas);
    let frame = 0;
    const startedAt = performance.now();
    const render = (now: number) => {
      const elapsed = (now - startedAt) / 1000;
      animate(elapsed);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduceMotion) renderer.render(scene, camera);
    else frame = requestAnimationFrame(render);
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setStatus("fallback");
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      disposeScene(scene);
      renderer.dispose();
    };
  }, [build, onSelect]);

  if (status === "fallback") return <div className="three-fallback" role="img" aria-label={ariaLabel}>{fallback}</div>;
  return <div className={`three-scene three-scene--${status}`}>
    <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    {status === "loading" && <span className="three-scene__loading">Đang dựng cảnh 3D…</span>}
  </div>;
}

export function ThreeWorldScene(props: ThreeWorldSceneProps) {
  const build = useMemo(() => () => buildWorldThreeScene(props), [props.regions, props.factions, props.encounters, props.year, props.month, props.day, props.selectedRegionId]);
  return <ThreeCanvas ariaLabel="Bản đồ 3D các vùng đất và thế lực" build={build} onSelect={props.onSelectRegion} fallback="WebGL chưa khả dụng — đang dùng bản đồ 2D tương thích." />;
}

export function ThreeLifeDiorama(props: ThreeLifeDioramaProps) {
  const build = useMemo(() => () => buildLifeThreeScene(props), [props.region, props.person, props.action, props.month, props.day]);
  return <ThreeCanvas ariaLabel={`Tiểu cảnh 3D tại ${props.region.name}`} build={build} fallback="WebGL chưa khả dụng — tiểu cảnh 3D được thay bằng thông tin văn bản." />;
}
