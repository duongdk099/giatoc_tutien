import Phaser from "phaser";
import { CalendarDays, Coins, DoorOpen, Droplets, Hammer, Hand, LogOut, Maximize2, Minimize2, Pause, Pickaxe, Play, Smile, Sprout, Sparkles, UserRound, UsersRound, Wheat, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  CharacterId,
  FamilyProjectId,
  FamilyStrategy,
  GameCommand,
  GameState,
  Occupation,
} from "../../../../packages/domain-common/src/index.js";
import { nameOf, selectFamilySummary } from "../../../../packages/game-read-model/src/index.js";
import { occupationLabel } from "../../../../packages/i18n/src/index.js";
import { format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";

type EstateTargetKind = "building" | "npc" | "ground" | "plot";
type EstateLocalAction = "enter_building" | "exit_building" | "possess_resident" | "release_resident" | "till_plot" | "water_plot" | "plant_crop" | "harvest_crop" | "clear_plot";
type EstateSeason = "spring" | "summer" | "autumn" | "winter";
type EstateWeather = "sunny" | "rain";
type EstateTool = "hand" | "hoe" | "water" | "seed" | "harvest";
type EstateGesture = "wave" | "nod" | "bow" | "cheer";
type EstateCropType = "turnip";
type EstateFarmPhase = "bare" | "tilled" | "growing" | "ready";

interface EstatePlotSnapshot {
  id: string;
  row: number;
  col: number;
  phase: EstateFarmPhase;
  watered: boolean;
  crop?: EstateCropType;
  growth: number;
  ready: boolean;
  harvests: number;
}

interface EstateTarget {
  id: string;
  label: string;
  detail: string;
  kind: EstateTargetKind;
  projectId?: FamilyProjectId | "spirit_field";
  plot?: EstatePlotSnapshot;
}

interface PlayableResident {
  id: CharacterId;
  name: string;
  occupation?: Occupation;
  martial: boolean;
  cultivator: boolean;
  unhealthy: boolean;
}

interface EstateSceneMode {
  insideTargetId?: string;
  controlledResident?: PlayableResident;
  selectedTool?: EstateTool;
  selectedTargetId?: string;
}

interface EstateGameSnapshot {
  year: number;
  month: number;
  day: number;
  population: number;
  capacity: number;
  foodMonths: number;
  treasury: number;
  spiritFood: number;
  strategy: FamilyStrategy;
  buildings: Record<FamilyProjectId, number> & { spirit_field: number };
  residents: PlayableResident[];
  eventTitle?: string;
}

interface EstateSceneCallbacks {
  inspect: (target: EstateTarget) => void;
  nearby: (target: EstateTarget | undefined) => void;
}

interface EstateSceneApi {
  performFarmAction: (plotId: string, action: EstateLocalAction) => void;
  getPlotTarget: (plotId: string) => EstateTarget | undefined;
  playGesture: (gesture: EstateGesture) => void;
}

const projectNames: Record<FamilyProjectId | "spirit_field", string> = {
  farmland: "Ruộng đất",
  caravan: "Thương đội",
  academy: "Tộc học viện",
  training_ground: "Võ trường",
  martial_hall: "Võ đường",
  housing: "Khu dân cư",
  clinic: "Dược phòng",
  spirit_field: "Linh điền",
};

const MAP_WIDTH = 2200;
const MAP_HEIGHT = 1200;
const TILE_SIZE = 64;
const PLAYER_RADIUS = 18;
const FARM_PLOT_COLUMNS = 5;
const FARM_PLOT_ROWS = 4;
const FARM_PLOT_SIZE = 68;
const FARM_PLOT_GAP = 16;
const FARM_PATCH_TOP = 214;

const roleColors: Record<string, number> = {
  farmer: 0x78a65a,
  trader: 0xd4a458,
  teacher: 0x7d7fbd,
  scholar: 0x798cc8,
  physician: 0x8fd4bd,
  trainer: 0xd16f55,
  artisan: 0xc08a62,
  cultivator: 0x64d4c2,
  default: 0xb7a27a,
};

const estateTargets: EstateTarget[] = [
  { id: "hall", label: "Tộc đường", detail: "Đổi đường lối và đọc nhịp vận hành của gia tộc.", kind: "building" },
  { id: "farmland", label: "Ruộng đất", detail: "Nguồn lương thực chính của Phạm gia.", kind: "building", projectId: "farmland" },
  { id: "housing", label: "Khu dân cư", detail: "Sức chứa, gia thất và đời sống hậu bối.", kind: "building", projectId: "housing" },
  { id: "academy", label: "Tộc học viện", detail: "Nơi trẻ học văn võ và truyền thừa tri thức.", kind: "building", projectId: "academy" },
  { id: "training", label: "Võ trường", detail: "Sân luyện võ, mộc nhân và khí thế võ đạo.", kind: "building", projectId: "training_ground" },
  { id: "clinic", label: "Dược phòng", detail: "Chăm bệnh, dưỡng thương và bảo hộ thai kỳ.", kind: "building", projectId: "clinic" },
  { id: "caravan", label: "Cổng thương đội", detail: "Thương lộ ra ngoài vùng, hàng hóa và tin tức.", kind: "building", projectId: "caravan" },
  { id: "spirit", label: "Linh điền", detail: "Tụ linh khí, nuôi linh thực và mở tiên lộ.", kind: "building", projectId: "spirit_field" },
];

const buildingLayouts: Record<string, { x: number; y: number; width: number; height: number; color: number }> = {
  hall: { x: 640, y: 310, width: 150, height: 120, color: 0x9b7751 },
  farmland: { x: 300, y: 430, width: 250, height: 170, color: 0x77964b },
  housing: { x: 455, y: 215, width: 210, height: 120, color: 0x8d7056 },
  academy: { x: 790, y: 220, width: 160, height: 110, color: 0x7779a8 },
  training: { x: 845, y: 455, width: 220, height: 145, color: 0x9b6046 },
  clinic: { x: 580, y: 515, width: 135, height: 95, color: 0x6fa996 },
  caravan: { x: 1010, y: 300, width: 135, height: 95, color: 0xc59654 },
  spirit: { x: 1050, y: 560, width: 175, height: 125, color: 0x4abbaa },
};

const buildingCollisionPadding: Partial<Record<string, { x: number; y: number; width: number; height: number }>> = {
  hall: { x: 640, y: 290, width: 166, height: 110 },
  housing: { x: 455, y: 205, width: 226, height: 112 },
  academy: { x: 790, y: 210, width: 176, height: 102 },
  training: { x: 845, y: 435, width: 236, height: 116 },
  clinic: { x: 580, y: 500, width: 151, height: 86 },
  caravan: { x: 1010, y: 290, width: 151, height: 86 },
  spirit: { x: 1050, y: 546, width: 191, height: 108 },
};

const buildingEntrances: Partial<Record<string, { x: number; y: number }>> = {
  hall: { x: 640, y: 354 },
  housing: { x: 455, y: 271 },
  academy: { x: 790, y: 269 },
  training: { x: 845, y: 490 },
  clinic: { x: 580, y: 532 },
  caravan: { x: 1010, y: 330 },
  spirit: { x: 1050, y: 600 },
  farmland: { x: 300, y: 496 },
};

const interiorPalettes: Record<string, { floor: number; wall: number; trim: number; accent: number }> = {
  hall: { floor: 0x8a6748, wall: 0x5d4033, trim: 0xd0a45f, accent: 0xc35b43 },
  housing: { floor: 0x7a5a46, wall: 0x4f3b32, trim: 0xc8975d, accent: 0x8fbf73 },
  academy: { floor: 0x6a617e, wall: 0x43364f, trim: 0xd8c486, accent: 0x9ba5e0 },
  training: { floor: 0x76513d, wall: 0x493027, trim: 0xc28554, accent: 0xd16f55 },
  clinic: { floor: 0x6d9c88, wall: 0x385d52, trim: 0xdde7cb, accent: 0xe86c61 },
  caravan: { floor: 0x806047, wall: 0x4d3328, trim: 0xd0a568, accent: 0xc59654 },
  spirit: { floor: 0x3f8f84, wall: 0x24564f, trim: 0xb9f4e5, accent: 0x72dcca },
  farmland: { floor: 0x7b8f45, wall: 0x405c34, trim: 0xc7a86f, accent: 0x92c75f },
};

const workIcons: Record<string, string> = {
  farmer: "F",
  trader: "$",
  teacher: "A",
  scholar: "A",
  physician: "+",
  trainer: "V",
  artisan: "T",
  cultivator: "*",
  default: ".",
};

const gestureLabels: Record<EstateGesture, { label: string; detail: string }> = {
  wave: { label: "Vẫy tay", detail: "Chào người xung quanh" },
  nod: { label: "Gật đầu", detail: "Xác nhận hoặc đồng thuận" },
  bow: { label: "Cúi chào", detail: "Tỏ ý kính trọng" },
  cheer: { label: "Khích lệ", detail: "Đẩy khí thế lên một nhịp" },
};

const estateAssetRoot = "The Fan-tasy Tileset (Free) 1.5.1/The Fan-tasy Tileset (Free)";

const exteriorDecorations = {
  background: `${estateAssetRoot}/Tiled/Tilemaps/Beginning Fields.png`,
  characterWalk: `${estateAssetRoot}/Art/Characters/Main Character/Character_Walk.png`,
  characterIdle: `${estateAssetRoot}/Art/Characters/Main Character/Character_Idle.png`,
  houses: {
    hall: `${estateAssetRoot}/Art/Buildings/House_Hay_3.png`,
    housing: `${estateAssetRoot}/Art/Buildings/House_Hay_2.png`,
    academy: `${estateAssetRoot}/Art/Buildings/House_Hay_4_Purple.png`,
    training: `${estateAssetRoot}/Art/Buildings/House_Hay_1.png`,
    clinic: `${estateAssetRoot}/Art/Buildings/House_Hay_1.png`,
    caravan: `${estateAssetRoot}/Art/Buildings/CityWall_Gate_1.png`,
    spirit: `${estateAssetRoot}/Art/Buildings/Well_Hay_1.png`,
  },
  trees: [
    `${estateAssetRoot}/Art/Trees and Bushes/Tree_Emerald_1.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Tree_Emerald_2.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Tree_Emerald_3.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Tree_Emerald_4.png`,
  ],
  bushes: [
    `${estateAssetRoot}/Art/Trees and Bushes/Bush_Emerald_1.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Bush_Emerald_2.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Bush_Emerald_3.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Bush_Emerald_4.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Bush_Emerald_5.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Bush_Emerald_6.png`,
    `${estateAssetRoot}/Art/Trees and Bushes/Bush_Emerald_7.png`,
  ],
  rocks: [
    `${estateAssetRoot}/Art/Rocks/Rock_Brown_1.png`,
    `${estateAssetRoot}/Art/Rocks/Rock_Brown_2.png`,
    `${estateAssetRoot}/Art/Rocks/Rock_Brown_4.png`,
    `${estateAssetRoot}/Art/Rocks/Rock_Brown_6.png`,
    `${estateAssetRoot}/Art/Rocks/Rock_Brown_9.png`,
  ],
  props: [
    `${estateAssetRoot}/Art/Props/Bench_1.png`,
    `${estateAssetRoot}/Art/Props/Bench_3.png`,
    `${estateAssetRoot}/Art/Props/Sign_1.png`,
    `${estateAssetRoot}/Art/Props/Sign_2.png`,
    `${estateAssetRoot}/Art/Props/LampPost_3.png`,
    `${estateAssetRoot}/Art/Props/HayStack_2.png`,
    `${estateAssetRoot}/Art/Buildings/Well_Hay_1.png`,
    `${estateAssetRoot}/Art/Props/Crate_Large_Empty.png`,
    `${estateAssetRoot}/Art/Props/Crate_Medium_Closed.png`,
    `${estateAssetRoot}/Art/Props/BulletinBoard_1.png`,
    `${estateAssetRoot}/Art/Props/Plant_2.png`,
    `${estateAssetRoot}/Art/Props/Basket_Empty.png`,
  ],
};

function assetUrl(path: string): string {
  return `/${path.split("/").map(encodeURIComponent).join("/")}`;
}

function eventTitle(type?: string): string | undefined {
  if (!type) return undefined;
  const titles: Record<string, string> = {
    FAMILY_PROJECT_BUILT: "Công trình vừa hoàn tất",
    SPIRIT_FIELD_BUILT: "Linh điền được mở rộng",
    CHARACTER_BORN: "Một hậu bối ra đời",
    CHARACTER_MARRIED: "Gia tộc có hỷ sự",
    CHARACTER_DIED: "Gia tộc đang để tang",
    FOOD_SHORTAGE: "Kho lương báo động",
    MARTIAL_RANK_ADVANCED: "Võ giả vừa phá cảnh",
    CULTIVATION_BREAKTHROUGH_SUCCEEDED: "Tu sĩ đột phá thành công",
    IMMORTAL_RITUAL_HARVEST_BLESSED: "Linh vũ rơi xuống ruộng phàm",
  };
  return titles[type] ?? "Biến cố mới trong gia tộc";
}

function buildSnapshot(state: GameState, latestEventType: string | undefined): EstateGameSnapshot {
  const summary = selectFamilySummary(state);
  const family = summary.family;
  return {
    year: state.clock.year,
    month: state.clock.month,
    day: state.clock.day,
    population: summary.population,
    capacity: summary.capacity,
    foodMonths: summary.foodMonths,
    treasury: family.treasury,
    spiritFood: family.spiritFood,
    strategy: family.activeStrategy,
    buildings: { ...family.projects, spirit_field: family.immortalPath.spiritFieldLevel },
    residents: summary.living.slice(0, 18).map(person => ({
      id: person.id,
      name: nameOf(person),
      occupation: person.occupation,
      martial: person.martialRank !== "ordinary",
      cultivator: Boolean(person.cultivation),
      unhealthy: person.healthConditions.length > 0,
    })),
    eventTitle: eventTitle(latestEventType),
  };
}

class EstateGameScene extends Phaser.Scene {
  private snapshot: EstateGameSnapshot;
  private mode: EstateSceneMode;
  private callbacks: EstateSceneCallbacks;
  private hasCharacterSheet = false;
  private worldLayer?: Phaser.GameObjects.Container;
  private farmLayer?: Phaser.GameObjects.Container;
  private peopleLayer?: Phaser.GameObjects.Container;
  private overlayLayer?: Phaser.GameObjects.Container;
  private player?: Phaser.GameObjects.Container;
  private playerSprite?: Phaser.GameObjects.Sprite;
  private playerDirectionRow = 3;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys?: Record<string, Phaser.Input.Keyboard.Key>;
  private targetPoint?: Phaser.Math.Vector2;
  private farmTime = { day: 1, hour: 6, minute: 20, weather: "sunny" as EstateWeather, season: "spring" as EstateSeason };
  private farmTimeAccumulator = 0;
  private farmPlots = this.createFarmPlots();
  private farmPlotZones: Phaser.GameObjects.Zone[] = [];
  private farmGraphics?: Phaser.GameObjects.Graphics;
  private farmOverlay?: Phaser.GameObjects.Graphics;
  private npcActors: Array<{
    node: Phaser.GameObjects.Container;
    sprite: Phaser.GameObjects.Sprite;
    badge: Phaser.GameObjects.Text;
    name: Phaser.GameObjects.Text;
    target: EstateTarget;
    directionRow: number;
    home: Phaser.Math.Vector2;
    work: Phaser.Math.Vector2;
    phase: number;
    speed: number;
  }> = [];
  private nearestTarget?: EstateTarget;
  private lastNearbyTargetId?: string;
  private buildingLabels = new Map<string, Phaser.GameObjects.Text>();
  private interactionMarker?: Phaser.GameObjects.Container;
  private gestureBanner?: Phaser.GameObjects.Text;
  private gestureTimer = 0;
  private blockedRects: Phaser.Geom.Rectangle[] = [];
  private playerStart = new Phaser.Math.Vector2(640, 395);

  constructor(snapshot: EstateGameSnapshot, mode: EstateSceneMode, callbacks: EstateSceneCallbacks) {
    super("estate-game");
    this.snapshot = snapshot;
    this.mode = mode;
    this.callbacks = callbacks;
  }

  preload(): void {
    this.load.image("estate-background", assetUrl(exteriorDecorations.background));
    this.load.spritesheet("estate-character-walk", assetUrl(exteriorDecorations.characterWalk), { frameWidth: 32, frameHeight: 48 });
    this.load.spritesheet("estate-character-idle", assetUrl(exteriorDecorations.characterIdle), { frameWidth: 32, frameHeight: 48 });
    for (const [key, path] of Object.entries(exteriorDecorations.houses)) this.load.image(`estate-house-${key}`, assetUrl(path));
    for (const [index, path] of exteriorDecorations.trees.entries()) this.load.image(`estate-tree-${index}`, assetUrl(path));
    for (const [index, path] of exteriorDecorations.bushes.entries()) this.load.image(`estate-bush-${index}`, assetUrl(path));
    for (const [index, path] of exteriorDecorations.rocks.entries()) this.load.image(`estate-rock-${index}`, assetUrl(path));
    for (const [index, path] of exteriorDecorations.props.entries()) this.load.image(`estate-prop-${index}`, assetUrl(path));
  }

  updateSnapshot(snapshot: EstateGameSnapshot, mode: EstateSceneMode): void {
    const previousInside = this.mode.insideTargetId;
    const previousControl = this.mode.controlledResident?.id;
    this.snapshot = snapshot;
    this.mode = mode;
    this.farmTime.season = this.seasonForMonth(snapshot.month);
    if (previousInside !== mode.insideTargetId || previousControl !== mode.controlledResident?.id) {
      this.playerStart = mode.insideTargetId ? new Phaser.Math.Vector2(640, 610) : new Phaser.Math.Vector2(640, 395);
    }
    if (this.scene?.isActive()) {
      if (previousInside !== mode.insideTargetId || previousControl !== mode.controlledResident?.id) this.rebuildWorld();
      else this.refreshFarmVisuals();
      this.refreshTimeOverlay();
    }
  }

  create(): void {
    this.hasCharacterSheet = this.textures.exists("estate-character-walk");
    this.ensureFallbackTextures();
    if (this.hasCharacterSheet) {
      for (let row = 0; row < 4; row += 1) {
        const key = `estate-character-walk-${row}`;
        if (!this.anims.exists(key)) {
          this.anims.create({
            key,
            frames: this.anims.generateFrameNumbers("estate-character-walk", { start: row * 5, end: row * 5 + 4 }),
            frameRate: 7,
            repeat: -1,
          });
        }
      }
    }
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
    this.cameras.main.setZoom(1);
    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keys = this.input.keyboard?.addKeys("W,A,S,D,E,SPACE") as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer, objects: Phaser.GameObjects.GameObject[]) => {
      if (objects.length > 0) return;
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.targetPoint = this.findWalkableNear(world.x, world.y);
    });
    this.overlayLayer = this.add.container(0, 0);
    this.rebuildWorld();
  }

  update(_time: number, delta: number): void {
    this.advanceFarmClock(delta);
    this.movePlayer(delta / 1000);
    this.animateNpcs();
    this.refreshNearestTarget();
    this.refreshTimeOverlay();
    this.refreshGestureBanner(delta);
    if (this.keys?.E && Phaser.Input.Keyboard.JustDown(this.keys.E) && this.nearestTarget) this.callbacks.inspect(this.nearestTarget);
    if (this.keys?.SPACE && Phaser.Input.Keyboard.JustDown(this.keys.SPACE) && this.nearestTarget) this.callbacks.inspect(this.nearestTarget);
  }

  private rebuildWorld(): void {
    if (this.player) this.playerStart.set(this.player.x, this.player.y);
    this.worldLayer?.destroy(true);
    this.farmLayer?.destroy(true);
    this.peopleLayer?.destroy(true);
    this.interactionMarker?.destroy(true);
    this.overlayLayer?.removeAll(true);
    this.farmOverlay = undefined;
    this.interactionMarker = undefined;
    this.gestureBanner = undefined;
    this.gestureTimer = 0;
    this.npcActors = [];
    this.buildingLabels.clear();
    this.lastNearbyTargetId = undefined;
    this.callbacks.nearby(undefined);
    this.blockedRects = [];
    this.worldLayer = this.add.container(0, 0);
    this.farmLayer = this.add.container(0, 0);
    this.peopleLayer = this.add.container(0, 0);
    this.worldLayer.setDepth(0);
    this.farmLayer.setDepth(1);
    this.peopleLayer.setDepth(3);
    this.overlayLayer?.setDepth(4);
    if (this.mode.insideTargetId) this.drawInterior(this.mode.insideTargetId);
    else {
      this.drawTerrain();
      this.drawBuildings();
      this.drawExteriorDecorations();
    }
    this.drawFarmVisuals();
    this.createNpcs();
    this.createPlayer();
    this.createInteractionMarker();
    this.refreshTimeOverlay();
  }

  private ensureFallbackTextures(): void {
    this.createChibiTexture("player-avatar", 0xe8b85c, 0x5f4540);
    for (const [role, color] of Object.entries(roleColors)) this.createChibiTexture(`npc-${role}`, color, 0x3c3530);
  }

  private createChibiTexture(key: string, cloth: number, hair: number): void {
    if (this.textures.exists(key)) return;
    const graphics = this.make.graphics({ x: 0, y: 0 });
    graphics.fillStyle(0x000000, 0.18);
    graphics.fillEllipse(24, 43, 28, 9);
    graphics.fillStyle(cloth, 1);
    graphics.fillRoundedRect(13, 22, 22, 20, 5);
    graphics.fillStyle(0xe3bd91, 1);
    graphics.fillCircle(24, 16, 12);
    graphics.fillStyle(hair, 1);
    graphics.fillEllipse(24, 10, 23, 12);
    graphics.fillStyle(0x2d2522, 1);
    graphics.fillCircle(20, 16, 1.5);
    graphics.fillCircle(28, 16, 1.5);
    graphics.fillStyle(0x5c4635, 1);
    graphics.fillRect(15, 37, 6, 8);
    graphics.fillRect(27, 37, 6, 8);
    graphics.generateTexture(key, 48, 50);
    graphics.destroy();
  }

  private drawTerrain(): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x5f8f62, 1);
    graphics.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    graphics.fillStyle(0xc0a06c, 1);
    graphics.fillRect(610, 0, 60, MAP_HEIGHT);
    graphics.fillRect(180, 350, 1150, 52);
    graphics.fillRect(760, 170, 52, 420);
    graphics.fillRect(1260, 346, 52, 540);
    graphics.fillRect(1160, 836, 720, 52);
    graphics.fillRect(1575, 660, 52, 300);
    this.worldLayer?.add(graphics);
    const backdrop = this.add.image(0, 0, "estate-background").setOrigin(0).setAlpha(0.09);
    backdrop.setDisplaySize(1280, 1280);
    this.worldLayer?.add(backdrop);
  }

  private drawBuildings(): void {
    for (const target of estateTargets) {
      const layout = buildingLayouts[target.id];
      const level = target.projectId ? this.snapshot.buildings[target.projectId] : 1;
      const alpha = target.projectId && level <= 0 && target.projectId !== "spirit_field" ? 0.68 : 1;
      const blocked = buildingCollisionPadding[target.id];
      if (blocked) this.blockedRects.push(new Phaser.Geom.Rectangle(blocked.x - blocked.width / 2, blocked.y - blocked.height / 2, blocked.width, blocked.height));
      const shadow = this.add.ellipse(layout.x, layout.y + layout.height * 0.32, layout.width * 0.92, 22, 0x000000, 0.2);
      shadow.setDepth(layout.y - 1);
      this.worldLayer?.add(shadow);
      const building = this.add.image(layout.x, layout.y, this.buildingTextureFor(target.id)).setOrigin(0.5);
      building.setDisplaySize(layout.width * 1.03, layout.height * 1.08);
      building.setDepth(layout.y);
      building.setAlpha(alpha);
      this.worldLayer?.add(building);
      this.decorateBuilding(target.id, layout, level);

      if (target.id === "farmland") this.drawFieldRows(layout);
      if (target.id === "training") this.drawTrainingProps(layout);
      if (target.id === "spirit") this.drawSpiritProps(layout);

      const label = this.add.text(layout.x, layout.y + layout.height / 2 + 10, `${target.label}${target.projectId ? ` Lv.${level}` : ""}`, {
        color: "#f8f1d0",
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        stroke: "#203126",
        strokeThickness: 4,
      }).setOrigin(0.5, 0);
      label.setVisible(false);
      this.buildingLabels.set(target.id, label);
      this.worldLayer?.add(label);

      const entrance = buildingEntrances[target.id] ?? { x: layout.x, y: layout.y + layout.height * 0.18 };
      const zone = this.add.zone(entrance.x, entrance.y, Math.max(56, layout.width * 0.28), Math.max(38, layout.height * 0.22)).setInteractive({ useHandCursor: true });
      zone.setData("target", target);
      zone.on("pointerdown", () => this.callbacks.inspect(target));
      this.worldLayer?.add(zone);
    }
  }

  private drawExteriorDecorations(): void {
    const placements = [
      { key: "estate-tree-1", x: 105, y: 146, scale: 1.18 },
      { key: "estate-tree-3", x: 1780, y: 156, scale: 1.3 },
      { key: "estate-tree-0", x: 1890, y: 470, scale: 1.22 },
      { key: "estate-tree-2", x: 255, y: 920, scale: 1.28 },
      { key: "estate-bush-4", x: 1140, y: 560, scale: 1.0 },
      { key: "estate-bush-6", x: 1188, y: 610, scale: 0.92 },
      { key: "estate-bush-2", x: 1688, y: 598, scale: 1.1 },
      { key: "estate-bush-0", x: 168, y: 520, scale: 0.9 },
      { key: "estate-rock-1", x: 430, y: 184, scale: 0.95 },
      { key: "estate-rock-4", x: 1694, y: 1004, scale: 1.1 },
      { key: "estate-rock-2", x: 1040, y: 858, scale: 0.9 },
      { key: "estate-prop-0", x: 364, y: 640, scale: 1.0 },
      { key: "estate-prop-2", x: 840, y: 402, scale: 0.96 },
      { key: "estate-prop-4", x: 1164, y: 336, scale: 0.95 },
      { key: "estate-prop-5", x: 1408, y: 748, scale: 1.0 },
      { key: "estate-prop-6", x: 1500, y: 472, scale: 1.02 },
      { key: "estate-prop-8", x: 1026, y: 538, scale: 0.94 },
      { key: "estate-prop-10", x: 1758, y: 838, scale: 0.88 },
    ];
    for (const item of placements) {
      const image = this.add.image(item.x, item.y, item.key).setOrigin(0.5, 1);
      image.setScale(item.scale);
      image.setDepth(item.y);
      this.worldLayer?.add(image);
    }
  }

  private buildingTextureFor(targetId: string): string {
    return {
      hall: "estate-house-hall",
      housing: "estate-house-housing",
      academy: "estate-house-academy",
      training: "estate-house-training",
      clinic: "estate-house-clinic",
      caravan: "estate-house-caravan",
      spirit: "estate-house-spirit",
    }[targetId] ?? "estate-house-hall";
  }

  private decorateBuilding(targetId: string, layout: { x: number; y: number; width: number; height: number }, level: number): void {
    const addProp = (key: string, x: number, y: number, scale = 1) => {
      const prop = this.add.image(x, y, key).setOrigin(0.5, 1);
      prop.setScale(scale);
      prop.setDepth(y + 0.5);
      this.worldLayer?.add(prop);
    };
    switch (targetId) {
      case "hall":
        addProp("estate-prop-2", layout.x - 78, layout.y + 52, 0.84);
        addProp("estate-prop-1", layout.x + 82, layout.y + 58, 0.88);
        break;
      case "housing":
        addProp("estate-prop-11", layout.x - 74, layout.y + 50, 0.82);
        addProp("estate-prop-10", layout.x + 76, layout.y + 54, 0.72);
        break;
      case "academy":
        addProp("estate-prop-9", layout.x, layout.y - 26, 0.88);
        break;
      case "training":
        addProp("estate-prop-5", layout.x - 84, layout.y + 48, 0.74);
        addProp("estate-prop-7", layout.x + 78, layout.y + 46, 0.76);
        break;
      case "clinic":
        addProp("estate-prop-10", layout.x - 78, layout.y + 50, 0.8);
        addProp("estate-prop-11", layout.x + 72, layout.y + 52, 0.76);
        break;
      case "caravan":
        addProp("estate-prop-2", layout.x - 56, layout.y + 48, 0.78);
        addProp("estate-prop-7", layout.x + 62, layout.y + 48, 0.76);
        break;
      case "spirit":
        addProp("estate-prop-6", layout.x - 62, layout.y + 48, 0.78);
        addProp("estate-prop-4", layout.x + 64, layout.y + 50, 0.78);
        break;
      default:
        void level;
    }
  }

  private drawInterior(targetId: string): void {
    const target = estateTargets.find(item => item.id === targetId);
    const palette = interiorPalettes[targetId] ?? interiorPalettes.hall;
    const room = new Phaser.Geom.Rectangle(170, 86, 940, 620);
    const graphics = this.add.graphics();
    graphics.fillStyle(0x17231d, 1);
    graphics.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    graphics.fillStyle(palette.wall, 1);
    graphics.fillRoundedRect(room.x - 26, room.y - 26, room.width + 52, room.height + 52, 16);
    graphics.fillStyle(palette.floor, 1);
    graphics.fillRoundedRect(room.x, room.y, room.width, room.height, 10);
    graphics.lineStyle(3, palette.trim, 0.45);
    for (let x = room.x + 54; x < room.right; x += 72) graphics.lineBetween(x, room.y + 18, x, room.bottom - 18);
    for (let y = room.y + 54; y < room.bottom; y += 72) graphics.lineBetween(room.x + 18, y, room.right - 18, y);
    graphics.lineStyle(8, palette.trim, 0.9);
    graphics.strokeRoundedRect(room.x, room.y, room.width, room.height, 10);
    graphics.fillStyle(0x231a15, 0.7);
    graphics.fillRoundedRect(575, 665, 130, 42, 6);
    graphics.fillStyle(palette.trim, 1);
    graphics.fillRoundedRect(596, 667, 88, 24, 5);

    this.blockedRects.push(
      new Phaser.Geom.Rectangle(0, 0, MAP_WIDTH, room.y - PLAYER_RADIUS),
      new Phaser.Geom.Rectangle(0, room.bottom, MAP_WIDTH, MAP_HEIGHT - room.bottom),
      new Phaser.Geom.Rectangle(0, 0, room.x - PLAYER_RADIUS, MAP_HEIGHT),
      new Phaser.Geom.Rectangle(room.right + PLAYER_RADIUS, 0, MAP_WIDTH - room.right, MAP_HEIGHT),
      new Phaser.Geom.Rectangle(250, 150, 220, 86),
      new Phaser.Geom.Rectangle(810, 150, 190, 82),
      new Phaser.Geom.Rectangle(500, 310, 280, 108),
    );

    this.paintInteriorProps(graphics, targetId, room, palette);
    this.worldLayer?.add(graphics);

    const title = this.add.text(640, 118, target?.label ?? "Nội thất", {
      color: "#fff4c7",
      fontFamily: "Segoe UI, sans-serif",
      fontSize: "18px",
      fontStyle: "bold",
      stroke: "#1f1712",
      strokeThickness: 5,
    }).setOrigin(0.5);
    this.overlayLayer?.add(title);

    const exitTarget: EstateTarget = { id: "exit_estate", label: "Ra sân", detail: "Trở lại sân chính của Phạm gia.", kind: "ground" };
    const exitZone = this.add.zone(640, 662, 140, 70).setInteractive({ useHandCursor: true });
    exitZone.on("pointerdown", () => this.callbacks.inspect(exitTarget));
    this.overlayLayer?.add(exitZone);
  }

  private paintInteriorProps(graphics: Phaser.GameObjects.Graphics, targetId: string, room: Phaser.Geom.Rectangle, palette: { trim: number; accent: number }): void {
    const drawShelf = (x: number, y: number, color = palette.trim) => {
      graphics.fillStyle(0x2d221b, 0.55);
      graphics.fillRoundedRect(x + 8, y + 10, 122, 40, 6);
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(x, y, 122, 40, 6);
      graphics.fillStyle(0x2e241f, 0.48);
      graphics.fillRect(x + 14, y + 9, 94, 5);
      graphics.fillRect(x + 14, y + 23, 94, 5);
    };
    const drawTable = (x: number, y: number, width = 168, height = 58) => {
      graphics.fillStyle(0x2c2018, 0.32);
      graphics.fillEllipse(x + width / 2, y + height + 8, width, 24);
      graphics.fillStyle(palette.trim, 1);
      graphics.fillRoundedRect(x, y, width, height, 8);
      graphics.lineStyle(3, 0x3c2b20, 0.35);
      graphics.strokeRoundedRect(x, y, width, height, 8);
    };

    drawShelf(room.x + 78, room.y + 64);
    drawShelf(room.right - 205, room.y + 64);
    drawTable(room.centerX - 140, room.centerY - 24, 280, 70);

    switch (targetId) {
      case "hall":
        graphics.fillStyle(0x3c251d, 1);
        graphics.fillRoundedRect(room.centerX - 42, room.y + 92, 84, 70, 8);
        graphics.fillStyle(palette.accent, 1);
        graphics.fillRect(room.centerX - 25, room.y + 102, 50, 38);
        graphics.fillStyle(0xf3ce77, 1);
        graphics.fillCircle(room.centerX - 96, room.y + 170, 13);
        graphics.fillCircle(room.centerX + 96, room.y + 170, 13);
        break;
      case "academy":
        for (let index = 0; index < 4; index += 1) drawTable(room.x + 300 + (index % 2) * 200, room.y + 210 + Math.floor(index / 2) * 105, 130, 42);
        graphics.fillStyle(0xefe1a2, 1);
        graphics.fillRoundedRect(room.centerX - 90, room.y + 94, 180, 42, 5);
        break;
      case "training":
        graphics.lineStyle(6, palette.accent, 1);
        graphics.strokeEllipse(room.centerX, room.centerY + 28, 270, 160);
        for (let index = 0; index < 5; index += 1) {
          const x = room.x + 270 + index * 90;
          graphics.lineStyle(5, 0x4b2d22, 1);
          graphics.lineBetween(x, room.y + 154, x, room.y + 244);
          graphics.lineBetween(x - 18, room.y + 190, x + 18, room.y + 190);
        }
        break;
      case "clinic":
        for (let index = 0; index < 3; index += 1) {
          graphics.fillStyle(0xdde7cb, 1);
          graphics.fillRoundedRect(room.x + 250 + index * 150, room.y + 206, 108, 46, 8);
          graphics.fillStyle(palette.accent, 1);
          graphics.fillRect(room.x + 295 + index * 150, room.y + 222, 18, 4);
          graphics.fillRect(room.x + 302 + index * 150, room.y + 215, 4, 18);
        }
        break;
      case "caravan":
        for (let index = 0; index < 6; index += 1) {
          graphics.fillStyle(index % 2 ? 0x9d7248 : 0xba8857, 1);
          graphics.fillRoundedRect(room.x + 250 + (index % 3) * 150, room.y + 186 + Math.floor(index / 3) * 92, 92, 54, 5);
        }
        break;
      case "spirit":
        graphics.fillStyle(0x9df5e4, 0.45);
        graphics.fillCircle(room.centerX, room.centerY + 8, 88);
        graphics.lineStyle(4, 0xb9f4e5, 0.8);
        graphics.strokeCircle(room.centerX, room.centerY + 8, 112);
        for (let index = 0; index < 8; index += 1) {
          const angle = (index / 8) * Math.PI * 2;
          graphics.fillStyle(0xaef4e2, 0.9);
          graphics.fillTriangle(room.centerX + Math.cos(angle) * 145, room.centerY + Math.sin(angle) * 96 - 12, room.centerX + Math.cos(angle) * 145 - 9, room.centerY + Math.sin(angle) * 96 + 10, room.centerX + Math.cos(angle) * 145 + 9, room.centerY + Math.sin(angle) * 96 + 10);
        }
        break;
      case "farmland":
        for (let index = 0; index < 5; index += 1) {
          graphics.fillStyle(index % 2 ? 0x6f873f : 0x8aaa4d, 1);
          graphics.fillRoundedRect(room.x + 245 + index * 88, room.y + 190, 54, 240, 7);
        }
        break;
      default:
        graphics.fillStyle(0x8fbf73, 1);
        graphics.fillRoundedRect(room.x + 280, room.y + 210, 110, 54, 8);
        graphics.fillRoundedRect(room.right - 390, room.y + 210, 110, 54, 8);
        break;
    }
  }

  private paintBuilding(graphics: Phaser.GameObjects.Graphics, targetId: string, width: number, height: number, alpha: number, level: number): void {
    const halfW = width / 2;
    const halfH = height / 2;
    const wallTop = -halfH * 0.16;
    const wallHeight = height * 0.56;
    const roofTop = -halfH * 0.62;
    const roofBase = -halfH * 0.06;
    const roofLeft = -halfW * 0.52;
    const roofRight = halfW * 0.52;
    const dark = 0x1d2525;
    const light = 0xffffff;

    graphics.fillStyle(0x000000, 0.2);
    graphics.fillEllipse(0, halfH * 0.35, width * 0.86, 24);

    switch (targetId) {
      case "hall":
        graphics.fillStyle(0x8d684b, alpha);
        graphics.fillRoundedRect(-halfW * 0.36, wallTop, halfW * 0.72, wallHeight, 10);
        graphics.fillStyle(0x996d48, alpha);
        graphics.fillRoundedRect(-halfW * 0.54, wallTop + 14, halfW * 0.18, wallHeight * 0.86, 8);
        graphics.fillRoundedRect(halfW * 0.36, wallTop + 14, halfW * 0.18, wallHeight * 0.86, 8);
        graphics.fillStyle(0x5a3d34, alpha);
        graphics.fillTriangle(roofLeft, roofBase, 0, roofTop, roofRight, roofBase);
        graphics.fillStyle(0x6d4a3d, alpha);
        graphics.fillTriangle(-halfW * 0.5, roofBase + 10, 0, roofTop - 8, halfW * 0.5, roofBase + 10);
        graphics.fillStyle(0x3a2520, alpha);
        graphics.fillRoundedRect(-15, wallTop + wallHeight - 36, 30, 40, 4);
        graphics.fillStyle(0xe7cf94, alpha);
        graphics.fillRect(-2, wallTop + wallHeight - 24, 4, 16);
        graphics.fillStyle(0xd7be82, alpha * 0.55);
        graphics.fillRect(-halfW * 0.48, wallTop + 28, 12, 12);
        graphics.fillRect(halfW * 0.36, wallTop + 28, 12, 12);
        graphics.fillRect(-halfW * 0.48, wallTop + 56, 12, 12);
        graphics.fillRect(halfW * 0.36, wallTop + 56, 12, 12);
        graphics.fillStyle(0xc15d43, alpha);
        graphics.fillRect(-halfW * 0.1, roofTop + 10, 10, 18);
        graphics.fillRect(halfW * 0.06, roofTop + 8, 8, 20);
        graphics.fillStyle(0xf0c766, alpha * 0.8);
        graphics.fillCircle(-halfW * 0.32, roofTop + 24, 7);
        graphics.fillCircle(halfW * 0.32, roofTop + 24, 7);
        break;
      case "housing":
        graphics.fillStyle(0x8b6b55, alpha);
        graphics.fillRoundedRect(-halfW * 0.34, wallTop + 8, halfW * 0.68, wallHeight, 10);
        graphics.fillStyle(0x735847, alpha);
        graphics.fillTriangle(roofLeft, roofBase, 0, roofTop, roofRight, roofBase);
        graphics.fillStyle(0x4e332e, alpha);
        graphics.fillRoundedRect(-13, wallTop + wallHeight - 34, 26, 40, 4);
        graphics.fillStyle(0xdcc28a, alpha);
        graphics.fillRect(-3, wallTop + wallHeight - 23, 6, 16);
        graphics.fillStyle(0xe8d9a7, alpha * 0.55);
        graphics.fillRect(-halfW * 0.19, wallTop + 28, 14, 14);
        graphics.fillRect(halfW * 0.07, wallTop + 28, 14, 14);
        graphics.fillRect(-halfW * 0.19, wallTop + 58, 14, 14);
        graphics.fillRect(halfW * 0.07, wallTop + 58, 14, 14);
        graphics.fillStyle(0xb06f4f, alpha);
        graphics.fillRect(halfW * 0.18, roofTop + 8, 10, 22);
        break;
      case "academy":
        graphics.fillStyle(0x7b7fae, alpha);
        graphics.fillRoundedRect(-halfW * 0.4, wallTop + 4, halfW * 0.8, wallHeight, 8);
        graphics.fillStyle(0x665c8b, alpha);
        graphics.fillTriangle(roofLeft, roofBase + 2, 0, roofTop, roofRight, roofBase + 2);
        graphics.fillStyle(0x4a3858, alpha);
        graphics.fillRoundedRect(-12, wallTop + wallHeight - 31, 24, 38, 4);
        graphics.fillStyle(0xd8cc9a, alpha);
        graphics.fillRect(-2, wallTop + wallHeight - 21, 4, 14);
        graphics.fillStyle(0xe9e7c4, alpha * 0.65);
        graphics.fillRect(-halfW * 0.28, wallTop + 28, 16, 16);
        graphics.fillRect(halfW * 0.1, wallTop + 28, 16, 16);
        graphics.fillRect(-halfW * 0.28, wallTop + 60, 16, 16);
        graphics.fillRect(halfW * 0.1, wallTop + 60, 16, 16);
        graphics.fillStyle(0xf2e4ae, alpha * 0.4);
        graphics.fillRect(-halfW * 0.52, roofBase - 2, 10, 18);
        graphics.fillRect(halfW * 0.42, roofBase - 2, 10, 18);
        break;
      case "training":
        graphics.fillStyle(0x9a6048, alpha);
        graphics.fillRoundedRect(-halfW * 0.32, wallTop + 20, halfW * 0.64, wallHeight * 0.78, 8);
        graphics.fillStyle(0x6b4637, alpha);
        graphics.fillTriangle(roofLeft, roofBase + 6, 0, roofTop - 4, roofRight, roofBase + 6);
        graphics.lineStyle(4, 0x5a3325, alpha);
        graphics.lineBetween(-halfW * 0.34, wallTop + 18, -halfW * 0.48, roofBase + 2);
        graphics.lineBetween(halfW * 0.34, wallTop + 18, halfW * 0.48, roofBase + 2);
        graphics.lineStyle(2, 0x4d2e22, alpha);
        for (const x of [-halfW * 0.18, halfW * 0.18]) {
          graphics.lineBetween(x, wallTop + 12, x, wallTop + wallHeight * 0.7);
        }
        graphics.fillStyle(0xe3c789, alpha * 0.7);
        graphics.fillRect(-12, wallTop + wallHeight * 0.1, 24, 12);
        graphics.fillStyle(0x4a2d20, alpha);
        graphics.fillRect(-5, wallTop + wallHeight - 30, 10, 22);
        graphics.fillStyle(0x735143, alpha);
        graphics.fillTriangle(-halfW * 0.42, wallTop + wallHeight - 8, -halfW * 0.58, wallTop + wallHeight - 28, -halfW * 0.3, wallTop + wallHeight - 28);
        graphics.fillTriangle(halfW * 0.42, wallTop + wallHeight - 8, halfW * 0.58, wallTop + wallHeight - 28, halfW * 0.3, wallTop + wallHeight - 28);
        break;
      case "clinic":
        graphics.fillStyle(0x86b9a3, alpha);
        graphics.fillRoundedRect(-halfW * 0.32, wallTop + 10, halfW * 0.64, wallHeight, 10);
        graphics.fillStyle(0x6fa492, alpha);
        graphics.fillTriangle(roofLeft, roofBase + 6, 0, roofTop, roofRight, roofBase + 6);
        graphics.fillStyle(0xf2f5e8, alpha);
        graphics.fillRect(-8, wallTop + wallHeight - 32, 16, 26);
        graphics.fillStyle(0x4a2e25, alpha);
        graphics.fillRect(-2, wallTop + wallHeight - 23, 4, 16);
        graphics.fillStyle(0xdfeadf, alpha * 0.55);
        graphics.fillRect(-halfW * 0.18, wallTop + 30, 16, 12);
        graphics.fillRect(halfW * 0.02, wallTop + 30, 16, 12);
        graphics.fillStyle(0xe86c61, alpha);
        graphics.fillRect(-5, wallTop + 36, 10, 2);
        graphics.fillRect(-1, wallTop + 32, 2, 10);
        graphics.fillStyle(0x789f73, alpha * 0.65);
        graphics.fillRect(-halfW * 0.44, wallTop + wallHeight - 18, 10, 10);
        graphics.fillRect(halfW * 0.3, wallTop + wallHeight - 18, 10, 10);
        break;
      case "caravan":
        graphics.fillStyle(0x8b6247, alpha);
        graphics.fillRoundedRect(-halfW * 0.32, wallTop + 14, halfW * 0.64, wallHeight * 0.92, 8);
        graphics.fillStyle(0xb97e53, alpha);
        graphics.fillTriangle(roofLeft, roofBase + 4, 0, roofTop - 2, roofRight, roofBase + 4);
        graphics.fillStyle(0x6e4734, alpha);
        graphics.fillRect(-halfW * 0.48, wallTop + 30, halfW * 0.16, wallHeight * 0.44);
        graphics.fillStyle(0xf1d39a, alpha * 0.6);
        graphics.fillRect(-halfW * 0.18, wallTop + 30, 16, 16);
        graphics.fillRect(halfW * 0.04, wallTop + 30, 16, 16);
        graphics.fillStyle(0x3a261f, alpha);
        graphics.fillRoundedRect(-10, wallTop + wallHeight - 30, 20, 24, 4);
        graphics.fillStyle(0xd9b47b, alpha);
        graphics.fillRect(-2, wallTop + wallHeight - 20, 4, 12);
        graphics.fillStyle(0x4a3326, alpha);
        graphics.fillEllipse(halfW * 0.34, wallTop + wallHeight - 8, 24, 24);
        graphics.fillEllipse(-halfW * 0.34, wallTop + wallHeight - 8, 24, 24);
        graphics.lineStyle(2, 0x2d221d, alpha);
        graphics.lineBetween(-halfW * 0.34, wallTop + wallHeight - 8, -halfW * 0.28, wallTop + wallHeight - 8);
        graphics.lineBetween(halfW * 0.34, wallTop + wallHeight - 8, halfW * 0.28, wallTop + wallHeight - 8);
        break;
      case "spirit":
        graphics.fillStyle(0x5da99f, alpha);
        graphics.fillRoundedRect(-halfW * 0.3, wallTop + 12, halfW * 0.6, wallHeight, 10);
        graphics.fillStyle(0x3d6f68, alpha);
        graphics.fillTriangle(roofLeft, roofBase + 6, 0, roofTop, roofRight, roofBase + 6);
        graphics.fillStyle(0xeafbf4, alpha);
        graphics.fillRect(-9, wallTop + wallHeight - 31, 18, 22);
        graphics.fillStyle(0x3f6a61, alpha);
        graphics.fillRect(-2, wallTop + wallHeight - 23, 4, 14);
        graphics.fillStyle(0xaef4e2, alpha * 0.7);
        graphics.fillRect(-halfW * 0.18, wallTop + 30, 14, 14);
        graphics.fillRect(halfW * 0.04, wallTop + 30, 14, 14);
        graphics.fillStyle(0x9df5e4, alpha * 0.6);
        graphics.fillCircle(0, roofTop + 22, 12);
        graphics.fillCircle(-halfW * 0.36, roofBase - 2, 7);
        graphics.fillCircle(halfW * 0.36, roofBase - 2, 7);
        break;
      case "farmland":
      default:
        graphics.fillStyle(0x7b9d4b, alpha);
        graphics.fillRoundedRect(-halfW * 0.4, wallTop + 14, halfW * 0.8, wallHeight, 8);
        graphics.fillStyle(0x5f7d33, alpha);
        for (let index = 0; index < 4; index += 1) {
          graphics.fillRoundedRect(-halfW * 0.28 + index * 26, wallTop + 30, 18, wallHeight - 32, 5);
        }
        graphics.fillStyle(0x8f6f45, alpha);
        graphics.fillRect(-halfW * 0.18, wallTop + wallHeight * 0.28, halfW * 0.36, 8);
        graphics.fillRect(-5, wallTop + wallHeight * 0.28 - 10, 10, 26);
        graphics.fillStyle(0x6c4a34, alpha);
        graphics.fillTriangle(roofLeft, roofBase + 6, 0, roofTop + 8, roofRight, roofBase + 6);
        break;
    }

    if (targetId !== "farmland") {
      graphics.lineStyle(4, dark, alpha * 0.5);
      graphics.strokeRoundedRect(-halfW * 0.36, wallTop, halfW * 0.72, wallHeight, 10);
      graphics.lineStyle(2, light, alpha * 0.1);
      graphics.strokeTriangle(roofLeft, roofBase, 0, roofTop, roofRight, roofBase);
    }
  }

  private drawFieldRows(layout: { x: number; y: number; width: number; height: number }): void {
    const graphics = this.add.graphics();
    for (let index = 0; index < 5; index += 1) {
      graphics.fillStyle(index % 2 ? 0x6f873f : 0x8aaa4d, 1);
      graphics.fillRoundedRect(layout.x - 100 + index * 40, layout.y - 48, 28, 96, 4);
    }
    this.worldLayer?.add(graphics);
  }

  private drawTrainingProps(layout: { x: number; y: number }): void {
    const graphics = this.add.graphics();
    graphics.lineStyle(4, 0x5f3728, 1);
    for (let index = 0; index < 4; index += 1) {
      const x = layout.x - 66 + index * 44;
      graphics.lineBetween(x, layout.y - 44, x, layout.y + 38);
      graphics.lineBetween(x - 13, layout.y - 18, x + 13, layout.y - 18);
    }
    this.worldLayer?.add(graphics);
  }

  private drawSpiritProps(layout: { x: number; y: number }): void {
    const graphics = this.add.graphics();
    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2;
      const x = layout.x + Math.cos(angle) * 54;
      const y = layout.y + Math.sin(angle) * 34;
      graphics.fillStyle(0x9df5e4, 0.85);
      graphics.fillTriangle(x, y - 13, x - 8, y + 9, x + 8, y + 9);
    }
    this.worldLayer?.add(graphics);
  }

  private createFarmPlots(): Array<{ id: string; row: number; col: number; x: number; y: number; phase: EstateFarmPhase; watered: boolean; crop?: EstateCropType; growth: number; ready: boolean; harvests: number }> {
    const plots: Array<{ id: string; row: number; col: number; x: number; y: number; phase: EstateFarmPhase; watered: boolean; crop?: EstateCropType; growth: number; ready: boolean; harvests: number }> = [];
    const startX = 214;
    const startY = FARM_PATCH_TOP;
    for (let row = 0; row < FARM_PLOT_ROWS; row += 1) {
      for (let col = 0; col < FARM_PLOT_COLUMNS; col += 1) {
        plots.push({
          id: `plot-${row}-${col}`,
          row,
          col,
          x: startX + col * (FARM_PLOT_SIZE + FARM_PLOT_GAP),
          y: startY + row * (FARM_PLOT_SIZE + FARM_PLOT_GAP),
          phase: "bare",
          watered: false,
          growth: 0,
          ready: false,
          harvests: 0,
        });
      }
    }
    return plots;
  }

  private drawFarmVisuals(): void {
    this.farmLayer?.destroy(true);
    this.farmLayer = this.add.container(0, 0);
    this.farmLayer.setDepth(1);
    this.farmPlotZones = [];
    if (this.mode.insideTargetId !== "farmland") {
      const exterior = this.add.graphics();
      exterior.fillStyle(0x315c35, 0.18);
      exterior.fillEllipse(980, 650, 260, 120);
      exterior.fillStyle(0x75944a, 0.9);
      exterior.fillRoundedRect(895, 600, 170, 42, 10);
      exterior.fillStyle(0x547842, 1);
      exterior.fillTriangle(928, 600, 980, 540, 1038, 600);
      exterior.fillTriangle(1002, 600, 1060, 544, 1116, 600);
      exterior.fillStyle(0x9bc67b, 0.7);
      exterior.fillCircle(1165, 620, 34);
      exterior.fillCircle(1118, 654, 28);
      this.farmLayer?.add(exterior);
      return;
    }

    const graphics = this.add.graphics();
    const room = new Phaser.Geom.Rectangle(112, 128, 1052, 588);
    graphics.fillStyle(0x1f3728, 1);
    graphics.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    graphics.fillStyle(0x2d4b2e, 1);
    graphics.fillRoundedRect(room.x - 28, room.y - 28, room.width + 56, room.height + 56, 18);
    graphics.fillStyle(0x58763a, 1);
    graphics.fillRoundedRect(room.x, room.y, room.width, room.height, 12);
    graphics.fillStyle(0x8aa85b, 0.18);
    graphics.fillEllipse(room.centerX - 150, room.centerY - 10, 520, 260);
    graphics.fillStyle(0x6c8a49, 0.72);
    graphics.fillRoundedRect(room.x + 28, room.bottom - 116, room.width - 56, 92, 10);
    graphics.fillStyle(0x4c352a, 1);
    graphics.fillRoundedRect(room.right - 160, room.y + 46, 120, 112, 10);
    graphics.fillStyle(0x9c7a4a, 1);
    graphics.fillRect(room.right - 116, room.y + 68, 32, 62);
    graphics.fillStyle(0xd8c789, 0.85);
    graphics.fillRect(room.right - 120, room.y + 54, 40, 12);
    graphics.fillStyle(0x2d241c, 0.8);
    graphics.fillRect(room.x + 52, room.bottom - 82, 210, 18);
    graphics.fillStyle(0x7b5a38, 1);
    graphics.fillRoundedRect(room.x + 42, room.bottom - 92, 230, 34, 10);
    graphics.fillStyle(0x54773a, 1);
    graphics.fillCircle(room.x + 82, room.y + 82, 28);
    graphics.fillCircle(room.x + 136, room.y + 68, 22);
    graphics.fillCircle(room.x + 188, room.y + 88, 26);
    graphics.fillCircle(room.x + 240, room.y + 72, 24);
    graphics.fillStyle(0x7a8c58, 0.85);
    graphics.fillCircle(room.right - 88, room.bottom - 120, 34);
    graphics.fillCircle(room.right - 126, room.bottom - 106, 20);
    graphics.lineStyle(3, 0x31472d, 0.5);
    graphics.strokeRoundedRect(room.x, room.y, room.width, room.height, 12);
    this.farmLayer?.add(graphics);

    for (const plot of this.farmPlots) {
      const patch = this.add.graphics();
      const baseColor = plot.phase === "ready" ? 0x9f6b3a : plot.phase === "growing" ? 0x7f5b34 : plot.phase === "tilled" ? 0x5f472f : 0x7f5a31;
      const outline = plot.watered ? 0x78c0ff : 0x342515;
      patch.fillStyle(baseColor, 1);
      patch.fillRoundedRect(plot.x, plot.y, FARM_PLOT_SIZE, FARM_PLOT_SIZE, 8);
      patch.lineStyle(2, outline, plot.watered ? 0.9 : 0.45);
      patch.strokeRoundedRect(plot.x, plot.y, FARM_PLOT_SIZE, FARM_PLOT_SIZE, 8);
      if (plot.crop) {
        const sproutAlpha = Phaser.Math.Clamp(plot.growth / 100, 0.25, 1);
        patch.fillStyle(plot.ready ? 0xf3e28b : 0x9dd56f, sproutAlpha);
        patch.fillEllipse(plot.x + 34, plot.y + 34, 24, 12 + plot.growth * 0.12);
        if (plot.phase !== "bare") {
          patch.lineStyle(3, plot.ready ? 0xf0e298 : 0x7cb45f, sproutAlpha);
          patch.lineBetween(plot.x + 18, plot.y + 46, plot.x + 50, plot.y + 20);
          patch.lineBetween(plot.x + 34, plot.y + 50, plot.x + 34, plot.y + 14);
        }
      }
      if (plot.watered) {
        patch.fillStyle(0x6fc5ff, 0.22);
        patch.fillRoundedRect(plot.x + 5, plot.y + 5, FARM_PLOT_SIZE - 10, FARM_PLOT_SIZE - 10, 6);
      }
      this.farmLayer?.add(patch);
      const zone = this.add.zone(plot.x + FARM_PLOT_SIZE / 2, plot.y + FARM_PLOT_SIZE / 2, FARM_PLOT_SIZE, FARM_PLOT_SIZE).setInteractive({ useHandCursor: true });
      zone.on("pointerdown", () => this.callbacks.inspect(this.createPlotTarget(plot)));
      this.farmLayer?.add(zone);
      this.farmPlotZones.push(zone);
    }

    const sign = this.add.text(room.right - 150, room.bottom - 26, "Vườn Phạm gia", {
      color: "#f7eac3",
      fontFamily: "Segoe UI, sans-serif",
      fontSize: "14px",
      fontStyle: "bold",
      stroke: "#243320",
      strokeThickness: 4,
    }).setOrigin(0, 0.5);
    this.farmLayer?.add(sign);
  }

  private refreshFarmVisuals(): void {
    if (!this.farmLayer) return;
    if (this.mode.insideTargetId === "farmland") this.drawFarmVisuals();
  }

  private advanceFarmClock(delta: number): void {
    this.farmTimeAccumulator += delta;
    while (this.farmTimeAccumulator >= 900) {
      this.farmTimeAccumulator -= 900;
      this.farmTime.minute += 10;
      if (this.farmTime.minute >= 60) {
        this.farmTime.minute -= 60;
        this.farmTime.hour += 1;
      }
      if (this.farmTime.hour >= 24) {
        this.farmTime.hour = 0;
        this.farmTime.day += 1;
        this.resolveFarmDay();
      }
    }
  }

  private resolveFarmDay(): void {
    for (const plot of this.farmPlots) {
      const wasWatered = plot.watered;
      plot.watered = false;
      if (plot.crop && plot.phase === "growing") {
        plot.growth = Math.min(100, plot.growth + 16 + (wasWatered ? 4 : 0));
        if (plot.growth >= 100) {
          plot.growth = 100;
          plot.phase = "ready";
          plot.ready = true;
        }
      }
    }
    if (Math.random() < 0.18) this.farmTime.weather = this.farmTime.weather === "sunny" ? "rain" : "sunny";
    this.refreshFarmVisuals();
  }

  private createPlotTarget(plot: { id: string; row: number; col: number; phase: EstateFarmPhase; watered: boolean; crop?: EstateCropType; growth: number; ready: boolean; harvests: number }): EstateTarget {
    const detail = plot.crop
      ? plot.ready
        ? `${plot.growth}% · đã chín, có thể hái`
        : `${plot.growth}% · ${plot.watered ? "đã tưới" : "khô đất"}`
      : plot.phase === "tilled"
        ? `${plot.watered ? "đã tưới" : "đất cuốc sẵn"} · chờ gieo`
        : "đất trống · có thể cuốc";
    return {
      id: plot.id,
      label: `Ô ruộng ${plot.row + 1}-${plot.col + 1}`,
      detail,
      kind: "plot",
      plot: { ...plot },
    };
  }

  private farmPlotById(plotId: string): { id: string; row: number; col: number; phase: EstateFarmPhase; watered: boolean; crop?: EstateCropType; growth: number; ready: boolean; harvests: number } | undefined {
    return this.farmPlots.find(plot => plot.id === plotId);
  }

  performFarmAction(plotId: string, action: EstateLocalAction): void {
    const plot = this.farmPlotById(plotId);
    if (!plot) return;
    if (action === "till_plot" && plot.phase === "bare") {
      plot.phase = "tilled";
      plot.watered = false;
      plot.growth = 0;
      plot.ready = false;
    }
    if (action === "water_plot" && plot.phase !== "bare") plot.watered = true;
    if (action === "plant_crop" && plot.phase !== "bare" && !plot.crop) {
      plot.crop = "turnip";
      plot.phase = "growing";
      plot.growth = 12;
      plot.ready = false;
      plot.watered = true;
    }
    if (action === "harvest_crop" && plot.ready) {
      plot.crop = undefined;
      plot.phase = "tilled";
      plot.watered = false;
      plot.growth = 0;
      plot.ready = false;
      plot.harvests += 1;
      this.farmTime.weather = "sunny";
    }
    if (action === "clear_plot" && plot.phase !== "bare") {
      plot.crop = undefined;
      plot.phase = "bare";
      plot.watered = false;
      plot.growth = 0;
      plot.ready = false;
    }
    this.refreshFarmVisuals();
  }

  getPlotTarget(plotId: string): EstateTarget | undefined {
    const plot = this.farmPlotById(plotId);
    return plot ? this.createPlotTarget(plot) : undefined;
  }

  playGesture(gesture: EstateGesture): void {
    if (!this.player) return;
    if (!this.gestureBanner) {
      this.gestureBanner = this.add.text(0, 0, "", {
        color: "#fff7d6",
        backgroundColor: "rgba(8, 18, 15, 0.84)",
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        padding: { x: 8, y: 4 },
      }).setOrigin(0.5);
      this.overlayLayer?.add(this.gestureBanner);
    }
    const label = gestureLabels[gesture];
    this.gestureBanner.setText(`${label.label} · ${label.detail}`);
    this.gestureBanner.setVisible(true);
    this.gestureTimer = 1500;
    this.refreshGestureBanner(0);
  }

  private refreshTimeOverlay(): void {
    if (!this.farmOverlay) {
      this.farmOverlay = this.add.graphics();
      this.overlayLayer?.add(this.farmOverlay);
    }
    this.farmOverlay.clear();
    const brightness = this.farmBrightness();
    const alpha = Phaser.Math.Clamp((1 - brightness) * 0.62, 0, 0.58);
    if (alpha <= 0.01) return;
    this.farmOverlay.fillStyle(0x102034, alpha);
    this.farmOverlay.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  }

  private refreshGestureBanner(delta: number): void {
    if (!this.gestureBanner || this.gestureTimer <= 0) return;
    this.gestureTimer = Math.max(0, this.gestureTimer - delta);
    if (this.player) {
      this.gestureBanner.setPosition(this.player.x, this.player.y - 72);
    }
    this.gestureBanner.setAlpha(Phaser.Math.Clamp(this.gestureTimer / 350, 0.1, 1));
    this.gestureBanner.setVisible(this.gestureTimer > 0);
    if (this.gestureTimer <= 0) this.gestureBanner.setVisible(false);
  }

  private farmBrightness(): number {
    const hour = this.farmTime.hour + this.farmTime.minute / 60;
    if (hour < 5) return 0.14;
    if (hour < 7) return 0.25 + (hour - 5) * 0.35;
    if (hour < 17) return 1;
    if (hour < 19) return 1 - (hour - 17) * 0.28;
    if (hour < 21) return 0.42 - (hour - 19) * 0.12;
    return 0.18;
  }

  private seasonForMonth(month: number): EstateSeason {
    const index = ((month - 1) % 4 + 4) % 4;
    return ["spring", "summer", "autumn", "winter"][index] as EstateSeason;
  }

  private createNpcs(): void {
    const insideTarget = this.mode.insideTargetId;
    const homes = insideTarget ? [
      new Phaser.Math.Vector2(390, 560), new Phaser.Math.Vector2(510, 250), new Phaser.Math.Vector2(720, 260),
      new Phaser.Math.Vector2(865, 545), new Phaser.Math.Vector2(430, 410), new Phaser.Math.Vector2(850, 400),
    ] : [
      new Phaser.Math.Vector2(410, 260), new Phaser.Math.Vector2(475, 245), new Phaser.Math.Vector2(520, 285),
      new Phaser.Math.Vector2(600, 360), new Phaser.Math.Vector2(700, 360), new Phaser.Math.Vector2(475, 340),
    ];
    this.snapshot.residents.filter(resident => resident.id !== this.mode.controlledResident?.id).forEach((resident, index) => {
      const target = insideTarget ? this.targetForInteriorResident(resident, index, insideTarget) : this.targetForResident(resident, index);
      const directionRow = index % 4;
      const texture = this.hasCharacterSheet ? "estate-character-idle" : (resident.cultivator ? "npc-cultivator" : `npc-${resident.occupation ?? "default"}`);
      const node = this.add.container(homes[index % homes.length].x + (index % 3) * 9, homes[index % homes.length].y + Math.floor(index / 3) * 6);
      const shadow = this.add.ellipse(0, 18, 24, 9, 0x000000, 0.24);
      const sprite = this.add.sprite(0, 0, texture).setScale(resident.unhealthy ? 1.08 : 1.16);
      if (this.hasCharacterSheet) sprite.setFrame(directionRow * 5);
      const name = this.add.text(0, 31, resident.name.split(" ").slice(-1)[0] ?? resident.name, {
        color: "#fff5cf",
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "10px",
        stroke: "#17231b",
        strokeThickness: 3,
      }).setOrigin(0.5, 0);
      const badge = this.add.text(16, -22, workIcons[resident.cultivator ? "cultivator" : resident.occupation ?? "default"], {
        color: "#13231c",
        backgroundColor: "#fff0ad",
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "10px",
        fontStyle: "bold",
        padding: { x: 4, y: 2 },
      }).setOrigin(0.5);
      badge.setVisible(false);
      name.setVisible(false);
      node.add([shadow, sprite, badge, name]);
      node.setSize(38, 46);
      node.setInteractive({ useHandCursor: true });
      const inspectTarget: EstateTarget = {
        id: resident.id,
        label: resident.name,
        detail: `${resident.cultivator ? "Tu sĩ" : resident.occupation ?? "Tộc nhân"} · đang ${target.label.toLowerCase()}`,
        kind: "npc",
      };
      node.on("pointerdown", () => this.callbacks.inspect(inspectTarget));
      this.peopleLayer?.add(node);
      this.npcActors.push({ node, sprite, badge, name, target: inspectTarget, directionRow, home: homes[index % homes.length], work: target.position, phase: index / Math.max(1, this.snapshot.residents.length), speed: 0.025 + (index % 4) * 0.004 });
    });
  }

  private targetForInteriorResident(resident: PlayableResident, index: number, targetId: string): { label: string; position: Phaser.Math.Vector2 } {
    const slots: Record<string, Array<{ label: string; x: number; y: number }>> = {
      hall: [
        { label: "chờ nghị sự trong tộc đường", x: 520, y: 380 },
        { label: "ghi sổ gia tộc", x: 760, y: 380 },
        { label: "thắp hương tổ tiên", x: 640, y: 235 },
      ],
      academy: [
        { label: "nghe giảng ở học viện", x: 520, y: 330 },
        { label: "chép sách", x: 720, y: 330 },
        { label: "ôn bài cuối lớp", x: 640, y: 470 },
      ],
      training: [
        { label: "luyện thân trong võ trường", x: 510, y: 390 },
        { label: "đối luyện", x: 735, y: 388 },
        { label: "canh mộc nhân", x: 650, y: 245 },
      ],
      clinic: [
        { label: "sắc thuốc trong dược phòng", x: 520, y: 360 },
        { label: "chẩn mạch", x: 710, y: 345 },
        { label: "nghỉ dưỡng", x: 820, y: 270 },
      ],
      caravan: [
        { label: "kiểm hàng trong kho thương đội", x: 500, y: 330 },
        { label: "ghi sổ mối hàng", x: 710, y: 350 },
        { label: "đóng kiện", x: 820, y: 455 },
      ],
      spirit: [
        { label: "vận khí trong linh thất", x: 640, y: 360 },
        { label: "canh trận nhãn", x: 500, y: 430 },
        { label: "gom linh tức", x: 780, y: 430 },
      ],
      farmland: [
        { label: "chuẩn bị nông cụ", x: 510, y: 420 },
        { label: "chọn giống", x: 705, y: 410 },
        { label: "phơi lúa", x: 840, y: 505 },
      ],
      housing: [
        { label: "nghỉ trong gia thất", x: 520, y: 365 },
        { label: "chăm việc nhà", x: 730, y: 375 },
        { label: "trông hậu bối", x: 620, y: 500 },
      ],
    };
    const roomSlots = slots[targetId] ?? slots.hall;
    const slot = roomSlots[index % roomSlots.length];
    if (targetId === "clinic" && resident.unhealthy) return { label: "nghỉ dưỡng trong dược phòng", position: new Phaser.Math.Vector2(820, 270) };
    if (targetId === "spirit" && resident.cultivator) return { label: "vận khí trong linh thất", position: new Phaser.Math.Vector2(640, 360) };
    return { label: slot.label, position: new Phaser.Math.Vector2(slot.x + (index % 2) * 18, slot.y + Math.floor(index / 3) * 12) };
  }

  private targetForResident(resident: PlayableResident, index: number): { label: string; position: Phaser.Math.Vector2 } {
    if (resident.unhealthy) return { label: "nghỉ dưỡng ở dược phòng", position: new Phaser.Math.Vector2(buildingEntrances.clinic?.x ?? 580, (buildingEntrances.clinic?.y ?? 532) + 14) };
    if (resident.cultivator) return { label: "vận khí ở linh điền", position: new Phaser.Math.Vector2(buildingEntrances.spirit?.x ?? 1050, (buildingEntrances.spirit?.y ?? 600) + 8) };
    if (resident.occupation === "farmer") return { label: "canh tác ngoài ruộng", position: new Phaser.Math.Vector2(235 + (index % 5) * 45, 420 + (index % 3) * 35) };
    if (resident.occupation === "trader") return { label: "chuyển hàng ở cổng", position: new Phaser.Math.Vector2(buildingEntrances.caravan?.x ?? 1010, (buildingEntrances.caravan?.y ?? 330) + 12) };
    if (resident.occupation === "teacher" || resident.occupation === "scholar") return { label: "giảng học ở học viện", position: new Phaser.Math.Vector2(buildingEntrances.academy?.x ?? 790, (buildingEntrances.academy?.y ?? 269) + 10) };
    if (resident.occupation === "trainer" || resident.martial) return { label: "luyện võ ở võ trường", position: new Phaser.Math.Vector2(buildingEntrances.training?.x ?? 845, (buildingEntrances.training?.y ?? 490) + 12) };
    if (resident.occupation === "physician") return { label: "chẩn trị ở dược phòng", position: new Phaser.Math.Vector2(buildingEntrances.clinic?.x ?? 580, (buildingEntrances.clinic?.y ?? 532) + 10) };
    if (resident.occupation === "artisan") return { label: "sửa sang công trình", position: new Phaser.Math.Vector2(buildingEntrances.hall?.x ?? 640, (buildingEntrances.hall?.y ?? 354) + 18) };
    return { label: "đi việc trong sân", position: new Phaser.Math.Vector2(620 + (index % 5) * 20, 375 + (index % 3) * 20) };
  }

  private createPlayer(): void {
    if (this.player) this.player.destroy(true);
    this.player = this.add.container(this.playerStart.x, this.playerStart.y);
    const controlled = this.mode.controlledResident;
    const texture = this.hasCharacterSheet ? "estate-character-idle" : (controlled ? controlled.cultivator ? "npc-cultivator" : `npc-${controlled.occupation ?? "default"}` : "player-avatar");
    const sprite = this.add.sprite(0, 0, texture).setScale(controlled?.unhealthy ? 1.2 : 1.28);
    if (this.hasCharacterSheet) sprite.setFrame(this.playerDirectionRow * 5);
    this.playerSprite = sprite;
    const shadow = this.add.ellipse(0, 18, 26, 10, 0x000000, 0.24);
    this.player.add([shadow, sprite]);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
  }

  private canStandAt(x: number, y: number): boolean {
    if (x < PLAYER_RADIUS || x > MAP_WIDTH - PLAYER_RADIUS || y < PLAYER_RADIUS || y > MAP_HEIGHT - PLAYER_RADIUS) return false;
    return !this.blockedRects.some(rect => Phaser.Geom.Rectangle.Contains(rect, x, y));
  }

  private findWalkableNear(x: number, y: number): Phaser.Math.Vector2 | undefined {
    const clampedX = Phaser.Math.Clamp(x, PLAYER_RADIUS, MAP_WIDTH - PLAYER_RADIUS);
    const clampedY = Phaser.Math.Clamp(y, PLAYER_RADIUS, MAP_HEIGHT - PLAYER_RADIUS);
    if (this.canStandAt(clampedX, clampedY)) return new Phaser.Math.Vector2(clampedX, clampedY);
    for (let radius = 28; radius <= 160; radius += 22) {
      for (let step = 0; step < 16; step += 1) {
        const angle = (step / 16) * Math.PI * 2;
        const candidateX = clampedX + Math.cos(angle) * radius;
        const candidateY = clampedY + Math.sin(angle) * radius;
        if (this.canStandAt(candidateX, candidateY)) return new Phaser.Math.Vector2(candidateX, candidateY);
      }
    }
    return undefined;
  }

  private movePlayerBy(dx: number, dy: number): void {
    if (!this.player) return;
    const nextX = this.player.x + dx;
    if (this.canStandAt(nextX, this.player.y)) this.player.x = nextX;
    const nextY = this.player.y + dy;
    if (this.canStandAt(this.player.x, nextY)) this.player.y = nextY;
  }

  private movePlayer(seconds: number): void {
    if (!this.player) return;
    const speed = 185;
    let dx = 0;
    let dy = 0;
    if (this.cursors?.left.isDown || this.keys?.A.isDown) dx -= 1;
    if (this.cursors?.right.isDown || this.keys?.D.isDown) dx += 1;
    if (this.cursors?.up.isDown || this.keys?.W.isDown) dy -= 1;
    if (this.cursors?.down.isDown || this.keys?.S.isDown) dy += 1;
    if (dx || dy) {
      this.targetPoint = undefined;
      const length = Math.hypot(dx, dy) || 1;
      this.movePlayerBy((dx / length) * speed * seconds, (dy / length) * speed * seconds);
    } else if (this.targetPoint) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.targetPoint.x, this.targetPoint.y);
      if (distance < 5) this.targetPoint = undefined;
      else {
        const beforeX = this.player.x;
        const beforeY = this.player.y;
        this.movePlayerBy(((this.targetPoint.x - this.player.x) / distance) * speed * seconds, ((this.targetPoint.y - this.player.y) / distance) * speed * seconds);
        if (Math.abs(this.player.x - beforeX) + Math.abs(this.player.y - beforeY) < 0.5) this.targetPoint = undefined;
      }
    }
    this.player.x = Phaser.Math.Clamp(this.player.x, PLAYER_RADIUS, MAP_WIDTH - PLAYER_RADIUS);
    this.player.y = Phaser.Math.Clamp(this.player.y, PLAYER_RADIUS, MAP_HEIGHT - PLAYER_RADIUS);
    const walking = Boolean(dx || dy || this.targetPoint);
    this.player.scaleY = 1 + Math.sin(this.time.now * 0.018) * (walking ? 0.035 : 0.01);
    this.player.rotation = walking ? Math.sin(this.time.now * 0.014) * 0.035 : 0;
    if (this.hasCharacterSheet) {
      if (walking) {
        if (Math.abs(dy) > Math.abs(dx)) this.playerDirectionRow = dy > 0 ? 3 : 2;
        else this.playerDirectionRow = 1;
        this.playerSprite?.setTexture("estate-character-walk");
        this.playerSprite?.play(`estate-character-walk-${this.playerDirectionRow}`, true);
      }
      else {
        this.playerSprite?.stop();
        this.playerSprite?.setTexture("estate-character-idle");
        this.playerSprite?.setFrame(this.playerDirectionRow * 5);
      }
    }
    if (dx < 0 || (this.targetPoint && this.targetPoint.x < this.player.x - 4)) this.playerSprite?.setFlipX(true);
    if (dx > 0 || (this.targetPoint && this.targetPoint.x > this.player.x + 4)) this.playerSprite?.setFlipX(false);
  }

  private animateNpcs(): void {
    const now = this.time.now / 1000;
    for (const actor of this.npcActors) {
      const t = (now * actor.speed + actor.phase) % 1;
      const going = t < 0.5;
      const progress = going ? Phaser.Math.SmoothStep(t / 0.5, 0, 1) : Phaser.Math.SmoothStep((1 - t) / 0.5, 0, 1);
      actor.node.x = Phaser.Math.Linear(actor.home.x, actor.work.x, progress);
      actor.node.y = Phaser.Math.Linear(actor.home.y, actor.work.y, progress) + Math.sin(now * 5 + actor.phase * 10) * 2;
      actor.sprite.setFlipX(actor.work.x < actor.home.x);
      if (this.hasCharacterSheet) {
        if (progress > 0.06 && progress < 0.94) {
          actor.sprite.setTexture("estate-character-walk");
          actor.sprite.play(`estate-character-walk-${actor.directionRow}`, true);
        }
        else {
          actor.sprite.stop();
          actor.sprite.setTexture("estate-character-idle");
          actor.sprite.setFrame(actor.directionRow * 5);
        }
      }
      actor.badge.setVisible(progress > 0.82);
      actor.node.setDepth(actor.node.y);
    }
    if (this.player) this.player.setDepth(this.player.y + 8);
  }

  private refreshNearestTarget(): void {
    if (!this.player) return;
    let nearest: EstateTarget | undefined;
    let markerPosition: Phaser.Math.Vector2 | undefined;
    let nearestDistance = 90;
    if (this.mode.insideTargetId) {
      const exitDistance = Phaser.Math.Distance.Between(this.player.x, this.player.y, 640, 662);
      if (exitDistance < nearestDistance) {
        nearest = { id: "exit_estate", label: "Ra sân", detail: "Trở lại sân chính của Phạm gia.", kind: "ground" };
        markerPosition = new Phaser.Math.Vector2(640, 646);
        nearestDistance = exitDistance;
      }
      if (this.mode.insideTargetId === "farmland") {
        for (const plot of this.farmPlots) {
          const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, plot.x + FARM_PLOT_SIZE / 2, plot.y + FARM_PLOT_SIZE / 2);
          if (distance < nearestDistance && distance < 74) {
            nearest = this.createPlotTarget(plot);
            markerPosition = new Phaser.Math.Vector2(plot.x + FARM_PLOT_SIZE / 2, plot.y - 10);
            nearestDistance = distance;
          }
        }
      }
    } else {
      for (const target of estateTargets) {
        const entrance = buildingEntrances[target.id] ?? buildingLayouts[target.id];
        const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, entrance.x, entrance.y);
        if (distance < nearestDistance) {
          nearest = target;
          markerPosition = new Phaser.Math.Vector2(entrance.x, entrance.y - 10);
          nearestDistance = distance;
        }
      }
    }
    for (const actor of this.npcActors) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, actor.node.x, actor.node.y);
      if (distance < nearestDistance && distance < 58) {
        nearest = actor.target;
        markerPosition = new Phaser.Math.Vector2(actor.node.x, actor.node.y - 38);
        nearestDistance = distance;
      }
    }
    this.nearestTarget = nearest;
    const visibleTargetId = this.mode.selectedTargetId ?? nearest?.id;
    for (const [targetId, label] of this.buildingLabels) label.setVisible(targetId === visibleTargetId);
    for (const actor of this.npcActors) actor.name.setVisible(actor.target.id === visibleTargetId);
    if (nearest?.id !== this.lastNearbyTargetId) {
      this.lastNearbyTargetId = nearest?.id;
      this.callbacks.nearby(nearest);
    }
    if (this.interactionMarker) {
      this.interactionMarker.setVisible(Boolean(nearest && markerPosition));
      if (markerPosition) {
        this.interactionMarker.setPosition(markerPosition.x, markerPosition.y + Math.sin(this.time.now * 0.006) * 3);
        this.interactionMarker.setDepth(markerPosition.y + 1000);
      }
    }
  }

  private createInteractionMarker(): void {
    const graphics = this.add.graphics();
    graphics.lineStyle(3, 0xffe59a, 1);
    graphics.strokeEllipse(0, 0, 44, 18);
    graphics.fillStyle(0xffe59a, 0.18);
    graphics.fillEllipse(0, 0, 42, 16);
    const key = this.add.text(0, -24, "E", {
      color: "#21170a",
      backgroundColor: "#ffd36d",
      fontFamily: "Segoe UI, sans-serif",
      fontSize: "12px",
      fontStyle: "bold",
      padding: { x: 7, y: 4 },
    }).setOrigin(0.5);
    this.interactionMarker = this.add.container(0, 0, [graphics, key]).setVisible(false);
  }
}

