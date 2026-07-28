import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type {
  CharacterId,
  CharacterState,
  FamilyProjectId,
  FamilyStrategy,
  GameCommand,
  PersonalActionState,
  PersonalActionType,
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
  busy?: boolean;
  onAction?: (action: PersonalActionType) => void;
}

export interface EstateSceneProps {
  population: number;
  cultivators: number;
  martialTier: number;
  housingLevel: number;
  farmlandLevel: number;
  caravanLevel: number;
  academyLevel: number;
  trainingGroundLevel: number;
  spiritFieldLevel: number;
  strategy: "survival" | "prosperity" | "education" | "martial";
  month: number;
  day: number;
  busy?: boolean;
  onCommand?: (command: GameCommand) => void;
}

export interface MartialArenaSceneProps {
  fighters: number;
  currentTier: number;
  hallLevel: number;
  trainingGroundLevel: number;
  activeActivities: number;
  reputation: number;
  month: number;
  day: number;
  primaryFighterId?: CharacterId;
  busy?: boolean;
  onCommand?: (command: GameCommand) => void;
}

export interface ImmortalSanctumSceneProps {
  unlocked: boolean;
  cultivators: number;
  spiritFieldLevel: number;
  visibility: number;
  favor: number;
  guardianPower: number;
  threatPower: number;
  month: number;
  day: number;
  strongestCultivatorId?: CharacterId;
  busy?: boolean;
  onCommand?: (command: GameCommand) => void;
}

export interface SceneAction {
  id: string;
  label: string;
  detail: string;
}

interface BuiltThreeScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  target: THREE.Vector3;
  interactive?: THREE.Object3D[];
  animate: (elapsed: number) => void;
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

function makePerson(color: number, scale = 1): THREE.Group {
  const person = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17 * scale, 0.46 * scale, 4, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.72 }));
  body.position.y = 0.48 * scale;
  person.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17 * scale, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd7b38b, roughness: 0.9 }));
  head.position.y = 0.98 * scale;
  person.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175 * scale, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x25201f, roughness: 1 }));
  hair.position.y = 1.02 * scale;
  person.add(hair);
  return person;
}

function makeHouse(width: number, color: number): THREE.Group {
  const house = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(width, width * 0.58, width * 0.72), new THREE.MeshStandardMaterial({ color, roughness: 0.94 }));
  walls.position.y = width * 0.29;
  house.add(walls);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(width * 0.68, width * 0.52, 4), new THREE.MeshStandardMaterial({ color: 0x4b3432, roughness: 1 }));
  roof.position.y = width * 0.82;
  roof.rotation.y = Math.PI / 4;
  house.add(roof);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(width * 0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf1b84f }));
  lantern.position.set(width * 0.42, width * 0.38, width * 0.38);
  house.add(lantern);
  return house;
}

function makeTree(height = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * height, 0.07 * height, 0.55 * height, 7), new THREE.MeshStandardMaterial({ color: 0x5a4634, roughness: 1 }));
  trunk.position.y = 0.275 * height;
  tree.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 * height, 1), new THREE.MeshStandardMaterial({ color: 0x365d47, roughness: 1 }));
  crown.position.y = 0.72 * height;
  tree.add(crown);
  return tree;
}

function tagInteractive(object: THREE.Object3D, label: string, interactive: THREE.Object3D[]): void {
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    child.userData.regionId = label;
    interactive.push(child);
  });
}

function SceneActionTray({ target, actions, busy, onAction }: { target: string; actions: SceneAction[]; busy?: boolean; onAction?: (action: SceneAction) => void }) {
  if (!actions.length) return null;
  return <div className="scene-action-tray" aria-label={`Hành động tại ${target}`}>
    <div className="scene-action-tray__title"><b>{target}</b><span>Chọn một hành động</span></div>
    <div className="scene-action-tray__buttons">{actions.map(action =>
      <button type="button" className="scene-action" key={action.id} disabled={busy || !onAction} onClick={() => onAction?.(action)}>
        <b>{action.label}</b><small>{action.detail}</small>
      </button>)}</div>
  </div>;
}

const estateProjectByTarget: Array<[string, FamilyProjectId]> = [
  ["Ruộng đất", "farmland"], ["Thương đội", "caravan"], ["Tộc học viện", "academy"],
  ["Võ trường", "training_ground"], ["Khu dân cư", "housing"],
];