function PhaserEstateCanvas({ snapshot, mode, paused, onInspect, onNearby, onSceneReady }: { snapshot: EstateGameSnapshot; mode: EstateSceneMode; paused: boolean; onInspect: (target: EstateTarget) => void; onNearby: (target: EstateTarget | undefined) => void; onSceneReady: (api: EstateSceneApi | undefined) => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | undefined>(undefined);
  const sceneRef = useRef<EstateGameScene | undefined>(undefined);
  const inspectRef = useRef(onInspect);
  const nearbyRef = useRef(onNearby);
  const sceneReadyRef = useRef(onSceneReady);
  inspectRef.current = onInspect;
  nearbyRef.current = onNearby;
  sceneReadyRef.current = onSceneReady;

  useEffect(() => {
    if (!hostRef.current || gameRef.current) return;
    const scene = new EstateGameScene(snapshot, mode, {
      inspect: target => inspectRef.current(target),
      nearby: target => nearbyRef.current(target),
    });
    sceneRef.current = scene;
    sceneReadyRef.current({
      performFarmAction: (plotId, action) => sceneRef.current?.performFarmAction(plotId, action),
      getPlotTarget: plotId => sceneRef.current?.getPlotTarget(plotId),
      playGesture: gesture => sceneRef.current?.playGesture(gesture),
    });
    gameRef.current = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      backgroundColor: "#365f43",
      width: 960,
      height: 560,
      pixelArt: true,
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene,
    });
    return () => {
      sceneReadyRef.current(undefined);
      gameRef.current?.destroy(true);
      gameRef.current = undefined;
      sceneRef.current = undefined;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.updateSnapshot(snapshot, mode);
  }, [snapshot, mode]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene?.scene) return;
    if (paused) scene.scene.pause();
    else scene.scene.resume();
  }, [paused]);

  return <div className="playable-estate-canvas" ref={hostRef} aria-label="Playable estate game canvas" />;
}

function actionsForTarget(target: EstateTarget | undefined, controlledResident: PlayableResident | undefined, insideTargetId?: string): Array<{ label: string; detail: string; command?: GameCommand; localAction?: EstateLocalAction }> {
  if (!target) return [];
  if (target.id === "exit_estate") return [{ label: "Ra sân", detail: "Quay lại sân chính", localAction: "exit_building" }];
  if (target.kind === "plot" && target.plot) {
    const plot = target.plot;
    if (plot.ready) return [
      { label: "Thu hoạch", detail: "Gom nông sản chín từ ô ruộng này", localAction: "harvest_crop" },
      { label: "Dọn ô ruộng", detail: "Dọn đất để trồng vụ mới", localAction: "clear_plot" },
    ];
    if (plot.crop) return [
      { label: plot.watered ? "Đất đã ẩm" : "Tưới nước", detail: plot.watered ? "Ô này đã có nước" : "Giữ cây lớn đều hơn", localAction: "water_plot" },
      { label: "Dọn ô ruộng", detail: "Bỏ cây để chuẩn bị lại", localAction: "clear_plot" },
    ];
    if (plot.phase === "tilled") return [
      { label: "Gieo hạt", detail: "Trồng củ cải mùa xuân", localAction: "plant_crop" },
      { label: plot.watered ? "Đất đã ẩm" : "Tưới nước", detail: plot.watered ? "Đợi sáng hôm sau" : "Giữ đất dễ mọc hơn", localAction: "water_plot" },
    ];
    return [
      { label: "Cuốc đất", detail: "Biến ô trống thành đất canh tác", localAction: "till_plot" },
      { label: "Dọn ruộng", detail: "Dọn sạch ô đất này", localAction: "clear_plot" },
    ];
  }
  if (target.kind === "npc") {
    if (controlledResident?.id === target.id) return [{ label: "Thoát nhập thân", detail: "Quay về avatar người chơi", localAction: "release_resident" }];
    return [{ label: "Nhập thân", detail: "Điều khiển tộc nhân này trong sân", localAction: "possess_resident" }];
  }
  const enterAction = insideTargetId === target.id
    ? { label: "Ra sân", detail: "Rời khỏi nội thất công trình", localAction: "exit_building" as EstateLocalAction }
    : { label: `Vào ${target.label}`, detail: "Chuyển sang nội thất công trình", localAction: "enter_building" as EstateLocalAction };
  if (target.id === "hall") return [enterAction, ...([
    ["Sinh tồn", "Ưu tiên kho lương và an toàn", { type: "SET_FAMILY_STRATEGY", strategy: "survival" }],
    ["Thương nghiệp", "Đẩy tiền và thương lộ", { type: "SET_FAMILY_STRATEGY", strategy: "prosperity" }],
    ["Giáo dục", "Nuôi học viện và hậu bối", { type: "SET_FAMILY_STRATEGY", strategy: "education" }],
    ["Võ bị", "Tăng luyện võ và phòng thủ", { type: "SET_FAMILY_STRATEGY", strategy: "martial" }],
  ] as Array<[string, string, GameCommand]>).map(([label, detail, command]) => ({ label, detail, command }))];
  if (target.projectId === "spirit_field") return [enterAction, { label: "Mở rộng linh điền", detail: "Gửi command xây Linh điền thật", command: { type: "BUILD_SPIRIT_FIELD" } }];
  if (target.projectId) return [enterAction, { label: `Nâng ${projectNames[target.projectId]}`, detail: "Gửi command xây công trình thật", command: { type: "BUILD_FAMILY_PROJECT", projectId: target.projectId } }];
  return [];
}