export function buildEstateThreeScene(data: EstateSceneProps): BuiltThreeScene {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b1218, 0.052);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(8.8, 7.2, 10.4);
  const target = new THREE.Vector3(0, 0.55, 0);
  camera.lookAt(target);
  const interactive: THREE.Object3D[] = [];
  scene.add(new THREE.HemisphereLight(0xb8d4d0, 0x17211f, 1.35));
  const sun = new THREE.DirectionalLight(0xffdc9b, daylight(data.month, data.day) * 2.25);
  sun.position.set(-5, 9, 5);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(6.8, 64), new THREE.MeshStandardMaterial({ color: 0x263c34, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const courtyard = new THREE.Mesh(new THREE.CircleGeometry(2.25, 40), new THREE.MeshStandardMaterial({ color: 0x685c4c, roughness: 1 }));
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.y = 0.012;
  scene.add(courtyard);

  const hall = makeHouse(2.45, 0x8b6b52);
  hall.position.set(0, 0, -2.5);
  scene.add(hall);
  tagInteractive(hall, "Tộc đường — trung tâm quyền lực", interactive);
  const houseCount = Math.min(10, 2 + data.housingLevel + Math.floor(data.population / 18));
  for (let index = 0; index < houseCount; index += 1) {
    const side = index % 2 ? 1 : -1;
    const row = Math.floor(index / 2);
    const house = makeHouse(0.85 + (index % 3) * 0.06, 0x725d4b + (index % 2) * 0x090603);
    house.position.set(side * (2.7 + (row % 2) * 0.55), 0, -1.75 + row * 1.05);
    house.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(house);
    tagInteractive(house, `Khu dân cư ${index + 1}`, interactive);
  }

  const fieldTiles = Math.min(24, 4 + data.farmlandLevel * 4);
  for (let index = 0; index < fieldTiles; index += 1) {
    const row = Math.floor(index / 6);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.72), new THREE.MeshStandardMaterial({ color: index % 2 ? 0x6d7040 : 0x7f7442, roughness: 1 }));
    tile.position.set(-5.25 + (index % 6) * 0.48, 0.04, -1.2 + row * 0.78);
    scene.add(tile);
    tile.userData.regionId = "Ruộng đất — nguồn lương thực";
    interactive.push(tile);
  }

  if (data.academyLevel > 0) {
    const academy = makeHouse(1.35, 0x746879);
    academy.position.set(3.9, 0, 2.65);
    academy.rotation.y = -0.45;
    scene.add(academy);
    tagInteractive(academy, "Tộc học viện — truyền thừa tri thức", interactive);
    for (let index = 0; index < Math.min(5, data.academyLevel + 1); index += 1) {
      const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.35), new THREE.MeshStandardMaterial({ color: 0xd0bd86 }));
      scroll.position.set(3.15 + index * 0.32, 0.12, 1.72);
      scene.add(scroll);
    }
  }

  if (data.trainingGroundLevel > 0) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0x75513d, roughness: 1 }));
    ring.position.set(-3.75, 0.05, 2.75);
    scene.add(ring);
    ring.userData.regionId = "Võ trường — rèn luyện tộc nhân";
    interactive.push(ring);
    for (let index = 0; index < Math.min(5, data.trainingGroundLevel + 2); index += 1) {
      const dummy = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0x8c6541 }));
      dummy.position.set(-4.45 + index * 0.34, 0.42, 2.75 + (index % 2) * 0.35);
      scene.add(dummy);
      dummy.userData.regionId = "Mộc nhân luyện võ";
      interactive.push(dummy);
    }
  }

  const spiritCrystals: THREE.Mesh[] = [];
  if (data.spiritFieldLevel > 0) {
    for (let index = 0; index < data.spiritFieldLevel * 3; index += 1) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + (index % 2) * 0.03), new THREE.MeshStandardMaterial({ color: 0x75d6c1, emissive: 0x1d6558, emissiveIntensity: 0.8 }));
      crystal.position.set(4.75 + (index % 3) * 0.35, 0.25, -2.1 + Math.floor(index / 3) * 0.4);
      scene.add(crystal);
      spiritCrystals.push(crystal);
      crystal.userData.regionId = "Linh điền — tụ hội linh khí";
      interactive.push(crystal);
    }
  }

  for (let index = 0; index < 13; index += 1) {
    const tree = makeTree(0.75 + (index % 4) * 0.12);
    const angle = (index / 13) * Math.PI * 2;
    tree.position.set(Math.cos(angle) * (5.8 + (index % 2) * 0.35), 0, Math.sin(angle) * (5.2 + (index % 3) * 0.18));
    scene.add(tree);
  }

  const people: Array<{ person: THREE.Group; phase: number; radius: number; speed: number }> = [];
  const visiblePeople = Math.min(14, Math.max(4, Math.ceil(data.population / 4)));
  for (let index = 0; index < visiblePeople; index += 1) {
    const cultivator = index < Math.min(data.cultivators, 4);
    const martial = !cultivator && index < Math.min(data.martialTier + 2, visiblePeople);
    const person = makePerson(cultivator ? 0x69c7b5 : martial ? 0xc36e52 : 0xb78f5a, 0.72 + (index % 3) * 0.07);
    const phase = (index / visiblePeople) * Math.PI * 2;
    person.position.set(Math.cos(phase) * 2.1, 0, Math.sin(phase) * 1.55);
    scene.add(person);
    people.push({ person, phase, radius: 1.65 + (index % 4) * 0.38, speed: 0.08 + (index % 3) * 0.025 });
  }

  let caravan: THREE.Group | undefined;
  if (data.caravanLevel > 0) {
    caravan = new THREE.Group();
    const cart = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.48), new THREE.MeshStandardMaterial({ color: 0x7b5438 }));
    cart.position.y = 0.32;
    caravan.add(cart);
    for (const x of [-0.28, 0.28]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 7, 16), new THREE.MeshStandardMaterial({ color: 0x2f2925 }));
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(x, 0.17, 0.28);
      caravan.add(wheel);
    }
    caravan.position.set(-6, 0, 4.25);
    scene.add(caravan);
    tagInteractive(caravan, "Thương đội — giao thương ngoại vực", interactive);
  }

  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.38, 4, 2), new THREE.MeshStandardMaterial({ color: data.strategy === "martial" ? 0xa74337 : data.strategy === "education" ? 0x6b729d : data.strategy === "prosperity" ? 0xb78b45 : 0x718467, side: THREE.DoubleSide }));
  flag.position.set(0.55, 2.8, -2.25);
  scene.add(flag);
  const particles = addAmbientParticles(scene, 50 + data.spiritFieldLevel * 18, data.population * 17 + data.month, data.spiritFieldLevel ? 0x84d8c7 : 0xd0b57b);
  scene.add(particles);
  scene.userData = { mode: "estate", houseCount, visiblePeople, fieldTiles, spiritCrystals: spiritCrystals.length, features: ["living-compound", "workers", "caravan", "day-night", "state-driven-buildings"] };

  return {
    scene, camera, target, interactive,
    animate: elapsed => {
      people.forEach(({ person, phase, radius, speed }, index) => {
        const angle = phase + elapsed * speed;
        person.position.x = Math.cos(angle) * radius;
        person.position.z = Math.sin(angle) * (radius * 0.72);
        person.position.y = Math.abs(Math.sin(elapsed * 4 + index)) * 0.015;
        person.rotation.y = -angle + Math.PI / 2;
      });
      spiritCrystals.forEach((crystal, index) => { crystal.rotation.y = elapsed * 0.7 + index; crystal.position.y = 0.25 + Math.sin(elapsed * 1.5 + index) * 0.06; });
      if (caravan) caravan.position.x = -6 + ((elapsed * (0.26 + data.caravanLevel * 0.03)) % 12);
      flag.rotation.y = Math.sin(elapsed * 1.8) * 0.12;
      particles.rotation.y = elapsed * 0.008;
      sun.position.set(Math.cos(elapsed * 0.02) * 8, 7.5 + Math.sin(elapsed * 0.02) * 2, Math.sin(elapsed * 0.02) * 8);
    },
  };
}