export default function PlayableEstateScreen() {
  const { state, run, status, events } = useGameSession();
  const { locale } = useLocale();
  const [selected, setSelected] = useState<EstateTarget | undefined>();
  const [nearbyTarget, setNearbyTarget] = useState<EstateTarget | undefined>();
  const [paused, setPaused] = useState(false);
  const [fullscreen, setFullscreen] = useState(() => typeof document !== "undefined" && Boolean(document.fullscreenElement));
  const [insideTargetId, setInsideTargetId] = useState<string | undefined>();
  const [controlledResidentId, setControlledResidentId] = useState<CharacterId | undefined>();
  const [selectedTool, setSelectedTool] = useState<EstateTool>("hand");
  const [selectedGesture, setSelectedGesture] = useState<EstateGesture>("wave");
  const [rosterOpen, setRosterOpen] = useState(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const sceneApiRef = useRef<EstateSceneApi | undefined>(undefined);
  const latestEventType = events.at(-1)?.type;
  const snapshot = useMemo(() => state ? buildSnapshot(state, latestEventType) : undefined, [state, latestEventType]);
  const controlledResident = snapshot?.residents.find(person => person.id === controlledResidentId);
  const sceneMode = useMemo(() => ({ insideTargetId, controlledResident, selectedTool, selectedTargetId: selected?.id }), [insideTargetId, controlledResident, selected?.id, selectedTool]);
  const busy = status === "running" || status === "cancelling";
  const insideTarget = insideTargetId ? estateTargets.find(target => target.id === insideTargetId) : undefined;
  const contextTarget = selected ?? insideTarget;
  const targetActions = actionsForTarget(contextTarget, controlledResident, insideTargetId);
  const runLocalAction = useCallback((action: EstateLocalAction, target = contextTarget) => {
    if (target?.kind === "plot" && target.plot) {
      sceneApiRef.current?.performFarmAction(target.plot.id, action);
      setSelected(sceneApiRef.current?.getPlotTarget(target.plot.id));
      return;
    }
    if (action === "enter_building" && target?.kind === "building") {
      setInsideTargetId(target.id);
      setSelected(undefined);
    }
    if (action === "exit_building") {
      setInsideTargetId(undefined);
      setSelected(undefined);
    }
    if (action === "possess_resident" && target?.kind === "npc") {
      setControlledResidentId(target.id as CharacterId);
      setSelected(undefined);
    }
    if (action === "release_resident") {
      setControlledResidentId(undefined);
      setSelected(undefined);
    }
  }, [contextTarget]);
  const runGesture = useCallback((gesture: EstateGesture) => {
    setSelectedGesture(gesture);
    sceneApiRef.current?.playGesture(gesture);
    setEmotesOpen(false);
  }, []);
  const executeAction = useCallback((action: { command?: GameCommand; localAction?: EstateLocalAction }, target = contextTarget) => {
    if (!target) return;
    if (action.localAction) runLocalAction(action.localAction, target);
    else if (action.command) void run(action.command);
    if (action.command || target.kind !== "plot") setSelected(undefined);
  }, [contextTarget, run, runLocalAction]);
  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen?.();
  }, []);
  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key === "Escape") {
        if (rosterOpen) {
          event.preventDefault();
          setRosterOpen(false);
          return;
        }
        if (emotesOpen) {
          event.preventDefault();
          setEmotesOpen(false);
          return;
        }
        if (selected) {
          event.preventDefault();
          setSelected(undefined);
          return;
        }
        if (insideTarget) {
          event.preventDefault();
          runLocalAction("exit_building", insideTarget);
        }
        return;
      }
      if (event.key.toLowerCase() === "r" && !event.repeat) {
        event.preventDefault();
        setRosterOpen(current => !current);
        setEmotesOpen(false);
        setSelected(undefined);
        return;
      }
      if (event.key.toLowerCase() === "q" && !event.repeat) {
        event.preventDefault();
        setEmotesOpen(current => !current);
        setRosterOpen(false);
        return;
      }
      const toolKeys: Record<string, EstateTool> = { "1": "hand", "2": "hoe", "3": "water", "4": "seed", "5": "harvest" };
      if (toolKeys[event.key]) {
        event.preventDefault();
        setSelectedTool(toolKeys[event.key]);
        return;
      }
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (!selected) {
        if (nearbyTarget) setSelected(nearbyTarget);
        return;
      }
      const action = targetActions[0];
      if (!action) return;
      executeAction(action);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [emotesOpen, executeAction, insideTarget, nearbyTarget, rosterOpen, runLocalAction, selected, targetActions]);
  if (!state || !snapshot) return null;
  const toolSlots: Array<{ key: EstateTool; label: string; icon: ReactNode }> = [
    { key: "hand", label: "Tay", icon: <Hand /> },
    { key: "hoe", label: "Cuốc", icon: <Pickaxe /> },
    { key: "water", label: "Tưới", icon: <Droplets /> },
    { key: "seed", label: "Hạt", icon: <Sprout /> },
    { key: "harvest", label: "Gặt", icon: <Wheat /> },
  ];
  return <div className="screen playable-estate playable-estate--immersive">
    <section className="playable-estate-stage">
      <div className="playable-estate-frame playable-estate-frame--immersive">
        <PhaserEstateCanvas snapshot={snapshot} mode={sceneMode} paused={paused} onInspect={target => {
          setSelected(target);
          setRosterOpen(false);
          setEmotesOpen(false);
        }} onNearby={setNearbyTarget} onSceneReady={api => { sceneApiRef.current = api; }} />

        <div className="estate-location">
          <strong>{insideTarget ? insideTarget.label : "Sân Phạm gia"}</strong>
          <small>{controlledResident ? controlledResident.name : "Phạm Đức Thành"}</small>
        </div>

        <div className="estate-status" aria-label="Trạng thái gia tộc">
          <div className="estate-status__calendar">
            <CalendarDays />
            <span><small>Ngày {snapshot.day} · Tháng {snapshot.month}</small><b>Năm {snapshot.year}</b></span>
          </div>
          <div className="estate-status__resources">
            <span title="Ngân quỹ"><Coins /><b>{format(snapshot.treasury, 0)}</b></span>
            <span title="Lương thực"><Wheat /><b>{format(snapshot.foodMonths)} tháng</b></span>
            <span title="Nhân khẩu"><UsersRound /><b>{snapshot.population}/{snapshot.capacity}</b></span>
          </div>
          <div className="estate-status__controls">
            <button type="button" className="estate-icon-button" title={paused ? "Tiếp tục" : "Tạm dừng"} aria-label={paused ? "Tiếp tục" : "Tạm dừng"} onClick={() => setPaused(current => !current)}>{paused ? <Play /> : <Pause />}</button>
            <button type="button" className="estate-icon-button" title="Tiến một tháng" aria-label="Tiến một tháng" disabled={busy} onClick={() => void run({ type: "ADVANCE_TIME", months: 1 })}><Sprout /></button>
            <button type="button" className="estate-icon-button" title={fullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"} aria-label={fullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"} onClick={() => void toggleFullscreen()}>{fullscreen ? <Minimize2 /> : <Maximize2 />}</button>
          </div>
        </div>

        {snapshot.eventTitle && <div className="estate-echo"><SparkEvent />{snapshot.eventTitle}</div>}

        {!selected && nearbyTarget && <button type="button" className="estate-nearby-prompt" onClick={() => setSelected(nearbyTarget)}>
          <kbd>E</kbd><span><small>Tương tác</small><strong>{nearbyTarget.label}</strong></span>
        </button>}

        {selected && <section className="estate-context-menu" aria-label={`Hành động với ${selected.label}`}>
          <header>
            <span><small>{selected.kind === "npc" ? "Tộc nhân" : selected.kind === "plot" ? "Canh tác" : "Công trình"}</small><strong>{selected.label}</strong></span>
            <button type="button" aria-label="Đóng lựa chọn" title="Đóng" onClick={() => setSelected(undefined)}><X /></button>
          </header>
          <p>{selected.detail}</p>
          <div className="estate-context-menu__actions">
            {targetActions.map((action, index) => <button key={action.label} type="button" disabled={Boolean(action.command && busy)} onClick={() => executeAction(action, selected)}>
              <i>{actionIconFor(action)}</i>
              <span><b>{action.label}</b><small>{action.detail}</small></span>
              {index === 0 && <kbd>Enter</kbd>}
            </button>)}
          </div>
        </section>}

        <div className="estate-hotbar-wrap">
          <nav className="estate-hotbar" aria-label="Công cụ">
            {toolSlots.map((tool, index) => <button key={tool.key} type="button" className={selectedTool === tool.key ? "is-active" : ""} title={`${tool.label} (${index + 1})`} onClick={() => setSelectedTool(tool.key)}>
              <kbd>{index + 1}</kbd>{tool.icon}<small>{tool.label}</small>
            </button>)}
          </nav>
          <div className="estate-quick-controls">
            <button type="button" className={emotesOpen ? "is-active" : ""} title="Cử chỉ (Q)" onClick={() => { setEmotesOpen(current => !current); setRosterOpen(false); }}><kbd>Q</kbd><Smile /></button>
            <button type="button" className={rosterOpen ? "is-active" : ""} title="Tộc nhân (R)" onClick={() => { setRosterOpen(current => !current); setEmotesOpen(false); setSelected(undefined); }}><kbd>R</kbd><UsersRound /></button>
          </div>
        </div>

        {emotesOpen && <div className="estate-emote-menu" aria-label="Cử chỉ">
          {(Object.entries(gestureLabels) as Array<[EstateGesture, { label: string; detail: string }]>).map(([gesture, item]) =>
            <button key={gesture} type="button" className={selectedGesture === gesture ? "is-active" : ""} onClick={() => runGesture(gesture)}>
              <Sparkles /><span><b>{item.label}</b><small>{item.detail}</small></span>
            </button>)}
        </div>}

        {rosterOpen && <>
          <button type="button" className="estate-roster-scrim" aria-label="Đóng sổ tộc nhân" onClick={() => setRosterOpen(false)} />
          <aside className="estate-roster-drawer" role="dialog" aria-modal="true" aria-label="Sổ tộc nhân">
            <header>
              <span><small>Phạm gia</small><strong>Sổ tộc nhân</strong></span>
              <button type="button" aria-label="Đóng sổ tộc nhân" title="Đóng" onClick={() => setRosterOpen(false)}><X /></button>
            </header>
            <p>Chọn một người để nhập thân và điều khiển trực tiếp.</p>
            <div className="estate-roster-list">
              {snapshot.residents.map(person =>
                <button key={person.id} type="button" className={person.id === controlledResidentId ? "estate-person is-active" : "estate-person"} onClick={() => {
                  setControlledResidentId(controlledResidentId === person.id ? undefined : person.id);
                  setRosterOpen(false);
                  setSelected(undefined);
                }}>
                  <i className={person.cultivator ? "spirit" : person.martial ? "martial" : ""} />
                  <span><b>{person.name}</b><small>{person.cultivator ? "Tu sĩ" : person.occupation ? occupationLabel(locale, person.occupation) : "Tộc nhân"}</small></span>
                  {person.id === controlledResidentId && <em>Đang điều khiển</em>}
                </button>)}
            </div>
            {controlledResident && <button type="button" className="estate-release-control" onClick={() => { runLocalAction("release_resident"); setRosterOpen(false); }}><UserRound /> Trở về avatar người chơi</button>}
          </aside>
        </>}

        {paused && <div className="estate-pause-screen"><Pause /><strong>Tạm dừng</strong><small>Nhấn nút tạm dừng để tiếp tục</small></div>}
      </div>
    </section>
  </div>;
}

function SparkEvent() {
  return <span className="estate-echo__spark" aria-hidden="true" />;
}

function actionIconFor(action: { command?: GameCommand; localAction?: EstateLocalAction }) {
  if (action.localAction === "enter_building") return <DoorOpen />;
  if (action.localAction === "exit_building") return <LogOut />;
  if (action.localAction === "till_plot") return <Pickaxe />;
  if (action.localAction === "water_plot") return <Droplets />;
  if (action.localAction === "plant_crop") return <Sprout />;
  if (action.localAction === "harvest_crop") return <Wheat />;
  if (action.localAction === "clear_plot") return <Hand />;
  if (action.localAction) return <UserRound />;
  return <Hammer />;
}