export function buildMartialArenaThreeScene(data: MartialArenaSceneProps): BuiltThreeScene {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x130e0d, 0.06);
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  camera.position.set(7.8, 5.3, 8.5);
  const target = new THREE.Vector3(0, 0.65, 0);
  camera.lookAt(target);
  const interactive: THREE.Object3D[] = [];
  scene.add(new THREE.HemisphereLight(0xd2c2aa, 0x211713, 1.15));
  const sun = new THREE.DirectionalLight(0xffc77d, daylight(data.month, data.day) * 2.45);
  sun.position.set(-4, 8, 4);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(5.7, 48), new THREE.MeshStandardMaterial({ color: 0x3b2922, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const arena = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.65, 0.22, 32), new THREE.MeshStandardMaterial({ color: 0x8b694b, roughness: 0.96 }));
  arena.position.y = 0.11;
  scene.add(arena);
  arena.userData.regionId = "Lôi đài trung tâm";
  interactive.push(arena);
  for (let index = 0; index < 8; index += 1) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.65, 8), new THREE.MeshStandardMaterial({ color: 0x6d452e }));
    const angle = (index / 8) * Math.PI * 2;
    post.position.set(Math.cos(angle) * 3.45, 0.82, Math.sin(angle) * 3.45);
    scene.add(post);
  }
  const fighterA = makePerson(0xb94d3f, 1.05);
  const fighterB = makePerson(0x456f8f, 1.05);
  fighterA.position.set(-0.72, 0.24, 0);
  fighterB.position.set(0.72, 0.24, 0);
  scene.add(fighterA, fighterB);
  tagInteractive(fighterA, "Võ giả áo đỏ — chủ công", interactive);
  tagInteractive(fighterB, "Võ giả áo lam — thủ thế", interactive);
  const clash = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 32), new THREE.MeshBasicMaterial({ color: 0xf4c567, transparent: true, opacity: 0.78 }));
  clash.rotation.x = Math.PI / 2;
  clash.position.y = 1.12;
  scene.add(clash);
  const dummies: THREE.Mesh[] = [];
  for (let index = 0; index < Math.min(8, 2 + data.trainingGroundLevel + data.hallLevel); index += 1) {
    const dummy = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.05, 8), new THREE.MeshStandardMaterial({ color: 0x9a6b3f }));
    dummy.position.set(-4.2 + index * 1.05, 0.54, -3.75);
    scene.add(dummy);
    dummies.push(dummy);
    dummy.userData.regionId = "Mộc nhân trận";
    interactive.push(dummy);
  }
  const spectators: THREE.Group[] = [];
  const spectatorCount = Math.min(16, Math.max(4, data.fighters + Math.floor(data.reputation / 60)));
  for (let index = 0; index < spectatorCount; index += 1) {
    const spectator = makePerson(index % 3 === 0 ? 0x8e5542 : 0x8c775f, 0.68);
    const angle = (index / spectatorCount) * Math.PI * 2;
    spectator.position.set(Math.cos(angle) * 4.45, 0, Math.sin(angle) * 4.45);
    spectator.rotation.y = -angle - Math.PI / 2;
    scene.add(spectator);
    spectators.push(spectator);
  }
  const sparks = addAmbientParticles(scene, 45 + data.currentTier * 8, data.fighters * 29 + data.currentTier, 0xf0a65c);
  scene.add(sparks);
  scene.userData = { mode: "martial", fighterCount: data.fighters, dummyCount: dummies.length, spectators: spectators.length, features: ["sparring", "training-yard", "combat-sparks", "crowd"] };
  return {
    scene, camera, target, interactive,
    animate: elapsed => {
      const beat = Math.sin(elapsed * 2.4);
      fighterA.position.x = -0.72 + beat * 0.3;
      fighterB.position.x = 0.72 - beat * 0.3;
      fighterA.rotation.y = Math.PI / 2 + beat * 0.25;
      fighterB.rotation.y = -Math.PI / 2 - beat * 0.25;
      clash.scale.setScalar(0.75 + Math.abs(beat) * 0.5);
      clash.material.opacity = 0.35 + Math.abs(beat) * 0.55;
      clash.rotation.z += 0.035 + data.currentTier * 0.002;
      dummies.forEach((dummy, index) => { dummy.rotation.z = Math.sin(elapsed * 1.7 + index) * 0.08; });
      spectators.forEach((person, index) => { person.position.y = Math.abs(Math.sin(elapsed * 2 + index)) * 0.02; });
      sparks.rotation.y = elapsed * (0.018 + data.activeActivities * 0.002);
    },
  };
}

export function buildImmortalSanctumThreeScene(data: ImmortalSanctumSceneProps): BuiltThreeScene {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(data.unlocked ? 0x08191a : 0x11151a, data.unlocked ? 0.045 : 0.075);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(7.2, 6.4, 9.3);
  const target = new THREE.Vector3(0, 0.8, 0);
  camera.lookAt(target);
  const interactive: THREE.Object3D[] = [];
  scene.add(new THREE.HemisphereLight(0x9de0d5, 0x102322, data.unlocked ? 1.6 : 0.72));
  const moon = new THREE.DirectionalLight(0xa7d8ff, 1.55);
  moon.position.set(-4, 8, 5);
  scene.add(moon);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 3.1, 0.65, 20), new THREE.MeshStandardMaterial({ color: data.unlocked ? 0x294d45 : 0x343b40, roughness: 0.9 }));
  island.position.y = 0.12;
  scene.add(island);
  island.userData.regionId = "Phù đảo tổ địa";
  interactive.push(island);
  const underside = new THREE.Mesh(new THREE.ConeGeometry(3.1, 2.5, 12), new THREE.MeshStandardMaterial({ color: 0x1d302e, roughness: 1 }));
  underside.position.y = -1.42;
  underside.rotation.x = Math.PI;
  scene.add(underside);
  const formationRings: THREE.Mesh[] = [];
  for (let index = 0; index < 3; index += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4 + index * 0.72, 0.025 + index * 0.008, 8, 64), new THREE.MeshBasicMaterial({ color: data.unlocked ? 0x66d5c2 : 0x647076, transparent: true, opacity: 0.58 - index * 0.12 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.48 + index * 0.08;
    scene.add(ring);
    formationRings.push(ring);
    ring.userData.regionId = `Tụ linh trận tầng ${index + 1}`;
    interactive.push(ring);
  }
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.48 + data.spiritFieldLevel * 0.06, 1), new THREE.MeshStandardMaterial({ color: data.unlocked ? 0x75ead0 : 0x778188, emissive: data.unlocked ? 0x1b7565 : 0x242c30, emissiveIntensity: data.unlocked ? 1.1 : 0.15 }));
  core.position.y = 1.5;
  scene.add(core);
  core.userData.regionId = data.unlocked ? "Đạo tâm trận nhãn" : "Trận nhãn chưa thức tỉnh";
  interactive.push(core);
  const fieldCrystals: THREE.Mesh[] = [];
  for (let index = 0; index < Math.max(3, data.spiritFieldLevel * 5); index += 1) {
    const angle = (index / Math.max(3, data.spiritFieldLevel * 5)) * Math.PI * 2;
    const crystal = new THREE.Mesh(new THREE.TetrahedronGeometry(0.12 + (index % 3) * 0.025), new THREE.MeshStandardMaterial({ color: 0x70cdbb, emissive: 0x164c44, emissiveIntensity: 0.72 }));
    crystal.position.set(Math.cos(angle) * (2.35 + (index % 2) * 0.45), 0.62, Math.sin(angle) * (2.35 + (index % 2) * 0.45));
    scene.add(crystal);
    fieldCrystals.push(crystal);
    crystal.userData.regionId = "Linh thạch trận kỳ";
    interactive.push(crystal);
  }
  const cultivators: THREE.Group[] = [];
  for (let index = 0; index < Math.min(10, data.cultivators); index += 1) {
    const cultivator = makePerson(0x62c6b4, 0.72 + (index % 2) * 0.08);
    scene.add(cultivator);
    cultivators.push(cultivator);
  }
  const threats: THREE.Mesh[] = [];
  const threatCount = Math.min(8, Math.ceil(Math.max(0, data.threatPower - data.guardianPower) / 10));
  for (let index = 0; index < threatCount; index += 1) {
    const threat = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 + index * 0.008, 0), new THREE.MeshBasicMaterial({ color: 0xe65d69, transparent: true, opacity: 0.65 }));
    scene.add(threat);
    threats.push(threat);
    threat.userData.regionId = "Ngoại áp tiên đạo";
    interactive.push(threat);
  }
  const particles = addAmbientParticles(scene, data.unlocked ? 90 + data.spiritFieldLevel * 18 : 28, Math.round(data.visibility * 13 + data.favor * 7), data.unlocked ? 0x7ce3cf : 0x8d969b);
  scene.add(particles);
  scene.userData = { mode: "immortal", cultivators: cultivators.length, spiritFieldLevel: data.spiritFieldLevel, threats: threats.length, features: ["floating-island", "cultivation-array", "spirit-field", "visibility-pressure"] };
  return {
    scene, camera, target, interactive,
    animate: elapsed => {
      island.position.y = 0.12 + Math.sin(elapsed * 0.55) * 0.05;
      underside.position.y = -1.42 + Math.sin(elapsed * 0.55) * 0.05;
      core.rotation.y = elapsed * 0.65;
      core.position.y = 1.5 + Math.sin(elapsed * 1.2) * 0.18;
      formationRings.forEach((ring, index) => { ring.rotation.z = elapsed * (index % 2 ? -0.18 : 0.22); });
      fieldCrystals.forEach((crystal, index) => { crystal.rotation.y = elapsed + index; crystal.position.y = 0.62 + Math.sin(elapsed * 1.4 + index) * 0.08; });
      cultivators.forEach((cultivator, index) => {
        const angle = elapsed * (0.12 + index * 0.006) + (index / Math.max(1, cultivators.length)) * Math.PI * 2;
        cultivator.position.set(Math.cos(angle) * 1.75, 0.58 + Math.sin(elapsed + index) * 0.08, Math.sin(angle) * 1.75);
        cultivator.rotation.y = -angle + Math.PI / 2;
      });
      threats.forEach((threat, index) => {
        const angle = -elapsed * 0.16 + index;
        threat.position.set(Math.cos(angle) * 4.25, 1.1 + Math.sin(elapsed * 1.3 + index) * 0.35, Math.sin(angle) * 4.25);
      });
      particles.rotation.y = elapsed * 0.015;
    },
  };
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

  const travelers: Array<{ object: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; phase: number }> = [];
  data.regions.forEach((region, index) => {
    const next = data.regions[(index + 1) % data.regions.length];
    if (!next) return;
    const from = positionForRegion(region);
    const to = positionForRegion(next);
    const roadGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(from.x, 0.29, from.z),
      new THREE.Vector3(to.x, 0.29, to.z),
    ]);
    const road = new THREE.Line(roadGeometry, new THREE.LineBasicMaterial({ color: 0x8f795a, transparent: true, opacity: 0.42 }));
    scene.add(road);
    const traveler = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.28), new THREE.MeshStandardMaterial({ color: index % 2 ? 0xca8b4f : 0x7da499 }));
    body.position.y = 0.1;
    traveler.add(body);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 5), new THREE.MeshBasicMaterial({ color: 0xf2c25e }));
    lamp.position.set(0, 0.23, 0);
    traveler.add(lamp);
    scene.add(traveler);
    travelers.push({ object: traveler, from, to, phase: index / data.regions.length });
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
    travelers: travelers.length,
    features: ["terrain", "day-night", "fog", "spirit-particles", "trade-routes", "moving-parties"],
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
      travelers.forEach(({ object, from, to, phase }, index) => {
        const progress = (elapsed * (0.025 + index * 0.002) + phase) % 1;
        object.position.lerpVectors(from, to, progress);
        object.position.y = 0.38 + Math.sin(elapsed * 4 + index) * 0.025;
        object.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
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
  interactive: THREE.Object3D[];
  animate: (elapsed: number) => void;
} {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c131a, 0.075);
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  camera.position.set(6.6, 5.6, 7.2);
  const target = new THREE.Vector3(0, 0.7, 0);
  camera.lookAt(target);
  const interactive: THREE.Object3D[] = [];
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
  tagInteractive(house, "Nhà riêng — nghỉ ngơi và hồi phục", interactive);

  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 32),
    new THREE.MeshStandardMaterial({ color: 0x2c6970, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 }),
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(2.15, 0.03, -1.45);
  pond.scale.set(1.25, 0.65, 1);
  scene.add(pond);
  pond.userData.regionId = "Ao linh — tĩnh tâm và tu dưỡng";
  interactive.push(pond);

  const character = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.78, 5, 10), new THREE.MeshStandardMaterial({ color: data.person.cultivation ? 0x72cbbd : 0xd99c59, roughness: 0.7 }));
  body.position.y = 0.72;
  character.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 9), new THREE.MeshStandardMaterial({ color: 0xd5ae84, roughness: 0.92 }));
  head.position.y = 1.43;
  character.add(head);
  const armLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.12), new THREE.MeshStandardMaterial({ color: data.person.cultivation ? 0x5aa898 : 0xb67a47 }));
  const armRight = armLeft.clone();
  armLeft.position.set(-0.35, 0.85, 0);
  armRight.position.set(0.35, 0.85, 0);
  character.add(armLeft, armRight);
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: actionColor, transparent: true, opacity: 0.8 }),
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.08;
  character.add(aura);
  character.position.set(0.35, 0, 0.9);
  scene.add(character);
  tagInteractive(character, "Nhân vật nhập thân — ra lệnh hành động", interactive);

  const npcs: Array<{ person: THREE.Group; phase: number; radius: number }> = [];
  const npcCount = Math.min(8, 3 + data.region.prosperity);
  for (let index = 0; index < npcCount; index += 1) {
    const person = makePerson(index % 3 === 0 ? 0x6d8d75 : index % 3 === 1 ? 0x9a6d55 : 0x76668d, 0.72);
    const phase = (index / npcCount) * Math.PI * 2;
    person.position.set(Math.cos(phase) * 2.6, 0, Math.sin(phase) * 2.1);
    scene.add(person);
    tagInteractive(person, `Người qua đường ${index + 1} — giao tiếp và quan sát`, interactive);
    npcs.push({ person, phase, radius: 2.15 + (index % 3) * 0.5 });
  }
  for (let index = 0; index < 9; index += 1) {
    const tree = makeTree(0.68 + (index % 3) * 0.12);
    const angle = (index / 9) * Math.PI * 2;
    tree.position.set(Math.cos(angle) * 4.25, 0, Math.sin(angle) * 3.75);
    scene.add(tree);
  }
  if (data.region.prosperity >= 3) {
    const stall = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.52), new THREE.MeshStandardMaterial({ color: 0x78533a }));
    counter.position.y = 0.28;
    stall.add(counter);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.75), new THREE.MeshStandardMaterial({ color: 0xb56a4d }));
    awning.position.y = 1.08;
    stall.add(awning);
    stall.position.set(2.8, 0, 1.75);
    scene.add(stall);
    tagInteractive(stall, "Chợ vùng — làm việc và giao thương", interactive);
  }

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
    npcCount,
    features: ["diorama", "day-night", "action-aura", "moving-npcs", "regional-market", data.person.cultivation ? "spirit-particles" : "ambient-particles"],
    interactiveCount: interactive.length,
  };

  return {
    scene,
    camera,
    target,
    interactive,
    animate: elapsed => {
      const action = data.action?.type;
      character.position.y = Math.sin(elapsed * 1.35) * 0.025;
      character.rotation.z = 0;
      armLeft.rotation.x = 0;
      armRight.rotation.x = 0;
      if (action === "travel") {
        character.position.x = Math.sin(elapsed * 0.45) * 3.15;
        character.position.z = Math.cos(elapsed * 0.45) * 0.7;
        character.rotation.y = Math.cos(elapsed * 0.45) > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (action === "martial_training") {
        character.position.set(0.35, Math.abs(Math.sin(elapsed * 3.2)) * 0.05, 0.9);
        armLeft.rotation.x = Math.sin(elapsed * 5) * 1.2;
        armRight.rotation.x = -Math.sin(elapsed * 5) * 1.2;
        character.rotation.y = Math.sin(elapsed * 2.5) * 0.35;
      } else if (action === "cultivate") {
        character.position.set(0.35, 0.22 + Math.sin(elapsed * 1.25) * 0.08, 0.9);
        character.rotation.y = elapsed * 0.12;
      } else if (action === "work") {
        character.position.set(-0.65, Math.abs(Math.sin(elapsed * 2.8)) * 0.025, -0.15);
        armLeft.rotation.x = Math.sin(elapsed * 3.5) * 0.75;
      } else if (action === "socialize") {
        character.position.set(1.35, Math.abs(Math.sin(elapsed * 2)) * 0.02, 1.1);
        character.rotation.y = -0.75;
      } else if (action === "investigate") {
        character.position.set(1.9 + Math.sin(elapsed * 0.5) * 0.4, 0, -0.35 + Math.cos(elapsed * 0.5) * 0.35);
        character.rotation.y = -elapsed * 0.5;
      } else if (action === "rest") {
        character.position.set(-1.05, 0.03, 0.55);
        character.rotation.z = -0.22;
      }
      npcs.forEach(({ person, phase, radius }, index) => {
        const angle = phase + elapsed * (0.065 + index * 0.005);
        person.position.x = Math.cos(angle) * radius;
        person.position.z = Math.sin(angle) * radius * 0.72;
        person.position.y = Math.abs(Math.sin(elapsed * 3.2 + index)) * 0.012;
        person.rotation.y = -angle + Math.PI / 2;
      });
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
  build: () => BuiltThreeScene;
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
    <button type="button" className="three-scene__fullscreen" onClick={event => void event.currentTarget.parentElement?.requestFullscreen?.()}>Toàn màn hình</button>
    {status === "loading" && <span className="three-scene__loading">Đang dựng cảnh 3D…</span>}
  </div>;
}

export function ThreeWorldScene(props: ThreeWorldSceneProps) {
  const build = useMemo(() => () => buildWorldThreeScene(props), [props.regions, props.factions, props.encounters, props.year, props.month, props.day, props.selectedRegionId]);
  return <ThreeCanvas ariaLabel="Bản đồ 3D các vùng đất và thế lực" build={build} onSelect={props.onSelectRegion} fallback="WebGL chưa khả dụng — đang dùng bản đồ 2D tương thích." />;
}

export function ThreeLifeDiorama(props: ThreeLifeDioramaProps) {
  const build = useMemo(() => () => buildLifeThreeScene(props), [props.region, props.person, props.action, props.month, props.day]);
  const [focus, setFocus] = useState("Nhân vật nhập thân — ra lệnh hành động");
  const actions: SceneAction[] = focus.includes("Nhà riêng") ? [
    { id: "rest", label: "Nghỉ ngơi", detail: "Hồi phục trong không gian riêng" },
    { id: "socialize", label: "Mời người thân", detail: "Tăng kết nối và tinh thần" },
  ] : focus.includes("Ao linh") ? [
    { id: "cultivate", label: "Tĩnh tâm tu hành", detail: "Tụ linh khí quanh mặt nước" },
    { id: "rest", label: "Ngồi thiền", detail: "Giảm nhịp độ, ổn định tâm cảnh" },
  ] : focus.includes("Chợ vùng") ? [
    { id: "work", label: "Ra chợ làm việc", detail: "Kiếm tiền và học chuyện dân gian" },
    { id: "socialize", label: "Giao lưu thương khách", detail: "Mở rộng quan hệ trong vùng" },
    { id: "investigate", label: "Dò hỏi tin tức", detail: "Tìm manh mối quanh chợ" },
  ] : focus.includes("Người qua đường") ? [
    { id: "socialize", label: "Bắt chuyện", detail: "Tạo một mối duyên mới" },
    { id: "investigate", label: "Quan sát kín đáo", detail: "Đọc tình hình và thu thập tin" },
  ] : [
    { id: "work", label: "Làm việc", detail: "Tạo cống hiến cho gia tộc" },
    { id: "martial_training", label: "Luyện võ", detail: "Tăng sức khỏe và kỹ nghệ" },
    { id: "cultivate", label: "Tu luyện", detail: "Tụ linh khí nếu có linh căn" },
    { id: "socialize", label: "Kết giao", detail: "Nuôi dưỡng quan hệ cá nhân" },
    { id: "investigate", label: "Điều tra", detail: "Tìm cơ duyên và biến cố" },
    { id: "travel", label: "Lên đường", detail: "Mở trải nghiệm ở vùng hiện tại" },
    { id: "rest", label: "Nghỉ ngơi", detail: "Ổn định thân tâm" },
  ];
  return <div className="scene-interactive">
    <ThreeCanvas ariaLabel={`Tiểu cảnh 3D tại ${props.region.name}`} build={build} onSelect={setFocus} fallback="WebGL chưa khả dụng — tiểu cảnh 3D được thay bằng thông tin văn bản." />
    <SceneActionTray target={focus} actions={actions} busy={props.busy} onAction={action => props.onAction?.(action.id as PersonalActionType)} />
  </div>;
}

export function EstateScene(props: EstateSceneProps) {
  const [focus, setFocus] = useState("Chọn công trình để quan sát");
  const build = useMemo(() => () => buildEstateThreeScene(props), [props.population, props.cultivators, props.martialTier, props.housingLevel, props.farmlandLevel, props.caravanLevel, props.academyLevel, props.trainingGroundLevel, props.spiritFieldLevel, props.strategy, props.month, props.day]);
  const actions: SceneAction[] = focus.includes("Tộc đường") ? ([
    ["strategy:survival", "Sinh tồn", "Ưu tiên lương thực và an toàn"],
    ["strategy:prosperity", "Thương nghiệp", "Đẩy mạnh tiền và thương lộ"],
    ["strategy:education", "Giáo dục", "Nuôi học viện và truyền thừa"],
    ["strategy:martial", "Võ bị", "Tập trung luyện võ và phòng thủ"],
  ].map(([id, label, detail]) => ({ id, label, detail }))) : focus.includes("Linh điền") ? [
    { id: "build:spirit_field", label: "Mở rộng linh điền", detail: "Tăng sản lượng linh thực" },
    { id: "strategy:education", label: "Nuôi dưỡng học đạo", detail: "Dồn tài nguyên cho truyền thừa" },
  ] : focus.includes("Võ trường") || focus.includes("Mộc nhân") ? [
    { id: "build:training_ground", label: "Nâng võ trường", detail: "Mở thêm chỗ luyện và mộc nhân" },
    { id: "strategy:martial", label: "Hạ lệnh võ bị", detail: "Đưa võ lực thành ưu tiên gia tộc" },
  ] : (estateProjectByTarget.find(([target]) => focus.includes(target)) ? [
    { id: `build:${estateProjectByTarget.find(([target]) => focus.includes(target))![1]}`, label: "Nâng cấp công trình", detail: "Đầu tư trực tiếp từ cảnh 3D" },
  ] : []);
  const handleAction = (action: SceneAction) => {
    if (action.id.startsWith("build:")) {
      const projectId = action.id.slice(6);
      if (projectId === "spirit_field") props.onCommand?.({ type: "BUILD_SPIRIT_FIELD" });
      else props.onCommand?.({ type: "BUILD_FAMILY_PROJECT", projectId: projectId as FamilyProjectId });
    } else if (action.id.startsWith("strategy:")) {
      props.onCommand?.({ type: "SET_FAMILY_STRATEGY", strategy: action.id.slice(9) as FamilyStrategy });
    }
  };
  return <div className="game-stage game-stage--estate">
    <ThreeCanvas ariaLabel="Đại bản doanh 3D đang sinh hoạt" build={build} onSelect={setFocus} fallback="WebGL chưa khả dụng — đại bản doanh vẫn được phản ánh qua các chỉ số bên dưới." />
    <div className="game-stage__focus">{focus}</div>
    <div className="game-stage__hud"><span><b>{props.population}</b> người đang sinh hoạt</span><span><b>{props.cultivators}</b> tu sĩ</span><span><b>{props.spiritFieldLevel}</b> cấp linh điền</span></div>
    <SceneActionTray target={focus} actions={actions} busy={props.busy} onAction={handleAction} />
  </div>;
}

export function MartialArenaScene(props: MartialArenaSceneProps) {
  const [focus, setFocus] = useState("Chọn võ giả hoặc lôi đài");
  const build = useMemo(() => () => buildMartialArenaThreeScene(props), [props.fighters, props.currentTier, props.hallLevel, props.trainingGroundLevel, props.activeActivities, props.reputation, props.month, props.day]);
  const actions: SceneAction[] = focus.includes("Võ giả") && props.primaryFighterId ? [
    { id: "breakthrough", label: "Phá cảnh võ", detail: "Mở một đợt bế quan cho trụ cột" },
    { id: "search", label: "Tìm võ học", detail: "Sai người đi tìm bí kíp mới" },
  ] : focus.includes("Lôi đài") ? [
    { id: "build:martial_hall", label: "Nâng lôi đài", detail: "Tăng danh tiếng và nguồn thu võ đường" },
    { id: "strategy:martial", label: "Kích hoạt võ bị", detail: "Đặt võ đạo làm ưu tiên gia tộc" },
  ] : focus.includes("Mộc nhân") ? [
    { id: "build:training_ground", label: "Nâng khu luyện", detail: "Thêm mộc nhân và không gian lịch luyện" },
    { id: "research:martial", label: "Dồn nghiên cứu võ", detail: "Tăng tốc truyền thừa võ học" },
  ] : [];
  const handleAction = (action: SceneAction) => {
    if (action.id === "breakthrough" && props.primaryFighterId) props.onCommand?.({ type: "START_MARTIAL_BREAKTHROUGH", characterId: props.primaryFighterId });
    else if (action.id === "search" && props.primaryFighterId) props.onCommand?.({ type: "SEARCH_MARTIAL_ART", characterId: props.primaryFighterId });
    else if (action.id === "research:martial") props.onCommand?.({ type: "SET_RESEARCH_FOCUS", researchId: "martial" });
    else if (action.id.startsWith("build:")) props.onCommand?.({ type: "BUILD_FAMILY_PROJECT", projectId: action.id.slice(6) as FamilyProjectId });
    else if (action.id === "strategy:martial") props.onCommand?.({ type: "SET_FAMILY_STRATEGY", strategy: "martial" });
  };
  return <div className="game-stage game-stage--martial">
    <ThreeCanvas ariaLabel="Võ trường 3D với các võ giả đang luyện tập" build={build} onSelect={setFocus} fallback="WebGL chưa khả dụng — võ trường được thay bằng dữ liệu võ đạo." />
    <div className="game-stage__focus">{focus}</div>
    <div className="game-stage__hud"><span><b>{props.fighters}</b> võ giả</span><span><b>{props.activeActivities}</b> người lịch luyện</span><span><b>{props.hallLevel}</b> cấp võ đường</span></div>
    <SceneActionTray target={focus} actions={actions} busy={props.busy} onAction={handleAction} />
  </div>;
}

export function ImmortalSanctumScene(props: ImmortalSanctumSceneProps) {
  const [focus, setFocus] = useState("Chọn trận nhãn hoặc linh thạch");
  const build = useMemo(() => () => buildImmortalSanctumThreeScene(props), [props.unlocked, props.cultivators, props.spiritFieldLevel, props.visibility, props.favor, props.guardianPower, props.threatPower, props.month, props.day]);
  const actions: SceneAction[] = focus.includes("Tu sĩ") && props.strongestCultivatorId ? [
    { id: "cultivation-breakthrough", label: "Bế quan phá cảnh", detail: "Đẩy tu sĩ mạnh nhất lên cảnh giới mới" },
    { id: "duty:guard", label: "Cử trấn thủ", detail: "Tăng sức mạnh bảo hộ gia tộc" },
    { id: "duty:spirit_farming", label: "Cử trông linh điền", detail: "Tăng sản lượng linh thực" },
  ] : focus.includes("Linh thạch") || focus.includes("Trận nhãn") || focus.includes("Tụ linh trận") ? [
    { id: "build:spirit_field", label: "Mở rộng linh điền", detail: "Tăng sản lượng và sức chứa linh khí" },
    { id: "duty:guard", label: "Gia cố trận pháp", detail: "Điều tu sĩ mạnh nhất về trấn thủ" },
  ] : [];
  const handleAction = (action: SceneAction) => {
    if (action.id === "cultivation-breakthrough" && props.strongestCultivatorId) props.onCommand?.({ type: "START_CULTIVATION_BREAKTHROUGH", characterId: props.strongestCultivatorId });
    else if (action.id === "duty:guard" && props.strongestCultivatorId) props.onCommand?.({ type: "SET_CULTIVATION_DUTY", characterId: props.strongestCultivatorId, duty: "guard" });
    else if (action.id === "duty:spirit_farming" && props.strongestCultivatorId) props.onCommand?.({ type: "SET_CULTIVATION_DUTY", characterId: props.strongestCultivatorId, duty: "spirit_farming" });
    else if (action.id === "build:spirit_field") props.onCommand?.({ type: "BUILD_SPIRIT_FIELD" });
  };
  return <div className="game-stage game-stage--immortal">
    <ThreeCanvas ariaLabel="Tiên cảnh 3D và đại trận tu hành" build={build} onSelect={setFocus} fallback="WebGL chưa khả dụng — tiên cảnh được thay bằng dữ liệu tiên đạo." />
    <div className="game-stage__focus">{focus}</div>
    <div className="game-stage__hud"><span><b>{props.cultivators}</b> tu sĩ</span><span><b>{props.spiritFieldLevel}</b> cấp linh điền</span><span><b>{Math.round(props.visibility)}</b> độ hiển lộ</span></div>
    <SceneActionTray target={focus} actions={actions} busy={props.busy} onAction={handleAction} />
  </div>;
}
