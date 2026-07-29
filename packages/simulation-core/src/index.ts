import {
  characterId, familyId, activityId, type CharacterId, type CharacterState, type DomainEvent,
  type GameCommand, type GameState, type CommandResult, type FamilyState, type RandomState,
  type SaveGame, type FamilyStrategy, type GovernanceMode, type FamilyProjectId, type SupportSupplyId, type FamilyExpertiseId, type FamilyResearchId, type FamilyAssetId, type FamilyVocationalId,
  type IntelId, type ImmortalIntelState, type InvestigationApproach, type CultivationDuty, type CultivationRealm, type SpiritualAptitude, type MartialRank, type FamilyAnnualSnapshot,
  type WorldState, type WorldFactionState, type WorldEncounterKind, type WorldPolityState, type PolityEra, type PoliticalStance, type PlayerPerspectiveState, type PersonalActionType, type PersonalEventKind, type ImmortalRitualId,
  type ActivityType, type ActivityInstance, type ActivityInstanceId, type EventChoice, type EffectDefinition, type ResourceId, type OutsiderSpecialty,
  type RunOriginId, type LegacyObjectiveId, type DoctrineId, type CharacterAmbition, type CharacterPersonality,
} from "../../domain-common/src/index.js";

const YEAR_ZERO = 1;
const FAMILY_ID = familyId("pham-family");
const FIRST_NAMES_MALE = ["Đức Thành", "Văn Hưng", "Minh Sơn", "Quang Vũ", "Gia Bảo", "Hạo Nhiên", "Tuấn Kiệt", "Minh An"];
const FIRST_NAMES_FEMALE = ["Thị Lan", "Thị Mai", "Ngọc Hà", "Thanh Vân", "Bích Ngọc", "Thu Nguyệt", "Tú Anh", "Minh Châu"];
const OUTSIDER_FAMILY_NAMES = ["Lưu", "Trần", "Ngô", "Đỗ", "Vũ", "Lê", "Tạ", "Hồ"];
const FAMILY_MARTIAL_ART_ID = "pham-basic-fist";
const FOOD_BASE_PRICE = 3;
const FOOD_MARKET_PRICE = 3.6;
const MAX_FAMILY_EXPERTISE_LEVEL = 20;
const MAX_FAMILY_RESEARCH_LEVEL = 5; 
const MAX_ANNUAL_SNAPSHOTS = 1_000;
const IMMORTAL_RUMOR_COOLDOWN_MONTHS = 18;
const IMMORTAL_RITUAL_COOLDOWN_MONTHS = 3;
const SPIRIT_FIELD_BASE_COST = 500;
const MARTIAL_RETAINER_CONTRACTS: Partial<Record<MartialRank, { signingCost: number; monthlyWage: number }>> = {
  body_tempering: { signingCost: 120, monthlyWage: 8 },
  bone_strengthening: { signingCost: 400, monthlyWage: 20 },
  strongman: { signingCost: 1_200, monthlyWage: 50 },
  hero: { signingCost: 3_500, monthlyWage: 120 },
  national_champion: { signingCost: 9_000, monthlyWage: 300 },
  grandmaster: { signingCost: 25_000, monthlyWage: 750 },
  great_grandmaster: { signingCost: 70_000, monthlyWage: 1_800 },
  martial_saint: { signingCost: 200_000, monthlyWage: 4_500 },
};
type MartialHeritage = "body" | "technique" | "breakthrough" | "inheritance";
const MARTIAL_HERITAGE: Record<MartialHeritage, { name: string; description: string }> = {
  body: { name: "Luyện thể", description: "bồi bổ căn cơ và rèn sức" },
  technique: { name: "Chiến kỹ", description: "mở rộng võ lý và chiêu thức" },
  breakthrough: { name: "Phá cảnh", description: "lưu lại yếu quyết vượt quan" },
  inheritance: { name: "Truyền thừa", description: "để hậu bối nhập môn nhanh hơn" },
};
const TRAITS: CharacterPersonality[] = ["diligent", "brave", "cautious", "studious", "loyal", "lucky", "honest", "ambitious"];
const PERSONALITIES: CharacterPersonality[] = ["diligent", "brave", "cautious", "studious", "loyal", "lucky", "honest", "ambitious", "greedy", "proud", "compassionate"];
const AMBITIONS: CharacterAmbition[] = ["security", "wealth", "martial_glory", "scholarship", "healing", "wanderlust", "immortality", "family"];
const ORIGIN_NAMES: Record<RunOriginId, string> = {
  balanced: "Căn cơ bình ổn",
  exiled_branch: "Chi tộc lưu vong",
  fallen_martial_hall: "Võ quán suy tàn",
  merchant_debt: "Thương gia mắc nợ",
  healer_lineage: "Y mạch gia truyền",
  frontier_settlers: "Khai hoang biên địa",
};
const OBJECTIVE_NAMES: Record<LegacyObjectiveId, string> = {
  survive_century: "Trăm năm hưng thịnh",
  martial_house: "Võ đạo thế gia",
  merchant_league: "Thương hội bá chủ",
  healer_legacy: "Y đạo cứu thế",
  immortal_foothold: "Tiên môn nhập thế",
};

function hashSeed(seed: string): number {
  let value = 2166136261;
  for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

function spiritualAptitudeFor(seed: string, id: string, lineageBonus = 0): SpiritualAptitude {
  const roll = (hashSeed(`${seed}|spiritual-aptitude|${id}`) >>> 0) / 4294967296;
  const bonus = Math.max(0, Math.min(.02, lineageBonus));
  // A compact Full-Autonomy clan only produces a few dozen candidates in a
  // century.  Keep exceptional roots rare, but make a faint root common
  // enough that an established immortal path is not routinely orphaned by
  // one elder's death.
  return roll < .003 + bonus * .05 ? "high" : roll < .011 + bonus * .2 ? "medium" : roll < .035 + bonus ? "low" : roll < .10 + bonus ? "faint" : "none";
}

export function createRandomState(seed: string): RandomState {
  return { seed, cursor: 0, internalState: [hashSeed(seed) || 1] };
}

function next(state: GameState): number {
  return nextRandom(state.rng);
}
function nextRandom(random: RandomState): number {
  let value = random.internalState[0] ?? 1;
  value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
  random.internalState[0] = value >>> 0;
  random.cursor += 1;
  return (value >>> 0) / 4294967296;
}
function int(state: GameState, min: number, max: number): number { return Math.floor(next(state) * (max - min + 1)) + min; }
function chance(state: GameState, probability: number): boolean { return next(state) < Math.max(0, Math.min(1, probability)); }
function pick<T>(state: GameState, values: readonly T[]): T { return values[int(state, 0, values.length - 1)]!; }
function pickByHash<T>(seed: string, key: string, values: readonly T[]): T {
  return values[hashSeed(`${seed}|${key}`) % values.length]!;
}
function intByHash(seed: string, key: string, min: number, max: number): number {
  return Math.floor((hashSeed(`${seed}|${key}`) >>> 0) / 4294967296 * (max - min + 1)) + min;
}
function immortalRandom(state: GameState): RandomState {
  return state.families[FAMILY_ID].immortalPath.rng ??= createRandomState(`${state.meta.seed}|immortal-path`);
}
function nextImmortal(state: GameState): number { return nextRandom(immortalRandom(state)); }
function chanceImmortal(state: GameState, probability: number): boolean { return nextImmortal(state) < Math.max(0, Math.min(1, probability)); }
function intImmortal(state: GameState, min: number, max: number): number { return Math.floor(nextImmortal(state) * (max - min + 1)) + min; }
function nextWorld(state: GameState): number { return nextRandom(state.world.rng); }
function chanceWorld(state: GameState, probability: number): boolean { return nextWorld(state) < Math.max(0, Math.min(1, probability)); }
function nextPersonal(state: GameState): number { return nextRandom(state.perspective.rng); }
function chancePersonal(state: GameState, probability: number): boolean { return nextPersonal(state) < Math.max(0, Math.min(1, probability)); }

function createWorld(seed: string): WorldState {
  const regions: WorldState["regions"] = [
    { id: "nam-son", name: "Nam Sơn", description: "Huyện sơn cước nơi Phạm gia lập nghiệp.", x: 48, y: 72, danger: 2, prosperity: 3 },
    { id: "thanh-ha", name: "Thanh Hà", description: "Thủy lộ phồn thịnh, thương đội và tiêu cục tụ hội.", x: 24, y: 46, danger: 2, prosperity: 5 },
    { id: "bac-linh", name: "Bắc Lĩnh", description: "Núi cao nhiều khoáng mạch, võ phái tranh chấp liên miên.", x: 52, y: 18, danger: 4, prosperity: 2 },
    { id: "dong-nguyen", name: "Đông Nguyên", description: "Đồng bằng rộng, thế gia lâu đời kiểm soát ruộng đất.", x: 78, y: 48, danger: 2, prosperity: 4 },
    { id: "van-mong", name: "Vân Mộng", description: "Đầm mây biệt lập, thường có truyền thuyết tiên tung.", x: 82, y: 82, danger: 5, prosperity: 1 },
  ];
  const specs: Array<[string, string, WorldFactionState["kind"], string, string, number, number, string[]]> = [
    ["tran-gia", "Trần gia", "martial_clan", "nam-son", "Hộ viện quyền", 1.2, 12, ["trọng tín", "bảo thủ"]],
    ["luu-tieu-cuc", "Lưu thị Tiêu cục", "martial_clan", "thanh-ha", "Đao pháp và bảo tiêu", 2.1, 8, ["thực dụng", "trọng lợi"]],
    ["do-gia", "Đỗ gia", "martial_clan", "thanh-ha", "Thủy chiến", 1.7, 15, ["hiếu khách"]],
    ["vu-mon", "Vũ môn", "martial_clan", "bac-linh", "Ngoại công cương mãnh", 3.4, 18, ["hiếu chiến", "tôn trọng cường giả"]],
    ["ta-gia", "Tạ gia", "martial_clan", "dong-nguyen", "Kiếm thuật thế gia", 2.8, 20, ["kiêu ngạo", "trọng lễ"]],
    ["ho-gia", "Hồ gia", "martial_clan", "dong-nguyen", "Ám khí và thương đạo", 2.3, 25, ["kín đáo", "giỏi giao tế"]],
    ["bach-vien", "Bạch Viên sơn trang", "martial_clan", "bac-linh", "Thân pháp", 4.2, 30, ["trung lập", "ưa tỷ võ"]],
    ["moc-gia", "Mộc gia", "martial_clan", "van-mong", "Dược võ", 2.6, 38, ["ẩn cư", "giỏi y thuật"]],
    ["thanh-van-mon", "Thanh Vân môn", "immortal_clan", "van-mong", "Kiếm tu và linh điền", 12, 92, ["thanh quy nghiêm", "trọng căn cốt"]],
    ["huyen-thuy-cung", "Huyền Thủy cung", "immortal_clan", "thanh-ha", "Thủy pháp và trận đạo", 15, 96, ["cổ xưa", "khó dò"]],
  ];
  const factions = Object.fromEntries(specs.map(([id, name, kind, regionId, specialty, power, secrecy, traits], index) => [id, {
    id, name, kind, regionId, specialty, power: power + (hashSeed(`${seed}|world-power|${id}`) % 20) / 20,
    secrecy, discovered: kind === "martial_clan" && index < 2, relation: 0, traits,
    ...(kind === "martial_clan" && index < 2 ? { discoveredAtMonth: 0 } : {}),
  } satisfies WorldFactionState]));
  const polity: WorldPolityState = { id: "great-liang", name: "Đại Lương", dynasty: "Lương", rulerName: "Lương Minh Đế", capitalRegionId: "dong-nguyen", era: "prosperity", stability: 76, taxRate: .08, commerceModifier: 1.12, martialPolicy: "neutral", immortalPolicy: "watch", atWar: false, lastTransitionMonth: 0 };
  for (const region of regions) region.polityId = polity.id;
  return { regions, polities: { [polity.id]: polity }, factions, encounters: [], rng: createRandomState(`${seed}|world`) };
}

const POLITY_ERA_RULES: Record<PolityEra, Omit<WorldPolityState, "id" | "name" | "dynasty" | "rulerName" | "capitalRegionId" | "era" | "lastTransitionMonth">> = {
  prosperity: { stability: 76, taxRate: .08, commerceModifier: 1.12, martialPolicy: "neutral", immortalPolicy: "watch", atWar: false },
  militarization: { stability: 62, taxRate: .12, commerceModifier: .94, martialPolicy: "encourage", immortalPolicy: "watch", atWar: true },
  corruption: { stability: 48, taxRate: .15, commerceModifier: .92, martialPolicy: "neutral", immortalPolicy: "ignore", atWar: false },
  succession: { stability: 38, taxRate: .10, commerceModifier: .86, martialPolicy: "encourage", immortalPolicy: "watch", atWar: true },
  fragmentation: { stability: 24, taxRate: .06, commerceModifier: .78, martialPolicy: "neutral", immortalPolicy: "ignore", atWar: true },
  restoration: { stability: 58, taxRate: .09, commerceModifier: 1.03, martialPolicy: "restrict", immortalPolicy: "suppress", atWar: false },
};
export const POLITY_ERA_NAMES: Record<PolityEra, string> = { prosperity: "Thịnh trị", militarization: "Võ trị", corruption: "Tham chính", succession: "Tranh ngôi", fragmentation: "Loạn thế", restoration: "Trung hưng" };
export const POLITICAL_STANCE_NAMES: Record<PoliticalStance, string> = { compliant: "Thuận triều", mercantile: "Trọng thương", martial: "Lập võ công", independent: "Tự chủ" };
function homePolity(state: GameState): WorldPolityState {
  const world = state.world; world.polities ??= createWorld(state.meta.seed).polities;
  const region = world.regions.find(item => item.id === "nam-son") ?? world.regions[0]!;
  return world.polities![region.polityId ?? "great-liang"] ?? Object.values(world.polities!)[0]!;
}

function createPerspective(seed: string): PlayerPerspectiveState {
  return { mode: "family", locationId: "nam-son", journal: [], rng: createRandomState(`${seed}|personal`) };
}

export interface GameSetupOptions {
  origin?: RunOriginId;
  objective?: LegacyObjectiveId;
  doctrines?: DoctrineId[];
}

export const RUN_ORIGINS: Record<RunOriginId, { name: string; description: string; objective: LegacyObjectiveId; doctrines: DoctrineId[] }> = {
  balanced: { name: ORIGIN_NAMES.balanced, description: "Khởi đầu tiêu chuẩn, không có nợ lớn hay kẻ thù truyền kiếp.", objective: "survive_century", doctrines: ["survival_first"] },
  exiled_branch: { name: ORIGIN_NAMES.exiled_branch, description: "Bị ép rời quê cũ, có nhiều ảnh hưởng cũ nhưng danh tiếng thấp và áp lực đối địch.", objective: "survive_century", doctrines: ["survival_first", "honor_bound"] },
  fallen_martial_hall: { name: ORIGIN_NAMES.fallen_martial_hall, description: "Từng mở võ quán rồi sa sút; có võ học tốt hơn nhưng rival định kỳ tìm tới thách đấu.", objective: "martial_house", doctrines: ["martial_supremacy", "honor_bound"] },
  merchant_debt: { name: ORIGIN_NAMES.merchant_debt, description: "Có mạng lưới thương nhân và caravan sớm, đổi lại mang món nợ dai dẳng.", objective: "merchant_league", doctrines: ["profit_seeking"] },
  healer_lineage: { name: ORIGIN_NAMES.healer_lineage, description: "Y thuật gia truyền, nhiều thuốc và hồi phục tốt hơn; thường bị kéo vào biến cố dịch bệnh.", objective: "healer_legacy", doctrines: ["merciful_house"] },
  frontier_settlers: { name: ORIGIN_NAMES.frontier_settlers, description: "Đất biên địa rộng, lương ban đầu tốt hơn nhưng danger cao, dễ gặp giang hồ và tiên tích.", objective: "immortal_foothold", doctrines: ["survival_first"] },
};

export const LEGACY_OBJECTIVES: Record<LegacyObjectiveId, { name: string; description: string }> = {
  survive_century: { name: OBJECTIVE_NAMES.survive_century, description: "Sống qua 100 năm, giữ dân số, danh tiếng và kho lương ổn định." },
  martial_house: { name: OBJECTIVE_NAMES.martial_house, description: "Dựng võ đường mạnh, sinh ra cường giả và bảo hộ gia tộc bằng võ uy." },
  merchant_league: { name: OBJECTIVE_NAMES.merchant_league, description: "Tích lũy ngân quỹ, caravan, thương đạo và branch estate." },
  healer_legacy: { name: OBJECTIVE_NAMES.healer_legacy, description: "Phát triển clinic, wellness, thuốc và cứu người qua dịch bệnh." },
  immortal_foothold: { name: OBJECTIVE_NAMES.immortal_foothold, description: "Mở tiên duyên, dựng linh điền và có tu sĩ đứng vững." },
};

/** Player-visible doctrine rules. Keep the prose here so every client presents the same contract. */
export const DOCTRINES: Record<DoctrineId, { name: string; description: string }> = {
  survival_first: { name: "Sinh tồn trước", description: "Áp lực biến cố tăng chậm hơn; lời từ chối tâm nguyện bớt làm rạn nứt lòng người." },
  honor_bound: { name: "Trọng danh dự", description: "Thắng tỷ võ tạo uy thế lớn, nhưng nhún nhường trước rival để lại vết nhục lâu dài." },
  profit_seeking: { name: "Trọng thương", description: "Cơ hội và tâm nguyện thương nghiệp đến sớm hơn; ủng hộ thương đạo sinh thêm ngân quỹ." },
  scholar_gentry: { name: "Sĩ tộc", description: "Ưu tiên chí hướng học vấn; các quyết định học hành tích thêm cống hiến và danh tiếng." },
  martial_supremacy: { name: "Võ vi tôn", description: "Ưu tiên chí hướng võ đạo; tỷ võ có phần thưởng lớn hơn nhưng rival cũng khó yên hơn." },
  merciful_house: { name: "Nhân y", description: "Ưu tiên chí hướng cứu người; mở dược phòng qua dịch bệnh đem lại thêm danh tiếng và y dược." },
};

function hasDoctrine(family: FamilyState, doctrine: DoctrineId): boolean { return family.doctrines?.includes(doctrine) ?? false; }

function clone<T>(value: T): T { return structuredClone(value); }
function nameOf(character: CharacterState): string { return `${character.identity.familyName} ${character.identity.firstName}`; }
function controlledCharacterId(state: GameState): CharacterId | undefined {
  return state.perspective.mode === "character" ? state.perspective.controlledCharacterId : undefined;
}
function isPlayerControlled(state: GameState, id: CharacterId): boolean { return controlledCharacterId(state) === id; }
function age(character: CharacterState, month: number): number { return Math.max(0, Math.floor((month - character.identity.birthMonth) / 12)); }
function isAdult(character: CharacterState, month: number): boolean { return character.status === "alive" && age(character, month) >= 16; }

function makeCharacter(state: GameState, input: {
  id: string; firstName: string; gender: "male" | "female"; generation: number; age: number;
  parents?: CharacterId[]; newborn?: boolean;
}): CharacterState {
  const newbornAttribute = () => int(state, 1, 10);
  const lowNormalAttribute = () => input.newborn || input.age < 16 ? newbornAttribute() : int(state, 8, 25);
  const spiritualLineageBonus = Math.min(.02, (input.parents ?? []).map(id => state.characters[id]).filter((parent): parent is CharacterState => Boolean(parent?.cultivation)).reduce((sum, parent) => sum + cultivationPower(parent) * .001, 0));
  return {
    id: characterId(input.id), familyId: FAMILY_ID,
    identity: { firstName: input.firstName, familyName: "Phạm", gender: input.gender, generation: input.generation, birthMonth: state.clock.totalMonths - input.age * 12 - int(state, 0, 11) },
    attributes: input.newborn || input.age < 16
      ? { health: newbornAttribute(), intelligence: newbornAttribute(), martialTalent: newbornAttribute(), social: newbornAttribute(), luck: newbornAttribute(), loyalty: newbornAttribute() }
      : { health: lowNormalAttribute(), intelligence: lowNormalAttribute(), martialTalent: lowNormalAttribute(), social: lowNormalAttribute(), luck: lowNormalAttribute(), loyalty: int(state, 45, 75) },
    skills: { literacy: int(state, 0, 10), martialArts: input.age < 16 ? 0 : int(state, 0, 10), commerce: int(state, 0, 10), teaching: int(state, 0, 10), investigation: int(state, 0, 10), medicine: int(state, 0, 10) },
    traits: [pick(state, TRAITS)], personality: pickByHash(state.meta.seed, `${input.id}|personality`, PERSONALITIES), ambition: pickByHash(state.meta.seed, `${input.id}|ambition`, AMBITIONS), stress: input.age < 12 ? 0 : intByHash(state.meta.seed, `${input.id}|stress`, 0, 12), parents: input.parents ?? [], children: [], spouseIds: [], householdRole: "clan_member", workLearning: { farmHealthProgress: 0, farmIntelligenceProgress: 0, farmHealthBreakthroughMonths: 0, tradeIntelligenceProgress: 0, tradeHealthProgress: 0, tradeIntelligenceBreakthroughMonths: 0, bodyTrainingDays: 0, martialPracticeDays: 0, martialBreakthroughDays: 0 }, contributionPoints: input.age < 16 ? 120 : 20, totalContributionPoints: input.age < 16 ? 120 : 20, educationGrantPoints: input.age < 16 ? 120 : 0, martialArtProgress: {}, martialRank: "ordinary", spiritualAptitude: spiritualAptitudeFor(state.meta.seed, String(input.id), spiritualLineageBonus), spiritualAptitudeRevealed: false, healthConditions: [], status: "alive", flags: input.age >= 16 ? { cameOfAge: true } : {}, metadata: {},
  };
}

function activeSpouses(state: GameState, person: CharacterState): CharacterState[] {
  return person.spouseIds.map(id => state.characters[id]).filter((spouse): spouse is CharacterState => spouse?.status === "alive");
}
function syncPrimarySpouse(person: CharacterState): void {
  const primary = person.spouseIds[0]; if (primary) person.spouseId = primary; else delete person.spouseId;
}
function marry(state: GameState, a: CharacterId, b: CharacterId, record = false): void {
  const first = state.characters[a]; const second = state.characters[b];
  const requiresFamilySuite = first.spouseIds.length > 0 || second.spouseIds.length > 0;
  if (!first.spouseIds.includes(b)) first.spouseIds.push(b);
  if (!second.spouseIds.includes(a)) second.spouseIds.push(a);
  syncPrimarySpouse(first); syncPrimarySpouse(second);
  state.marriages.push({ id: `marriage-${state.clock.totalMonths}-${state.marriages.length}`, spouseIds: [a, b], startedAtMonth: state.clock.totalMonths, requiresFamilySuite });
  if (record) history(state, "marriage", `${nameOf(first)} kết hôn`, `${nameOf(first)} kết hôn với ${nameOf(second)}${requiresFamilySuite ? ", lập thêm gia thất" : ""}.`, [a, b], 3);
}
function history(state: GameState, category: "birth" | "death" | "marriage" | "succession" | "major_event", title: string, description: string, characterIds: CharacterId[], importance: 1 | 2 | 3 | 4 | 5): void {
  state.history.push({ id: `history-${state.clock.totalMonths}-${state.history.length}`, month: state.clock.totalMonths, category, title, description, characterIds, familyIds: [FAMILY_ID], importance });
}
function event(state: GameState, type: string, payload: Record<string, unknown>): DomainEvent {
  return { id: `event-${state.clock.totalMonths}-${state.rng.cursor}`, type, occurredAtMonth: state.clock.totalMonths, sourceModule: "simulation-core", payload };
}

export function createGame(seed = "normal-001", setup: GameSetupOptions = {}): GameState {
  const state: GameState = {
    meta: { saveId: `save-${seed}`, saveName: "Phạm Gia Ký", schemaVersion: 16, gameVersion: "0.16.0", seed, difficulty: "normal", createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(), enabledModules: ["character", "family", "history", "health", "economy", "activity", "event", "legacy", "immortal-path", "world", "perspective", "polity"] },
    clock: { year: YEAR_ZERO, month: 1, totalMonths: 0, day: 1, totalDays: 0 }, rng: createRandomState(seed), playerFamilyId: FAMILY_ID, families: {} as Record<typeof FAMILY_ID, FamilyState>, characters: {}, marriages: [], history: [], teachingAssignments: [], martialArts: { [FAMILY_MARTIAL_ART_ID]: { id: FAMILY_MARTIAL_ART_ID, name: "Phạm Gia Cơ Sở Quyền", difficulty: "easy", description: "Võ học gia truyền đơn giản, phù hợp để rèn nền tảng." } }, immortalIntels: {} as Record<IntelId, ImmortalIntelState>, immortalInvestigations: [], activities: {}, events: { pendingEvents: [], occurrenceCounts: {}, cooldownUntil: {} }, world: createWorld(seed), perspective: createPerspective(seed),
  };
  const specs = [
    ["duc-thanh", "Đức Thành", "male", 1, 52], ["thi-lan", "Thị Lan", "female", 1, 49],
    ["van-hung", "Văn Hưng", "male", 2, 28], ["thi-mai", "Thị Mai", "female", 2, 25],
    ["minh-quan", "Minh Quân", "male", 2, 23], ["ngoc-ha", "Ngọc Hà", "female", 2, 20],
    ["duc-binh", "Đức Bình", "male", 1, 47], ["thi-nguyet", "Thị Nguyệt", "female", 1, 43],
    ["gia-bao", "Gia Bảo", "male", 3, 8], ["thanh-van", "Thanh Vân", "female", 3, 5],
    ["tuan-kiet", "Tuấn Kiệt", "male", 3, 12], ["minh-chau", "Minh Châu", "female", 3, 9],
  ] as const;
  for (const [id, firstName, gender, generation, currentAge] of specs) state.characters[characterId(id)] = makeCharacter(state, { id, firstName, gender, generation, age: currentAge });
  Object.assign(state.characters[characterId("duc-thanh")].attributes, { intelligence: 32, health: 36 }); state.characters[characterId("duc-thanh")].skills.martialArts = 22;
  Object.assign(state.characters[characterId("duc-binh")].attributes, { intelligence: 39, health: 40 }); state.characters[characterId("duc-binh")].skills.martialArts = 30;
  if (seed === "normal-001") for (const id of ["gia-bao", "thanh-van", "tuan-kiet", "minh-chau"]) state.characters[characterId(id)].attributes.intelligence = int(state, 1, 100);
  state.characters[characterId("duc-binh")].martialArtProgress[FAMILY_MARTIAL_ART_ID] = { artId: FAMILY_MARTIAL_ART_ID, stage: "knowledgeable", practicePoints: 0 };
  marry(state, characterId("duc-thanh"), characterId("thi-lan")); marry(state, characterId("van-hung"), characterId("thi-mai")); marry(state, characterId("duc-binh"), characterId("thi-nguyet"));
  for (const child of ["van-hung", "minh-quan", "ngoc-ha"]) { state.characters[characterId(child)].parents = [characterId("duc-thanh"), characterId("thi-lan")]; for (const parent of ["duc-thanh", "thi-lan"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  for (const child of ["gia-bao", "thanh-van"]) { state.characters[characterId(child)].parents = [characterId("van-hung"), characterId("thi-mai")]; for (const parent of ["van-hung", "thi-mai"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  for (const child of ["tuan-kiet", "minh-chau"]) { state.characters[characterId(child)].parents = [characterId("duc-binh"), characterId("thi-nguyet")]; for (const parent of ["duc-binh", "thi-nguyet"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  const annualFoodReserve = monthlyFoodDemand(state) * 12;
  const boostedStarter = seed === "normal-001";
  state.families[FAMILY_ID] = { id: FAMILY_ID, name: "Phạm gia", founderId: characterId("duc-thanh"), leaderId: characterId("van-hung"), stewardAutomationEnabled: false, governanceMode: "manual", activeStrategy: "survival", origin: "balanced", objective: "survive_century", politicalStance: "compliant", doctrines: ["survival_first"], legacyScore: 0, rivalClan: { name: "Trần gia", pressure: 0, lastChallengeMonth: -120 }, eventDirector: { threatClock: 0, opportunityClock: 0, lastRequestMonth: -24 }, autonomousStrategySinceMonth: 0, decisionLog: [], analytics: { trackingSinceMonth: 0, annual: [] }, expertise: createFamilyExpertise(), vocationalTraditions: createVocationalTraditions(), lineage: { highestMartialRank: "ordinary" }, contributionTreasury: 0, projects: { farmland: 0, caravan: 0, academy: 0, training_ground: 0, martial_hall: 0, housing: 0, clinic: 0 }, activeSupplies: {}, research: { selectionSource: "autonomous", focusSinceMonth: 0, tracks: { agriculture: { xp: 0, totalXp: 0, level: 0 }, wellness: { xp: 0, totalXp: 0, level: 0 }, martial: { xp: 0, level: 0, totalXp: 0 } } }, assets: {}, branchEstates: 0, reputation: 15, prestige: 5, morality: 55, treasury: boostedStarter ? 30 : 30, food: annualFoodReserve * (boostedStarter ? 1 : 1), spiritFood: 0, medicine: 3, influence: 2, information: 0, economy: { market: { foodPrice: FOOD_MARKET_PRICE, volatility: 0, lastUpdatedMonth: 0 }, monthlyIncome: 0, monthlyExpenses: 0, outsideIncome: 0, bankrupt: false, bankruptcyCount: 0, lastSettlementMonth: 0 }, flags: {}, immortalPath: { unlocked: false, aptitudeTestingUnlocked: false, initiationMethodUnlocked: false, spiritFieldLevel: 0, favor: 0, visibility: 0, legacy: 0, rng: createRandomState(`${seed}|immortal-path`) } };
  applyRunSetup(state, setup);
  history(state, "succession", "Phạm Văn Hưng trở thành tộc trưởng", "Phạm Văn Hưng, con trai của gia chủ Phạm Đức Thành, dẫn dắt Phạm gia trong những năm đầu lập nghiệp tại huyện Nam Sơn.", [characterId("van-hung")], 4);
  recordAnnualSnapshot(state);
  return state;
}

function applyRunSetup(state: GameState, setup: GameSetupOptions): void {
  const origin = setup.origin ?? "balanced";
  const originSpec = RUN_ORIGINS[origin];
  const family = state.families[FAMILY_ID];
  family.origin = origin;
  family.objective = setup.objective ?? originSpec.objective;
  family.doctrines = [...new Set(setup.doctrines?.length ? setup.doctrines : originSpec.doctrines)].slice(0, 2);
  family.rivalClan = { name: origin === "fallen_martial_hall" ? "Vũ môn" : origin === "merchant_debt" ? "Hồ gia thương hội" : origin === "exiled_branch" ? "Tạ gia bản tông" : "Trần gia", pressure: origin === "balanced" ? 0 : 12, lastChallengeMonth: -120, relation: origin === "balanced" ? 0 : -5, victories: 0, concessions: 0, grudges: 0 };
  family.eventDirector = { threatClock: 0, opportunityClock: 0, lastRequestMonth: -24, requestMomentum: 0 };
  if (origin === "exiled_branch") {
    family.reputation = 8; family.prestige += 4; family.influence += 4; family.treasury += 10;
    family.flags.exiled_branch = true;
  } else if (origin === "fallen_martial_hall") {
    family.projects.training_ground = 1; family.treasury += 20; family.reputation += 8; family.flags.rival_pressure = true;
    state.martialArts["fallen-hall-breathing"] = { id: "fallen-hall-breathing", name: "Tàn Quán Dư Tức", difficulty: "medium", heritage: "body", description: "Tàn quyển luyện thể còn sót lại từ võ quán cũ." };
    const veteran = state.characters[characterId("duc-binh")]; veteran.skills.martialArts += 20; veteran.attributes.health += 12;
  } else if (origin === "merchant_debt") {
    family.projects.caravan = 1; family.treasury += 90; family.food = Math.max(0, family.food - 20); family.flags.merchant_debt = true; family.economy!.bankruptcyCount += 1;
    for (const id of ["van-hung", "minh-quan"]) { const person = state.characters[characterId(id)]; person.skills.commerce += 18; person.attributes.intelligence += 5; person.ambition = "wealth"; }
  } else if (origin === "healer_lineage") {
    family.projects.clinic = 1; family.medicine += 12; family.research.tracks.wellness.xp += 20; family.flags.healer_lineage = true;
    for (const id of ["thi-lan", "ngoc-ha"]) { const person = state.characters[characterId(id)]; person.skills.medicine += 22; person.ambition = "healing"; person.personality = "compassionate"; }
  } else if (origin === "frontier_settlers") {
    family.projects.farmland = 1; family.food += monthlyFoodDemand(state) * 6; family.treasury -= 10; family.information += 3; family.flags.frontier_danger = true;
    state.world.regions.find(region => region.id === "nam-son")!.danger += 1;
  }
  family.legacyScore = calculateLegacyScore(state).score;
  history(state, "major_event", `Khởi nguyên: ${originSpec.name}`, `${originSpec.description} Mục tiêu truyền thừa: ${LEGACY_OBJECTIVES[family.objective].name}.`, [], 4);
}

export function calculateLegacyScore(state: GameState): { score: number; objective: LegacyObjectiveId; completed: boolean; lines: string[] } {
  const family = state.families[FAMILY_ID];
  const objective = family.objective ?? "survive_century";
  const living = Object.values(state.characters).filter(person => person.status === "alive");
  const martialPeak = Math.max(...living.map(martialTier), 0);
  const cultivators = living.filter(person => person.cultivation);
  const base = Math.floor(state.clock.totalMonths / 12) + living.length * 2 + Math.floor(family.reputation) + Math.floor(family.prestige) + Math.floor(family.treasury / 100) + Math.floor(foodMonths(state));
  const objectiveScore = objective === "survive_century" ? Math.min(160, Math.floor(state.clock.totalMonths / 6) + living.length * 3 + Math.floor(foodMonths(state) * 2) + Math.floor(family.reputation))
    : objective === "martial_house" ? martialPeak * 35 + family.projects.martial_hall * 22 + family.projects.training_ground * 10 + Math.floor(family.reputation)
    : objective === "merchant_league" ? family.projects.caravan * 35 + family.branchEstates * 45 + family.expertise.commerce.level * 10 + Math.floor(family.treasury / 40)
    : objective === "healer_legacy" ? family.projects.clinic * 35 + family.research.tracks.wellness.level * 25 + family.medicine * 2 + living.filter(person => person.skills.medicine >= 20).length * 15
    : (family.immortalPath.unlocked ? 70 : 0) + family.immortalPath.spiritFieldLevel * 35 + cultivators.length * 30 + Math.floor(family.immortalPath.favor);
  const completed = objective === "survive_century" ? state.clock.totalMonths >= 1200 && living.length >= 20 && foodMonths(state) >= 12
    : objective === "martial_house" ? martialPeak >= 5 && family.projects.martial_hall >= 2
    : objective === "merchant_league" ? family.projects.caravan >= 3 && family.expertise.commerce.level >= 8 && family.treasury >= 600
    : objective === "healer_legacy" ? family.projects.clinic >= 3 && family.research.tracks.wellness.level >= 3 && family.medicine >= 20
    : family.immortalPath.unlocked && family.immortalPath.spiritFieldLevel >= 2 && cultivators.length >= 2;
  const score = Math.max(0, Math.round(base + objectiveScore - (family.economy?.bankruptcyCount ?? 0) * 25 - Math.max(0, family.rivalClan?.pressure ?? 0)));
  return { score, objective, completed, lines: [`Objective: ${LEGACY_OBJECTIVES[objective].name}${completed ? " hoàn thành" : " chưa hoàn thành"}.`, `Score: ${score} · base ${base}, objective ${Math.round(objectiveScore)}.`] };
}

function completePregnancy(state: GameState, mother: CharacterState, events: DomainEvent[]): void {
  const pregnancy = mother.pregnancy;
  if (!pregnancy) return;
  const father = state.characters[pregnancy.fatherId];
  if (!father) {
    delete mother.pregnancy;
    events.push(event(state, "PREGNANCY_ENDED", { motherId: mother.id, fatherId: pregnancy.fatherId, reason: "father_unavailable" }));
    return;
  }
  const gender = chance(state, 0.5) ? "male" : "female";
  const id = characterId(`child-${state.clock.totalMonths}-${state.rng.cursor}`);
  const child = makeCharacter(state, { id, firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE), gender, generation: Math.max(mother.identity.generation, father.identity.generation) + 1, age: 0, parents: [mother.id, father.id], newborn: true });
  child.identity.birthMonth = state.clock.totalMonths;
  const strongestTier = Math.max(martialTier(mother), martialTier(father));
  const bloodline = strongestTier >= 3 ? { healthBonus: 20, talentBonus: 5, startAge: 8, healthInterval: 2, martialInterval: 3, awakeningHealth: 30, awakeningMartial: 20 }
    : strongestTier === 2 ? { healthBonus: 12, talentBonus: 3, startAge: 8, healthInterval: 3, martialInterval: 6, awakeningHealth: 25, awakeningMartial: 15 }
    : strongestTier === 1 ? { healthBonus: 5, talentBonus: 1, startAge: 10, healthInterval: 6, martialInterval: 12, awakeningHealth: 20, awakeningMartial: 12 }
    : undefined;
  if (bloodline) {
    child.attributes.health += bloodline.healthBonus; child.attributes.martialTalent += bloodline.talentBonus;
    const bothParentsStrong = martialTier(mother) >= strongestTier && martialTier(father) >= strongestTier;
    const foundation = strongestTier >= 4 ? { id: "strongman_foundation", chance: .08, health: 140, martial: 180 } : strongestTier >= 3 ? { id: "bone_strengthening_foundation", chance: .10, health: 80, martial: 80 } : strongestTier === 2 ? { id: "body_tempering_foundation", chance: .15, health: 30, martial: 20 } : { id: "robust_body", chance: .20, health: 25, martial: 12 };
    const foundationChance = Math.min(.4, foundation.chance + (bothParentsStrong ? .08 : 0) + researchLevel(state, "wellness") * .01 + (hasAsset(state, "medicine_chamber") ? .05 : 0) + (foodMonths(state) >= 24 ? .03 : 0));
    const inheritedFoundation = chance(state, foundationChance) ? { ...foundation, chance: foundationChance } : undefined;
    child.metadata.martialBirthBlessing = { strongestTier, ...bloodline, foundation: inheritedFoundation };
  }
  state.characters[id] = child; mother.children.push(id); father.children.push(id);
  const complicationRisk = Math.max(.01, pregnancy.risk - pregnancy.prenatalCare * .01);
  if (chance(state, complicationRisk)) {
    mother.healthConditions.push({ id: "injury", name: "Hậu sản suy nhược", source: "accident", severity: 1 + Math.floor(complicationRisk * 10), remainingMonths: 2 });
    events.push(event(state, "PREGNANCY_COMPLICATION", { motherId: mother.id, characterId: id, risk: complicationRisk }));
  }
  delete mother.pregnancy;
  history(state, "birth", `${nameOf(child)} chào đời`, `${nameOf(mother)} sinh ${gender === "male" ? "con trai" : "con gái"} là ${nameOf(child)} sau chín tháng thai kỳ.${strongestTier >= 2 ? " Thừa hưởng nền tảng cường giả." : ""}`, [mother.id, father.id, id], 3);
  const inherited = child.metadata.martialBirthBlessing as { healthBonus?: number; talentBonus?: number; foundation?: { id: string; chance: number } } | undefined;
  events.push(event(state, "CHARACTER_BORN", { characterId: id, motherId: mother.id, fatherId: father.id, gestationMonths: state.clock.totalMonths - pregnancy.conceivedAtMonth, strongestTier, healthBonus: inherited?.healthBonus ?? 0, talentBonus: inherited?.talentBonus ?? 0, foundationId: inherited?.foundation?.id, foundationChance: inherited?.foundation?.chance }));
}

function processPregnancies(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  for (const mother of Object.values(state.characters)) {
    if (mother.status !== "alive" || !mother.pregnancy) continue;
    const physicians = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "physician").length;
    mother.pregnancy.prenatalCare = Math.min(5, family.projects.clinic + physicians + (family.medicine > 0 ? 1 : 0));
    if (state.clock.totalMonths >= mother.pregnancy.dueAtMonth) completePregnancy(state, mother, events);
  }
  const adults = Object.values(state.characters).filter(c => isAdult(c, state.clock.totalMonths) && c.identity.gender === "female" && !c.pregnancy && activeSpouses(state, c).length > 0 && age(c, state.clock.totalMonths) <= 42);
  for (const mother of adults) {
    if (fullAutonomy(family) && !populationEmergency(state) && livingPopulation(state) >= autonomousPopulationTarget(state)) break;
    const minimumBirthFoodMonths = fullAutonomy(family) && populationEmergency(state) ? 9 : 12;
    if (livingPopulation(state) >= housingCapacity(state) || foodMonths(state) < minimumBirthFoodMonths) break;
    const conceptionChance = 0.02 * (fullAutonomy(family) && populationEmergency(state) ? 1.5 : 1);
    if (!chance(state, conceptionChance)) continue;
    const father = activeSpouses(state, mother).sort((a, b) => martialTier(b) - martialTier(a) || b.attributes.health - a.attributes.health)[0];
    if (!father) continue;
    const maternalAge = age(mother, state.clock.totalMonths);
    mother.pregnancy = { fatherId: father.id, conceivedAtMonth: state.clock.totalMonths, dueAtMonth: state.clock.totalMonths + 9, risk: Math.min(.25, .03 + Math.max(0, maternalAge - 32) * .01), prenatalCare: 0 };
    events.push(event(state, "PREGNANCY_STARTED", { motherId: mother.id, fatherId: father.id, dueAtMonth: mother.pregnancy.dueAtMonth, risk: mother.pregnancy.risk }));
  }
}

function conditionBurden(person: CharacterState): number {
  return person.healthConditions.reduce((sum, condition) => sum + Math.max(0, condition.severity), 0);
}

function addHealthCondition(state: GameState, person: CharacterState, id: "illness" | "injury", severity: number, months: number, events: DomainEvent[], name: string, source: "disease" | "accident" | "activity" | "combat" | "dao"): void {
  const existing = person.healthConditions.find(condition => condition.id === id && condition.name === name);
  if (existing) {
    existing.severity = Math.max(existing.severity, severity);
    existing.remainingMonths = Math.max(existing.remainingMonths, months);
  } else person.healthConditions.push({ id, severity, remainingMonths: months, name, source, treated: false });
  events.push(event(state, id === "illness" ? "CHARACTER_FELL_ILL" : "CHARACTER_INJURED", { characterId: person.id, severity, months, name, source }));
}

function processHealth(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const physicians = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "physician").sort((a, b) => b.skills.medicine - a.skills.medicine);
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive") continue;
    for (const condition of person.healthConditions) {
      const canTreat = family.medicine >= 1 && !condition.treated && (physicians.length > 0 || family.projects.clinic > 0);
      if (canTreat) {
        family.medicine = round2(family.medicine - 1);
        condition.treated = true;
        condition.severity = Math.max(0, condition.severity - 1);
        condition.remainingMonths = Math.max(0, condition.remainingMonths - 1 - Math.floor(family.projects.clinic / 3));
        const physician = physicians[0];
        if (physician) { physician.skills.medicine += .1; grantContribution(state, physician, 1); }
        events.push(event(state, "HEALTH_CONDITION_TREATED", { characterId: person.id, conditionId: condition.id, medicineSpent: 1, physicianId: physician?.id, remainingMonths: condition.remainingMonths }));
      } else condition.remainingMonths -= 1;
    }
    const recovered = person.healthConditions.filter(condition => condition.remainingMonths <= 0 || condition.severity <= 0);
    person.healthConditions = person.healthConditions.filter(condition => condition.remainingMonths > 0 && condition.severity > 0);
    for (const condition of recovered) events.push(event(state, "HEALTH_CONDITION_RECOVERED", { characterId: person.id, conditionId: condition.id, name: condition.name }));
    const years = age(person, state.clock.totalMonths);
    const illnessChance = Math.max(.001, .008 + Math.max(0, years - 50) * .0005 - family.projects.clinic * .001 - vocationalLevel(state, "wellness") * .0005);
    if (!person.healthConditions.some(condition => condition.id === "illness") && chance(state, illnessChance)) addHealthCondition(state, person, "illness", int(state, 1, 3), int(state, 2, 6), events, years >= 60 ? "Phong hàn tuổi già" : "Phong hàn", "disease");
    const riskyWork = person.occupation === "farmer" || person.occupation === "trainer" || person.bodyTraining || person.martialTrainingArtId || person.currentActivityId;
    const injuryChance = riskyWork ? Math.max(.001, .006 - martialTier(person) * .0005) : .001;
    if (!person.healthConditions.some(condition => condition.id === "injury") && chance(state, injuryChance)) addHealthCondition(state, person, "injury", int(state, 1, 3), int(state, 1, 4), events, "Lao thương", person.currentActivityId ? "activity" : "accident");
  }
}
function processMarriages(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (livingPopulation(state) >= housingCapacity(state)) return;
  // A fully autonomous clan treats marriage as a deliberate, annual household
  // decision.  Letting every eligible fighter seek additional spouses every
  // month created a reinforcing loop (martial rank -> larger households ->
  // more births -> more martial recruits) that overwhelmed every other part
  // of the simulation.  Manual and assisted play retain the wider marriage
  // rules; the autonomous governor instead favours a stable, monogamous line.
  const autonomousReview = !fullAutonomy(family) || state.clock.totalMonths % 12 === 0;
  if (!autonomousReview) return;
  if (fullAutonomy(family) && !populationEmergency(state) && livingPopulation(state) >= autonomousPopulationTarget(state) - 2) return;
  const spouseLimit = (character: CharacterState) => fullAutonomy(family) ? 1 : marriageCapacity(character);
  const eligible = Object.values(state.characters).filter(character =>
    !isPlayerControlled(state, character.id) && isAdult(character, state.clock.totalMonths) && age(character, state.clock.totalMonths) >= 18 && age(character, state.clock.totalMonths) <= 35 && activeSpouses(state, character).length < spouseLimit(character),
  );
  let autonomousMarriages = 0;
  for (const character of eligible) {
    if (fullAutonomy(family) && autonomousMarriages >= 1) break;
    if (livingPopulation(state) >= housingCapacity(state)) break;
    const existing = activeSpouses(state, character).length; const tier = martialTier(character); const candidateTier = Math.max(0, tier - 1);
    const extraMarriage = existing > 0;
    if (extraMarriage && familySuiteUsage(state) >= familySuiteCapacity(state)) continue;
    const candidateDemand = 2 ** candidateTier;
    if (family.food / Math.max(1, monthlyFoodDemand(state) + candidateDemand) < 12 || family.treasury < safeTreasury(state) + candidateDemand * 6 * FOOD_MARKET_PRICE) continue;
    const ceremonyBonus = family.ceremonyUntilMonth !== undefined && state.clock.totalMonths <= family.ceremonyUntilMonth ? 1.15 : 1;
    const recoveryMarriageBonus = fullAutonomy(family) && populationEmergency(state) ? 1.5 : 1;
    const reviewRate = fullAutonomy(family) ? .20 : .02;
    if (!chance(state, reviewRate * recoveryMarriageBonus * marriageRateMultiplier(tier) * ceremonyBonus * [1, .3, .1, .03][Math.min(existing, 3)]!)) continue;
    const gender = character.identity.gender === "male" ? "female" : "male";
    if (character.identity.gender === "female" && extraMarriage && tier < candidateTier + 1) continue;
    const spouseId = `spouse-${state.clock.totalMonths}-${state.rng.cursor}`;
    const spouse = makeCharacter(state, {
      id: spouseId,
      firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE),
      gender,
      generation: character.identity.generation,
      age: int(state, Math.max(18, age(character, state.clock.totalMonths) - 5), age(character, state.clock.totalMonths) + 3),
    });
    spouse.identity.familyName = pick(state, OUTSIDER_FAMILY_NAMES); spouse.martialRank = RANK_ORDER[candidateTier]!;
    if (candidateTier >= 1) { spouse.attributes.health = Math.max(spouse.attributes.health, 30); spouse.skills.martialArts = Math.max(spouse.skills.martialArts, 20); }
    state.characters[spouse.id] = spouse;
    marry(state, character.id, spouse.id, true);
    events.push(event(state, "CHARACTER_MARRIED", { characterId: character.id, spouseId: spouse.id, spouseCount: existing + 1, requiresFamilySuite: extraMarriage, candidateRank: spouse.martialRank }));
    autonomousMarriages += 1;
  }
}
function processDeaths(state: GameState, events: DomainEvent[]): void {
  for (const character of Object.values(state.characters)) {
    if (character.status !== "alive") continue;
    const years = age(character, state.clock.totalMonths);
    const sickness = character.healthConditions.reduce((sum, item) => sum + item.severity, 0);
    const cultivationLongevity = !character.cultivation ? 1 : character.cultivation.realm === "awakening" ? .8 : character.cultivation.realm === "qi_sensing" ? .55 : character.cultivation.realm === "foundation_establishment" ? .04 : Math.max(.08, .45 - character.cultivation.layer * .04);
    const cultivationAgeOffset = !character.cultivation ? 0 : character.cultivation.realm === "awakening" ? 15 : character.cultivation.realm === "qi_sensing" ? 40 : character.cultivation.realm === "foundation_establishment" ? 260 : 55 + character.cultivation.layer * 12;
    const effectiveYears = Math.max(0, years - cultivationAgeOffset);
    const probability = (effectiveYears < 55 ? 0.0001 : Math.min(0.12, 0.0005 + ((effectiveYears - 55) ** 2) / 30000 + sickness / 1200)) * cultivationLongevity * RANK_POWER[character.martialRank][0] * familyMartialAura(state).death * (1 - researchLevel(state, "wellness") * .01 - vocationalLevel(state, "wellness") * .01) / projectMultiplier(state, "clinic") * (supplyActive(state, "medicine") ? .6 : 1);
    if (!chance(state, probability)) continue;
    character.status = "dead"; character.identity.deathMonth = state.clock.totalMonths;
    if (character.pregnancy) {
      events.push(event(state, "PREGNANCY_ENDED", { motherId: character.id, fatherId: character.pregnancy.fatherId, reason: "mother_died" }));
      delete character.pregnancy;
    }
    if (character.currentActivityId) {
      const activity = state.activities[character.currentActivityId];
      if (activity?.status === "active") { activity.status = "failed"; clearActivityParticipants(state, activity); events.push(event(state, "ACTIVITY_FAILED", { activityId: activity.id, activityType: activity.type, reason: "participant_died" })); }
      delete character.currentActivityId;
    }
    invalidateFamilyEffects(state);
    const transferable = Math.max(0, character.contributionPoints - character.educationGrantPoints);
    const family = state.families[FAMILY_ID]; const inherited = transferable * 0.5; family.contributionTreasury += transferable * 0.5;
    const heirs = [...character.children, ...activeSpouses(state, character).map(person => person.id)].map(id => state.characters[id]).filter((person): person is CharacterState => person?.status === "alive");
    if (heirs.length) for (const heir of heirs) heir.contributionPoints += inherited / heirs.length;
    else family.contributionTreasury += inherited;
    if (transferable > 0) events.push(event(state, "CONTRIBUTION_INHERITED", { characterId: character.id, transferable, heirs: heirs.map(person => person.id), familyShare: transferable * 0.5 }));
    for (const spouse of activeSpouses(state, character)) { spouse.spouseIds = spouse.spouseIds.filter(id => id !== character.id); syncPrimarySpouse(spouse); }
    character.spouseIds = []; syncPrimarySpouse(character);
    for (const marriage of state.marriages) if (!marriage.endedAtMonth && marriage.spouseIds.includes(character.id)) marriage.endedAtMonth = state.clock.totalMonths;
    const cause = sickness > 0 ? "thương bệnh" : "tuổi thọ";
    history(state, "death", `${nameOf(character)} qua đời`, `${nameOf(character)} qua đời vì ${cause}, hưởng thọ ${years} tuổi.`, [character.id], 4);
    events.push(event(state, "CHARACTER_DIED", { characterId: character.id, age: years, cause, healthBurden: sickness }));
  }
}
function selectLeadership(state: GameState): { leader: CharacterState; coLeader?: CharacterState } | undefined {
  const candidates = Object.values(state.characters).filter(c => isAdult(c, state.clock.totalMonths) && c.householdRole === "clan_member");
  if (!candidates.length) return undefined;
  const intelligenceLeader = [...candidates].sort((a, b) => (b.attributes.intelligence - a.attributes.intelligence) || (b.skills.martialArts - a.skills.martialArts) || (age(b, state.clock.totalMonths) - age(a, state.clock.totalMonths)))[0]!;
  const martialLeader = [...candidates].sort((a, b) => (b.skills.martialArts - a.skills.martialArts) || (b.attributes.intelligence - a.attributes.intelligence) || (age(b, state.clock.totalMonths) - age(a, state.clock.totalMonths)))[0]!;
  return { leader: intelligenceLeader, coLeader: martialLeader.id !== intelligenceLeader.id && martialLeader.skills.martialArts === intelligenceLeader.attributes.intelligence ? martialLeader : undefined };
}
function processSuccession(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const leader = state.characters[family.leaderId]; const coLeader = family.coLeaderId ? state.characters[family.coLeaderId] : undefined;
  if (leader?.status === "alive" && (!family.coLeaderId || coLeader?.status === "alive")) return;
  const selection = selectLeadership(state);
  if (!selection) { state.gameOver = { reason: "extinct", month: state.clock.totalMonths }; history(state, "major_event", "Phạm gia tuyệt tự", "Không còn thành viên trưởng thành nào có thể duy trì gia tộc.", [], 5); events.push(event(state, "FAMILY_EXTINCT", {})); return; }
  family.leaderId = selection.leader.id;
  if (selection.coLeader) family.coLeaderId = selection.coLeader.id; else delete family.coLeaderId;
  const coLeaderText = selection.coLeader ? `, cùng ${nameOf(selection.coLeader)} làm đồng tộc trưởng` : "";
  history(state, "succession", `${nameOf(selection.leader)} trở thành tộc trưởng`, `${nameOf(selection.leader)} kế vị, trở thành tộc trưởng đời thứ ${selection.leader.identity.generation}${coLeaderText}.`, [selection.leader.id, ...(selection.coLeader ? [selection.coLeader.id] : [])], 5);
  events.push(event(state, "FAMILY_LEADER_CHANGED", { characterId: selection.leader.id, coLeaderId: selection.coLeader?.id }));
}

function livingPopulation(state: GameState): number { return Object.values(state.characters).filter(person => person.status === "alive").length; }
function populationEmergency(state: GameState): boolean { return state.clock.totalMonths > 12 && livingPopulation(state) < 15; }
/**
 * Full Autonomy favours a resilient household over unchecked expansion.  The
 * target grows only as the clan demonstrates it can sustain successive
 * generations; players can still choose Assisted or Manual governance to
 * pursue a larger dynasty deliberately.
 */
function autonomousPopulationTarget(state: GameState): number {
  const twentyYearSteps = Math.floor(state.clock.totalMonths / 240);
  return Math.min(45, 20 + twentyYearSteps * 5);
}
function martialTier(character: CharacterState): number { return Math.max(0, RANK_ORDER.indexOf(character.martialRank)); }
function monthlyFoodDemand(state: GameState): number { return Object.values(state.characters).filter(person => person.status === "alive").reduce((sum, person) => sum + (2 ** martialTier(person)), 0); }
function foodReserveTargetMonths(state: GameState): number {
  const population = livingPopulation(state); const family = state.families[FAMILY_ID];
  if (family && fullAutonomy(family) && populationEmergency(state)) return 18;
  if (family && fullAutonomy(family) && family.activeStrategy === "martial") {
    const demand = monthlyFoodDemand(state);
    const wealthyEnoughForStrategicStock = family.treasury >= demand * 6 * FOOD_MARKET_PRICE + annualServantWages(state) + 1_000;
    return wealthyEnoughForStrategicStock ? 24 : 15;
  }
  if (family && fullAutonomy(family) && state.clock.totalMonths > 12 && population < 30) return 15;
  return 12;
}
function annualFoodReserve(state: GameState): number { return monthlyFoodDemand(state) * foodReserveTargetMonths(state); }
function foodMonths(state: GameState): number { return state.families[FAMILY_ID].food / Math.max(1, monthlyFoodDemand(state)); }
function createFamilyExpertise() {
  return {
    agriculture: { xp: 0, level: 0, totalXp: 0 },
    commerce: { xp: 0, level: 0, totalXp: 0 },
    education: { xp: 0, level: 0, totalXp: 0 },
  };
}
function createVocationalTraditions() {
  return { scholarship: { xp: 0, level: 0, totalXp: 0 }, wellness: { xp: 0, level: 0, totalXp: 0 }, martial_instruction: { xp: 0, level: 0, totalXp: 0 }, craftsmanship: { xp: 0, level: 0, totalXp: 0 } };
}
function expertiseXpToNext(level: number): number { return Math.round(120 * ((level + 1) ** 1.5)); }
function researchXpToNext(level: number): number { return Math.round(200 * ((level + 1) ** 1.5)); }
function researchLevel(state: GameState, id: FamilyResearchId): number { return state.families[FAMILY_ID].research.tracks[id].level; }
function martialHallLevel(state: GameState): number { return state.families[FAMILY_ID].projects.martial_hall; }
function hasAsset(state: GameState, id: FamilyAssetId): boolean { return state.families[FAMILY_ID].assets[id] === true; }
function researchMultiplier(state: GameState, id: FamilyResearchId): number { return 1 + researchLevel(state, id) * .02; }
function martialInstitutionMultiplier(state: GameState): { practice: number; body: number; teaching: number } {
  const hall = martialHallLevel(state); const tradition = 1 + vocationalLevel(state, "martial_instruction") * .03; return { practice: (1 + hall * .1) * (hasAsset(state, "wooden_training_array") ? 1.1 : 1) * researchMultiplier(state, "martial") * tradition, body: (1 + hall * .1) * (hasAsset(state, "medicine_chamber") ? 1.2 : 1) * researchMultiplier(state, "martial") * tradition, teaching: (1 + hall * .1) * (hasAsset(state, "martial_library") ? 1.2 : 1) * researchMultiplier(state, "martial") * tradition };
}
const FAMILY_ASSETS: Record<FamilyAssetId, { cost: number; contributionCost: number; hallLevel: number; research?: FamilyResearchId; name: string }> = {
  wooden_training_array: { cost: 600, contributionCost: 250, hallLevel: 1, name: "Mộc nhân trận" },
  medicine_chamber: { cost: 1000, contributionCost: 400, hallLevel: 2, research: "wellness", name: "Dược thất" },
  martial_library: { cost: 1500, contributionCost: 600, hallLevel: 2, research: "martial", name: "Tàng thư võ học" },
};
function expertiseLevel(state: GameState, id: FamilyExpertiseId): number { return state.families[FAMILY_ID].expertise[id].level; }
function vocationalLevel(state: GameState, id: FamilyVocationalId): number { return state.families[FAMILY_ID].vocationalTraditions[id].level; }
function grantVocationalTradition(state: GameState, events: DomainEvent[], id: FamilyVocationalId, amount: number): number {
  const track = state.families[FAMILY_ID].vocationalTraditions[id]; const gained = round2(Math.max(0, amount)); track.totalXp = round2(track.totalXp + gained);
  if (track.level >= 5) return gained; track.xp = round2(track.xp + gained);
  while (track.level < 5 && track.xp >= researchXpToNext(track.level)) { track.xp = round2(track.xp - researchXpToNext(track.level)); track.level += 1; events.push(event(state, "VOCATIONAL_TRADITION_LEVEL_UP", { traditionId: id, level: track.level })); }
  if (track.level >= 5) track.xp = 0; return gained;
}
function grantFamilyExpertise(state: GameState, events: DomainEvent[], id: FamilyExpertiseId, amount: number): number {
  const track = state.families[FAMILY_ID].expertise[id]; const gained = round2(Math.max(0, amount));
  track.totalXp = round2(track.totalXp + gained);
  if (track.level >= MAX_FAMILY_EXPERTISE_LEVEL) return gained;
  track.xp = round2(track.xp + gained);
  while (track.level < MAX_FAMILY_EXPERTISE_LEVEL && track.xp >= expertiseXpToNext(track.level)) {
    track.xp = round2(track.xp - expertiseXpToNext(track.level)); track.level += 1;
    events.push(event(state, "FAMILY_EXPERTISE_LEVEL_UP", { expertiseId: id, level: track.level }));
  }
  if (track.level >= MAX_FAMILY_EXPERTISE_LEVEL) track.xp = 0;
  return gained;
}
function attributeBonus(value: number): number { return Math.max(0, value - 10) * 0.005; }
function autonomyEnabled(family: FamilyState): boolean { return (family.governanceMode ?? (family.stewardAutomationEnabled ? "assisted" : "manual")) !== "manual"; }
function fullAutonomy(family: FamilyState): boolean { return family.governanceMode === "full_autonomy"; }
function policyMultiplier(state: GameState, strategy: FamilyStrategy): number {
  const family = state.families[FAMILY_ID];
  if (family.activeStrategy !== strategy) return 1;
  const leader = state.characters[family.leaderId];
  const leadershipBonus = leader ? Math.floor(leader.attributes.intelligence / 20) * 0.05 : 0;
  return 1.15 * (1 + leadershipBonus);
}
function processLeadershipBenefits(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const grant = (id: CharacterId | undefined, pay: number, contribution: number, interval: number) => { const person = id ? state.characters[id] : undefined; if (!person || person.status !== "alive") return; if (family.treasury >= pay) family.treasury = round2(family.treasury - pay); grantContribution(state, person, contribution); if (state.clock.totalMonths % interval === 0) { person.attributes.intelligence += 1; events.push(event(state, "LEADER_INTELLIGENCE_INCREASED", { characterId: person.id, newValue: person.attributes.intelligence })); } };
  grant(family.leaderId, 5, 8, 3);
  const co = family.coLeaderId ? state.characters[family.coLeaderId] : undefined;
  if (co?.status === "alive") { if (family.treasury >= 3) family.treasury = round2(family.treasury - 3); grantContribution(state, co, 5); if (family.activeStrategy === "martial" && state.clock.totalMonths % 6 === 0) co.skills.martialArts += 1; }
}
function processAnnualWelfare(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family) || populationEmergency(state) || state.clock.totalMonths === 0 || state.clock.totalMonths % 12 !== 0) return;
  const reserve = safeTreasury(state); const surplus = Math.max(0, family.treasury - reserve);
  const rate = surplus < reserve ? .1 : surplus < reserve * 3 ? .2 : .3;
  const budget = round2(surplus * rate); if (budget < 1) return;
  const contributionNeed = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200] as const;
  const weight = [1, 3, 6, 12, 20, 32, 50, 80, 120, 180] as const;
  const recipients = Object.values(state.characters).filter(person => {
    if (person.status !== "alive") return false;
    const tier = martialTier(person);
    return person.contributionPoints >= contributionNeed[tier]!;
  }).sort((a, b) => martialTier(b) - martialTier(a) || b.contributionPoints - a.contributionPoints || String(a.id).localeCompare(String(b.id)));
  const claims = new Map<CharacterId, number>(); let remainingBudget = budget;
  while (true) {
    let grantedThisRound = false;
    for (const person of recipients) {
      const tier = martialTier(person); const pointCost = contributionNeed[tier]!; const moneyCost = 15 * weight[tier]!;
      if (person.contributionPoints < pointCost || remainingBudget < moneyCost) continue;
      person.contributionPoints = round2(person.contributionPoints - pointCost);
      remainingBudget = round2(remainingBudget - moneyCost);
      claims.set(person.id, (claims.get(person.id) ?? 0) + 1); grantedThisRound = true;
    }
    if (!grantedThisRound) break;
  }
  const spent = round2(budget - remainingBudget);
  for (const person of recipients) {
    const claimCount = claims.get(person.id) ?? 0; if (!claimCount) continue;
    const tier = martialTier(person); const pointCost = contributionNeed[tier]!; const moneyCost = 15 * weight[tier]!;
    const healthGain = Math.min(2 + tier * 2, Math.floor(Math.sqrt(claimCount)));
    const martialGain = tier > 0 && claimCount >= 2 ? 1 : 0;
    person.attributes.health += healthGain; person.skills.martialArts += martialGain;
    events.push(event(state, "WELFARE_GRANTED", { characterId: person.id, tier, claims: claimCount, contributionCost: pointCost, contributionSpent: pointCost * claimCount, share: moneyCost * claimCount, healthGain, martialGain }));
  }
  family.treasury = round2(Math.max(reserve, family.treasury - spent));
  family.prestige = round2(family.prestige + spent / 1000);
  events.push(event(state, "ANNUAL_WELFARE_SPENT", { budget: spent, rate, recipients: claims.size, claims: [...claims.values()].reduce((sum, value) => sum + value, 0) }));
}
function stewardManagementBonus(state: GameState): number {
  const family = state.families[FAMILY_ID]; const steward = family.stewardId ? state.characters[family.stewardId] : undefined;
  const co = family.coStewardId ? state.characters[family.coStewardId] : undefined;
  const main = steward?.status === "alive" ? Math.max(0, steward.attributes.intelligence - 40) * .005 : 0;
  const coBonus = co?.status === "alive" && steward && co.attributes.intelligence === steward.attributes.intelligence ? Math.max(0, co.attributes.intelligence - 40) * .0025 : 0;
  return Math.min(.4, main + coBonus);
}
function processStewardBenefits(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; if (!autonomyEnabled(family) || !family.stewardId) return;
  const grant = (id: CharacterId | undefined, pay: number, contribution: number, interval: number) => { const person = id ? state.characters[id] : undefined; if (!person || person.status !== "alive") return; if (family.treasury >= pay) family.treasury = round2(family.treasury - pay); grantContribution(state, person, contribution); if (state.clock.totalMonths % interval === 0) { person.attributes.intelligence += 1; events.push(event(state, "STEWARD_INTELLIGENCE_INCREASED", { characterId: person.id, newValue: person.attributes.intelligence })); } };
  grant(family.stewardId, 3, 5, 4); grant(family.coStewardId, 2, 3, 6);
}
const PROJECT_BASE_COST: Record<FamilyProjectId, number> = { farmland: 100, caravan: 150, academy: 120, training_ground: 150, martial_hall: 500, housing: 100, clinic: 200 };
const SUPPLY_COST: Record<SupportSupplyId, number> = { medicine: 20, books: 15, training_gear: 30, farm_tools: 30, body_tonics: 25 };
const PROJECT_MAX_LEVEL: Partial<Record<FamilyProjectId, number>> = { farmland: 5, caravan: 5, academy: 5, training_ground: 5, martial_hall: 3, clinic: 5 };
function familyProjectCost(state: GameState, projectId: FamilyProjectId, level: number): number {
  const matchingExpertise: Partial<Record<FamilyProjectId, FamilyExpertiseId>> = { farmland: "agriculture", caravan: "commerce", academy: "education" };
  const expertiseId = matchingExpertise[projectId]; const discount = expertiseId && expertiseLevel(state, expertiseId) >= 5 ? .1 : 0;
  const scale = projectId === "housing" ? (level + 1) ** 1.25 : level + 1;
  return round2(PROJECT_BASE_COST[projectId] * scale * (1 - discount - vocationalLevel(state, "craftsmanship") * .015));
}
export type FamilyProjectQuote = {
  projectId: FamilyProjectId;
  currentLevel: number;
  maxLevel?: number;
  cost: number;
  contributionCost: number;
  canBuild: boolean;
  blockCode?: "max_level" | "training_ground_required" | "martial_clan_member_required" | "insufficient_funds" | "insufficient_contribution";
};
export function familyProjectQuote(state: GameState, projectId: FamilyProjectId): FamilyProjectQuote {
  const family = state.families[FAMILY_ID]; const currentLevel = family.projects[projectId]; const maxLevel = PROJECT_MAX_LEVEL[projectId];
  const cost = familyProjectCost(state, projectId, currentLevel); const contributionCost = 50 * (currentLevel + 1);
  let blockCode: FamilyProjectQuote["blockCode"];
  if (maxLevel !== undefined && currentLevel >= maxLevel) blockCode = "max_level";
  else if (projectId === "martial_hall" && family.projects.training_ground < 2) blockCode = "training_ground_required";
  else if (projectId === "martial_hall" && !Object.values(state.characters).some(person => person.status === "alive" && person.householdRole === "clan_member" && martialTier(person) >= 1)) blockCode = "martial_clan_member_required";
  else if (family.treasury < cost) blockCode = "insufficient_funds";
  else if (family.contributionTreasury < contributionCost) blockCode = "insufficient_contribution";
  return { projectId, currentLevel, maxLevel, cost, contributionCost, canBuild: !blockCode, blockCode };
}
function supportSupplyCost(state: GameState, supplyId: SupportSupplyId): number {
  let discount = expertiseLevel(state, "commerce") >= 10 ? .1 : 0;
  if (supplyId === "farm_tools" && expertiseLevel(state, "agriculture") >= 5) discount += .1;
  if (supplyId === "books" && expertiseLevel(state, "education") >= 5) discount += .1;
  return round2(SUPPLY_COST[supplyId] * (1 - discount));
}
function familyTeacherCapacity(state: GameState): number { return 5 + state.families[FAMILY_ID].projects.academy * 2 + Math.floor(expertiseLevel(state, "education") / 5); }
function servantMonthlyWage(person: CharacterState): number { return Math.max(1, person.servantEmployment?.monthlyWage ?? 1); }
function annualServantWages(state: GameState): number {
  return Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant").reduce((sum, person) => sum + servantMonthlyWage(person) * 12, 0);
}
function monthlyServantWages(state: GameState): number {
  return Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant").reduce((sum, person) => sum + servantMonthlyWage(person), 0);
}
function safeTreasury(state: GameState): number {
  const family = state.families[FAMILY_ID]; const demand = monthlyFoodDemand(state);
  const minimumMonths = populationEmergency(state) ? 18 : 12;
  const missingFood = Math.max(0, demand * minimumMonths - family.food);
  return round2(missingFood * FOOD_MARKET_PRICE + annualServantWages(state) + 20);
}
type MartialTreasuryEffects = { level: number; practice: number; bodyTraining: number; retreat: number; searchDays: number; searchSlots: number; maxArts: number };
function martialTreasuryEffects(state: GameState): MartialTreasuryEffects {
  const cached = effectCache(state); if (cached.treasury) return cached.treasury;
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family) || family.activeStrategy !== "martial") return cached.treasury = { level: 0, practice: 1, bodyTraining: 1, retreat: 1, searchDays: 30, searchSlots: 1, maxArts: 3 };
  const surplus = family.treasury - safeTreasury(state);
  const level = surplus >= 3000 ? 3 : surplus >= 1000 ? 2 : surplus >= 300 ? 1 : 0;
  return cached.treasury = { level, practice: [1, 1.2, 1.35, 1.5][level]!, bodyTraining: [1, 1.2, 1.4, 1.6][level]!, retreat: [1, .925, .875, .825][level]!, searchDays: [30, 26, 22, 19][level]!, searchSlots: [1, 1, 1, 2][level]!, maxArts: 3 + level };
}
function martialLibraryEffects(state: GameState): { body: number; practice: number; breakthroughDiscount: number; inheritance: number; counts: Record<MartialHeritage, number> } {
  const counts: Record<MartialHeritage, number> = { body: 0, technique: 0, breakthrough: 0, inheritance: 0 };
  for (const art of Object.values(state.martialArts)) if (art.heritage) counts[art.heritage] += 1;
  for (const id of Object.keys(counts) as MartialHeritage[]) counts[id] = Math.min(3, counts[id]);
  return { body: 1 + counts.body * .12, practice: 1 + counts.technique * .12, breakthroughDiscount: counts.breakthrough * .04, inheritance: 1 + counts.inheritance * .1, counts };
}
function martialSearchFocus(state: GameState): MartialHeritage {
  const candidate = Object.values(state.characters).filter(person => person.status === "alive" && nextMartialRank(person, state)).sort((a, b) => martialTier(b) - martialTier(a) || b.skills.martialArts + b.attributes.health - a.skills.martialArts - a.attributes.health)[0];
  const library = martialLibraryEffects(state);
  if (!candidate) return (Object.keys(library.counts) as MartialHeritage[]).sort((a, b) => library.counts[a] - library.counts[b])[0]!;
  const target = nextMartialRank(candidate, state)!;
  if (martialTier(candidate) >= 4 && library.counts.breakthrough < 3) return "breakthrough";
  if (target.health - candidate.attributes.health > target.martial - candidate.skills.martialArts && library.counts.body < 3) return "body";
  if (target.martial - candidate.skills.martialArts > target.health - candidate.attributes.health && library.counts.technique < 3) return "technique";
  return (Object.keys(library.counts) as MartialHeritage[]).sort((a, b) => library.counts[a] - library.counts[b])[0]!;
}
function martialSearchDifficulty(state: GameState): "easy" | "medium" | "hard" | "brutal" | undefined {
  const candidate = Object.values(state.characters).filter(person => person.status === "alive" && nextMartialRank(person, state)).sort((a, b) => martialTier(b) - martialTier(a) || b.skills.martialArts + b.attributes.health - a.skills.martialArts - a.attributes.health)[0];
  return candidate ? nextMartialRank(candidate, state)?.difficulty : undefined;
}
function martialArtForNextRank(state: GameState, person: CharacterState): string {
  const requiredDifficulty = nextMartialRank(person, state)?.difficulty ?? "easy";
  const candidates = Object.values(state.martialArts).filter(art => art.difficulty === requiredDifficulty);
  return candidates.sort((a, b) => a.id.localeCompare(b.id))[0]?.id ?? FAMILY_MARTIAL_ART_ID;
}
function investMartialTreasury(state: GameState, events: DomainEvent[]): void {
  if (populationEmergency(state)) return;
  const effects = martialTreasuryEffects(state); if (!effects.level) return;
  const family = state.families[FAMILY_ID]; const surplus = Math.max(0, family.treasury - safeTreasury(state));
  const rate = [0, .02, .04, .06][effects.level]!; const spend = round2(surplus * rate);
  if (spend < 1) return;
  family.treasury = round2(family.treasury - spend);
  events.push(event(state, "MARTIAL_TREASURY_INVESTED", { level: effects.level, rate, spend, practiceMultiplier: effects.practice, bodyTrainingMultiplier: effects.bodyTraining, searchDays: effects.searchDays }));
}
function processResearch(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family) || populationEmergency(state)) return;
  const preferred: FamilyResearchId = family.activeStrategy === "martial" ? "martial" : family.activeStrategy === "education" ? "wellness" : "agriculture";
  const unfinished = (["agriculture", "wellness", "martial"] as FamilyResearchId[]).filter(id => family.research.tracks[id].level < MAX_FAMILY_RESEARCH_LEVEL);
  if (!unfinished.length) return;
  const active = family.research.active;
  const manualSelection = family.research.selectionSource === "manual";
  const commitmentMet = state.clock.totalMonths - (family.research.focusSinceMonth ?? 0) >= 12;
  const focus = manualSelection && active && unfinished.includes(active) ? active
    : active && unfinished.includes(active) && (!commitmentMet || active === preferred) ? active
      : unfinished.includes(preferred) ? preferred
        : [...unfinished].sort((a, b) => family.research.tracks[a].level - family.research.tracks[b].level || family.research.tracks[a].totalXp - family.research.tracks[b].totalXp || a.localeCompare(b))[0]!;
  if (family.research.active !== focus) {
    family.research.active = focus; family.research.selectionSource = "autonomous"; family.research.focusSinceMonth = state.clock.totalMonths;
    events.push(event(state, "FAMILY_RESEARCH_FOCUS_SET", { researchId: focus, autonomous: true }));
    recordDecision(state, events, "steward", "Chuyển hướng nghiên cứu", `${preferred === focus ? "Phù hợp đường lối hiện tại" : `Nhánh ${preferred} đã hoàn thành`}; tiếp tục đầu tư nhánh ${focus}.`);
  }
  const track = family.research.tracks[focus]; if (track.level >= MAX_FAMILY_RESEARCH_LEVEL) return;
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); const rate = .02; const spend = round2(surplus * rate);
  if (spend < 1) return;
  const scholars = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member").sort((a, b) => b.attributes.intelligence - a.attributes.intelligence).slice(0, 3);
  const averageIntelligence = scholars.length ? scholars.reduce((sum, person) => sum + person.attributes.intelligence, 0) / scholars.length : 10;
  const scholarCount = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "scholar").length;
  const quality = 1 + Math.max(0, averageIntelligence - 40) * .01 + expertiseLevel(state, "education") * .03 + state.families[FAMILY_ID].projects.academy * .05 + scholarCount * .05 + vocationalLevel(state, "scholarship") * .03;
  const gained = round2(spend * .3 * quality);
  family.treasury = round2(family.treasury - spend); track.totalXp = round2(track.totalXp + gained); track.xp = round2(track.xp + gained);
  while (track.level < MAX_FAMILY_RESEARCH_LEVEL && track.xp >= researchXpToNext(track.level)) {
    track.xp = round2(track.xp - researchXpToNext(track.level)); track.level += 1;
    events.push(event(state, "FAMILY_RESEARCH_LEVEL_UP", { researchId: focus, level: track.level }));
  }
  if (track.level >= MAX_FAMILY_RESEARCH_LEVEL) track.xp = 0;
  events.push(event(state, "FAMILY_RESEARCH_FUNDED", { researchId: focus, rate, spend, gained, quality }));
}
function processSpecialistProfessions(state: GameState, events: DomainEvent[]): void {
  const traditions: Partial<Record<Exclude<CharacterState["occupation"], undefined>, FamilyVocationalId>> = { scholar: "scholarship", physician: "wellness", trainer: "martial_instruction", artisan: "craftsmanship" };
  const activeTrainers: CharacterState[] = [];
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive" || isPlayerControlled(state, person.id) || person.martialJourney || person.cultivation || !person.occupation) continue;
    const tradition = traditions[person.occupation]; if (!tradition) continue;
    const aptitude = person.occupation === "scholar" ? person.attributes.intelligence : person.occupation === "physician" ? (person.attributes.intelligence + person.attributes.health) / 2 : person.occupation === "trainer" ? (person.skills.martialArts + person.attributes.health) / 2 : (person.attributes.intelligence + person.attributes.health) / 2;
    const xp = grantVocationalTradition(state, events, tradition, 1 + Math.max(0, aptitude - 40) * .02);
    grantContribution(state, person, 1);
    if (person.occupation === "trainer") activeTrainers.push(person);
    events.push(event(state, "SPECIALIST_WORK_COMPLETED", { characterId: person.id, occupation: person.occupation, traditionId: tradition, xp }));
  }
  if (activeTrainers.length && martialHallLevel(state) > 0) {
    const family = state.families[FAMILY_ID];
    const marketCapacity = 30 + family.projects.caravan * 30 + family.branchEstates * 50 + family.reputation * 1.5 + martialHallLevel(state) * 25;
    const potentials = activeTrainers.map(person => ({ person, amount: 8 * (martialTier(person) + 1) ** 2 * (1 + person.attributes.social * .005) }));
    const totalPotential = potentials.reduce((sum, item) => sum + item.amount, 0);
    const revenue = round2(Math.min(marketCapacity, totalPotential));
    if (revenue > 0) {
      family.treasury = round2(family.treasury + revenue);
      const expertiseXp = grantFamilyExpertise(state, events, "commerce", Math.min(12, revenue / 20));
      for (const item of potentials) grantContribution(state, item.person, 1 + revenue * item.amount / Math.max(1, totalPotential) / 20);
      events.push(event(state, "MARTIAL_SERVICE_REVENUE", { revenue, trainers: activeTrainers.length, marketCapacity: round2(marketCapacity), potential: round2(totalPotential), expertiseXp }));
    }
  }
}
function martialJourneyInsight(person: CharacterState): { training: number; requirementDiscount: number } {
  const raw = person.metadata.martialJourneyInsight as Partial<{ training: number; requirementDiscount: number }> | undefined;
  return { training: Math.max(1, Math.min(1.3, Number(raw?.training ?? 1))), requirementDiscount: Math.max(0, Math.min(.12, Number(raw?.requirementDiscount ?? 0))) };
}
function beginMartialJourney(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; if (!fullAutonomy(family) || populationEmergency(state) || family.activeStrategy !== "martial") return;
  if (Object.values(state.characters).some(person => person.martialJourney)) return;
  const candidates = Object.values(state.characters).filter(person => person.status === "alive" && !isPlayerControlled(state, person.id) && martialTier(person) >= 4 && !person.martialRetreat && !person.martialSearch && !person.martialJourney && state.clock.totalMonths - Number(person.metadata.lastMartialJourneyMonth ?? -999) >= 120 && nextMartialRank(person, state));
  const person = candidates.sort((a, b) => (martialTier(b) - martialTier(a)) || (b.skills.martialArts + b.attributes.health - a.skills.martialArts - a.attributes.health) || b.attributes.intelligence - a.attributes.intelligence)[0];
  if (!person) return;
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); const tier = martialTier(person); const rate = tier >= 6 ? .20 : tier >= 5 ? .16 : .12; const expense = round2(surplus * rate);
  if (expense < 200 || foodMonths(state) < 18) return;
  const target = nextMartialRank(person, state)!; const martialGap = Math.max(0, target.martial - person.skills.martialArts); const healthGap = Math.max(0, target.health - person.attributes.health);
  const kind = martialGap > healthGap * 1.5 ? "pilgrimage" : martialGap + healthGap < 120 ? "rivalry" : "expedition";
  const quality = Math.min(2, 1 + Math.log10(Math.max(1, expense / 200)) * .2 + Math.max(0, person.attributes.intelligence - 40) * .005 + person.attributes.luck * .003 + martialHallLevel(state) * .04 + vocationalLevel(state, "martial_instruction") * .03);
  family.treasury = round2(family.treasury - expense); person.martialJourney = { kind, remainingDays: kind === "rivalry" ? 180 : 360, expense, quality }; person.metadata.lastMartialJourneyMonth = state.clock.totalMonths; delete person.martialTrainingArtId; delete person.bodyTraining;
  events.push(event(state, "MARTIAL_JOURNEY_STARTED", { characterId: person.id, kind, expense, rate, quality, targetRank: target.rank }));
  recordDecision(state, events, "steward", "Cử cường giả cầu đạo", `${nameOf(person)} đi ${kind === "pilgrimage" ? "cầu học" : kind === "rivalry" ? "địch luyện" : "lịch luyện"}; chi ${expense} tiền từ phần dư ngân quỹ.` , [person.id]);
}
function completeMartialJourney(state: GameState, person: CharacterState, events: DomainEvent[]): void {
  const journey = person.martialJourney!; const roll = next(state); const excellent = .05 + journey.quality * .08; const good = .32 + journey.quality * .12;
  let martialGain: number; let healthGain: number; let training: number; let discount: number; let result: string;
  if (roll < excellent) { martialGain = 25; healthGain = 15; training = 1.3; discount = .12; result = "đại cơ duyên"; }
  else if (roll < good) { martialGain = 18; healthGain = 10; training = 1.2; discount = .08; result = "danh sư chỉ điểm"; }
  else if (roll < .92) { martialGain = 10; healthGain = 6; training = 1.1; discount = .04; result = "võ đạo lĩnh ngộ"; }
  else { martialGain = 4; healthGain = 2; training = 1.04; discount = .01; result = "trở về bình an"; }
  person.skills.martialArts += martialGain; person.attributes.health += healthGain;
  const prior = martialJourneyInsight(person); person.metadata.martialJourneyInsight = { training: Math.max(prior.training, training), requirementDiscount: Math.max(prior.requirementDiscount, discount) };
  events.push(event(state, "MARTIAL_JOURNEY_COMPLETED", { characterId: person.id, kind: journey.kind, result, expense: journey.expense, quality: journey.quality, martialGain, healthGain, trainingMultiplier: training, requirementDiscount: discount })); delete person.martialJourney;
}
function establishBranchEstate(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const surplus = Math.max(0, family.treasury - safeTreasury(state));
  if (!fullAutonomy(family) || family.branchEstates >= 12 || livingPopulation(state) < 100 + family.branchEstates * 40 || surplus < 1_000 || family.contributionTreasury < 500 * (family.branchEstates + 1)) return;
  const cost = round2(Math.max(500, surplus * .12)); const contributionCost = 500 * (family.branchEstates + 1);
  family.treasury = round2(family.treasury - cost); family.contributionTreasury = round2(family.contributionTreasury - contributionCost); family.branchEstates += 1;
  events.push(event(state, "BRANCH_ESTATE_ESTABLISHED", { estate: family.branchEstates, cost, contributionCost, housingCapacity: housingCapacity(state), farmMultiplier: 1 + family.branchEstates * .08 }));
  recordDecision(state, events, "steward", "Lập chi tộc", `Dân số và ngân quỹ đã đủ; dựng chi tộc thứ ${family.branchEstates}, mở thêm 30 chỗ ở và nền kinh tế mới.`);
}
function beginMartialTournament(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; if (!fullAutonomy(family) || populationEmergency(state) || family.activeStrategy !== "martial" || family.martialTournament || Object.values(state.characters).some(person => person.martialJourney) || (family.lastMartialTournamentMonth !== undefined && state.clock.totalMonths - family.lastMartialTournamentMonth < 60)) return;
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); const participants = Object.values(state.characters).filter(person => person.status === "alive" && !isPlayerControlled(state, person.id) && martialTier(person) >= 2 && !person.martialRetreat && !person.martialSearch).sort((a, b) => martialTier(b) - martialTier(a) || b.skills.martialArts - a.skills.martialArts).slice(0, 3);
  if (surplus < 800 || participants.length === 0 || martialTier(participants[0]!) < 4 || foodMonths(state) < 18) return;
  const expense = round2(surplus * .08); const lead = participants[0]!; const quality = Math.min(2, 1 + Math.log10(Math.max(1, expense / 200)) * .2 + lead.attributes.intelligence * .003 + lead.attributes.luck * .003 + martialHallLevel(state) * .04);
  family.treasury = round2(family.treasury - expense); family.martialTournament = { remainingDays: 180, expense, quality, participantIds: participants.map(person => person.id) }; family.lastMartialTournamentMonth = state.clock.totalMonths;
  events.push(event(state, "MARTIAL_TOURNAMENT_STARTED", { participantIds: family.martialTournament.participantIds, expense, quality }));
  recordDecision(state, events, "steward", "Tham dự võ hội", `Cử ${participants.length} võ giả dự võ hội, chi ${expense} tiền để tìm đối thủ ngang tầm và danh vọng.`, participants.map(person => person.id));
}
function processMartialTournament(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const tournament = family.martialTournament; if (!tournament) return;
  tournament.remainingDays -= 1; if (tournament.remainingDays > 0) return;
  const roll = next(state); const champion = roll < .08 + tournament.quality * .08; const standout = !champion && roll < .42 + tournament.quality * .12;
  const martialGain = champion ? 30 : standout ? 15 : 7; const healthGain = champion ? 16 : standout ? 8 : 3;
  const participants = tournament.participantIds.map(id => state.characters[id]).filter((person): person is CharacterState => person?.status === "alive");
  for (const person of participants) { person.skills.martialArts += martialGain; person.attributes.health += healthGain; if (champion || standout) { const insight = martialJourneyInsight(person); person.metadata.martialJourneyInsight = { training: Math.max(insight.training, champion ? 1.35 : 1.15), requirementDiscount: Math.max(insight.requirementDiscount, champion ? .12 : .04) }; } }
  family.prestige = round2(family.prestige + (champion ? 25 : standout ? 12 : 5)); family.reputation = round2(family.reputation + (champion ? 15 : standout ? 7 : 3));
  events.push(event(state, "MARTIAL_TOURNAMENT_COMPLETED", { participantIds: participants.map(person => person.id), result: champion ? "đoạt quán" : standout ? "dương danh" : "giao thủ hữu ích", expense: tournament.expense, quality: tournament.quality, martialGain, healthGain })); delete family.martialTournament;
}
function beginJianghuExpedition(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; if (!fullAutonomy(family) || populationEmergency(state) || family.jianghuExpedition || family.martialTournament || Object.values(state.characters).some(person => person.martialJourney) || (family.lastJianghuExpeditionMonth !== undefined && state.clock.totalMonths - family.lastJianghuExpeditionMonth < 36)) return;
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); const participants = Object.values(state.characters).filter(person => person.status === "alive" && !isPlayerControlled(state, person.id) && martialTier(person) >= 2 && !person.martialRetreat && !person.martialSearch).sort((a, b) => martialTier(b) - martialTier(a) || b.attributes.health - a.attributes.health).slice(0, 3);
  if (surplus < 500 || participants.length === 0 || foodMonths(state) < 15) return;
  const kind = family.morality >= 60 ? "suppress_bandits" : family.activeStrategy === "prosperity" ? "escort" : "contend";
  const lead = participants[0]!; const expense = round2(surplus * .06); const quality = Math.min(2, 1 + lead.attributes.intelligence * .003 + lead.attributes.luck * .003 + martialTier(lead) * .08 + family.branchEstates * .03);
  family.treasury = round2(family.treasury - expense); family.jianghuExpedition = { kind, remainingDays: 90, expense, quality, participantIds: participants.map(person => person.id) }; family.lastJianghuExpeditionMonth = state.clock.totalMonths;
  events.push(event(state, "JIANGHU_EXPEDITION_STARTED", { kind, participantIds: family.jianghuExpedition.participantIds, expense, quality }));
  recordDecision(state, events, "steward", "Hành tẩu giang hồ", `${kind === "suppress_bandits" ? "Trừ phỉ" : kind === "escort" ? "Hộ tống thương lộ" : "Tranh bá ngoại huyện"}; cử ${participants.length} võ giả, chi ${expense} tiền chuẩn bị.`, participants.map(person => person.id));
}
function processJianghuExpedition(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const expedition = family.jianghuExpedition; if (!expedition) return;
  expedition.remainingDays -= 1; if (expedition.remainingDays > 0) return;
  const participants = expedition.participantIds.map(id => state.characters[id]).filter((person): person is CharacterState => person?.status === "alive"); const roll = next(state); const success = roll < .65 + expedition.quality * .12;
  const multiplier = success ? 1.5 + expedition.quality * .3 : .45; const reward = round2(expedition.expense * multiplier); family.treasury = round2(family.treasury + reward);
  const martialGain = success ? (expedition.kind === "contend" ? 14 : 8) : 3; for (const person of participants) person.skills.martialArts += martialGain;
  if (expedition.kind === "suppress_bandits") { family.reputation = round2(family.reputation + (success ? 8 : 2)); family.morality = round2(family.morality + (success ? 3 : 1)); }
  else if (expedition.kind === "escort") { family.reputation = round2(family.reputation + (success ? 5 : 1)); family.expertise.commerce.totalXp = round2(family.expertise.commerce.totalXp + (success ? 8 : 2)); }
  else { family.prestige = round2(family.prestige + (success ? 8 : 2)); family.morality = round2(Math.max(0, family.morality - (success ? 2 : 1))); }
  events.push(event(state, "JIANGHU_EXPEDITION_COMPLETED", { kind: expedition.kind, participantIds: participants.map(person => person.id), success, expense: expedition.expense, reward, martialGain })); delete family.jianghuExpedition;
}
function holdClanCeremony(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; if (!fullAutonomy(family) || livingPopulation(state) < 30 || (family.lastCeremonyMonth !== undefined && state.clock.totalMonths - family.lastCeremonyMonth < 60)) return;
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); if (surplus < 600 || foodMonths(state) < 15) return;
  const expense = round2(surplus * .05); family.treasury = round2(family.treasury - expense); family.lastCeremonyMonth = state.clock.totalMonths; family.ceremonyUntilMonth = state.clock.totalMonths + 24; family.prestige = round2(family.prestige + expense / 150); family.reputation = round2(family.reputation + expense / 250); family.morality = round2(Math.min(100, family.morality + 3));
  events.push(event(state, "CLAN_CEREMONY_HELD", { expense, untilMonth: family.ceremonyUntilMonth }));
  recordDecision(state, events, "steward", "Đại yến tế tổ", `Chi ${expense} tiền tế tổ, củng cố danh vọng và phúc khí hậu bối trong 24 tháng.`);
}
function projectMultiplier(state: GameState, project: FamilyProjectId): number { return 1 + state.families[FAMILY_ID].projects[project] * 0.1; }
function supplyActive(state: GameState, supply: SupportSupplyId): boolean { return (state.families[FAMILY_ID].activeSupplies[supply] ?? -1) >= state.clock.totalMonths; }
function round2(value: number): number { return Number(value.toFixed(2)); }
function grantContribution(state: GameState, person: CharacterState, amount: number): void {
  person.contributionPoints = round2(person.contributionPoints + amount * 0.7);
  person.totalContributionPoints = round2((person.totalContributionPoints ?? 0) + amount);
  state.families[FAMILY_ID].contributionTreasury = round2(state.families[FAMILY_ID].contributionTreasury + amount * 0.3);
}
const RANK_POWER = { ordinary: [1, 1, 1], body_tempering: [.65, 1.35, 1.1], bone_strengthening: [.4, 1.2, 1.15], strongman: [.25, 1.35, 1.2], hero: [.1, 1.5, 1.3], national_champion: [.06, 1.7, 1.4], grandmaster: [.03, 2, 1.5], great_grandmaster: [.015, 2.4, 1.6], martial_saint: [.005, 3, 1.8], human_immortal: [0, 4, 2] } as const;
const RANK_ORDER = ["ordinary", "body_tempering", "bone_strengthening", "strongman", "hero", "national_champion", "grandmaster", "great_grandmaster", "martial_saint", "human_immortal"] as const;
type MartialMentorship = { traineeIds: Set<CharacterId>; activeMentors: number; capacity: number; multiplier: number; requirementDiscount: number };
type FamilyEffectCache = { month: number; aura?: { death: number; farm: number; practice: number; leader?: CharacterState }; treasury?: MartialTreasuryEffects; mentorship?: MartialMentorship };
const familyEffectCache = new WeakMap<GameState, FamilyEffectCache>();
function effectCache(state: GameState): FamilyEffectCache {
  const cached = familyEffectCache.get(state);
  if (cached?.month === state.clock.totalMonths) return cached;
  const fresh: FamilyEffectCache = { month: state.clock.totalMonths }; familyEffectCache.set(state, fresh); return fresh;
}
function invalidateFamilyEffects(state: GameState): void { familyEffectCache.delete(state); }
function martialMentorship(state: GameState): MartialMentorship {
  const cached = effectCache(state); if (cached.mentorship) return cached.mentorship;
  const mentors = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && person.householdRole === "clan_member" && martialTier(person) >= 2).sort((a, b) => martialTier(b) - martialTier(a) || b.skills.martialArts - a.skills.martialArts);
  const candidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && person.householdRole === "clan_member" && nextMartialRank(person, state));
  const traineeIds = new Set<CharacterId>(); let activeMentors = 0; let capacity = 0;
  for (const mentor of mentors) {
    const slots = mentor.occupation === "trainer" ? 5 : 3; const targetTier = martialTier(mentor) - 2;
    const pupils = candidates.filter(person => !traineeIds.has(person.id) && martialTier(person) === targetTier).sort((a, b) => (b.attributes.martialTalent + b.attributes.health + b.skills.martialArts) - (a.attributes.martialTalent + a.attributes.health + a.skills.martialArts)).slice(0, slots);
    if (!pupils.length) continue;
    activeMentors += 1; capacity += slots; for (const pupil of pupils) traineeIds.add(pupil.id);
  }
  const multiplier = activeMentors >= 6 ? 1.5 : activeMentors >= 3 ? 1.35 : activeMentors >= 1 ? 1.2 : 1;
  const requirementDiscount = activeMentors >= 6 ? .10 : activeMentors >= 3 ? .075 : activeMentors >= 1 ? .05 : 0;
  return cached.mentorship = { traineeIds, activeMentors, capacity, multiplier, requirementDiscount };
}
function housingCapacity(state: GameState): number { const family = state.families[FAMILY_ID]; const level = family.projects.housing; return 60 + 10 * Math.min(level, 5) + 15 * Math.max(0, level - 5) + family.branchEstates * 30; }
function annualSnapshot(state: GameState): FamilyAnnualSnapshot {
  const family = state.families[FAMILY_ID];
  const living = Object.values(state.characters).filter(person => person.status === "alive");
  const cultivators = living.filter(person => person.cultivation).sort((a, b) => cultivationPower(b) - cultivationPower(a));
  const strongestCultivator = cultivators[0]?.cultivation;
  return {
    year: state.clock.year,
    month: state.clock.totalMonths,
    population: living.length,
    clanMembers: living.filter(person => person.householdRole === "clan_member").length,
    servants: living.filter(person => person.householdRole === "servant").length,
    children: living.filter(person => age(person, state.clock.totalMonths) < 16).length,
    capacity: housingCapacity(state),
    treasury: round2(family.treasury),
    food: round2(family.food),
    foodMonths: round2(foodMonths(state)),
    spiritFood: round2(family.spiritFood),
    contributionTreasury: round2(family.contributionTreasury),
    wages: round2(monthlyServantWages(state)),
    reputation: round2(family.reputation),
    prestige: round2(family.prestige),
    martialPeak: living.sort((a, b) => martialTier(b) - martialTier(a))[0]?.martialRank ?? "ordinary",
    ...(strongestCultivator ? { cultivationPeak: { realm: strongestCultivator.realm, layer: strongestCultivator.layer } } : {}),
    visibility: round2(family.immortalPath.visibility),
    favor: round2(family.immortalPath.favor),
  };
}
function recordAnnualSnapshot(state: GameState): void {
  const analytics = state.families[FAMILY_ID].analytics;
  const snapshot = annualSnapshot(state);
  const existing = analytics.annual.findIndex(item => item.year === snapshot.year);
  if (existing >= 0) analytics.annual[existing] = snapshot;
  else analytics.annual.push(snapshot);
  if (analytics.annual.length > MAX_ANNUAL_SNAPSHOTS) analytics.annual.splice(0, analytics.annual.length - MAX_ANNUAL_SNAPSHOTS);
}
function familySuiteCapacity(state: GameState): number { const level = state.families[FAMILY_ID].projects.housing; return level <= 5 ? level : 5 + (level - 5) * 2; }
function familySuiteUsage(state: GameState): number { return state.marriages.filter(marriage => !marriage.endedAtMonth && marriage.requiresFamilySuite).length; }
function autonomousHousingCap(state: GameState): number { return 10 + Math.floor(expertiseLevel(state, "agriculture") / 5) + Math.floor(expertiseLevel(state, "commerce") / 10); }
function marriageCapacity(person: CharacterState): number { const tier = martialTier(person); return tier === 0 ? 1 : tier <= 2 ? 2 : tier === 3 ? 3 : 4; }
function marriageRateMultiplier(tier: number): number { return [1, 1.25, 1.6, 2, 2.3][Math.min(tier, 4)]!; }
type LegacySubject = "health" | "intelligence" | "martialArts";
type UpbringingTrack = "farm" | "trade" | "education" | "martial";
function legacyValue(person: CharacterState, subject: LegacySubject): number { return subject === "martialArts" ? person.skills.martialArts : person.attributes[subject]; }
function legacyBenchmark(state: GameState, person: CharacterState, subject: LegacySubject): number {
  const predecessors = Object.values(state.characters).filter(candidate => candidate.id !== person.id && candidate.householdRole === "clan_member" && candidate.identity.generation < person.identity.generation);
  const top = predecessors.map(candidate => legacyValue(candidate, subject)).sort((a, b) => b - a).slice(0, 3);
  const parents = person.parents.map(id => state.characters[id]).filter((candidate): candidate is CharacterState => Boolean(candidate));
  const parentAverage = parents.length ? parents.reduce((sum, candidate) => sum + legacyValue(candidate, subject), 0) / parents.length : 0;
  const familyAverage = top.length ? top.reduce((sum, value) => sum + value, 0) / top.length : 0;
  return Math.max(10, Math.floor(Math.max(parentAverage, familyAverage) * .65));
}
function youthCatchUpMultiplier(state: GameState, person: CharacterState, subject: LegacySubject): number {
  const years = age(person, state.clock.totalMonths); const current = legacyValue(person, subject);
  if (years < 6 || years >= 20 || current >= legacyBenchmark(state, person, subject)) return 1;
  return 2 + expertiseLevel(state, "education") * .05 + state.families[FAMILY_ID].projects.academy * .1;
}
function familyProsperityMultiplier(state: GameState): number {
  const family = state.families[FAMILY_ID];
  const housingSlack = housingCapacity(state) - livingPopulation(state);
  const housingSecure = housingSlack >= Math.max(5, Math.ceil(housingCapacity(state) * .1));
  const wagesSecure = Object.values(state.characters).every(person => person.status !== "alive" || person.householdRole !== "servant" || (person.servantEmployment?.unpaidWageMonths ?? 0) === 0);
  if (!housingSecure || !wagesSecure || foodMonths(state) < 12) return 1;
  return foodMonths(state) >= 24 ? 1.4 : 1.2;
}
function youthNaturalMultiplier(state: GameState, person: CharacterState): number {
  if (age(person, state.clock.totalMonths) >= 20) return 1;
  const ceremonyBonus = state.families[FAMILY_ID].ceremonyUntilMonth !== undefined && state.clock.totalMonths <= state.families[FAMILY_ID].ceremonyUntilMonth ? 1.05 : 1;
  return familyProsperityMultiplier(state) * researchMultiplier(state, "wellness") * (1 + vocationalLevel(state, "wellness") * .02) * ceremonyBonus;
}
function martialLegacyMultiplier(state: GameState, person: CharacterState): number {
  return martialTier(person) < Math.max(0, RANK_ORDER.indexOf(state.families[FAMILY_ID].lineage.highestMartialRank)) ? 1.25 : 1;
}
type MartialBirthBlessing = { strongestTier: number; healthBonus: number; talentBonus: number; startAge: number; healthInterval: number; martialInterval: number; awakeningHealth: number; awakeningMartial: number; foundation?: { id: string; chance: number; health: number; martial: number } };
function martialBirthBlessing(person: CharacterState): MartialBirthBlessing | undefined {
  const blessing = person.metadata.martialBirthBlessing as Partial<MartialBirthBlessing> | undefined;
  return blessing?.startAge && blessing.healthInterval && blessing.martialInterval && blessing.awakeningHealth && blessing.awakeningMartial ? blessing as MartialBirthBlessing : undefined;
}
function processMartialBloodlineUpbringing(state: GameState): void {
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive") continue;
    const blessing = martialBirthBlessing(person); if (!blessing) continue;
    const ageMonths = state.clock.totalMonths - person.identity.birthMonth;
    if (ageMonths < blessing.startAge * 12 || ageMonths >= 16 * 12) continue;
    const trainingMonths = ageMonths - blessing.startAge * 12;
    const healthTarget = blessing.foundation?.health ?? blessing.awakeningHealth; const martialTarget = blessing.foundation?.martial ?? blessing.awakeningMartial;
    if (trainingMonths > 0 && trainingMonths % blessing.healthInterval === 0 && person.attributes.health < healthTarget) person.attributes.health += 1;
    if (trainingMonths > 0 && trainingMonths % blessing.martialInterval === 0 && person.skills.martialArts < martialTarget) person.skills.martialArts += 1;
  }
}
function processComingOfAge(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive" || person.householdRole !== "clan_member" || person.flags.cameOfAge || age(person, state.clock.totalMonths) < 16) continue;
    const gaps = {
      farm: legacyBenchmark(state, person, "health") - person.attributes.health,
      trade: legacyBenchmark(state, person, "intelligence") - person.attributes.intelligence,
      education: legacyBenchmark(state, person, "intelligence") - person.attributes.intelligence,
      martial: legacyBenchmark(state, person, "martialArts") - person.skills.martialArts,
    };
    const strategyTrack: Record<FamilyStrategy, UpbringingTrack> = { survival: "farm", prosperity: "trade", education: "education", martial: "martial" };
    const track = autonomyEnabled(family) ? strategyTrack[family.activeStrategy] : (Object.entries(gaps).sort((a, b) => b[1] - a[1])[0]?.[0] as UpbringingTrack ?? "farm");
    const improve = (subject: LegacySubject, maximum: number) => {
      const current = legacyValue(person, subject); const gain = Math.max(0, Math.min(maximum, legacyBenchmark(state, person, subject) - current));
      if (subject === "martialArts") person.skills.martialArts += gain; else person.attributes[subject] += gain;
      return gain;
    };
    const educationLevel = expertiseLevel(state, "education");
    const educationFoundation = educationLevel >= 10 ? 5 : educationLevel >= 5 ? 2 : 0;
    const lineageFoundation = Math.min(3, Math.max(0, RANK_ORDER.indexOf(family.lineage.highestMartialRank)));
    const healthGain = track === "farm" ? improve("health", 3 + educationFoundation) : track === "martial" ? improve("health", 2 + educationFoundation) : improve("health", 1 + Math.floor(educationFoundation / 2));
    const intelligenceGain = track === "trade" || track === "education" ? improve("intelligence", 3 + educationFoundation) : improve("intelligence", 1 + Math.floor(educationFoundation / 2));
    const martialGain = track === "martial" ? improve("martialArts", 3 + educationFoundation + lineageFoundation) : track === "education" ? improve("martialArts", 1 + Math.floor(educationFoundation / 2) + lineageFoundation) : 0;
    const blessing = martialBirthBlessing(person);
    const bloodlineHealthTarget = blessing?.foundation?.health ?? blessing?.awakeningHealth ?? 0;
    const bloodlineMartialTarget = blessing?.foundation?.martial ?? blessing?.awakeningMartial ?? 0;
    const bloodlineHealthGain = blessing ? Math.max(0, bloodlineHealthTarget - person.attributes.health) : 0;
    const bloodlineMartialGain = blessing ? Math.max(0, bloodlineMartialTarget - person.skills.martialArts) : 0;
    if (blessing) { person.attributes.health += bloodlineHealthGain; person.skills.martialArts += bloodlineMartialGain; }
    person.flags.cameOfAge = true; person.metadata.upbringingTrack = track;
    person.occupation = track === "farm" || track === "martial" ? "farmer" : "trader";
    person.occupationSource = "upbringing";
    events.push(event(state, "CHARACTER_CAME_OF_AGE", { characterId: person.id, track, healthGain, intelligenceGain, martialGain, bloodlineHealthGain, bloodlineMartialGain, inheritedFoundation: blessing?.foundation?.id, educationFoundation, lineageFoundation, healthBenchmark: legacyBenchmark(state, person, "health"), intelligenceBenchmark: legacyBenchmark(state, person, "intelligence"), martialBenchmark: legacyBenchmark(state, person, "martialArts") }));
  }
}
function martialAuraBonus(tier: number): { farm: number; death: number } {
  const farm = [0, .05, .10, .40 / 3, .15, .50 / 3, .55 / 3, .20, .65 / 3, .70 / 3][Math.max(0, Math.min(9, tier))]!;
  const death = [0, .10 / 3, .20 / 3, .10, .40 / 3, .15, .50 / 3, .50 / 3, .50 / 3, .50 / 3][Math.max(0, Math.min(9, tier))]!;
  return { farm, death };
}
function familyMartialAura(state: GameState): { death: number; farm: number; practice: number; leader?: CharacterState } {
  const cached = effectCache(state); if (cached.aura) return cached.aura;
  const leader = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member").sort((a, b) => (RANK_ORDER.indexOf(b.martialRank) - RANK_ORDER.indexOf(a.martialRank)) || (b.skills.martialArts - a.skills.martialArts) || (b.attributes.health - a.attributes.health))[0];
  const rank = leader?.martialRank ?? "ordinary";
  const tier = RANK_ORDER.indexOf(rank); const bonus = martialAuraBonus(tier);
  return cached.aura = { leader, death: 1 - bonus.death, farm: 1 + bonus.farm, practice: 1 + bonus.farm };
}
function recordDecision(state: GameState, events: DomainEvent[], decidedBy: "leader" | "steward", action: string, reason: string, characterIds?: CharacterId[]): void {
  const family = state.families[FAMILY_ID];
  family.decisionLog.push({ month: state.clock.totalMonths, day: state.clock.day, decidedBy, action, reason, characterIds });
  if (family.decisionLog.length > 50) family.decisionLog.splice(0, family.decisionLog.length - 50);
  events.push(event(state, "AUTONOMOUS_DECISION", { decidedBy, action, reason, characterIds }));
}
function reviewAutonomousStrategy(state: GameState, events: DomainEvent[], force = false): void {
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family) || (!force && state.clock.totalMonths % 3 !== 0)) return;
  if (populationEmergency(state)) {
    if (family.activeStrategy !== "survival") { family.activeStrategy = "survival"; family.autonomousStrategySinceMonth = state.clock.totalMonths; events.push(event(state, "FAMILY_STRATEGY_CHANGED", { strategy: "survival", autonomous: true, populationEmergency: true })); }
    recordDecision(state, events, "leader", "Ổn định nhân khẩu", `Dân số chỉ còn ${livingPopulation(state)} người; ưu tiên kho 18 tháng, hôn phối và sinh sản trước mọi kế hoạch khác.`);
    return;
  }
  const storedFoodMonths = foodMonths(state);
  const pupilsNeedTeaching = Object.values(state.characters).filter(person => person.status === "alive" && age(person, state.clock.totalMonths) < 16 && person.contributionPoints > 0);
  const hasTeacher = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && person.attributes.intelligence >= 40 && person.attributes.health >= 40);
  const hasMartialCandidate = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && person.skills.martialArts >= 10 && person.attributes.health >= 25);
  const reserve = safeTreasury(state); const surplus = family.treasury - reserve;
  const economicFoundation = family.projects.farmland >= 1 && family.projects.caravan >= 1;
  const scores: Record<FamilyStrategy, number> = {
    survival: storedFoodMonths < 12 ? 200 + (12 - storedFoodMonths) * 20 : storedFoodMonths < 15 ? 45 : 5,
    prosperity: surplus < 200 ? 100 + Math.max(0, 200 - surplus) * .1 : !economicFoundation ? 85 : 25,
    education: pupilsNeedTeaching.length && hasTeacher ? 45 + Math.min(40, pupilsNeedTeaching.length * 3) : 10,
    martial: hasMartialCandidate && storedFoodMonths >= 15 && surplus >= 300 && economicFoundation ? 65 + Math.min(30, Math.log10(Math.max(1, surplus)) * 8) : 0,
  };
  const strategy = (Object.keys(scores) as FamilyStrategy[]).sort((a, b) => scores[b] - scores[a])[0]!;
  const reason = strategy === "survival" ? `Kho ${storedFoodMonths.toFixed(1)} tháng cần được bảo vệ.`
    : strategy === "prosperity" ? `Vốn dư ${round2(Math.max(0, surplus))}; cần củng cố dòng tiền và nền kinh tế.`
      : strategy === "education" ? `${pupilsNeedTeaching.length} trẻ cần học và đã có người đủ điều kiện dạy.`
        : `Kho ${storedFoodMonths.toFixed(1)} tháng, vốn dư ${round2(surplus)}; đủ sức theo đuổi trụ cột võ đạo.`;
  if (family.activeStrategy === strategy) return;
  const since = family.autonomousStrategySinceMonth ?? 0;
  const commitment = state.clock.totalMonths < 720 ? 36 : 60;
  const emergencySwitch = strategy === "survival" && storedFoodMonths < 10;
  if (!emergencySwitch && state.clock.totalMonths - since < commitment) return;
  if (!emergencySwitch && scores[strategy] < scores[family.activeStrategy] + 20) return;
  family.activeStrategy = strategy;
  family.autonomousStrategySinceMonth = state.clock.totalMonths;
  events.push(event(state, "FAMILY_STRATEGY_CHANGED", { strategy, autonomous: true }));
  recordDecision(state, events, "leader", "Đổi đường lối gia tộc", reason);
}
function farmYield(health: number): number {
  const efficiencyTier = health > 100 ? 4 : health > 50 ? 3 : 2;
  return Math.max(3, Math.round(3 * (1 + attributeBonus(health) * efficiencyTier)));
}
function farmYieldFor(state: GameState, farmer: CharacterState): number {
  const family = state.families[FAMILY_ID];
  const healthMultiplier = Math.max(.25, 1 - conditionBurden(farmer) * .12 - (farmer.pregnancy ? .15 : 0));
  return Math.round(farmYield(farmer.attributes.health) * healthMultiplier * policyMultiplier(state, "survival") * projectMultiplier(state, "farmland") * RANK_POWER[farmer.martialRank][1] * familyMartialAura(state).farm * (supplyActive(state, "farm_tools") ? 1.15 : 1) * (1 + stewardManagementBonus(state)) * (1 + expertiseLevel(state, "agriculture") * .015) * researchMultiplier(state, "agriculture") * (1 + family.branchEstates * .08));
}
function requiredMonthlyFoodOutput(state: GameState): number {
  const family = state.families[FAMILY_ID]; const demand = monthlyFoodDemand(state);
  const targetMonths = foodReserveTargetMonths(state);
  const recoveryMonths = foodMonths(state) < 6 ? 3 : 12;
  return demand + Math.max(0, demand * targetMonths - family.food) / recoveryMonths;
}
function selectRequiredFarmers(state: GameState, candidates: CharacterState[]): CharacterState[] {
  const sorted = [...candidates].sort((a, b) => farmYieldFor(state, b) - farmYieldFor(state, a) || b.attributes.health - a.attributes.health);
  const target = requiredMonthlyFoodOutput(state); const selected: CharacterState[] = []; let output = 0;
  for (const person of sorted) { if (output >= target && selected.length > 0) break; selected.push(person); output += farmYieldFor(state, person); }
  return selected;
}
function selectStewards(state: GameState): { steward?: CharacterState; coSteward?: CharacterState } {
  const family = state.families[FAMILY_ID];
  const candidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && person.householdRole === "clan_member" && person.id !== family.leaderId && person.id !== family.coLeaderId)
    .sort((a, b) => (b.attributes.intelligence - a.attributes.intelligence) || (b.attributes.health - a.attributes.health) || (b.skills.martialArts - a.skills.martialArts));
  const steward = candidates[0];
  const coSteward = steward && candidates[1]?.attributes.intelligence === steward.attributes.intelligence ? candidates[1] : undefined;
  return { steward, coSteward };
}
function autonomousMartialFocus(state: GameState, excludedIds = new Set<CharacterId | undefined>()): CharacterState | undefined {
  const family = state.families[FAMILY_ID]; const current = family.autonomousMartialFocusId ? state.characters[family.autonomousMartialFocusId] : undefined;
  if (current?.status === "alive" && current.householdRole === "clan_member" && !current.cultivation && !excludedIds.has(current.id) && nextMartialRank(current, state)) return current;
  const candidates = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member" && isAdult(person, state.clock.totalMonths) && !person.cultivation && !excludedIds.has(person.id) && nextMartialRank(person, state));
  const selected = candidates.sort((a, b) => {
    const tierGap = martialTier(b) - martialTier(a); if (tierGap) return tierGap;
    const aTarget = nextMartialRank(a, state)!; const bTarget = nextMartialRank(b, state)!;
    const aCompletion = Math.min(1, a.attributes.health / aTarget.health) + Math.min(1, a.skills.martialArts / aTarget.martial);
    const bCompletion = Math.min(1, b.attributes.health / bTarget.health) + Math.min(1, b.skills.martialArts / bTarget.martial);
    return bCompletion - aCompletion || b.attributes.martialTalent - a.attributes.martialTalent;
  })[0];
  if (selected) family.autonomousMartialFocusId = selected.id; else delete family.autonomousMartialFocusId;
  return selected;
}
function selectMartialSeeds(state: GameState, excludedIds: Set<CharacterId | undefined>, limit = 3): CharacterId[] {
  const candidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !excludedIds.has(person.id));
  const viable = candidates.filter(person => person.attributes.health >= 30);
  const pool = viable.length >= 3 ? viable : candidates;
  const focus = fullAutonomy(state.families[FAMILY_ID]) ? autonomousMartialFocus(state, excludedIds) : undefined;
  return pool.sort((a, b) => Number(b.id === focus?.id) - Number(a.id === focus?.id) || (martialTier(b) - martialTier(a)) || (b.skills.martialArts - a.skills.martialArts) || (b.attributes.health - a.attributes.health) || (b.contributionPoints - a.contributionPoints) || (b.attributes.martialTalent - a.attributes.martialTalent)).slice(0, limit).map(person => person.id);
}
function martialCohortLimit(state: GameState): number {
  const adults = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths)).length;
  const highestTier = Math.max(0, ...Object.values(state.characters).filter(person => person.status === "alive").map(person => RANK_ORDER.indexOf(person.martialRank)));
  return Math.min(18, Math.ceil(adults * .5) + highestTier * 2);
}
function syncStewards(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!autonomyEnabled(family)) return;
  const selected = selectStewards(state);
  if (family.stewardId === selected.steward?.id && family.coStewardId === selected.coSteward?.id) return;
  if (selected.steward) family.stewardId = selected.steward.id; else delete family.stewardId;
  if (selected.coSteward) family.coStewardId = selected.coSteward.id; else delete family.coStewardId;
  events.push(event(state, "STEWARD_ASSIGNED", { stewardId: selected.steward?.id, coStewardId: selected.coSteward?.id }));
}
function processStewardAssignments(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!autonomyEnabled(family) || !family.stewardId) return;
  const martialMode = fullAutonomy(family) && family.activeStrategy === "martial";
  const storedFoodMonths = foodMonths(state);
  const focus = fullAutonomy(family) ? autonomousMartialFocus(state, new Set([family.stewardId, family.coStewardId])) : undefined;
  const reservedForMartial = martialMode ? new Set(selectMartialSeeds(state, new Set([family.stewardId, family.coStewardId]), martialCohortLimit(state))) : new Set<CharacterId>(focus ? [focus.id] : []);
  const children = Object.values(state.characters).filter(person => person.status === "alive" && age(person, state.clock.totalMonths) < 16 && person.contributionPoints > 0);
  const teacherCandidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !isPlayerControlled(state, person.id) && !person.cultivation && !reservedForMartial.has(person.id) && person.id !== family.stewardId && person.id !== family.coStewardId && (fullAutonomy(family) || (person.id !== family.leaderId && person.id !== family.coLeaderId)) && person.attributes.intelligence >= 40 && person.attributes.health >= 40)
    .sort((a, b) => b.attributes.intelligence - a.attributes.intelligence || b.attributes.health - a.attributes.health);
  const teacherCapacity = familyTeacherCapacity(state);
  const teachers = storedFoodMonths >= 6 ? teacherCandidates.slice(0, Math.ceil(children.length / teacherCapacity)) : [];
  const teacherIds = new Set(teachers.map(person => person.id));
  for (const teacher of teachers) { teacher.occupation = "teacher"; teacher.occupationSource = "steward"; }
  if (storedFoodMonths < 6) state.teachingAssignments = [];
  else {
    state.teachingAssignments = state.teachingAssignments.filter(item => teacherIds.has(item.teacherId) && children.some(child => child.id === item.studentId));
    for (let index = 0; index < children.length; index += 1) {
      const student = children[index]!;
      if (state.teachingAssignments.some(item => item.studentId === student.id)) continue;
      const teacher = teachers[Math.floor(index / teacherCapacity)];
      if (!teacher) break;
      state.teachingAssignments.push({ teacherId: teacher.id, studentId: student.id, literatureProgress: 0, martialProgress: 0, intelligenceExamPreparation: 0, martialExamPreparation: 0 });
      events.push(event(state, "STEWARD_ENROLLED_STUDENT", { teacherId: teacher.id, studentId: student.id }));
    }
  }
  const protectedIds = new Set([family.stewardId, family.coStewardId, controlledCharacterId(state), ...teacherIds]);
  if (!fullAutonomy(family)) { protectedIds.add(family.leaderId); if (family.coLeaderId) protectedIds.add(family.coLeaderId); }
  const assignedIds: CharacterId[] = [];
  const martialSeeds = selectMartialSeeds(state, protectedIds);
  const martialCohort = selectMartialSeeds(state, protectedIds, martialCohortLimit(state));
  const candidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !person.cultivation && !protectedIds.has(person.id));
  const productiveCandidates = martialMode && storedFoodMonths >= 24 ? candidates.filter(person => !martialCohort.includes(person.id)) : candidates;
  const farmerIds = new Set(selectRequiredFarmers(state, productiveCandidates).map(person => person.id));
  const specialistPool = productiveCandidates.filter(person => !farmerIds.has(person.id));
  const takeSpecialists = (count: number, score: (person: CharacterState) => number, minimum: number) => specialistPool.filter(person => score(person) >= minimum).sort((a, b) => score(b) - score(a)).slice(0, count);
  const specialistOccupations = new Map<CharacterId, CharacterState["occupation"]>();
  const consume = (people: CharacterState[], occupation: CharacterState["occupation"]) => { for (const person of people) { specialistOccupations.set(person.id, occupation); const index = specialistPool.indexOf(person); if (index >= 0) specialistPool.splice(index, 1); } };
  consume(takeSpecialists(Math.min(5, family.projects.academy + Math.floor(livingPopulation(state) / 60)), person => person.attributes.intelligence, 35), "scholar");
  consume(takeSpecialists(family.projects.clinic >= 1 ? Math.max(1, Math.floor(livingPopulation(state) / 25)) : 0, person => (person.attributes.intelligence + person.attributes.health) / 2, 35), "physician");
  consume(takeSpecialists(martialHallLevel(state) >= 1 ? Math.max(1, Math.ceil(Object.values(state.characters).filter(person => person.status === "alive" && martialTier(person) >= 2).length / 4)) : 0, person => (person.skills.martialArts + person.attributes.health) / 2, 25), "trainer");
  consume(takeSpecialists(family.projects.farmland + family.projects.caravan >= 2 ? Math.min(3, 1 + Math.floor(livingPopulation(state) / 50)) : 0, person => (person.attributes.intelligence + person.attributes.health) / 2, 30), "artisan");
  const traderTarget = family.activeStrategy === "prosperity" ? Math.max(1, Math.ceil(livingPopulation(state) / 3)) : family.activeStrategy === "martial" ? Math.max(1, Math.ceil(livingPopulation(state) / 8)) : Math.max(1, Math.ceil(livingPopulation(state) / 12));
  const traderIds = new Set(specialistPool.sort((a, b) => b.attributes.intelligence - a.attributes.intelligence || b.skills.commerce - a.skills.commerce).slice(0, traderTarget).map(person => person.id));
  for (const person of Object.values(state.characters)) {
    if (!isAdult(person, state.clock.totalMonths) || person.cultivation || protectedIds.has(person.id)) continue;
    const martialTarget = martialMode && martialSeeds.includes(person.id) ? nextMartialRank(person, state) : undefined;
    const qualifiedArtisan = family.projects.farmland + family.projects.caravan >= 2 && person.attributes.intelligence >= 30 && person.attributes.health >= 30;
    const assignedOccupation = martialMode && martialCohort.includes(person.id) ? "cultivator" : martialTarget && person.attributes.health < martialTarget.health ? "cultivator" : farmerIds.has(person.id) ? "farmer" : specialistOccupations.get(person.id) ?? (traderIds.has(person.id) ? "trader" : qualifiedArtisan ? "artisan" : "farmer");
    if (person.occupation === assignedOccupation && person.occupationSource === "steward") continue;
    person.occupation = assignedOccupation;
    person.occupationSource = "steward";
    assignedIds.push(person.id);
  }
  if (assignedIds.length) {
    events.push(event(state, "STEWARD_ASSIGNED_WORK", { stewardId: family.stewardId, occupation: martialMode ? "martial" : "balanced", characterIds: assignedIds, farmerCount: farmerIds.size, foodMonths: storedFoodMonths }));
    recordDecision(state, events, "steward", `Phân công ${martialMode ? "võ bị" : "nông vụ cân bằng"}`, `Kho hiện có ${storedFoodMonths.toFixed(1)} tháng thức ăn; cần ${farmerIds.size} người làm nông.`, assignedIds);
  }
}
type ServantFocus = "farm" | "trade" | "education" | "martial";
function servantFocusForStrategy(strategy: FamilyStrategy): ServantFocus {
  return strategy === "prosperity" ? "trade" : strategy === "education" ? "education" : strategy === "martial" ? "martial" : "farm";
}
function servantPriceForStrategy(state: GameState): number {
  const target: Record<FamilyStrategy, number> = { survival: 3, prosperity: 5, education: 10, martial: 6 };
  const family = state.families[FAMILY_ID];
  for (let price = target[family.activeStrategy]; price >= 1; price -= 1) {
    const projectedReserve = (monthlyFoodDemand(state) + 1) * 6 * FOOD_MARKET_PRICE
      + annualServantWages(state) + 12 + 20;
    if (family.treasury - price >= projectedReserve) return price;
  }
  return 0;
}
function autonomousLaborPlan(state: GameState): { demand: number; supply: number; farmers: number; teachers: number; traders: number; development: number } {
  const family = state.families[FAMILY_ID];
  const adults = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !person.cultivation);
  const managed = adults.filter(person => person.id !== family.stewardId && person.id !== family.coStewardId);
  const farmerCandidates = managed.filter(person => person.occupation !== "teacher");
  const farmers = selectRequiredFarmers(state, farmerCandidates).length;
  const children = Object.values(state.characters).filter(person => person.status === "alive" && age(person, state.clock.totalMonths) < 16 && person.contributionPoints > 0).length;
  const teacherCapacity = familyTeacherCapacity(state);
  const teachers = children > 0 && foodMonths(state) >= 6 && adults.some(person => person.attributes.intelligence >= 40 && person.attributes.health >= 40) ? Math.ceil(children / teacherCapacity) : 0;
  const traders = family.activeStrategy === "prosperity" ? Math.max(1, Math.ceil(livingPopulation(state) / 3)) : foodMonths(state) >= 12 ? 1 : 0;
  const development = family.activeStrategy === "martial" && foodMonths(state) >= 12 ? selectMartialSeeds(state, new Set([family.stewardId, family.coStewardId]), martialCohortLimit(state)).length : 0;
  return { demand: farmers + teachers + traders + development, supply: managed.length, farmers, teachers, traders, development };
}
function createServant(state: GameState, price: number, focus?: ServantFocus): CharacterState {
  const gender = chance(state, 0.5) ? "male" : "female";
  const id = `servant-${state.clock.totalMonths}-${state.rng.cursor}`;
  const person = makeCharacter(state, { id, firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE), gender, generation: 0, age: int(state, 16, 40) });
  const base = 5 + price * 3; const rollAttribute = () => int(state, base, base + 5);
  person.householdRole = "servant"; person.identity.familyName = pick(state, OUTSIDER_FAMILY_NAMES);
  person.attributes.intelligence = rollAttribute(); person.attributes.health = rollAttribute();
  if (focus === "farm") person.attributes.health += 6;
  if (focus === "trade") { person.attributes.intelligence += 6; person.skills.commerce += price * 2; }
  if (focus === "education") { person.attributes.intelligence += 8; person.attributes.health += 4; person.skills.literacy += price * 2; }
  if (focus === "martial") { person.attributes.health += 8; person.attributes.martialTalent += price; person.skills.martialArts += price; }
  person.servantEmployment = { hiredAtMonth: state.clock.totalMonths, hiringPrice: price, monthlyWage: 1, contractKind: "household", unpaidWageMonths: 0, citizenshipRequestStatus: "none" };
  return person;
}
function highestLivingClanMartialTier(state: GameState): number {
  return Math.max(0, ...Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member").map(martialTier));
}
function martialRetainerAvailability(state: GameState, rank: MartialRank): { signingCost: number; monthlyWage: number } | undefined {
  const targetTier = RANK_ORDER.indexOf(rank); const contract = MARTIAL_RETAINER_CONTRACTS[rank];
  return contract && targetTier >= 1 && targetTier <= highestLivingClanMartialTier(state) - 1 ? contract : undefined;
}
function createMartialRetainer(state: GameState, rank: MartialRank, contract: { signingCost: number; monthlyWage: number }): CharacterState {
  const gender = chance(state, .5) ? "male" : "female"; const id = `retainer-${state.clock.totalMonths}-${state.rng.cursor}`;
  const person = makeCharacter(state, { id, firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE), gender, generation: 0, age: int(state, 22, 45) });
  const rankRequirements = MARTIAL_RANKS.find(item => item.rank === rank)!;
  person.householdRole = "servant"; person.identity.familyName = pick(state, OUTSIDER_FAMILY_NAMES); person.martialRank = rank;
  person.attributes.health = rankRequirements.health + int(state, 0, Math.max(5, Math.floor(rankRequirements.health * .08)));
  person.skills.martialArts = rankRequirements.martial + int(state, 0, Math.max(5, Math.floor(rankRequirements.martial * .08)));
  person.attributes.martialTalent = Math.max(person.attributes.martialTalent, 20 + martialTier(person) * 8);
  person.occupation = "trainer"; person.occupationSource = "manual";
  person.servantEmployment = { hiredAtMonth: state.clock.totalMonths, hiringPrice: contract.signingCost, monthlyWage: contract.monthlyWage, contractKind: "martial_retainer", unpaidWageMonths: 0, citizenshipRequestStatus: "none" };
  return person;
}
type AutonomousProjectCandidate = { projectId: FamilyProjectId; priority: number; reason: string };
export type AutonomousProjectPlanItem = AutonomousProjectCandidate & FamilyProjectQuote & {
  canBuildAutonomously: boolean;
  autonomyBlockCode?: FamilyProjectQuote["blockCode"] | "housing_policy_cap" | "project_level_cap" | "reserve_protected";
};
export type AutonomousProjectPlan = { reserve: number; surplus: number; slots: number; candidates: AutonomousProjectPlanItem[] };
function institutionTarget(population: number): number {
  if (population >= 120) return 5;
  if (population >= 75) return 4;
  if (population >= 45) return 3;
  if (population >= 30) return 2;
  return population >= 15 ? 1 : 0;
}
function economicProjectTarget(population: number): number {
  if (population >= 120) return 5;
  if (population >= 75) return 4;
  if (population >= 45) return 3;
  if (population >= 30) return 2;
  return 1;
}
function trainingProjectTarget(population: number, peakTier: number): number {
  if (population < 20 && peakTier < 1) return 0;
  if (population >= 120) return 5;
  if (population >= 75) return 4;
  if (population >= 45) return 3;
  if (population >= 30) return 2;
  return 1;
}
function martialHallTarget(population: number, peakTier: number): number {
  if (population < 20 || peakTier < 1) return 0;
  if (population >= 75 && peakTier >= 3) return 3;
  if (population >= 45 && peakTier >= 2) return 2;
  return 1;
}
function autonomousProjectCap(state: GameState, projectId: FamilyProjectId): number {
  const population = livingPopulation(state); const peakTier = highestLivingClanMartialTier(state);
  if (projectId === "housing") return autonomousHousingCap(state);
  if (projectId === "academy" || projectId === "clinic") return institutionTarget(population);
  if (projectId === "training_ground") return trainingProjectTarget(population, peakTier);
  if (projectId === "martial_hall") return martialHallTarget(population, peakTier);
  return economicProjectTarget(population);
}
function autonomousProjectCandidates(state: GameState): AutonomousProjectCandidate[] {
  const family = state.families[FAMILY_ID]; const population = livingPopulation(state);
  const candidates = new Map<FamilyProjectId, AutonomousProjectCandidate>();
  const offer = (projectId: FamilyProjectId, priority: number, reason: string) => {
    if (family.projects[projectId] >= autonomousProjectCap(state, projectId)) return;
    const prior = candidates.get(projectId);
    if (!prior || priority > prior.priority) candidates.set(projectId, { projectId, priority, reason });
  };
  const wantsAdditionalHousehold = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && martialTier(person) >= 1 && activeSpouses(state, person).length > 0 && activeSpouses(state, person).length < marriageCapacity(person));
  const housingNeeded = population >= housingCapacity(state) - 5 || (wantsAdditionalHousehold && familySuiteUsage(state) >= familySuiteCapacity(state));
  if (housingNeeded) offer("housing", 1_000, "Dân số hoặc số gia thất đang chạm sức chứa an toàn.");
  if (family.projects.farmland < 1) offer("farmland", 990, "Cần nền sản xuất lương thực tối thiểu trước đầu tư chuyên sâu.");
  if (family.projects.caravan < 1) offer("caravan", 980, "Cần tuyến thương mại tối thiểu để tạo dòng tiền.");
  if (population >= 15 && family.projects.academy < 1) offer("academy", 970, "Dân số đã đủ lớn để dựng nền giáo dục.");
  if (population >= 15 && family.projects.clinic < 1) offer("clinic", 960, "Dân số đã đủ lớn để dựng nền y tế.");
  const target = institutionTarget(population);
  if (family.projects.academy < target) offer("academy", 930 + (target - family.projects.academy) * 5, `Quy mô ${population} người cần Học đường cấp ${target}.`);
  if (family.projects.clinic < target) offer("clinic", 920 + (target - family.projects.clinic) * 5, `Quy mô ${population} người cần Dược phòng cấp ${target}.`);
  const portfolios: Record<FamilyStrategy, FamilyProjectId[]> = {
    survival: ["farmland", "clinic", "caravan", "academy"],
    prosperity: ["caravan", "academy", "farmland", "clinic"],
    education: ["academy", "clinic", "caravan", "farmland"],
    martial: ["training_ground", "martial_hall", "clinic", "caravan", "academy", "farmland"],
  };
  portfolios[family.activeStrategy].forEach((projectId, index) => offer(projectId, 850 - index * 20, `Danh mục bổ trợ cho đường lối ${family.activeStrategy}.`));
  const reserve = safeTreasury(state); const surplus = Math.max(0, family.treasury - reserve);
  if (surplus >= Math.max(500, reserve)) {
    for (const projectId of ["farmland", "caravan", "academy", "training_ground", "martial_hall", "clinic"] as FamilyProjectId[]) {
      const cap = autonomousProjectCap(state, projectId);
      if (family.projects[projectId] < cap) offer(projectId, 600 + (cap - family.projects[projectId]) * 3, "Gia tộc dư vốn; hoàn thiện cơ nghiệp phù hợp với quy mô hiện tại.");
    }
  }
  return [...candidates.values()].sort((a, b) => b.priority - a.priority || family.projects[a.projectId] - family.projects[b.projectId] || a.projectId.localeCompare(b.projectId));
}
export function autonomousProjectPlan(state: GameState): AutonomousProjectPlan {
  const family = state.families[FAMILY_ID]; const reserve = safeTreasury(state); const surplus = Math.max(0, family.treasury - reserve);
  const slots = surplus >= Math.max(2_000, reserve * 3) ? 2 : 1;
  const candidates = autonomousProjectCandidates(state).map(candidate => {
    const quote = familyProjectQuote(state, candidate.projectId);
    const cap = autonomousProjectCap(state, candidate.projectId);
    const autonomyBlockCode: AutonomousProjectPlanItem["autonomyBlockCode"] = candidate.projectId === "housing" && quote.currentLevel >= cap ? "housing_policy_cap"
      : quote.currentLevel >= cap ? "project_level_cap"
        : quote.blockCode ?? (family.treasury - quote.cost < reserve ? "reserve_protected" : undefined);
    return { ...candidate, ...quote, canBuildAutonomously: !autonomyBlockCode, autonomyBlockCode };
  });
  return { reserve, surplus, slots, candidates };
}
function processAutonomousProjects(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const plan = autonomousProjectPlan(state); const reserve = plan.reserve;
  let built = 0;
  for (const candidate of plan.candidates) {
    if (built >= plan.slots) break;
    if (!candidate.canBuildAutonomously || family.treasury - candidate.cost < reserve || family.contributionTreasury < candidate.contributionCost) continue;
    family.treasury = round2(family.treasury - candidate.cost);
    family.contributionTreasury = round2(family.contributionTreasury - candidate.contributionCost);
    family.projects[candidate.projectId] += 1; built += 1;
    events.push(event(state, "FAMILY_PROJECT_BUILT", { projectId: candidate.projectId, level: family.projects[candidate.projectId], cost: candidate.cost, contributionCost: candidate.contributionCost, autonomous: true }));
    recordDecision(state, events, "steward", "Đầu tư công trình", `${candidate.reason} Nâng lên cấp ${family.projects[candidate.projectId]}; vẫn giữ quỹ an toàn ${round2(reserve)}.`);
  }
}
function processFullAutonomyDecisions(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family)) return;
  if (state.clock.totalMonths % 3 === 0) processAutonomousProjects(state, events);
  const needsBodyTraining = Object.values(state.characters).some(person => { const target = nextMartialRank(person, state); return person.status === "alive" && target && person.attributes.health < target.health; });
  const supplyForStrategy: Record<FamilyStrategy, SupportSupplyId> = { survival: "farm_tools", prosperity: "farm_tools", education: "books", martial: needsBodyTraining ? "body_tonics" : "training_gear" };
  const supplyId = supplyForStrategy[family.activeStrategy]; const supplyCost = supportSupplyCost(state, supplyId);
  if (!supplyActive(state, supplyId) && family.treasury - supplyCost >= safeTreasury(state)) { family.treasury -= supplyCost; family.activeSupplies[supplyId] = state.clock.totalMonths + 1; events.push(event(state, "SUPPORT_SUPPLY_BOUGHT", { supplyId, cost: supplyCost, autonomous: true })); }
  if (family.activeStrategy === "martial") {
    const assetId = (Object.keys(FAMILY_ASSETS) as FamilyAssetId[]).find(id => !hasAsset(state, id) && martialHallLevel(state) >= FAMILY_ASSETS[id].hallLevel && (!FAMILY_ASSETS[id].research || researchLevel(state, FAMILY_ASSETS[id].research!) >= 1));
    if (assetId) {
      const asset = FAMILY_ASSETS[assetId];
      if (family.treasury - asset.cost >= safeTreasury(state) && family.contributionTreasury >= asset.contributionCost) {
        family.treasury = round2(family.treasury - asset.cost); family.contributionTreasury = round2(family.contributionTreasury - asset.contributionCost); family.assets[assetId] = true;
        events.push(event(state, "FAMILY_ASSET_BOUGHT", { assetId, cost: asset.cost, contributionCost: asset.contributionCost, autonomous: true }));
        recordDecision(state, events, "steward", "Sắm tài sản võ học", `Đã hoàn thiện ${asset.name}; quỹ an toàn vẫn được giữ lại.`);
      }
    }
  }
  establishBranchEstate(state, events); beginMartialJourney(state, events); beginMartialTournament(state, events); beginJianghuExpedition(state, events); holdClanCeremony(state, events);
  const workers = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !isPlayerControlled(state, person.id) && !person.cultivation && person.id !== family.stewardId && person.id !== family.coStewardId);
  const servants = workers.filter(person => person.householdRole === "servant");
  const clanAdults = workers.filter(person => person.householdRole === "clan_member").length;
  const housingSpace = housingCapacity(state);
  const labor = autonomousLaborPlan(state); const hirePrice = servantPriceForStrategy(state);
  const cooldownPassed = family.lastServantHireMonth === undefined || state.clock.totalMonths - family.lastServantHireMonth >= 6;
  const servantCap = Math.max(1, Math.ceil(clanAdults / 2));
  if (labor.demand > labor.supply && servants.length < servantCap && livingPopulation(state) < housingSpace && cooldownPassed && hirePrice > 0) {
    const focus = servantFocusForStrategy(family.activeStrategy); const person = createServant(state, hirePrice, focus);
    person.occupation = focus === "trade" ? "trader" : "farmer"; person.occupationSource = "steward";
    state.characters[person.id] = person; family.treasury -= hirePrice; family.lastServantHireMonth = state.clock.totalMonths;
    events.push(event(state, "SERVANT_HIRED", { characterId: person.id, price: hirePrice, intelligence: person.attributes.intelligence, health: person.attributes.health, focus, autonomous: true }));
    recordDecision(state, events, "steward", "Tuyển người hầu", `Kế hoạch cần ${labor.demand} vị trí (${labor.farmers} nông vụ, ${labor.teachers} dạy học, ${labor.traders} thương nghiệp, ${labor.development} phát triển), nhưng chỉ có ${labor.supply} lao động; ngân quỹ vẫn giữ đủ một năm lương và quỹ an toàn.`, [person.id]);
  }
  const clanPeakTier = highestLivingClanMartialTier(state); const retainerTier = clanPeakTier - 1;
  const retainerRank = retainerTier >= 1 ? RANK_ORDER[retainerTier] : undefined;
  const retainerContract = retainerRank ? MARTIAL_RETAINER_CONTRACTS[retainerRank] : undefined;
  const retainers = servants.filter(person => person.servantEmployment?.contractKind === "martial_retainer");
  const retainerCooldownPassed = family.lastMartialRetainerHireMonth === undefined || state.clock.totalMonths - family.lastMartialRetainerHireMonth >= 24;
  const wantsRetainer = family.activeStrategy === "martial" || family.activeStrategy === "prosperity";
  if (wantsRetainer && retainerRank && retainerContract && martialHallLevel(state) >= 1 && retainers.length < martialHallLevel(state) * 2 && livingPopulation(state) < housingSpace && retainerCooldownPassed) {
    const addedFoodDemand = 2 ** retainerTier; const protectedTreasury = safeTreasury(state) + addedFoodDemand * 6 * FOOD_MARKET_PRICE + retainerContract.monthlyWage * 24;
    if (family.treasury - retainerContract.signingCost >= protectedTreasury) {
      const person = createMartialRetainer(state, retainerRank, retainerContract);
      person.occupationSource = "steward"; state.characters[person.id] = person;
      family.treasury = round2(family.treasury - retainerContract.signingCost); family.lastMartialRetainerHireMonth = state.clock.totalMonths;
      events.push(event(state, "MARTIAL_RETAINER_HIRED", { characterId: person.id, rank: retainerRank, signingCost: retainerContract.signingCost, monthlyWage: retainerContract.monthlyWage, autonomous: true }));
      recordDecision(state, events, "steward", "Chiêu mộ võ khách", `Tộc nhân mạnh nhất đạt ${RANK_ORDER[clanPeakTier]}; thuê ${retainerRank} thấp hơn một cảnh, giữ đủ hai năm lương cùng quỹ lương thực an toàn.`, [person.id]);
    }
  }
  const treasuryEffects = martialTreasuryEffects(state);
  const requiredDifficulty = martialSearchDifficulty(state);
  const missingRequiredManual = requiredDifficulty !== undefined && !Object.values(state.martialArts).some(art => art.difficulty === requiredDifficulty);
  if (family.activeStrategy !== "martial" || (!missingRequiredManual && Object.keys(state.martialArts).length >= treasuryEffects.maxArts) || family.treasury < 40 || family.contributionTreasury < 20) return;
  const activeSearches = workers.filter(person => person.martialSearch).length;
  const slots = Math.max(0, treasuryEffects.searchSlots - activeSearches);
  const seekers = workers.filter(person => person.status === "alive" && !person.martialSearch && !person.martialRetreat && person.id !== family.leaderId && person.id !== family.coLeaderId).slice(0, slots);
  for (const seeker of seekers) {
    if (family.treasury < 40 || family.contributionTreasury < 20) break;
    const focus = martialSearchFocus(state); const difficulty = martialSearchDifficulty(state);
    family.treasury -= 10; family.contributionTreasury = round2(family.contributionTreasury - 20); seeker.martialSearch = { remainingDays: treasuryEffects.searchDays, treasuryLevel: treasuryEffects.level }; seeker.metadata.martialSearchFocus = focus; seeker.metadata.martialSearchDifficulty = difficulty; delete seeker.martialTrainingArtId;
    events.push(event(state, "MARTIAL_SEARCH_STARTED", { characterId: seeker.id, days: treasuryEffects.searchDays, cost: 10, contributionCost: 20, autonomous: true, treasuryLevel: treasuryEffects.level, focus, difficulty }));
    recordDecision(state, events, "steward", "Cử tìm võ học", `Võ khố cấp ${treasuryEffects.level} mở ${treasuryEffects.searchSlots} suất tìm kiếm, ưu tiên ${difficulty ?? "độ khó phù hợp"} / ${MARTIAL_HERITAGE[focus].name}; ngân quỹ vẫn còn quỹ an toàn.`, [seeker.id]);
  }
}
function promoteServant(state: GameState, person: CharacterState, decidedBy: "player" | "steward"): DomainEvent {
  person.householdRole = "clan_member";
  delete person.servantEmployment;
  person.identity.familyName = "Phạm";
  return event(state, "SERVANT_JOINED_CLAN", { characterId: person.id, decidedBy });
}
function processServantCitizenship(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  for (const person of Object.values(state.characters)) {
    const employment = person.servantEmployment;
    if (person.status !== "alive" || person.householdRole !== "servant" || !employment) continue;
    if (employment.citizenshipRequestStatus === "pending" && autonomyEnabled(family) && employment.citizenshipRequestedAtMonth! < state.clock.totalMonths) {
      events.push(promoteServant(state, person, "steward"));
      recordDecision(state, events, "steward", "Nhận người hầu vào tộc", "Đã phục vụ 30 năm và đơn xin nhập tộc chờ quá một tháng.", [person.id]);
      continue;
    }
    if (employment.citizenshipRequestStatus === "none" && state.clock.totalMonths - employment.hiredAtMonth >= 360) {
      employment.citizenshipRequestStatus = "pending";
      employment.citizenshipRequestedAtMonth = state.clock.totalMonths;
      events.push(event(state, "SERVANT_CITIZENSHIP_REQUESTED", { characterId: person.id }));
    }
  }
}
function processServantWages(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  for (const person of Object.values(state.characters)) {
    const employment = person.servantEmployment;
    if (person.status !== "alive" || person.householdRole !== "servant" || !employment) continue;
    const wage = servantMonthlyWage(person);
    if (family.treasury >= wage) {
      family.treasury = round2(family.treasury - wage);
      employment.unpaidWageMonths = 0;
      events.push(event(state, "SERVANT_WAGE_PAID", { characterId: person.id, amount: wage, contractKind: employment.contractKind ?? "household" }));
      continue;
    }
    employment.unpaidWageMonths += 1;
    events.push(event(state, "SERVANT_WAGE_UNPAID", { characterId: person.id, months: employment.unpaidWageMonths }));
    if (employment.unpaidWageMonths < 2) continue;
    person.status = "departed";
    delete person.occupation;
    delete person.occupationSource;
    for (const spouse of activeSpouses(state, person)) { spouse.spouseIds = spouse.spouseIds.filter(id => id !== person.id); syncPrimarySpouse(spouse); }
    person.spouseIds = []; syncPrimarySpouse(person);
    for (const marriage of state.marriages) if (!marriage.endedAtMonth && marriage.spouseIds.includes(person.id)) marriage.endedAtMonth = state.clock.totalMonths;
    events.push(event(state, "SERVANT_LEFT_UNPAID", { characterId: person.id }));
  }
}
function isQualifiedTeacher(character: CharacterState | undefined): boolean {
  return character?.status === "alive" && character.occupation === "teacher" && character.attributes.intelligence >= 40 && character.attributes.health >= 40;
}
function teacherTeachingMultiplier(teacher: CharacterState): number { return Math.min(8, 2 ** martialTier(teacher)); }
function adultStudyMultiplier(state: GameState, student: CharacterState): number | undefined {
  if (age(student, state.clock.totalMonths) < 20) return 1;
  if (student.householdRole !== "clan_member" || student.occupation === "teacher" || state.teachingAssignments.some(item => item.teacherId === student.id)) return undefined;
  if (student.contributionPoints >= 1000) return 1;
  if (student.contributionPoints >= 300) return .6;
  return undefined;
}

function processFood(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const demand = monthlyFoodDemand(state);
  const farmers = Object.values(state.characters).filter(person => person.status === "alive" && !person.currentActivityId && !isPlayerControlled(state, person.id) && person.occupation === "farmer" && !person.martialTrainingArtId && !person.bodyTraining && !person.martialRetreat && !person.martialSearch && !person.martialJourney);
  for (const farmer of farmers) {
    const yieldAmount = farmYieldFor(state, farmer);
    family.food += yieldAmount;
    grantContribution(state, farmer, 1);
    const expertiseXp = grantFamilyExpertise(state, events, "agriculture", 1 + Math.log2(Math.max(1, yieldAmount / 3)));
    events.push(event(state, "FARM_HARVESTED", { characterId: farmer.id, food: yieldAmount, expertiseId: "agriculture", expertiseXp }));
  }
  family.food = Math.max(0, family.food - demand);
  const target = annualFoodReserve(state);
  const threshold = target;
  if (family.food < threshold) {
    const commerceDiscount = expertiseLevel(state, "commerce") * .0025;
    const agricultureMilestoneDiscount = expertiseLevel(state, "agriculture") >= 10 ? .05 : 0;
    const unitPrice = (family.economy?.market.foodPrice ?? FOOD_MARKET_PRICE) * (1 - stewardManagementBonus(state)) * (1 - commerceDiscount - agricultureMilestoneDiscount - researchLevel(state, "agriculture") * .01); const wanted = target - family.food; const affordable = Math.floor(family.treasury / unitPrice); const amount = Math.min(wanted, affordable);
    if (amount > 0) { family.food += amount; family.treasury = Number((family.treasury - amount * unitPrice).toFixed(2)); events.push(event(state, "FOOD_MARKET_PURCHASED", { amount, cost: amount * unitPrice, target })); }
    if (amount < wanted) events.push(event(state, "FOOD_SHORTAGE", { missing: wanted - amount }));
  }
}
function processAutomaticTrading(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const reserveThreshold = annualFoodReserve(state);
  const marketCapacity = Math.floor(24 + livingPopulation(state) + family.projects.caravan * 8 + family.reputation * .1 + family.branchEstates * 12);
  const traders = Object.values(state.characters).filter(person => person.status === "alive" && !person.currentActivityId && !isPlayerControlled(state, person.id) && person.occupation === "trader" && !person.martialTrainingArtId && !person.martialRetreat && !person.martialSearch && !person.martialJourney);
  let remainingMarketCapacity = marketCapacity;
  for (const trader of traders) {
    const multiplier = (1 + attributeBonus(trader.attributes.intelligence)) * Math.max(.3, 1 - conditionBurden(trader) * .1) * policyMultiplier(state, "prosperity") * projectMultiplier(state, "caravan") * (1 + stewardManagementBonus(state)) * (1 + expertiseLevel(state, "commerce") * .01);
    const amount = Math.min(family.food - reserveThreshold, remainingMarketCapacity);
    if (amount <= 0) continue;
    family.food -= amount;
    remainingMarketCapacity -= amount;
    const revenue = Number((amount * (family.economy?.market.foodPrice ?? FOOD_MARKET_PRICE) * (FOOD_BASE_PRICE / FOOD_MARKET_PRICE) * multiplier).toFixed(2));
    family.treasury += revenue;
    grantContribution(state, trader, Math.floor(revenue));
    const expertiseXp = grantFamilyExpertise(state, events, "commerce", Math.min(10, 1 + Math.log2(Math.max(1, revenue / FOOD_BASE_PRICE))));
    events.push(event(state, "FOOD_SOLD", { characterId: trader.id, amount, revenue, multiplier, marketCapacity, automatic: true, expertiseId: "commerce", expertiseXp }));
  }
}

function economyOf(state: GameState) {
  return state.families[FAMILY_ID].economy ??= {
    market: { foodPrice: FOOD_MARKET_PRICE, volatility: 0, lastUpdatedMonth: state.clock.totalMonths },
    monthlyIncome: 0, monthlyExpenses: 0, outsideIncome: 0, accruedOutsideIncome: 0, bankrupt: false, bankruptcyCount: 0, lastSettlementMonth: state.clock.totalMonths,
  };
}

function updateMarket(state: GameState, events: DomainEvent[]): void {
  const economy = economyOf(state);
  const polity = homePolity(state);
  const previous = economy.market.foodPrice;
  const seasonal = [1.05, 1.02, .98, .94, .92, .95, 1, 1.04, 1.08, 1.12, 1.1, 1.07][state.clock.month - 1] ?? 1;
  const shock = (next(state) - .5) * .12;
  const target = FOOD_MARKET_PRICE * seasonal * (1 + shock) * (polity.atWar ? 1.12 : 1) / Math.max(.7, polity.commerceModifier);
  economy.market.foodPrice = round2(Math.max(2.1, Math.min(6.5, previous * .65 + target * .35)));
  economy.market.volatility = round2(Math.abs(economy.market.foodPrice - previous) / Math.max(.01, previous));
  economy.market.lastUpdatedMonth = state.clock.totalMonths;
  events.push(event(state, "MARKET_PRICE_UPDATED", { resource: "food", previous, price: economy.market.foodPrice, volatility: economy.market.volatility }));
}

function settleEconomy(state: GameState, events: DomainEvent[], treasuryAtStart: number): void {
  const family = state.families[FAMILY_ID]; const economy = economyOf(state);
  const maintenance = round2(Object.values(family.projects).reduce((sum, level) => sum + level, 0) * .08 + family.branchEstates * .5);
  const paidMaintenance = Math.min(family.treasury, maintenance);
  family.treasury = round2(family.treasury - paidMaintenance);
  const grossOperatingChange = round2(family.treasury + paidMaintenance - treasuryAtStart);
  const polity = homePolity(state); const stance = family.politicalStance ?? "compliant";
  const stanceTaxMultiplier = stance === "mercantile" ? .8 : stance === "martial" ? .9 : stance === "independent" ? 1.3 : 1;
  const tax = round2(Math.min(family.treasury, Math.max(0, grossOperatingChange) * polity.taxRate * stanceTaxMultiplier));
  if (tax > 0) { family.treasury = round2(family.treasury - tax); events.push(event(state, "POLITY_TAX_PAID", { polityId: polity.id, polityName: polity.name, tax, rate: polity.taxRate, stance })); }
  const operatingChange = round2(grossOperatingChange - tax);
  economy.monthlyIncome = round2(Math.max(0, operatingChange));
  economy.monthlyExpenses = round2(Math.max(0, -operatingChange) + paidMaintenance);
  economy.lastSettlementMonth = state.clock.totalMonths;
  const insolvent = family.treasury <= 0 && (foodMonths(state) < 3 || Object.values(state.characters).some(person => (person.servantEmployment?.unpaidWageMonths ?? 0) > 0));
  if (insolvent && !economy.bankrupt) {
    economy.bankrupt = true; economy.bankruptcyCount += 1;
    family.reputation = Math.max(0, family.reputation - 5); family.influence = Math.max(0, family.influence - 2);
    events.push(event(state, "FAMILY_BANKRUPTCY_DECLARED", { treasury: family.treasury, foodMonths: foodMonths(state), bankruptcyCount: economy.bankruptcyCount }));
    history(state, "major_event", "Gia tộc lâm cảnh phá sản", "Ngân quỹ cạn kiệt, nợ lương và thiếu kho dự phòng khiến uy tín Phạm gia suy giảm.", [], 4);
  } else if (economy.bankrupt && family.treasury >= safeTreasury(state) * .5 && foodMonths(state) >= 6) {
    economy.bankrupt = false;
    events.push(event(state, "FAMILY_BANKRUPTCY_RECOVERED", { treasury: family.treasury, foodMonths: foodMonths(state) }));
  }
  economy.outsideIncome = round2(economy.accruedOutsideIncome ?? 0);
  events.push(event(state, "ECONOMY_MONTH_SETTLED", { income: economy.monthlyIncome, expenses: economy.monthlyExpenses, outsideIncome: economy.outsideIncome, tax, treasury: family.treasury, bankrupt: economy.bankrupt }));
  economy.accruedOutsideIncome = 0;
}

function availableForActivity(state: GameState, person: CharacterState | undefined, currentActivityId?: ActivityInstanceId): person is CharacterState {
  return Boolean(person && person.status === "alive" && (!person.currentActivityId || person.currentActivityId === currentActivityId) && !person.martialJourney && !person.martialRetreat && !person.cultivation?.breakthrough && !isPlayerControlled(state, person.id));
}

function clearActivityParticipants(state: GameState, activity: ActivityInstance): void {
  for (const id of activity.participantIds) if (state.characters[id]?.currentActivityId === activity.id) delete state.characters[id].currentActivityId;
}

function queuePendingEvent(state: GameState, definitionId: string, title: string, description: string, choices: EventChoice[], context: Record<string, unknown> = {}): void {
  const id = `pending-${state.clock.totalMonths}-${state.events.pendingEvents.length}-${state.rng.cursor}`;
  state.events.pendingEvents.push({ id, definitionId, title, description, createdAtMonth: state.clock.totalMonths, choices, context });
  state.events.occurrenceCounts[definitionId] = (state.events.occurrenceCounts[definitionId] ?? 0) + 1;
}

function applyEffect(state: GameState, effect: EffectDefinition, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (effect.type === "CHANGE_RESOURCE") {
    if (effect.resource === "contribution") family.contributionTreasury = Math.max(0, round2(family.contributionTreasury + effect.amount));
    else if (effect.resource === "reputation" || effect.resource === "prestige") family[effect.resource] = Math.max(0, round2(family[effect.resource] + effect.amount));
    else family[effect.resource] = Math.max(0, round2(family[effect.resource] + effect.amount));
  } else if (effect.type === "CHANGE_REPUTATION") family.reputation = Math.max(0, round2(family.reputation + effect.amount));
  else if (effect.type === "CHANGE_CHARACTER_ATTRIBUTE") {
    const person = state.characters[effect.characterId];
    if (person?.status === "alive") person.attributes[effect.attribute] = Math.max(0, round2(person.attributes[effect.attribute] + effect.amount));
  } else if (effect.type === "HEAL_CHARACTER") {
    const person = state.characters[effect.characterId];
    if (person) for (const condition of person.healthConditions) { condition.severity = Math.max(0, condition.severity - effect.amount); condition.remainingMonths = Math.max(0, condition.remainingMonths - effect.amount); }
  } else if (effect.type === "INJURE_CHARACTER") {
    const person = state.characters[effect.characterId];
    if (person?.status === "alive") addHealthCondition(state, person, "injury", effect.severity, Math.max(1, effect.severity), events, effect.name ?? "Thương tích", "activity");
  } else if (effect.type === "SET_FLAG") {
    if (effect.scope === "character" && effect.characterId && state.characters[effect.characterId]) state.characters[effect.characterId].flags[effect.key] = effect.value;
    else family.flags[effect.key] = effect.value;
  }
  events.push(event(state, "EFFECT_APPLIED", { effectType: effect.type, effect }));
}

function processActivities(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const economy = economyOf(state);
  for (const activity of Object.values(state.activities)) {
    if (activity.status !== "active") continue;
    if (activity.participantIds.some(id => !availableForActivity(state, state.characters[id], activity.id))) {
      activity.status = "failed"; clearActivityParticipants(state, activity);
      events.push(event(state, "ACTIVITY_FAILED", { activityId: activity.id, activityType: activity.type, reason: "participant_unavailable" }));
      continue;
    }
    const duration = Math.max(1, activity.expectedCompletionMonth - activity.startedAtMonth);
    activity.progress = Math.min(1, activity.progress + 1 / duration);
    if (state.clock.totalMonths < activity.expectedCompletionMonth) {
      events.push(event(state, "ACTIVITY_PROGRESS", { activityId: activity.id, activityType: activity.type, progress: activity.progress }));
      continue;
    }
    const participants = activity.participantIds.map(id => state.characters[id]!).filter(Boolean);
    if (activity.type === "escort_caravan") {
      const power = participants.reduce((sum, person) => sum + person.skills.martialArts + person.attributes.health * .25, 0);
      const successChance = power >= 1_000 ? 1 : Math.min(.95, .55 + power / 500 + activity.investment / 500);
      if (chance(state, successChance)) {
        const revenue = round2(25 + family.projects.caravan * 8 + power * .12 + activity.investment * .5);
        family.treasury = round2(family.treasury + revenue); family.reputation = round2(family.reputation + 2); economy.accruedOutsideIncome = round2((economy.accruedOutsideIncome ?? 0) + revenue);
        activity.status = "completed";
        if (chance(state, .12)) family.information = round2(family.information + 2);
        events.push(event(state, "ESCORT_COMPLETED", { activityId: activity.id, revenue, reputation: 2, successChance }));
      } else {
        activity.status = "failed";
        const injured = participants.sort((a, b) => a.attributes.health - b.attributes.health)[0];
        if (injured) addHealthCondition(state, injured, "injury", 2, 3, events, "Thương tích khi hộ tống", "activity");
        events.push(event(state, "ESCORT_FAILED", { activityId: activity.id, successChance, injuredId: injured?.id }));
      }
    } else if (activity.type === "investigate") {
      const skill = participants.reduce((sum, person) => sum + person.skills.investigation + person.attributes.intelligence * .25, 0);
      const successChance = Math.min(.95, .4 + skill / 250 + activity.investment / 300);
      const success = chance(state, successChance);
      family.information = round2(family.information + (success ? 3 : 1)); activity.status = success ? "completed" : "failed";
      events.push(event(state, success ? "INVESTIGATION_COMPLETED" : "INVESTIGATION_FAILED", { activityId: activity.id, target: activity.context.target, information: success ? 3 : 1, successChance }));
    } else {
      const specialty = (activity.context.specialty as OutsiderSpecialty | undefined) ?? "merchant";
      if (livingPopulation(state) >= housingCapacity(state)) {
        activity.status = "failed"; family.treasury = round2(family.treasury + activity.investment * .5);
        events.push(event(state, "OUTSIDER_HIRE_FAILED", { activityId: activity.id, reason: "housing_full", refund: activity.investment * .5 }));
      } else {
        const focus = specialty === "merchant" ? "trade" : specialty === "martial_trainer" ? "martial" : "education";
        const outsider = createServant(state, Math.max(1, Math.min(10, Math.ceil(activity.investment / 10))), focus);
        if (specialty === "detective") outsider.skills.investigation += 20;
        if (specialty === "guide") { outsider.skills.investigation += 10; outsider.attributes.health += 10; }
        if (specialty === "martial_trainer") outsider.skills.martialArts += 20;
        state.characters[outsider.id] = outsider; activity.status = "completed";
        events.push(event(state, "OUTSIDER_HIRED", { activityId: activity.id, characterId: outsider.id, specialty, reliability: round2(.55 + outsider.attributes.loyalty / 200) }));
      }
    }
    activity.progress = 1; clearActivityParticipants(state, activity);
  }
}

function processGeneralEvents(state: GameState, events: DomainEvent[]): void {
  if (state.events.pendingEvents.length >= 3) return;
  const family = state.families[FAMILY_ID];
  if (foodMonths(state) < 3 && !state.events.pendingEvents.some(item => item.definitionId === "food_relief") && (state.events.cooldownUntil.food_relief ?? 0) <= state.clock.totalMonths) {
    state.events.cooldownUntil.food_relief = state.clock.totalMonths + 12;
    queuePendingEvent(state, "food_relief", "Dân đói xin cứu tế", "Kho lương đang cạn, một nhóm tá điền xin gia tộc mở kho cứu tế.", [
      { id: "relieve", label: "Mở kho cứu tế", description: "Mất lương thực nhưng giữ lòng người.", effects: [{ type: "CHANGE_RESOURCE", resource: "food", amount: family.food > 0 ? -Math.min(20, family.food) : 0 }, { type: "CHANGE_REPUTATION", amount: 4 }] },
      { id: "refuse", label: "Từ chối", description: "Giữ kho nhưng tổn hại danh tiếng.", effects: [{ type: "CHANGE_REPUTATION", amount: -3 }] },
    ]);
    events.push(event(state, "PENDING_EVENT_QUEUED", { definitionId: "food_relief" }));
  } else if (!state.events.pendingEvents.some(item => item.definitionId === "travelling_healer") && chance(state, .006) && (state.events.cooldownUntil.travelling_healer ?? 0) <= state.clock.totalMonths) {
    state.events.cooldownUntil.travelling_healer = state.clock.totalMonths + 18;
    const patient = Object.values(state.characters).find(person => person.status === "alive" && person.healthConditions.length > 0);
    queuePendingEvent(state, "travelling_healer", "Du y ghé thăm", "Một du y đề nghị chữa thương bệnh cho gia tộc với giá mười tiền.", patient ? [
      { id: "hire", label: "Mời chữa trị", description: "Trả tiền để giảm thương bệnh.", effects: [{ type: "CHANGE_RESOURCE", resource: "treasury", amount: -10 }, { type: "HEAL_CHARACTER", characterId: patient.id, amount: 2 }] },
      { id: "decline", label: "Khước từ", description: "Không thay đổi.", effects: [] },
    ] : [{ id: "buy", label: "Mua thuốc dự phòng", description: "Đổi tiền lấy dược liệu.", effects: [{ type: "CHANGE_RESOURCE", resource: "treasury", amount: -8 }, { type: "CHANGE_RESOURCE", resource: "medicine", amount: 3 }] }, { id: "decline", label: "Khước từ", description: "Không thay đổi.", effects: [] }]);
    events.push(event(state, "PENDING_EVENT_QUEUED", { definitionId: "travelling_healer" }));
  }
  processEventDirector(state, events);
}

function processEventDirector(state: GameState, events: DomainEvent[]): void {
  if (state.events.pendingEvents.length >= 3) return;
  const family = state.families[FAMILY_ID]; const director = family.eventDirector ??= { threatClock: 0, opportunityClock: 0, lastRequestMonth: -24, requestMomentum: 0 };
  const rival = family.rivalClan ??= { name: "Trần gia", pressure: 0, lastChallengeMonth: -120, relation: 0, victories: 0, concessions: 0, grudges: 0 };
  director.threatClock += family.origin === "balanced" ? 1 : hasDoctrine(family, "survival_first") ? 1 : 2;
  director.opportunityClock += hasDoctrine(family, "profit_seeking") ? 2 : 1;
  director.requestMomentum = (director.requestMomentum ?? 0) + (hasDoctrine(family, "scholar_gentry") || hasDoctrine(family, "martial_supremacy") || hasDoctrine(family, "merciful_house") ? 1 : 0);
  const pressure = family.rivalClan?.pressure ?? 0;
  if (family.origin === "merchant_debt" && (state.events.cooldownUntil.debt_collector ?? 0) <= state.clock.totalMonths && director.threatClock >= 10) {
    director.threatClock = 0; state.events.cooldownUntil.debt_collector = state.clock.totalMonths + 14;
    queuePendingEvent(state, "debt_collector", "Chủ nợ tới cửa", "Món nợ cũ của thương gia kéo người đòi nợ tới Nam Sơn.", [
      { id: "pay", label: "Trả một phần nợ", description: "Mất tiền, giảm áp lực và giữ uy tín.", effects: [{ type: "CHANGE_RESOURCE", resource: "treasury", amount: -35 }, { type: "CHANGE_REPUTATION", amount: 2 }, { type: "SET_FLAG", scope: "family", key: "debt_paid", value: true }] },
      { id: "delay", label: "Khất nợ", description: "Giữ tiền nhưng danh tiếng xấu đi.", effects: [{ type: "CHANGE_REPUTATION", amount: -4 }] },
    ], { origin: family.origin });
    events.push(event(state, "PENDING_EVENT_QUEUED", { definitionId: "debt_collector" }));
  } else if ((family.origin === "fallen_martial_hall" || pressure >= 20 || (hasDoctrine(family, "martial_supremacy") && pressure >= 12)) && (state.events.cooldownUntil.rival_challenge ?? 0) <= state.clock.totalMonths && director.threatClock >= 12) {
    director.threatClock = 0; state.events.cooldownUntil.rival_challenge = state.clock.totalMonths + 18;
    const fighter = Object.values(state.characters).filter(person => person.status === "alive").sort((a, b) => b.skills.martialArts - a.skills.martialArts)[0];
    queuePendingEvent(state, "rival_challenge", `${family.rivalClan?.name ?? "Đối thủ"} gửi chiến thư`, "Đối thủ cũ muốn ép Phạm gia nhận thua trước mặt dân địa phương.", fighter ? [
      { id: "duel", label: "Nhận lời tỷ võ", description: "Cử võ giả ra mặt, được danh tiếng nhưng có thể bị thương.", effects: [{ type: "CHANGE_REPUTATION", amount: 5 }, { type: "INJURE_CHARACTER", characterId: fighter.id, severity: 1, name: "Tỷ võ thương" }] },
      { id: "gift", label: "Dâng lễ giảng hòa", description: "Mất tiền, giảm rủi ro trước mắt.", effects: [{ type: "CHANGE_RESOURCE", resource: "treasury", amount: -25 }, { type: "CHANGE_REPUTATION", amount: -1 }] },
    ] : [{ id: "yield", label: "Nhẫn nhịn", description: "Không có võ giả đứng ra.", effects: [{ type: "CHANGE_REPUTATION", amount: -4 }] }], { rival: family.rivalClan?.name });
    events.push(event(state, "PENDING_EVENT_QUEUED", { definitionId: "rival_challenge" }));
  } else if (family.origin === "healer_lineage" && (state.events.cooldownUntil.local_fever ?? 0) <= state.clock.totalMonths && director.threatClock >= 16) {
    director.threatClock = 0; state.events.cooldownUntil.local_fever = state.clock.totalMonths + 24;
    queuePendingEvent(state, "local_fever", "Dân làng phát sốt", "Một đợt sốt lan quanh Nam Sơn, danh tiếng y mạch bị thử thách.", [
      { id: "treat", label: "Mở dược phòng", description: "Tốn thuốc để cứu người và tăng danh tiếng.", effects: [{ type: "CHANGE_RESOURCE", resource: "medicine", amount: -4 }, { type: "CHANGE_REPUTATION", amount: 6 }] },
      { id: "reserve", label: "Giữ thuốc cho gia tộc", description: "An toàn nội bộ nhưng mất lòng dân.", effects: [{ type: "CHANGE_REPUTATION", amount: -3 }] },
    ], { origin: family.origin });
    events.push(event(state, "PENDING_EVENT_QUEUED", { definitionId: "local_fever" }));
  } else if (director.opportunityClock + (director.requestMomentum ?? 0) >= 18 && state.clock.totalMonths - director.lastRequestMonth >= 18) {
    const preferred = hasDoctrine(family, "profit_seeking") ? "wealth" : hasDoctrine(family, "scholar_gentry") ? "scholarship" : hasDoctrine(family, "martial_supremacy") ? "martial_glory" : hasDoctrine(family, "merciful_house") ? "healing" : undefined;
    const candidate = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member" && age(person, state.clock.totalMonths) >= 14 && person.personalRequest?.status !== "pending").sort((a, b) => ((b.ambition === preferred ? 20 : 0) + (b.stress ?? 0) - b.attributes.loyalty * .05) - ((a.ambition === preferred ? 20 : 0) + (a.stress ?? 0) - a.attributes.loyalty * .05))[0];
    if (!candidate) return;
    director.opportunityClock = 0; director.requestMomentum = 0; director.lastRequestMonth = state.clock.totalMonths;
    const ambition = candidate.ambition ?? "family";
    const supported = Number(candidate.metadata.requestSupportCount ?? 0);
    const step = supported + 1;
    candidate.personalRequest = { id: `request-${state.clock.totalMonths}-${candidate.id}`, ambition, chain: `${candidate.id}-${ambition}`, step, title: requestTitle(ambition, step), description: requestDescription(candidate, ambition, step), createdAtMonth: state.clock.totalMonths, expiresAtMonth: state.clock.totalMonths + 12, status: "pending" };
    events.push(event(state, "CHARACTER_REQUEST_CREATED", { characterId: candidate.id, ambition, title: candidate.personalRequest.title }));
  }
}

function requestTitle(ambition: CharacterAmbition, step = 1): string {
  const title = ({ security: "Xin được giữ việc an ổn", wealth: "Muốn theo thương đội", martial_glory: "Xin dốc sức luyện võ", scholarship: "Muốn vào học viện", healing: "Xin học y thuật", wanderlust: "Muốn đi xa mở mắt", immortality: "Mong tìm tiên duyên", family: "Xin lo việc trong nhà" } as const)[ambition];
  return step > 1 ? `Bước ${step}: ${title}` : title;
}

function requestDescription(person: CharacterState, ambition: CharacterAmbition, step = 1): string {
  return `${nameOf(person)} bộc lộ chí hướng${step > 1 ? ` lần thứ ${step}` : ""}: ${requestTitle(ambition).toLowerCase()}.`;
}

function processCharacterRequests(state: GameState, events: DomainEvent[]): void {
  for (const person of Object.values(state.characters)) {
    const request = person.personalRequest;
    if (!request || request.status !== "pending" || request.expiresAtMonth > state.clock.totalMonths) continue;
    request.status = "expired"; person.stress = Math.min(100, (person.stress ?? 0) + 8); person.attributes.loyalty = Math.max(0, person.attributes.loyalty - 3);
    events.push(event(state, "CHARACTER_REQUEST_EXPIRED", { characterId: person.id, ambition: request.ambition }));
  }
}

function processLegacyObjective(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const legacy = calculateLegacyScore(state);
  family.legacyScore = legacy.score;
  if (legacy.completed && !family.flags[`objective_${legacy.objective}_completed`]) {
    family.flags[`objective_${legacy.objective}_completed`] = true;
    history(state, "major_event", `Hoàn thành ${LEGACY_OBJECTIVES[legacy.objective].name}`, `Phạm gia hoàn thành mục tiêu truyền thừa với ${legacy.score} điểm legacy.`, [], 5);
    events.push(event(state, "LEGACY_OBJECTIVE_COMPLETED", { objective: legacy.objective, score: legacy.score }));
  }
}

function workLearningOf(character: CharacterState) {
  const learning = character.workLearning ??= { farmHealthProgress: 0, farmIntelligenceProgress: 0, farmHealthBreakthroughMonths: 0, tradeIntelligenceProgress: 0, tradeHealthProgress: 0, tradeIntelligenceBreakthroughMonths: 0, bodyTrainingDays: 0, martialPracticeDays: 0, martialBreakthroughDays: 0 };
  learning.farmIntelligenceProgress ??= 0; learning.tradeHealthProgress ??= 0; learning.bodyTrainingDays ??= 0;
  return learning;
}
function processWorkAttribute(state: GameState, events: DomainEvent[], person: CharacterState, attribute: "health" | "intelligence", progressKey: "farmHealthProgress" | "farmIntelligenceProgress" | "tradeIntelligenceProgress" | "tradeHealthProgress", breakthroughKey: "farmHealthBreakthroughMonths" | "tradeIntelligenceBreakthroughMonths", rate = .25): void {
  const learning = workLearningOf(person);
  learning[progressKey] += rate * youthCatchUpMultiplier(state, person, attribute) * youthNaturalMultiplier(state, person);
  if (learning[progressKey] < 1) return;
  const nextValue = person.attributes[attribute] + 1;
  if (nextValue % 10 === 0) {
    learning[breakthroughKey] += 1;
    if (learning[breakthroughKey] < 2) {
      events.push(event(state, "WORK_BREAKTHROUGH_PROGRESS", { characterId: person.id, attribute, months: learning[breakthroughKey] }));
      return;
    }
    learning[breakthroughKey] = 0;
  }
  person.attributes[attribute] += 1;
  learning[progressKey] -= 1;
  events.push(event(state, "WORK_ATTRIBUTE_INCREASED", { characterId: person.id, attribute, newValue: person.attributes[attribute] }));
}
function processWorkLearning(state: GameState, events: DomainEvent[]): void {
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive" || isPlayerControlled(state, person.id) || person.cultivation) continue;
    if (person.occupation === "teacher") continue;
    if (person.occupation === "farmer") { processWorkAttribute(state, events, person, "health", "farmHealthProgress", "farmHealthBreakthroughMonths"); processWorkAttribute(state, events, person, "intelligence", "farmIntelligenceProgress", "tradeIntelligenceBreakthroughMonths", 1 / 12); }
    if (person.occupation === "trader") { processWorkAttribute(state, events, person, "intelligence", "tradeIntelligenceProgress", "tradeIntelligenceBreakthroughMonths"); processWorkAttribute(state, events, person, "health", "tradeHealthProgress", "farmHealthBreakthroughMonths", 1 / 12); }
  }
}
function teachAttribute(state: GameState, events: DomainEvent[], assignmentIndex: number, subject: "intelligence" | "martialArts"): void {
  const assignment = state.teachingAssignments[assignmentIndex]!;
  assignment.literatureProgress ??= 0; assignment.martialProgress ??= 0; assignment.intelligenceExamPreparation ??= 0; assignment.martialExamPreparation ??= 0;
  const teacher = state.characters[assignment.teacherId]!;
  const student = state.characters[assignment.studentId]!;
  const teacherMultiplier = teacherTeachingMultiplier(teacher);
  const isMartial = subject === "martialArts";
  const progressKey = isMartial ? "martialProgress" : "literatureProgress";
  const preparationKey = isMartial ? "martialExamPreparation" : "intelligenceExamPreparation";
  const teacherValue = isMartial ? teacher.skills.martialArts : teacher.attributes.intelligence;
  const masteryCapBonus = expertiseLevel(state, "education") >= 15 ? 5 : 0;
  const intelligenceBonus = attributeBonus(student.attributes.intelligence);
  const healthBonus = isMartial ? attributeBonus(student.attributes.health) / 2 : 0;
  assignment[progressKey] += (1 + intelligenceBonus + healthBonus) * policyMultiplier(state, "education") * (supplyActive(state, "books") ? 1.15 : 1) * (1 + expertiseLevel(state, "education") * .015) * youthCatchUpMultiplier(state, student, subject) * youthNaturalMultiplier(state, student) * teacherMultiplier * (isMartial ? martialInstitutionMultiplier(state).teaching : 1) * (assignment.concurrentWorkMultiplier ?? 1);
  for (let increase = 0; increase < Math.min(8, 3 * teacherMultiplier) && assignment[progressKey] >= 1; increase += 1) {
    const currentValue = isMartial ? student.skills.martialArts : student.attributes.intelligence;
    const maximum = isMartial ? Math.min(teacherValue + 10 + masteryCapBonus, student.attributes.health * 1.5 + 20) : teacherValue + 10 + masteryCapBonus;
    if (currentValue >= maximum) return;
    if ((currentValue + 1) % 10 === 0) {
      assignment[preparationKey] += 1;
      const basePreparation = expertiseLevel(state, "education") >= 10 ? 2 : 3;
      const requiredPreparation = Math.max(1, Math.ceil(basePreparation / teacherMultiplier));
      if (assignment[preparationKey] < requiredPreparation) {
        events.push(event(state, "EXAM_PREPARATION_PROGRESS", { studentId: student.id, attribute: subject, months: assignment[preparationKey], requiredMonths: requiredPreparation }));
        return;
      }
      assignment[preparationKey] = 0;
      if (isMartial) student.skills.martialArts += 1; else student.attributes.intelligence += 1;
      assignment[progressKey] = Math.max(0, assignment[progressKey] - 1);
      events.push(event(state, "TEACHING_ATTRIBUTE_INCREASED", { studentId: student.id, attribute: subject, newValue: isMartial ? student.skills.martialArts : student.attributes.intelligence, catchUp: true }));
      return;
    }
    if (isMartial) student.skills.martialArts += 1; else student.attributes.intelligence += 1;
    assignment[progressKey] -= 1;
    events.push(event(state, "TEACHING_ATTRIBUTE_INCREASED", { studentId: student.id, attribute: subject, newValue: isMartial ? student.skills.martialArts : student.attributes.intelligence, catchUp: youthCatchUpMultiplier(state, student, subject) > 1 }));
  }
}
function processTeaching(state: GameState, events: DomainEvent[]): void {
  state.teachingAssignments = state.teachingAssignments.filter(assignment => {
    const student = state.characters[assignment.studentId];
    return isQualifiedTeacher(state.characters[assignment.teacherId]) && student?.status === "alive" && (assignment.concurrentWorkMultiplier === undefined || student.occupation !== "teacher");
  });
  for (let index = 0; index < state.teachingAssignments.length; index += 1) {
    const assignment = state.teachingAssignments[index]!;
    const teacher = state.characters[assignment.teacherId]!;
    const student = state.characters[assignment.studentId]!;
    if (isPlayerControlled(state, teacher.id) || isPlayerControlled(state, student.id)) continue;
    if (assignment.concurrentWorkMultiplier !== undefined) {
      if (student.contributionPoints < 1) continue;
      student.contributionPoints -= 1;
    } else if (student.contributionPoints >= 1) { student.contributionPoints -= 1; student.educationGrantPoints = Math.max(0, student.educationGrantPoints - 1); }
    else if (state.families[FAMILY_ID].contributionTreasury >= 1) state.families[FAMILY_ID].contributionTreasury -= 1;
    else continue;
    grantContribution(state, teacher, 1);
    const expertiseXp = grantFamilyExpertise(state, events, "education", 1);
    events.push(event(state, "TEACHING_SESSION_COMPLETED", { characterId: teacher.id, studentId: student.id, expertiseId: "education", expertiseXp, personalContributionSpent: assignment.concurrentWorkMultiplier !== undefined ? 1 : 0 }));
    teachAttribute(state, events, index, "intelligence");
    teachAttribute(state, events, index, "martialArts");
  }
}

const IMMORTAL_RUMOR_CONTENT = {
  scam: ["Linh dược đổi mệnh", "Một lái buôn rao bán linh dược có thể cải tử hoàn sinh."],
  spirit_herb: ["Ánh xanh trong dược cốc", "Người hái thuốc thấy cỏ lạ phát sáng sau mưa ở khe núi."],
  ancient_trace: ["Vết khắc không phai", "Một bia đá cũ hiện phù văn mỗi khi trăng tròn."],
  wandering_cultivator: ["Đạo nhân qua Thanh Vân", "Có người thấy một đạo nhân vượt núi mà không để lại dấu chân."],
  sect_envoy: ["Khách áo xanh tìm trẻ", "Một vị khách lạ hỏi thăm những đứa trẻ có dị tượng lúc chào đời."],
} as const;
type ImmortalRumorTruth = keyof typeof IMMORTAL_RUMOR_CONTENT;

function cultivationPower(person: CharacterState): number {
  const cultivation = person.cultivation;
  if (!cultivation) return 0;
  if (cultivation.realm === "awakening") return .25;
  if (cultivation.realm === "qi_sensing") return 1;
  if (cultivation.realm === "qi_refining") return 1 + cultivation.layer;
  if (cultivation.realm === "foundation_establishment") return 15;
  return 0;
}
function cultivationName(person: CharacterState): string {
  const cultivation = person.cultivation;
  if (!cultivation) return "phàm nhân";
  if (cultivation.realm === "awakening") return "Khai linh";
  if (cultivation.realm === "qi_sensing") return "Dẫn Khí";
  if (cultivation.realm === "foundation_establishment") return "Trúc Cơ";
  return `Luyện Khí tầng ${cultivation.layer}`;
}
const APTITUDE_PROFILE: Record<SpiritualAptitude, { progress: number; risk: number; stability: number; field: number; qiRefiningCeiling: number; foundation: boolean }> = {
  none: { progress: 0, risk: .12, stability: 0, field: 0, qiRefiningCeiling: 0, foundation: false },
  faint: { progress: .45, risk: .08, stability: 1, field: .20, qiRefiningCeiling: 0, foundation: false },
  low: { progress: 1, risk: .03, stability: 2, field: .25, qiRefiningCeiling: 4, foundation: false },
  medium: { progress: 1.35, risk: -.02, stability: 2, field: .30, qiRefiningCeiling: 7, foundation: false },
  high: { progress: 1.8, risk: -.05, stability: 3, field: .35, qiRefiningCeiling: 9, foundation: true },
};
function aptitudeMultiplier(aptitude: SpiritualAptitude): number { return APTITUDE_PROFILE[aptitude].progress; }
function aptitudeRiskModifier(aptitude: SpiritualAptitude): number { return APTITUDE_PROFILE[aptitude].risk; }
function aptitudeStabilityRecovery(aptitude: SpiritualAptitude): number { return APTITUDE_PROFILE[aptitude].stability; }
function aptitudeFieldBonus(aptitude: SpiritualAptitude): number { return APTITUDE_PROFILE[aptitude].field; }
function supportsCultivationTarget(person: CharacterState, target: { realm: CultivationRealm; layer: number }): boolean {
  const profile = APTITUDE_PROFILE[person.spiritualAptitude];
  if (target.realm === "qi_sensing") return person.spiritualAptitude !== "none";
  if (target.realm === "qi_refining") return target.layer <= profile.qiRefiningCeiling;
  if (target.realm === "foundation_establishment") return profile.foundation;
  return false;
}
function initiationSpiritFoodCost(aptitude: SpiritualAptitude): number { return aptitude === "faint" ? 18 : aptitude === "low" ? 14 : aptitude === "high" ? 10 : 12; }
function hasSectSponsorship(family: FamilyState): boolean { return family.immortalPath.contactKind !== "wandering_cultivator"; }
function canWanderingGuideFaintInitiation(state: GameState): boolean {
  const family = state.families[FAMILY_ID];
  return family.immortalPath.contactKind === "wandering_cultivator" && !Object.values(state.characters).some(person => person.status === "alive" && person.cultivation);
}
function spiritFieldFavorRequirement(level: number): number { return [0, 0, 10, 20, 35, 55][level] ?? 100; }
function spiritFieldFavorCost(level: number): number { return [0, 0, 5, 10, 15, 20][level] ?? 100; }
function spiritFieldCultivationGate(state: GameState, level: number): boolean {
  const cultivators = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation);
  if (level === 1) return cultivators.length > 0 || state.families[FAMILY_ID].immortalPath.favor >= 10;
  if (level === 2) return cultivators.length > 0;
  if (level === 3) return cultivators.some(person => cultivationPower(person) >= 1);
  if (level === 4) return cultivators.some(person => person.cultivation?.realm === "qi_refining");
  return cultivators.some(person => person.cultivation?.realm === "qi_refining" && person.cultivation.layer >= 4);
}
function spiritFoodBaseDemand(person: CharacterState): number {
  const cultivation = person.cultivation;
  if (!cultivation) return 0;
  return cultivation.realm === "awakening" || cultivation.realm === "qi_sensing" ? 1 : cultivation.realm === "foundation_establishment" ? 20 : cultivation.layer <= 3 ? 2 : cultivation.layer <= 6 ? 4 : 8;
}
function spiritFoodDemandForDuty(person: CharacterState, duty: CultivationDuty): number {
  const base = spiritFoodBaseDemand(person);
  return duty === "cultivate" ? Math.ceil(base * 1.5) : base;
}
function spiritFoodDemand(person: CharacterState): number {
  return spiritFoodDemandForDuty(person, person.cultivation?.duty ?? "cultivate");
}
function guardianPower(state: GameState): number {
  return Object.values(state.characters)
    .filter(person => person.status === "alive" && person.cultivation?.duty === "guard" && person.cultivation.affiliation === "clan" && !person.cultivation.breakthrough)
    .reduce((sum, person) => sum + cultivationPower(person), 0);
}

function processImmortalRumors(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  for (const intel of Object.values(state.immortalIntels)) {
    intel.freshness = Math.max(0, intel.freshness - 1 / Math.max(1, intel.expiresAtMonth - intel.discoveredAtMonth));
    if ((intel.status === "rumor" || intel.status === "lead" || intel.status === "verified") && state.clock.totalMonths > intel.expiresAtMonth) {
      intel.status = "expired";
      events.push(event(state, "IMMORTAL_INTEL_EXPIRED", { intelId: intel.id, title: intel.title }));
    }
  }
  const hasCultivator = Object.values(state.characters).some(person => person.status === "alive" && person.cultivation);
  const seekingSponsor = family.immortalPath.unlocked && !hasCultivator;
  if (state.clock.totalMonths < 120) return;
  const establishedPath = family.immortalPath.unlocked && hasCultivator;
  const rumorCooldown = seekingSponsor ? IMMORTAL_RUMOR_COOLDOWN_MONTHS * 2 : establishedPath ? IMMORTAL_RUMOR_COOLDOWN_MONTHS * 4 : IMMORTAL_RUMOR_COOLDOWN_MONTHS;
  if (family.immortalPath.lastRumorMonth !== undefined && state.clock.totalMonths - family.immortalPath.lastRumorMonth < rumorCooldown) return;
  const living = Object.values(state.characters).filter(person => person.status === "alive");
  const hasTrader = living.some(person => person.occupation === "trader");
  const hasScholar = living.some(person => person.occupation === "scholar") || family.projects.academy >= 1;
  const hasJianghu = family.lastJianghuExpeditionMonth !== undefined || family.lastMartialTournamentMonth !== undefined;
  const qualified = (hasTrader && (family.reputation >= 25 || family.projects.caravan >= 1))
    || hasScholar || hasJianghu || (family.morality >= 70 && living.some(person => person.attributes.luck >= 20));
  if (!qualified || !chanceImmortal(state, establishedPath ? .04 : .10)) return;
  const source = hasJianghu ? "jianghu" : hasScholar ? "scholar" : hasTrader ? "trade" : "fortune";
  const roll = nextImmortal(state);
  const truth: ImmortalRumorTruth = roll < .28 ? "scam" : roll < .48 ? "spirit_herb" : roll < .68 ? "ancient_trace" : roll < .88 ? "wandering_cultivator" : "sect_envoy";
  const [title, description] = IMMORTAL_RUMOR_CONTENT[truth];
  const id = `immortal-intel-${state.clock.totalMonths}-${state.rng.cursor}` as IntelId;
  state.immortalIntels[id] = {
    id, title, description, source, reliability: truth === "scam" ? .25 : .35 + nextImmortal(state) * .2, detailLevel: 0,
    freshness: 1, status: "rumor", truth, difficulty: truth === "sect_envoy" ? 3 : truth === "wandering_cultivator" ? 2 : 1,
    discoveredAtMonth: state.clock.totalMonths, expiresAtMonth: state.clock.totalMonths + 24 + intImmortal(state, 0, 24), investigationCount: 0,
  };
  family.immortalPath.lastRumorMonth = state.clock.totalMonths;
  events.push(event(state, "IMMORTAL_RUMOR_DISCOVERED", { intelId: id, title, source }));
}

function runAutonomousImmortalCommand(state: GameState, events: DomainEvent[], command: GameCommand, action: string, reason: string, characterIds?: CharacterId[]): boolean {
  const result = execute(state, command);
  if (!result.success) return false;
  Object.assign(state, result.state);
  invalidateFamilyEffects(state);
  events.push(...result.emittedEvents.map(item => ({ ...item, payload: { ...item.payload, autonomous: true } })));
  recordDecision(state, events, "steward", action, reason, characterIds);
  return true;
}

function autonomousImmortalInvestigator(state: GameState, intel: ImmortalIntelState, approach: InvestigationApproach): CharacterState | undefined {
  const busy = new Set(state.immortalInvestigations.map(item => item.investigatorId));
  const score = (person: CharacterState) => approach === "decode" ? person.attributes.intelligence + person.skills.literacy
    : approach === "track" ? person.skills.investigation + person.skills.martialArts * .5 + person.attributes.health * .25
      : approach === "purchase" ? person.skills.investigation + person.skills.commerce + person.attributes.social
        : person.skills.investigation + person.attributes.social + person.attributes.luck * .25;
  return Object.values(state.characters)
    .filter(person => person.status === "alive" && !isPlayerControlled(state, person.id) && person.householdRole === "clan_member" && !person.cultivation && !person.martialJourney && !person.martialRetreat && !person.martialSearch && !busy.has(person.id))
    .sort((a, b) => score(b) - score(a) || b.attributes.loyalty - a.attributes.loyalty)[0];
}

function assignAutonomousCultivationDuties(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const path = family.immortalPath;
  const cultivators = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation && !person.cultivation.breakthrough);
  const residents = cultivators.filter(person => person.cultivation!.affiliation === "clan").sort((a, b) => cultivationPower(b) - cultivationPower(a));
  const desired = new Map<CharacterId, CultivationDuty>();
  const used = new Set<CharacterId>();
  const take = (duty: CultivationDuty, condition: boolean) => {
    if (!condition) return;
    const person = residents.find(candidate => !used.has(candidate.id) && !isPlayerControlled(state, candidate.id));
    if (person) { desired.set(person.id, duty); used.add(person.id); }
  };
  const confirmedCandidates = Object.values(state.characters).filter(person => person.status === "alive" && !person.cultivation && person.spiritualAptitudeRevealed && (person.spiritualAptitude === "low" || person.spiritualAptitude === "medium" || person.spiritualAptitude === "high"));
  const baseDemand = cultivators.reduce((sum, person) => sum + spiritFoodBaseDemand(person), 0);
  const cultivationDemand = cultivators.reduce((sum, person) => sum + spiritFoodDemandForDuty(person, "cultivate"), 0);
  const currentFocus = family.autonomousCultivationFocusId ? state.characters[family.autonomousCultivationFocusId] : undefined;
  const focus = currentFocus?.status === "alive" && currentFocus.cultivation && cultivationBreakthroughTarget(currentFocus) && supportsCultivationTarget(currentFocus, cultivationBreakthroughTarget(currentFocus)!)
    ? currentFocus
    : [...cultivators].filter(person => { const target = cultivationBreakthroughTarget(person); return Boolean(target && supportsCultivationTarget(person, target)); }).sort((a, b) => cultivationPower(b) - cultivationPower(a) || aptitudeMultiplier(b.spiritualAptitude) - aptitudeMultiplier(a.spiritualAptitude))[0];
  if (focus) family.autonomousCultivationFocusId = focus.id; else delete family.autonomousCultivationFocusId;
  const focusTarget = focus ? cultivationBreakthroughTarget(focus) : undefined;
  const breakthroughCost = focusTarget?.cost ?? 0;
  const focusHasProgress = Boolean(focus && focusTarget && focus.cultivation!.progress >= focusTarget.progress);
  const reserveTarget = Math.max(breakthroughCost, cultivationDemand * 6);
  const savingForBreakthrough = Boolean(focus && family.spiritFood < reserveTarget);
  const hasShortage = cultivators.some(person => person.cultivation!.shortageMonths > 0);
  const recoveryLowWater = Math.max(baseDemand * 2, reserveTarget * .5);
  if (family.spiritFood < recoveryLowWater || hasShortage) family.flags.immortalSupplyRecoveryActive = true;
  else if (family.spiritFood >= reserveTarget && !hasShortage) delete family.flags.immortalSupplyRecoveryActive;
  const supplyCrisis = Boolean(family.flags.immortalSupplyRecoveryActive);
  const reserveLow = family.spiritFood < reserveTarget;
  if (path.visibility >= 65) family.flags.immortalConcealmentActive = true;
  else if (path.visibility <= 40) delete family.flags.immortalConcealmentActive;
  const concealing = Boolean(family.flags.immortalConcealmentActive);
  if (supplyCrisis) take("spirit_farming", path.spiritFieldLevel > 0);
  take("conceal", concealing && !supplyCrisis);
  take("teach", confirmedCandidates.length > 0 && !supplyCrisis);
  take("guard", path.visibility >= 25 && !supplyCrisis);
  if (!supplyCrisis) take("spirit_farming", path.spiritFieldLevel > 0 && (reserveLow || path.spiritFieldLevel * 2 < baseDemand));
  for (const person of residents) {
    if (isPlayerControlled(state, person.id)) continue;
    if (desired.has(person.id)) continue;
    const target = cultivationBreakthroughTarget(person);
    const canAdvance = Boolean(target && supportsCultivationTarget(person, target));
    desired.set(person.id, !canAdvance || savingForBreakthrough && (person.id !== focus?.id || focusHasProgress || supplyCrisis) ? path.spiritFieldLevel > 0 ? "spirit_farming" : "guard" : "cultivate");
  }
  for (const person of cultivators.filter(candidate => candidate.cultivation!.affiliation === "sect")) {
    if (isPlayerControlled(state, person.id)) continue;
    const target = cultivationBreakthroughTarget(person);
    const canAdvance = Boolean(target && supportsCultivationTarget(person, target));
    desired.set(person.id, concealing ? canAdvance ? "cultivate" : "teach"
      : !canAdvance || path.favor < 40 || savingForBreakthrough && (person.id !== focus?.id || focusHasProgress || supplyCrisis) ? "sect_service" : "cultivate");
  }
  const changed: CharacterId[] = [];
  for (const [id, duty] of desired) {
    const person = state.characters[id]; const cultivation = person.cultivation!;
    if (cultivation.duty === duty) continue;
    const changedAt = Number(person.metadata.autonomousCultivationDutySinceMonth);
    const urgentRecovery = supplyCrisis && (duty === "spirit_farming" || duty === "sect_service");
    const urgentConcealment = concealing && (duty === "conceal" || duty === "teach");
    const minimumCommitment = urgentRecovery || urgentConcealment ? 9 : 24;
    if (Number.isFinite(changedAt) && state.clock.totalMonths - changedAt < minimumCommitment) continue;
    cultivation.duty = duty; changed.push(id);
    person.metadata.autonomousCultivationDutySinceMonth = state.clock.totalMonths;
    events.push(event(state, "CULTIVATION_DUTY_CHANGED", { characterId: id, duty, autonomous: true }));
  }
  if (changed.length) recordDecision(state, events, "steward", "Điều phối tiên đạo", `${concealing ? "Đang ẩn nhánh tu hành; " : ""}cân bằng tu luyện, truyền pháp, dự trữ ${round2(family.spiritFood)}/${round2(reserveTarget)} linh thực và mức chú ý ${round2(path.visibility)}/100.`, changed);
}

function processAutonomousImmortalPath(state: GameState, events: DomainEvent[]): void {
  let family = state.families[FAMILY_ID];
  if (!fullAutonomy(family) || populationEmergency(state)) return;

  const verified = family.immortalPath.visibility < 80 ? Object.values(state.immortalIntels).filter(intel => intel.status === "verified" && state.clock.totalMonths <= intel.expiresAtMonth).sort((a, b) => b.detailLevel - a.detailLevel || b.reliability - a.reliability)[0] : undefined;
  if (verified) {
    const representatives = Object.values(state.characters).filter(person => person.status === "alive" && !isPlayerControlled(state, person.id) && person.householdRole === "clan_member" && !person.martialJourney && !person.martialRetreat && !person.cultivation?.breakthrough);
    const representative = representatives.sort((a, b) => (b.attributes.social + b.attributes.luck * .4 + b.attributes.loyalty * .2 + cultivationPower(b) * 4 + martialTier(b) * 3) - (a.attributes.social + a.attributes.luck * .4 + a.attributes.loyalty * .2 + cultivationPower(a) * 4 + martialTier(a) * 3))[0];
    if (representative) {
      const surplus = family.treasury - safeTreasury(state);
      const canServe = cultivationPower(representative) >= 1 || martialTier(representative) >= 2;
      const approach: "respectful" | "gift" | "service" = family.activeStrategy === "prosperity" && surplus >= 200 ? "gift" : canServe ? "service" : "respectful";
      runAutonomousImmortalCommand(state, events, { type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId: verified.id, representativeId: representative.id, approach }, "Tiếp xúc tiên duyên", `Cơ hội ${verified.title} đã xác thực; chọn ${approach} theo năng lực đại diện và quỹ an toàn.`, [representative.id]);
    }
  }

  family = state.families[FAMILY_ID];
  const activeIntelIds = new Set(state.immortalInvestigations.map(item => item.intelId));
  const lead = family.immortalPath.visibility < 80
    ? Object.values(state.immortalIntels).filter(intel => (intel.status === "lead" || intel.status === "rumor") && !activeIntelIds.has(intel.id) && state.clock.totalMonths <= intel.expiresAtMonth)
      .sort((a, b) => (Number(b.status === "lead") - Number(a.status === "lead")) || b.detailLevel - a.detailLevel || b.reliability * b.freshness - a.reliability * a.freshness)[0]
    : undefined;
  if (lead && state.immortalInvestigations.length < 2) {
    const approach: InvestigationApproach = lead.source === "scholar" ? "decode" : lead.source === "trade" ? "purchase" : lead.source === "jianghu" ? "track" : "inquire";
    const investigator = autonomousImmortalInvestigator(state, lead, approach);
    if (investigator) {
      const desired = ({ survival: 10, prosperity: 50, education: 40, martial: 30 } as const)[family.activeStrategy];
      const investment = Math.max(0, Math.min(desired, Math.floor(family.treasury - safeTreasury(state))));
      runAutonomousImmortalCommand(state, events, { type: "START_IMMORTAL_INVESTIGATION", intelId: lead.id, investigatorId: investigator.id, approach, investment }, "Điều tra tiên tung", `Tin ${lead.title} còn ${lead.expiresAtMonth - state.clock.totalMonths} tháng; dùng ${approach}, chi ${investment} tiền nhưng không chạm quỹ sinh tồn.`, [investigator.id]);
    }
  }

  family = state.families[FAMILY_ID];
  if (!family.immortalPath.unlocked) return;
  assignAutonomousCultivationDuties(state, events);
  family = state.families[FAMILY_ID];
  const cultivators = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation);
  const totalDemand = cultivators.reduce((sum, person) => sum + spiritFoodDemandForDuty(person, "cultivate"), 0);
  const fieldLevel = family.immortalPath.spiritFieldLevel; const fieldCost = SPIRIT_FIELD_BASE_COST * (fieldLevel + 1); const fieldContribution = 100 * (fieldLevel + 1);
  const fieldProduction = fieldLevel * 2;
  const needsField = fieldLevel < 5 && ((cultivators.length === 0 && fieldLevel === 0) || (cultivators.length > 0 && (fieldLevel === 0 || fieldProduction < totalDemand * 1.25 || family.spiritFood < totalDemand * 12)));
  const nextFieldLevel = fieldLevel + 1;
  const fieldReviewDue = fieldLevel === 0 || state.clock.totalMonths % 12 === 0;
  const requiredFavor = spiritFieldFavorRequirement(nextFieldLevel);
  const favorCost = spiritFieldFavorCost(nextFieldLevel);
  const cultivationGate = spiritFieldCultivationGate(state, nextFieldLevel);
  if (needsField && fieldReviewDue && cultivationGate && family.immortalPath.favor >= requiredFavor && family.treasury - fieldCost >= safeTreasury(state) && family.contributionTreasury >= fieldContribution) {
    if (runAutonomousImmortalCommand(state, events, { type: "BUILD_SPIRIT_FIELD" }, "Mở rộng linh điền", `Đợt đầu tư năm nay cần Favor ${requiredFavor} (tiêu ${favorCost}) và nền tu vi phù hợp; sản lượng ${fieldProduction}/tháng chưa đủ cho nhu cầu ${totalDemand}/tháng.`, cultivators.map(person => person.id))) {
      family = state.families[FAMILY_ID];
      assignAutonomousCultivationDuties(state, events);
    }
  }

  family = state.families[FAMILY_ID];
  const ritualCultivators = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation);
  const ritualOfficiant = ritualCultivators
    .filter(person => person.householdRole === "clan_member" && person.cultivation!.affiliation === "clan" && !person.cultivation!.breakthrough && !isPlayerControlled(state, person.id))
    .sort((a, b) => cultivationPower(b) - cultivationPower(a) || b.cultivation!.stability - a.cultivation!.stability)[0];
  if (ritualOfficiant) {
    const ritualDemand = ritualCultivators.reduce((sum, person) => sum + spiritFoodDemandForDuty(person, "cultivate"), 0);
    const breakthroughReserve = Math.max(0, ...ritualCultivators.map(person => {
      const target = cultivationBreakthroughTarget(person);
      return target && supportsCultivationTarget(person, target) ? target.cost : 0;
    }));
    const spiritReserve = Math.max(ritualDemand * 12, breakthroughReserve);
    const nextFieldFavorReserve = family.immortalPath.spiritFieldLevel < 5 ? spiritFieldFavorRequirement(family.immortalPath.spiritFieldLevel + 1) : 0;
    const chooseRitual = (): { ritualId: ImmortalRitualId; reason: string } | undefined => {
      const harvest = immortalRitualQuote(state, "bless_harvest", ritualOfficiant.id);
      if (foodMonths(state) < 6 && harvest.canPerform && family.spiritFood >= spiritReserve + harvest.spiritFoodCost) {
        return { ritualId: "bless_harvest", reason: `Kho lương chỉ còn ${round2(foodMonths(state))} tháng; đổi ${harvest.spiritFoodCost} linh thực lấy ${harvest.mortalFoodGain} lương nhưng vẫn giữ ${round2(spiritReserve)} linh thực dự phòng.` };
      }
      const veil = immortalRitualQuote(state, "veil_heaven", ritualOfficiant.id);
      if (family.immortalPath.visibility >= 70 && veil.canPerform && family.spiritFood >= ritualDemand * 12 + veil.spiritFoodCost && family.immortalPath.favor >= nextFieldFavorReserve + veil.favorCost) {
        return { ritualId: "veil_heaven", reason: `Hiển lộ ${round2(family.immortalPath.visibility)}/100 đã nguy hiểm; hạ ${Math.abs(veil.visibilityDelta)} điểm mà vẫn giữ favor cho cấp linh điền kế tiếp.` };
      }
      const communion = immortalRitualQuote(state, "dao_communion", ritualOfficiant.id);
      if (state.clock.totalMonths % 12 === 0 && ritualCultivators.filter(person => person.cultivation!.affiliation === "clan").length >= 2 && family.immortalPath.visibility <= 45 && communion.canPerform && family.spiritFood >= spiritReserve + communion.spiritFoodCost && family.immortalPath.favor >= nextFieldFavorReserve + communion.favorCost) {
        return { ritualId: "dao_communion", reason: `Đạo đàn thường niên tăng ${communion.cultivationProgressGain} tiến độ cho ${communion.affectedCultivators} tu sĩ; dự trữ và độ ẩn kín đều đang an toàn.` };
      }
      return undefined;
    };
    const ritual = chooseRitual();
    if (ritual) runAutonomousImmortalCommand(state, events, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: ritual.ritualId, officiantId: ritualOfficiant.id }, "Cử hành nghi thức tiên gia", ritual.reason, [ritualOfficiant.id]);
  }

  family = state.families[FAMILY_ID];
  const favorReserve = family.immortalPath.spiritFieldLevel < 5 ? spiritFieldFavorRequirement(family.immortalPath.spiritFieldLevel + 1) : 0;
  const fallbackVeil = ritualOfficiant ? immortalRitualQuote(state, "veil_heaven", ritualOfficiant.id) : undefined;
  const savingForVeil = Boolean(fallbackVeil?.canPerform && family.spiritFood >= totalDemand * 12 + fallbackVeil.spiritFoodCost && family.immortalPath.favor >= favorReserve + fallbackVeil.favorCost);
  if (family.immortalPath.visibility >= 65 && family.immortalPath.favor >= favorReserve + 1 && !savingForVeil) {
    family.immortalPath.favor = round2(family.immortalPath.favor - 1);
    family.immortalPath.visibility = Math.max(0, family.immortalPath.visibility - 2);
    events.push(event(state, "IMMORTAL_VISIBILITY_MITIGATED", { favorCost: 1, favorReserve, visibility: family.immortalPath.visibility, autonomous: true }));
  }

  const untested = Object.values(state.characters).filter(person => person.status === "alive" && !isPlayerControlled(state, person.id) && person.householdRole === "clan_member" && !person.spiritualAptitudeRevealed && age(person, state.clock.totalMonths) >= 12)
    .sort((a, b) => age(a, state.clock.totalMonths) - age(b, state.clock.totalMonths) || b.attributes.luck - a.attributes.luck || b.attributes.loyalty - a.attributes.loyalty)[0];
  const currentDemand = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation).reduce((sum, person) => sum + spiritFoodDemand(person), 0);
  const spiritReserve = currentDemand * 12;
  const testingReserve = spiritReserve + (currentDemand === 0 ? 12 : 0);
  if (untested && family.spiritFood >= testingReserve + 1) {
    runAutonomousImmortalCommand(state, events, { type: "TEST_SPIRITUAL_APTITUDE", characterId: untested.id }, "Thử linh căn", `Ưu tiên hậu bối ${age(untested, state.clock.totalMonths)} tuổi; sau phép thử vẫn giữ dự trữ linh thực cho tu sĩ hiện tại.`, [untested.id]);
  }

  family = state.families[FAMILY_ID];
  const currentCultivators = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation);
  const wanderingFaintOpening = canWanderingGuideFaintInitiation(state);
  const candidate = Object.values(state.characters).filter(person => person.status === "alive" && !isPlayerControlled(state, person.id) && person.householdRole === "clan_member" && !person.cultivation && person.spiritualAptitudeRevealed && (person.spiritualAptitude === "low" || person.spiritualAptitude === "medium" || person.spiritualAptitude === "high" || (person.spiritualAptitude === "faint" && ((hasSectSponsorship(family) && family.immortalPath.favor >= 20) || wanderingFaintOpening))) && age(person, state.clock.totalMonths) >= 12)
    .sort((a, b) => (["none", "faint", "low", "medium", "high"].indexOf(b.spiritualAptitude) - ["none", "faint", "low", "medium", "high"].indexOf(a.spiritualAptitude)) || age(a, state.clock.totalMonths) - age(b, state.clock.totalMonths) || b.attributes.loyalty - a.attributes.loyalty)[0];
  const cultivatorCap = 1 + family.immortalPath.spiritFieldLevel + Math.floor(family.immortalPath.favor / 50);
  if (candidate && family.immortalPath.visibility < 80 && currentCultivators.length < cultivatorCap) {
    const affiliation: "clan" | "sect" = candidate.spiritualAptitude === "faint" && hasSectSponsorship(family) ? "sect" : "clan";
    const initiationCost = initiationSpiritFoodCost(candidate.spiritualAptitude);
    const projectedDemand = affiliation === "sect" ? currentDemand : currentDemand + 2;
    const sustainableProduction = family.immortalPath.spiritFieldLevel * 2 + currentCultivators.filter(person => person.cultivation!.affiliation === "sect" && person.cultivation!.duty === "sect_service").length;
    const sustainable = affiliation === "sect" ? family.spiritFood >= initiationCost && sustainableProduction + 1 >= projectedDemand
      : family.spiritFood >= initiationCost + projectedDemand * 6 && sustainableProduction >= projectedDemand && (family.immortalPath.spiritFieldLevel > 0 || family.spiritFood >= 36);
    if (sustainable) runAutonomousImmortalCommand(state, events, { type: "START_CULTIVATION", characterId: candidate.id, affiliation }, "Chọn người khai linh", `${aptitudeMultiplier(candidate.spiritualAptitude) >= 1.35 ? "Tư chất nổi bật" : "Tư chất đủ dùng"}; chọn ${affiliation === "sect" ? "tông môn để giảm gánh linh thực ban đầu" : "ở lại gia tộc vì đã có nền cung ứng và truyền pháp"}.`, [candidate.id]);
  }

  family = state.families[FAMILY_ID];
  const ready = Object.values(state.characters).filter(person => {
    const target = cultivationBreakthroughTarget(person); const cultivation = person.cultivation;
    if (!target || !supportsCultivationTarget(person, target) || !cultivation || person.status !== "alive" || isPlayerControlled(state, person.id) || cultivation.breakthrough || cultivation.daoInjuryMonths > 0 || cultivation.stability < 60 || cultivation.progress < target.progress) return false;
    if (target.realm === "foundation_establishment" && family.immortalPath.spiritFieldLevel < 3 && !(cultivation.affiliation === "sect" && family.immortalPath.favor >= 40)) return false;
    return family.spiritFood >= target.cost;
  }).sort((a, b) => cultivationPower(b) - cultivationPower(a) || aptitudeMultiplier(b.spiritualAptitude) - aptitudeMultiplier(a.spiritualAptitude))[0];
  if (ready) {
    const target = cultivationBreakthroughTarget(ready)!;
    runAutonomousImmortalCommand(state, events, { type: "START_CULTIVATION_BREAKTHROUGH", characterId: ready.id }, "Bế quan phá cảnh tiên đạo", `${nameOf(ready)} đủ tiến độ; chi ${target.cost} linh thực. Bot chấp nhận cạn quỹ tạm thời vì linh điền và trợ cấp tông môn hiện đủ phục hồi khẩu phần.`, [ready.id]);
  }
}

function completeImmortalInvestigation(state: GameState, investigation: GameState["immortalInvestigations"][number], events: DomainEvent[]): void {
  const intel = state.immortalIntels[investigation.intelId];
  const investigator = state.characters[investigation.investigatorId];
  if (!intel || !investigator || investigator.status !== "alive" || intel.status === "expired") return;
  intel.investigationCount += 1;
  const approachSkill = investigation.approach === "decode" ? investigator.attributes.intelligence + investigator.skills.literacy
    : investigation.approach === "track" ? investigator.skills.investigation + investigator.skills.martialArts * .5
      : investigator.skills.investigation + investigator.attributes.social;
  const sourceFit = (investigation.approach === "purchase" && intel.source === "trade") || (investigation.approach === "decode" && intel.source === "scholar") || (investigation.approach === "track" && intel.source === "jianghu") ? .15 : 0;
  const successChance = Math.min(.92, .28 + approachSkill * .006 + investigator.attributes.luck * .002 + investigation.investment * .003 + sourceFit - intel.difficulty * .07 - (1 - intel.freshness) * .15);
  const success = chanceImmortal(state, successChance);
  investigator.skills.investigation += success ? 2 : 1;
  grantContribution(state, investigator, success ? 5 : 2);
  if (intel.truth === "scam" && (success || intel.investigationCount >= 2)) {
    intel.status = "false"; intel.reliability = 0;
    state.families[FAMILY_ID].information = round2(state.families[FAMILY_ID].information + 2);
    events.push(event(state, "IMMORTAL_RUMOR_DISPROVED", { intelId: intel.id, investigatorId: investigator.id, successChance }));
    return;
  }
  if (success) {
    const detailGain = investigation.investment >= 50 ? 2 : 1;
    intel.detailLevel = Math.min(4, intel.detailLevel + detailGain);
    intel.reliability = Math.min(.98, intel.reliability + .18 + investigation.investment * .001);
    intel.status = intel.detailLevel >= 3 ? "verified" : "lead";
    state.families[FAMILY_ID].information = round2(state.families[FAMILY_ID].information + 1 + detailGain);
    events.push(event(state, intel.status === "verified" ? "IMMORTAL_OPPORTUNITY_VERIFIED" : "IMMORTAL_INTEL_ADVANCED", { intelId: intel.id, investigatorId: investigator.id, detailLevel: intel.detailLevel, reliability: intel.reliability, successChance }));
  } else {
    intel.reliability = Math.max(.05, intel.reliability - .08);
    if (intel.investigationCount >= 4) intel.status = "expired";
    events.push(event(state, "IMMORTAL_INVESTIGATION_FAILED", { intelId: intel.id, investigatorId: investigator.id, successChance }));
  }
}

function processImmortalDaily(state: GameState, events: DomainEvent[]): void {
  for (let index = state.immortalInvestigations.length - 1; index >= 0; index -= 1) {
    const investigation = state.immortalInvestigations[index]!;
    investigation.remainingDays -= 1;
    if (investigation.remainingDays > 0) continue;
    completeImmortalInvestigation(state, investigation, events);
    state.immortalInvestigations.splice(index, 1);
  }
  for (const person of Object.values(state.characters)) {
    const breakthrough = person.cultivation?.breakthrough;
    if (!breakthrough || person.status !== "alive") continue;
    breakthrough.remainingDays -= 1;
    if (breakthrough.remainingDays > 0) continue;
    const cultivation = person.cultivation!;
    const success = chanceImmortal(state, 1 - breakthrough.risk);
    if (success) {
      cultivation.realm = breakthrough.targetRealm; cultivation.layer = breakthrough.targetLayer; cultivation.progress = 0;
      cultivation.stability = Math.min(100, cultivation.stability + 10);
      const family = state.families[FAMILY_ID]; family.immortalPath.legacy += breakthrough.targetRealm === "foundation_establishment" ? 20 : breakthrough.targetRealm === "qi_refining" ? 3 : 1;
      family.prestige = round2(family.prestige + (breakthrough.targetRealm === "foundation_establishment" ? 40 : breakthrough.targetRealm === "qi_refining" ? 5 + breakthrough.targetLayer : 2));
      family.influence = round2(family.influence + (breakthrough.targetRealm === "foundation_establishment" ? 10 : 1)); family.immortalPath.visibility = Math.min(100, family.immortalPath.visibility + (breakthrough.targetRealm === "foundation_establishment" ? 20 : 3 + breakthrough.targetLayer));
      history(state, "major_event", `${nameOf(person)} đột phá ${cultivationName(person)}`, `${nameOf(person)} hoàn thành bế quan và bước vào ${cultivationName(person)}.`, [person.id], breakthrough.targetRealm === "qi_refining" ? 5 : 4);
      events.push(event(state, "CULTIVATION_BREAKTHROUGH_SUCCEEDED", { characterId: person.id, realm: cultivation.realm, layer: cultivation.layer }));
    } else {
      const injuryMonths = 6 + intImmortal(state, 0, 12) + breakthrough.targetLayer * 2;
      cultivation.daoInjuryMonths = injuryMonths; cultivation.stability = Math.max(20, cultivation.stability - 25); cultivation.progress = Math.max(0, cultivation.progress * .5);
      events.push(event(state, "CULTIVATION_BREAKTHROUGH_FAILED", { characterId: person.id, targetRealm: breakthrough.targetRealm, targetLayer: breakthrough.targetLayer, injuryMonths }));
    }
    delete cultivation.breakthrough;
  }
}

function processCultivationMonth(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const path = family.immortalPath;
  if (!path.unlocked) return;
  const cultivators = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation);
  const largestBreakthroughCost = Math.max(0, ...cultivators.map(person => {
    const target = cultivationBreakthroughTarget(person);
    return target && supportsCultivationTarget(person, target) ? target.cost : 0;
  }));
  if (cultivators.length === 0 && path.visibility > 0) path.visibility = Math.max(0, path.visibility - 1);
  let worldlyServiceCapacity = Math.max(0, 20 + family.reputation + family.influence * 5 + family.projects.caravan * 20);
  if (path.spiritFieldLevel > 0) {
    const keepers = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation?.duty === "spirit_farming" && person.cultivation.affiliation === "clan");
    const demand = cultivators.reduce((sum, person) => sum + spiritFoodDemand(person), 0);
    // Production happens before this month's upkeep. Keep one extra gross
    // month in storage so the next autonomous review can still see its
    // protected one-month reserve after upkeep and duty support settle.
    const storageTarget = Math.max(36, demand * 24 + path.spiritFieldLevel * 24, largestBreakthroughCost + demand * 2);
    const keeperBonus = Math.min(1.5, keepers.reduce((sum, person) => sum + aptitudeFieldBonus(person.spiritualAptitude) + Math.max(0, cultivationPower(person) - 1) * .05, 0));
    const potential = path.spiritFieldLevel * (cultivators.length ? 2 : .5) * (1 + keeperBonus);
    const produced = round2(Math.max(0, Math.min(potential, storageTarget - family.spiritFood)));
    if (produced > 0) {
      family.spiritFood = round2(family.spiritFood + produced);
      events.push(event(state, "SPIRIT_FOOD_PRODUCED", { amount: produced, fieldLevel: path.spiritFieldLevel, keepers: keepers.length, keeperBonus, storageTarget }));
    }
  }
  for (const person of Object.values(state.characters)) {
    const cultivation = person.cultivation;
    if (!cultivation || person.status !== "alive") continue;
    if (cultivation.daoInjuryMonths > 0) cultivation.daoInjuryMonths -= 1;
    const demand = spiritFoodDemand(person);
    // A sect-service ration is paid at the start of the month, so a disciple
    // can actually use it for upkeep instead of being marked short first.
    const sectSpiritSupport = cultivation.duty === "sect_service" ? Math.max(1, Math.ceil((demand - 1) * .4)) : 0;
    if (sectSpiritSupport > 0) family.spiritFood = round2(family.spiritFood + sectSpiritSupport);
    if (family.spiritFood >= demand) {
      family.spiritFood = round2(family.spiritFood - demand); cultivation.shortageMonths = 0;
      cultivation.stability = Math.min(100, cultivation.stability + aptitudeStabilityRecovery(person.spiritualAptitude));
    } else {
      cultivation.shortageMonths += 1; cultivation.stability = Math.max(0, cultivation.stability - 8); family.spiritFood = 0;
      if (cultivation.shortageMonths >= 3) cultivation.daoInjuryMonths = Math.max(cultivation.daoInjuryMonths, 3);
      events.push(event(state, "CULTIVATOR_SPIRIT_FOOD_SHORTAGE", { characterId: person.id, demand, shortageMonths: cultivation.shortageMonths, stability: cultivation.stability }));
      continue;
    }
    if (cultivation.breakthrough || cultivation.daoInjuryMonths > 0) continue;
    const affiliation = cultivation.affiliation === "sect" ? 1.15 : 1;
    const dutyMultiplier = cultivation.duty === "cultivate" ? 1 : cultivation.duty === "sect_service" ? .65 : cultivation.duty === "teach" ? .35 : .2;
    const target = cultivationBreakthroughTarget(person);
    if (target && supportsCultivationTarget(person, target)) cultivation.progress = round2(cultivation.progress + aptitudeMultiplier(person.spiritualAptitude) * affiliation * dutyMultiplier);
    let dutyContribution = cultivation.duty === "cultivate" ? .2 : cultivation.duty === "conceal" ? 1 : cultivation.duty === "spirit_farming" ? 1 + cultivationPower(person) * .25 : .5;
    if (cultivation.duty === "sect_service") {
      const stipend = round2(2 + cultivationPower(person) * 2);
      dutyContribution = 1 + cultivationPower(person) * .5;
      path.favor = round2(Math.min(100, path.favor + .15)); family.treasury = round2(family.treasury + stipend); path.visibility = Math.min(100, path.visibility + .2);
      if (chanceImmortal(state, .004 + cultivationPower(person) * .0005)) {
        cultivation.daoInjuryMonths = Math.max(cultivation.daoInjuryMonths, intImmortal(state, 1, 3)); cultivation.stability = Math.max(20, cultivation.stability - 8);
        events.push(event(state, "SECT_SERVICE_INJURY", { characterId: person.id, daoInjuryMonths: cultivation.daoInjuryMonths, stipend }));
      }
      events.push(event(state, "CULTIVATION_SERVICE_REVENUE", { characterId: person.id, duty: cultivation.duty, revenue: stipend, spiritFood: sectSpiritSupport, favor: .15 }));
    } else if (cultivation.duty === "conceal") path.visibility = Math.max(0, path.visibility - 1);
    else if (cultivation.duty === "teach") {
      path.legacy = round2(path.legacy + .25);
      const students = Object.values(state.characters).filter(candidate => candidate.status === "alive" && !candidate.cultivation && candidate.spiritualAptitudeRevealed && candidate.spiritualAptitude !== "none").length;
      dutyContribution = 1 + Math.min(5, students) * .25 + cultivationPower(person) * .25;
      const revenue = round2(Math.min(worldlyServiceCapacity, students > 0 ? 3 + cultivationPower(person) * 4 : 0));
      if (revenue > 0) { family.treasury = round2(family.treasury + revenue); worldlyServiceCapacity -= revenue; events.push(event(state, "CULTIVATION_SERVICE_REVENUE", { characterId: person.id, duty: cultivation.duty, revenue, students })); }
    } else if (cultivation.duty === "guard") {
      dutyContribution = 1 + cultivationPower(person) * .5;
      const revenue = round2(Math.min(worldlyServiceCapacity, 4 + cultivationPower(person) * 8));
      if (revenue > 0) { family.treasury = round2(family.treasury + revenue); worldlyServiceCapacity -= revenue; path.visibility = Math.min(100, path.visibility + .15); events.push(event(state, "CULTIVATION_SERVICE_REVENUE", { characterId: person.id, duty: cultivation.duty, revenue })); }
    }
    grantContribution(state, person, dutyContribution);
  }
  const residentConcealer = cultivators.some(person => person.cultivation?.affiliation === "clan" && person.cultivation.duty === "conceal");
  if (family.flags.immortalConcealmentActive && !residentConcealer && path.visibility > 0) path.visibility = Math.max(0, path.visibility - .5);
  if (path.visibility >= 25 && (path.lastThreatMonth === undefined || state.clock.totalMonths - path.lastThreatMonth >= 12) && chanceImmortal(state, .03 + path.visibility * .001)) {
    path.lastThreatMonth = state.clock.totalMonths;
    const guard = guardianPower(state); const severity = Math.max(0, Math.ceil(path.visibility / 20) - Math.floor(guard));
    if (severity <= 0) {
      family.prestige = round2(family.prestige + 2); path.visibility = Math.max(0, path.visibility - 3);
      events.push(event(state, "IMMORTAL_THREAT_DETERRED", { guardianPower: guard, visibility: path.visibility }));
    } else {
      const protectedSpirit = Math.max(largestBreakthroughCost, cultivators.reduce((sum, person) => sum + spiritFoodBaseDemand(person), 0) * 2);
      const spiritLoss = Math.min(Math.max(0, family.spiritFood - protectedSpirit), severity * 3); const moneyLoss = Math.min(family.treasury, severity * 30);
      family.spiritFood = round2(family.spiritFood - spiritLoss); family.treasury = round2(family.treasury - moneyLoss); path.visibility = Math.min(100, path.visibility + 2);
      events.push(event(state, "IMMORTAL_PRESSURE_SUFFERED", { severity, spiritLoss, protectedSpirit, moneyLoss, guardianPower: guard }));
    }
  }
}

function recordWorldEncounter(state: GameState, events: DomainEvent[], faction: WorldFactionState, kind: WorldEncounterKind, title: string, description: string, outcome: "positive" | "neutral" | "negative", characterIds: CharacterId[], type: string): void {
  const encounter = { id: `world-${state.clock.totalMonths}-${state.world.encounters.length}`, month: state.clock.totalMonths, factionId: faction.id, kind, title, description, outcome, characterIds };
  state.world.encounters.push(encounter);
  if (state.world.encounters.length > 100) state.world.encounters.splice(0, state.world.encounters.length - 100);
  faction.lastInteractionMonth = state.clock.totalMonths;
  history(state, "major_event", title, description, characterIds, faction.kind === "immortal_clan" ? 5 : 3);
  events.push(event(state, type, { factionId: faction.id, factionName: faction.name, kind, outcome, characterIds }));
}

function processPolity(state: GameState, events: DomainEvent[]): void {
  const polity = homePolity(state); const family = state.families[FAMILY_ID];
  if (state.clock.totalMonths > 0 && state.clock.totalMonths - polity.lastTransitionMonth >= 72 && chanceWorld(state, .42)) {
    const options = (Object.keys(POLITY_ERA_RULES) as PolityEra[]).filter(era => era !== polity.era);
    const nextEra = options[Math.floor(nextWorld(state) * options.length)]!;
    const oldEra = polity.era; Object.assign(polity, POLITY_ERA_RULES[nextEra], { era: nextEra, lastTransitionMonth: state.clock.totalMonths });
    if (nextEra === "succession" || nextEra === "restoration") polity.rulerName = nextEra === "succession" ? "Tân quân chưa định" : "Lương Tuyên Đế";
    for (const region of state.world.regions.filter(region => region.polityId === polity.id)) {
      region.danger = Math.max(1, Math.min(5, region.danger + (polity.atWar ? 1 : -1)));
      region.prosperity = Math.max(1, Math.min(5, region.prosperity + (nextEra === "prosperity" || nextEra === "restoration" ? 1 : nextEra === "fragmentation" ? -1 : 0)));
    }
    const description = `${polity.name} chuyển từ ${POLITY_ERA_NAMES[oldEra]} sang ${POLITY_ERA_NAMES[nextEra]}. ${polity.rulerName} nắm triều cục; luật thuế, thương lộ và an ninh địa phương đổi theo.`;
    history(state, "major_event", `${polity.name}: ${POLITY_ERA_NAMES[nextEra]}`, description, [], 5);
    events.push(event(state, "POLITY_ERA_CHANGED", { polityId: polity.id, oldEra, era: nextEra, stability: polity.stability, atWar: polity.atWar }));
    if (state.events.pendingEvents.length < 3) {
      const choices: EventChoice[] = polity.atWar
        ? [{ id: "support", label: "Đóng góp quân nhu", description: "Nộp tiền, đổi lấy danh tiếng và quan hệ triều đình.", effects: [{ type: "CHANGE_RESOURCE", resource: "treasury", amount: -20 }, { type: "CHANGE_REPUTATION", amount: 3 }] }, { id: "avoid", label: "Tránh can dự", description: "Giữ vốn nhưng bị xem là kém nhiệt thành.", effects: [{ type: "CHANGE_REPUTATION", amount: -2 }] }]
        : [{ id: "comply", label: "Tuân theo tân lệnh", description: "Ổn định quan hệ với quan phủ.", effects: [{ type: "CHANGE_REPUTATION", amount: 2 }] }, { id: "exploit", label: "Tìm khoảng trống thị trường", description: "Đổi danh tiếng lấy thông tin và cơ hội thương mại.", effects: [{ type: "CHANGE_REPUTATION", amount: -1 }, { type: "CHANGE_RESOURCE", resource: "information", amount: 2 }] }];
      queuePendingEvent(state, "polity_decree", `${polity.name} ban tân lệnh`, description, choices, { polityId: polity.id, era: nextEra });
      events.push(event(state, "PENDING_EVENT_QUEUED", { definitionId: "polity_decree", polityId: polity.id }));
    }
  }
  if (state.clock.totalMonths % 12 === 0) {
    const stance = family.politicalStance ?? "compliant";
    if (stance === "mercantile" && polity.commerceModifier > 1) family.information = round2(family.information + 1);
    if (stance === "martial" && polity.martialPolicy === "encourage") family.prestige = round2(family.prestige + 1);
    if (stance === "independent" && polity.stability < 45) family.influence = round2(family.influence + 1);
  }
}

function processWorld(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const living = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member");
  const cultivators = living.filter(person => person.cultivation);
  const martialTeam = living.filter(person => !person.cultivation && !isPlayerControlled(state, person.id)).sort((a, b) => martialTier(b) - martialTier(a) || b.skills.martialArts - a.skills.martialArts).slice(0, 3);
  const immortalTeam = cultivators.filter(person => !isPlayerControlled(state, person.id)).sort((a, b) => cultivationPower(b) - cultivationPower(a)).slice(0, 3);
  if (state.clock.totalMonths % 12 === 0) {
    for (const faction of Object.values(state.world.factions)) {
      const growth = faction.kind === "immortal_clan" ? .01 : .02 + nextWorld(state) * .04;
      faction.power = round2(Math.min(faction.kind === "immortal_clan" ? 30 : 12, faction.power + growth));
    }
  }

  const hiddenMartial = Object.values(state.world.factions).filter(faction => faction.kind === "martial_clan" && !faction.discovered);
  if (hiddenMartial.length && chanceWorld(state, .025 + Math.min(.06, family.information * .002 + family.reputation * .0005 + family.projects.caravan * .005))) {
    const faction = hiddenMartial[Math.floor(nextWorld(state) * hiddenMartial.length)]!;
    faction.discovered = true; faction.discoveredAtMonth = state.clock.totalMonths;
    family.information = round2(family.information + 1);
    recordWorldEncounter(state, events, faction, "discovery", `Biết đến ${faction.name}`, `Thương lộ và tin giang hồ giúp Phạm gia xác định ${faction.name} tại ${state.world.regions.find(region => region.id === faction.regionId)?.name}.`, "neutral", martialTeam.map(person => person.id), "WORLD_MARTIAL_FACTION_DISCOVERED");
  }

  if (state.clock.totalMonths >= 120) {
    const hiddenImmortal = Object.values(state.world.factions).filter(faction => faction.kind === "immortal_clan" && !faction.discovered);
    const ownImmortalPower = immortalTeam.reduce((sum, person) => sum + cultivationPower(person), 0);
    const discoveryChance = cultivators.length ? .012 + Math.min(.035, ownImmortalPower * .002 + family.immortalPath.legacy * .0002)
      : family.immortalPath.unlocked ? .002 : .00015;
    if (hiddenImmortal.length && chanceWorld(state, discoveryChance)) {
      const faction = hiddenImmortal[Math.floor(nextWorld(state) * hiddenImmortal.length)]!;
      faction.discovered = true; faction.discoveredAtMonth = state.clock.totalMonths;
      family.immortalPath.visibility = Math.min(100, family.immortalPath.visibility + 2);
      recordWorldEncounter(state, events, faction, "discovery", `Thoáng thấy ${faction.name}`, `${immortalTeam[0] ? nameOf(immortalTeam[0]) : "Người của Phạm gia"} lần theo linh khí và nhận ra dấu vết của một thế lực ẩn: ${faction.name}.`, "neutral", immortalTeam.map(person => person.id), "WORLD_IMMORTAL_FACTION_DISCOVERED");
    }
  }

  const martialFactions = Object.values(state.world.factions).filter(faction => faction.kind === "martial_clan" && faction.discovered && (faction.lastInteractionMonth === undefined || state.clock.totalMonths - faction.lastInteractionMonth >= 18));
  if (martialTeam.length && martialFactions.length && chanceWorld(state, .045)) {
    const faction = martialFactions[Math.floor(nextWorld(state) * martialFactions.length)]!;
    const roll = nextWorld(state); const ownPower = martialTeam.reduce((sum, person) => sum + martialTier(person) + person.skills.martialArts / 250, 0);
    if (roll < .4) {
      faction.relation = Math.min(100, faction.relation + 5); family.prestige = round2(family.prestige + 2);
      for (const person of martialTeam) { person.skills.martialArts += 1; grantContribution(state, person, 5); }
      recordWorldEncounter(state, events, faction, "exchange", `Luận võ với ${faction.name}`, `${martialTeam.map(nameOf).join(", ")} trao đổi chiêu thức ${faction.specialty}, đôi bên đều có thu hoạch.`, "positive", martialTeam.map(person => person.id), "WORLD_MARTIAL_EXCHANGE");
    } else if (roll < .72) {
      const won = ownPower >= faction.power || chanceWorld(state, Math.min(.8, .25 + ownPower / Math.max(1, faction.power) * .25));
      faction.relation = Math.max(-100, faction.relation + (won ? 2 : -4)); family.prestige = round2(Math.max(0, family.prestige + (won ? 4 : -1)));
      if (!won && martialTeam[0]) martialTeam[0].healthConditions.push({ id: "injury", severity: 2, remainingMonths: 2 });
      recordWorldEncounter(state, events, faction, "rivalry", `${won ? "Thắng" : "Thua"} trận tỷ võ với ${faction.name}`, `${martialTeam.map(nameOf).join(", ")} ${won ? "giành phần hơn" : "chịu thất thế"} trong một cuộc tranh phong có giới hạn.`, won ? "positive" : "negative", martialTeam.map(person => person.id), "WORLD_MARTIAL_RIVALRY");
    } else {
      const revenue = round2(20 + family.projects.caravan * 10 + faction.power * 5);
      faction.relation = Math.min(100, faction.relation + 4); family.treasury = round2(family.treasury + revenue); family.reputation = round2(family.reputation + 2);
      recordWorldEncounter(state, events, faction, "alliance", `Hợp tác với ${faction.name}`, `${martialTeam.map(nameOf).join(", ")} cùng ${faction.name} hộ tống một chuyến hàng, mang về ${revenue} tiền.`, "positive", martialTeam.map(person => person.id), "WORLD_MARTIAL_ALLIANCE");
    }
  }

  const immortalFactions = Object.values(state.world.factions).filter(faction => faction.kind === "immortal_clan" && faction.discovered && (faction.lastInteractionMonth === undefined || state.clock.totalMonths - faction.lastInteractionMonth >= 30));
  if (immortalTeam.length && immortalFactions.length && chanceWorld(state, .025)) {
    const faction = immortalFactions[Math.floor(nextWorld(state) * immortalFactions.length)]!;
    const roll = nextWorld(state); const teamPower = immortalTeam.reduce((sum, person) => sum + cultivationPower(person), 0);
    if (roll < .5) {
      faction.relation = Math.min(100, faction.relation + 4); family.immortalPath.legacy = round2(family.immortalPath.legacy + 2); family.spiritFood = round2(family.spiritFood + 6);
      for (const person of immortalTeam) if (cultivationBreakthroughTarget(person) && supportsCultivationTarget(person, cultivationBreakthroughTarget(person)!)) person.cultivation!.progress = round2(person.cultivation!.progress + 2);
      recordWorldEncounter(state, events, faction, "exchange", `Luận đạo với ${faction.name}`, `${immortalTeam.map(nameOf).join(", ")} đổi một phần đạo lý và linh thực với ${faction.name}.`, "positive", immortalTeam.map(person => person.id), "WORLD_IMMORTAL_DAO_EXCHANGE");
    } else if (roll < .8 || teamPower < faction.power * .4) {
      faction.relation = Math.max(-100, faction.relation - 3); family.immortalPath.visibility = Math.min(100, family.immortalPath.visibility + 3);
      recordWorldEncounter(state, events, faction, "warning", `${faction.name} cảnh cáo`, `${faction.name} yêu cầu Phạm gia không vượt qua ranh giới linh mạch; đội tu sĩ chủ động lui về.`, "negative", immortalTeam.map(person => person.id), "WORLD_IMMORTAL_WARNING");
    } else {
      faction.relation = Math.min(100, faction.relation + 7); family.immortalPath.favor = round2(Math.min(100, family.immortalPath.favor + 4)); family.spiritFood = round2(family.spiritFood + 12);
      recordWorldEncounter(state, events, faction, "rescue", `Cứu viện người của ${faction.name}`, `${immortalTeam.map(nameOf).join(", ")} hóa giải một lần linh thú tập kích và kết thiện duyên với ${faction.name}.`, "positive", immortalTeam.map(person => person.id), "WORLD_IMMORTAL_RESCUE");
    }
  }
}

const PERSONAL_ACTION_DAYS: Record<Exclude<PersonalActionType, "travel">, number> = {
  work: 7, martial_training: 7, cultivate: 7, socialize: 5, investigate: 10, rest: 7,
};

function personalJournal(state: GameState, characterIdValue: CharacterId, title: string, description: string, outcome: "positive" | "neutral" | "negative"): void {
  state.perspective.journal.push({ id: `personal-${state.clock.totalDays}-${state.perspective.journal.length}`, day: state.clock.totalDays, characterId: characterIdValue, title, description, outcome });
  if (state.perspective.journal.length > 100) state.perspective.journal.splice(0, state.perspective.journal.length - 100);
}

function personalEventDefinition(kind: PersonalEventKind, person: CharacterState, regionName: string) {
  if (kind === "martial_challenge") return {
    title: "Một lời khiêu chiến", description: `Một võ giả vô danh tại ${regionName} nhận ra khí thế của ${nameOf(person)} và xin được so chiêu.`,
    choices: [{ id: "accept", label: "Nhận lời", description: "Có thể lĩnh ngộ hoặc chịu thương tích." }, { id: "decline", label: "Khước từ", description: "Giữ sức và tránh gây chú ý." }],
  };
  if (kind === "clan_dispute") return {
    title: "Tranh chấp trong tộc", description: "Hai nhánh họ tranh luận về phần công lao trong một việc chung và tìm người phân xử.",
    choices: [{ id: "mediate", label: "Đứng ra hòa giải", description: "Dùng uy tín cá nhân để kết thúc bất hòa." }, { id: "withdraw", label: "Không can dự", description: "Giữ mình ngoài chuyện nội bộ." }],
  };
  if (kind === "merchant_offer") return {
    title: "Mối hàng bất ngờ", description: `Một thương nhân tại ${regionName} mời góp 20 tiền vào chuyến hàng ngắn.`,
    choices: [{ id: "invest", label: "Góp vốn", description: "Có rủi ro nhưng lợi nhuận đáng kể." }, { id: "pass", label: "Bỏ qua", description: "Không đặt ngân quỹ vào chuyện chưa rõ." }],
  };
  if (kind === "bandit_road") return {
    title: "Chặn đường", description: `Một nhóm sơn tặc xuất hiện trên đường qua ${regionName}.`,
    choices: [{ id: "fight", label: "Đánh mở đường", description: "Dùng võ lực giải nguy và có thể thu chiến lợi phẩm." }, { id: "detour", label: "Đi đường vòng", description: "An toàn hơn nhưng không có thu hoạch." }],
  };
  if (kind === "spirit_trace") return {
    title: "Một vệt linh khí", description: `Giữa ${regionName}, ${nameOf(person)} thoáng cảm thấy khí tức không thuộc phàm tục.`,
    choices: [{ id: "follow", label: "Lần theo dấu vết", description: "Tu sĩ có thể tìm được đạo duyên; phàm nhân chỉ thu được manh mối." }, { id: "leave", label: "Rời đi", description: "Không mạo hiểm chạm vào chuyện tiên gia." }],
  };
  return {
    title: "Ẩn y ven đường", description: `Một thầy thuốc ẩn cư tại ${regionName} nhận ra thương thế của ${nameOf(person)}.`,
    choices: [{ id: "accept", label: "Xin chữa trị", description: "Chi 10 tiền để giảm thương tích." }, { id: "decline", label: "Từ chối", description: "Không nhận ân tình của người lạ." }],
  };
}

function queuePersonalEvent(state: GameState, person: CharacterState, action: PersonalActionType): void {
  const region = state.world.regions.find(item => item.id === state.perspective.locationId) ?? state.world.regions[0]!;
  const pools: Record<PersonalActionType, PersonalEventKind[]> = {
    work: ["clan_dispute", "merchant_offer"], martial_training: ["martial_challenge", "hidden_healer"],
    cultivate: ["spirit_trace", "hidden_healer"], socialize: ["clan_dispute", "merchant_offer"],
    investigate: ["spirit_trace", "merchant_offer", "bandit_road"], travel: ["bandit_road", "spirit_trace", "hidden_healer"], rest: ["hidden_healer", "clan_dispute"],
  };
  const needsHealing = person.healthConditions.length > 0 || (person.cultivation?.daoInjuryMonths ?? 0) > 0;
  const pool = pools[action].filter(kind => kind !== "hidden_healer" || needsHealing);
  const available = pool.length ? pool : ["clan_dispute"] as PersonalEventKind[];
  const kind = available[Math.floor(nextPersonal(state) * available.length)]!;
  const definition = personalEventDefinition(kind, person, region.name);
  state.perspective.pendingEvent = {
    id: `personal-event-${state.clock.totalDays}-${state.perspective.rng.cursor}`, kind, ...definition,
    characterId: person.id, regionId: region.id, createdAtDay: state.clock.totalDays,
  };
}

function completePersonalAction(state: GameState, events: DomainEvent[]): void {
  const perspective = state.perspective; const action = perspective.action; const id = perspective.controlledCharacterId;
  if (!action || !id) return;
  const person = state.characters[id]; const family = state.families[FAMILY_ID];
  if (!person || person.status !== "alive") { delete perspective.action; return; }
  let description = ""; let outcome: "positive" | "neutral" | "negative" = "positive";
  if (action.type === "work") {
    const occupation = person.occupation;
    if (occupation === "farmer") { const food = round2(Math.max(2, farmYieldFor(state, person) * action.totalDays / 30)); family.food = round2(family.food + food); description = `Hoàn thành một đợt nông vụ, góp thêm ${food} lương thực.`; }
    else if (occupation === "trader") { const revenue = round2(8 + person.skills.commerce * .4); family.treasury = round2(family.treasury + revenue); person.skills.commerce += 1; description = `Tự xử lý một chuyến hàng nhỏ, thu ${revenue} tiền.`; }
    else { person.attributes.intelligence += 1; description = `Chuyên tâm hoàn thành bổn phận ${occupation ?? "nội vụ"}, Trí tăng 1.`; }
    grantContribution(state, person, 5);
  } else if (action.type === "martial_training") {
    const gain = 2 + Math.max(0, Math.floor(person.attributes.martialTalent / 40)); person.skills.martialArts += gain; person.attributes.health += 1; grantContribution(state, person, 2);
    description = `Khổ luyện ${action.totalDays} ngày, Võ +${gain}, Sức +1.`;
  } else if (action.type === "cultivate") {
    const cultivation = person.cultivation!;
    const cost = Math.max(1, Math.ceil(spiritFoodBaseDemand(person) * action.totalDays / 15));
    const paid = Math.min(family.spiritFood, cost); family.spiritFood = round2(family.spiritFood - paid);
    const gain = paid >= cost ? round2(action.totalDays * .5 * aptitudeMultiplier(person.spiritualAptitude)) : round2(action.totalDays * .15);
    const target = cultivationBreakthroughTarget(person); if (target && supportsCultivationTarget(person, target)) cultivation.progress = round2(cultivation.progress + gain);
    description = paid >= cost ? `Tĩnh tu ${action.totalDays} ngày, dùng ${cost} linh thực và tăng ${gain} tiến độ.` : `Linh thực không đủ; chỉ củng cố tâm cảnh, tăng ${gain} tiến độ.`; outcome = paid >= cost ? "positive" : "neutral";
  } else if (action.type === "socialize") {
    person.attributes.social += 1; family.reputation = round2(family.reputation + 1); grantContribution(state, person, 2);
    description = "Thăm hỏi tộc nhân và người địa phương, Xã giao +1, danh tiếng gia tộc +1.";
  } else if (action.type === "investigate") {
    person.skills.investigation += 1; family.information = round2(family.information + 2);
    const hidden = Object.values(state.world.factions).filter(faction => faction.kind === "martial_clan" && !faction.discovered);
    if (hidden.length && chancePersonal(state, .35)) {
      const faction = hidden[Math.floor(nextPersonal(state) * hidden.length)]!; faction.discovered = true; faction.discoveredAtMonth = state.clock.totalMonths;
      description = `Thu thập đủ manh mối để xác định ${faction.name}; Điều tra +1, thông tin +2.`;
      recordWorldEncounter(state, events, faction, "discovery", `Tìm thấy ${faction.name}`, description, "positive", [person.id], "WORLD_MARTIAL_FACTION_DISCOVERED");
    } else description = "Theo dấu tin đồn địa phương; Điều tra +1, thông tin gia tộc +2.";
  } else if (action.type === "travel") {
    perspective.locationId = action.targetRegionId!; family.information = round2(family.information + 1);
    const destination = state.world.regions.find(region => region.id === action.targetRegionId)!;
    description = `Đã đến ${destination.name} sau ${action.totalDays} ngày, thông tin gia tộc +1.`;
  } else {
    person.healthConditions = person.healthConditions.map(condition => ({ ...condition, remainingMonths: condition.remainingMonths - 1 })).filter(condition => condition.remainingMonths > 0);
    if (person.cultivation) { person.cultivation.stability = Math.min(100, person.cultivation.stability + 10); person.cultivation.daoInjuryMonths = Math.max(0, person.cultivation.daoInjuryMonths - 1); }
    description = "Tĩnh dưỡng hoàn tất, giảm một tháng thương bệnh và hồi phục độ ổn định.";
  }
  personalJournal(state, person.id, "Hoàn thành hành động", description, outcome);
  events.push(event(state, "PERSONAL_ACTION_COMPLETED", { characterId: person.id, action: action.type, days: action.totalDays, description, outcome }));
  delete perspective.action;
  const eventChance = action.type === "travel" || action.type === "investigate" ? .7 : action.type === "socialize" ? .5 : .28;
  if (chancePersonal(state, eventChance)) {
    queuePersonalEvent(state, person, action.type);
    events.push(event(state, "PERSONAL_EVENT_TRIGGERED", { characterId: person.id, eventId: perspective.pendingEvent!.id, kind: perspective.pendingEvent!.kind }));
  }
}

function processPersonalDay(state: GameState, events: DomainEvent[]): void {
  const perspective = state.perspective;
  if (perspective.mode !== "character" || perspective.pendingEvent || !perspective.action) return;
  const person = perspective.controlledCharacterId ? state.characters[perspective.controlledCharacterId] : undefined;
  if (!person || person.status !== "alive") return;
  perspective.action.remainingDays -= 1;
  if (perspective.action.remainingDays <= 0) completePersonalAction(state, events);
}

function reconcilePerspective(state: GameState, events: DomainEvent[]): void {
  const id = controlledCharacterId(state); if (!id) return;
  const person = state.characters[id];
  if (person?.status === "alive") return;
  personalJournal(state, id, "Kết thúc nhập thân", `${person ? nameOf(person) : "Nhân vật"} không còn có thể được điều khiển.`, "negative");
  state.perspective.mode = "family"; delete state.perspective.controlledCharacterId; delete state.perspective.action; delete state.perspective.pendingEvent;
  events.push(event(state, "CHARACTER_PERSPECTIVE_ENDED", { characterId: id, reason: person?.status ?? "missing" }));
}

const COMPACTABLE_ADVANCE_EVENTS = new Set(["FARM_HARVESTED", "FOOD_SOLD", "SERVANT_WAGE_PAID", "TEACHING_SESSION_COMPLETED", "MARTIAL_SERVICE_REVENUE", "CULTIVATION_SERVICE_REVENUE"]);
const DROPPABLE_ADVANCE_EVENTS = new Set([
  "EXAM_PREPARATION_PROGRESS", "WORK_ATTRIBUTE_INCREASED", "WORK_BREAKTHROUGH_PROGRESS", "TEACHING_ATTRIBUTE_INCREASED",
  "STEWARD_ENROLLED_STUDENT", "STEWARD_WITHDREW_TEACHER_FOR_MARTIAL", "STEWARD_ASSIGNED_WORK", "AUTONOMOUS_DECISION",
  "SUPPORT_SUPPLY_BOUGHT", "LEADER_INTELLIGENCE_INCREASED", "STEWARD_INTELLIGENCE_INCREASED", "MARTIAL_ARTS_INCREASED", "BODY_TRAINING_HEALTH_INCREASED",
  "SPECIALIST_WORK_COMPLETED",
]);
export function compactAdvanceEvents(events: DomainEvent[]): void {
  const compacted: DomainEvent[] = []; const grouped = new Map<string, DomainEvent>();
  for (const item of events) {
    if (item.type === "MONTH_ADVANCED") continue;
    if (DROPPABLE_ADVANCE_EVENTS.has(item.type)) continue;
    if (!COMPACTABLE_ADVANCE_EVENTS.has(item.type)) { compacted.push(item); continue; }
    const key = [item.type, item.payload.characterId ?? "", item.payload.studentId ?? "", item.payload.expertiseId ?? ""].join("|");
    const prior = grouped.get(key);
    if (!prior) { const first = { ...item, payload: { ...item.payload, occurrences: 1 } }; grouped.set(key, first); compacted.push(first); continue; }
    const payload = prior.payload;
    payload.occurrences = Number(payload.occurrences ?? 1) + 1;
    for (const field of ["food", "amount", "revenue", "expertiseXp", "personalContributionSpent", "spiritFood", "favor"] as const) {
      if (item.payload[field] !== undefined) payload[field] = Number(payload[field] ?? 0) + Number(item.payload[field] ?? 0);
    }
  }
  // Never spread a large event array into splice/push: long simulations can exceed
  // V8's argument limit and throw "Maximum call stack size exceeded".
  events.length = 0;
  for (const item of compacted) events.push(item);
}
function needsAutonomyReplan(state: GameState, events: DomainEvent[], monthEventStart: number): boolean {
  const family = state.families[FAMILY_ID];
  if (!autonomyEnabled(family)) return false;
  if (state.clock.totalMonths <= 3 || !family.stewardId || state.characters[family.stewardId]?.status !== "alive" || state.clock.totalMonths % 3 === 0 || foodMonths(state) < 6) return true;
  for (let index = monthEventStart; index < events.length; index += 1) {
    const type = events[index]!.type;
    if (type === "CHARACTER_BORN" || type === "CHARACTER_DIED" || type === "CHARACTER_MARRIED" || type === "SERVANT_LEFT_UNPAID" || type === "SERVANT_JOINED_CLAN") return true;
  }
  return false;
}

function resolveOneMonth(state: GameState, events: DomainEvent[]): void {
  const monthEventStart = events.length;
  const treasuryAtStart = state.families[FAMILY_ID].treasury;
  state.clock.totalMonths += 1; state.clock.month = ((state.clock.totalMonths % 12) + 1); state.clock.year = YEAR_ZERO + Math.floor(state.clock.totalMonths / 12);
  // Derived effects are cached by object identity.  A command boundary creates
  // a new state object, while a long advance does not, so clear them once per
  // month to keep long and chunked advances mechanically identical.
  invalidateFamilyEffects(state);
  events.push(event(state, "MONTH_ADVANCED", { year: state.clock.year, month: state.clock.month }));
  processMarriages(state, events); processPregnancies(state, events); processHealth(state, events); processDeaths(state, events); reconcilePerspective(state, events); processSuccession(state, events); processMartialBloodlineUpbringing(state); processComingOfAge(state, events); processLeadershipBenefits(state, events); processServantCitizenship(state, events); processServantWages(state, events);
  if (needsAutonomyReplan(state, events, monthEventStart)) { syncStewards(state, events); reviewAutonomousStrategy(state, events, true); processStewardAssignments(state, events); processFullAutonomyDecisions(state, events); }
  investMartialTreasury(state, events); processSpecialistProfessions(state, events); processResearch(state, events);
  processPolity(state, events); updateMarket(state, events); processStewardBenefits(state, events); processFood(state, events); processAutomaticTrading(state, events); processActivities(state, events); processWorkLearning(state, events); processTeaching(state, events); processAnnualWelfare(state, events);
  processImmortalRumors(state, events); processAutonomousImmortalPath(state, events); processCultivationMonth(state, events); processWorld(state, events);
  processGeneralEvents(state, events); processCharacterRequests(state, events); processLegacyObjective(state, events); settleEconomy(state, events, treasuryAtStart);
  if (state.clock.totalMonths % 12 === 0) recordAnnualSnapshot(state);
  invalidateFamilyEffects(state);
  if (events.length >= 5000) compactAdvanceEvents(events);
  state.meta.updatedAt = new Date(state.clock.totalMonths * 30 * 86400000).toISOString();
}
type AdvanceRuntime = { martialPlan?: { month: number; storedFoodMonths: number; protectedIds: Set<CharacterId | undefined>; martialCohort: Set<CharacterId>; activeIds: Set<CharacterId>; aura: ReturnType<typeof familyMartialAura>; trainingAssigned: boolean } };
function advanceOneDayInPlace(state: GameState, events: DomainEvent[], runtime: AdvanceRuntime): void {
  processPersonalDay(state, events);
  processMartialTournament(state, events);
  processJianghuExpedition(state, events);
  processImmortalDaily(state, events);
  processDailyMartial(state, events, runtime);
  state.clock.totalDays += 1;
  state.clock.day += 1;
  if (state.clock.day > 30) { state.clock.day = 1; resolveOneMonth(state, events); }
}

function signed(value: number): string { const rounded = round2(value); return `${rounded >= 0 ? "+" : ""}${rounded}`; }
function countLiving(state: GameState): number { return Object.values(state.characters).filter(person => person.status === "alive").length; }
function expertiseName(id: FamilyExpertiseId): string { return ({ agriculture: "Nông học", commerce: "Thương đạo", education: "Gia học" } as const)[id]; }
function buildAdvanceReports(before: GameState, after: GameState, events: DomainEvent[], requestedDays: number) {
  const beforeFamily = before.families[FAMILY_ID]; const afterFamily = after.families[FAMILY_ID];
  const actualDays = after.clock.totalDays - before.clock.totalDays;
  const actualMonths = after.clock.totalMonths - before.clock.totalMonths;
  const occurrences = (item: DomainEvent) => Number(item.payload.occurrences ?? 1);
  const count = (type: string) => events.filter(item => item.type === type).reduce((sum, item) => sum + occurrences(item), 0);
  const familyLines = [
    `Thời gian: ${actualMonths > 0 ? `${actualMonths} tháng` : `${actualDays}/${requestedDays} ngày`}.`,
    `Dân số: ${countLiving(before)} → ${countLiving(after)} (sinh ${count("CHARACTER_BORN")}, mất ${count("CHARACTER_DIED")}, rời đi ${count("SERVANT_LEFT_UNPAID")}).`,
    `Lương thực: ${round2(beforeFamily.food)} → ${round2(afterFamily.food)} (${signed(afterFamily.food - beforeFamily.food)}; ${foodMonths(after).toFixed(1)} tháng).`,
    `Ngân quỹ: ${round2(beforeFamily.treasury)} → ${round2(afterFamily.treasury)} (${signed(afterFamily.treasury - beforeFamily.treasury)}).`,
    `Công đức: ${round2(beforeFamily.contributionTreasury)} → ${round2(afterFamily.contributionTreasury)} (${signed(afterFamily.contributionTreasury - beforeFamily.contributionTreasury)}).`,
  ];
  const welfareEvents = events.filter(item => item.type === "WELFARE_GRANTED");
  if (welfareEvents.length) familyLines.push(`Phúc lợi: ${welfareEvents.reduce((sum, item) => sum + Number(item.payload.claims ?? 1), 0)} suất cho ${welfareEvents.length} người; chi ${round2(welfareEvents.reduce((sum, item) => sum + Number(item.payload.share), 0))} tiền và ${round2(welfareEvents.reduce((sum, item) => sum + Number(item.payload.contributionSpent ?? 0), 0))} điểm cá nhân.`);
  if (beforeFamily.spiritFood !== afterFamily.spiritFood) familyLines.push(`Linh thực: ${round2(beforeFamily.spiritFood)} → ${round2(afterFamily.spiritFood)} (${signed(afterFamily.spiritFood - beforeFamily.spiritFood)}).`);
  if (beforeFamily.immortalPath.unlocked !== afterFamily.immortalPath.unlocked) familyLines.push(`Tiên duyên: đã mở ${afterFamily.immortalPath.contactName ?? "một liên hệ với giới tu hành"}.`);
  if (beforeFamily.immortalPath.visibility !== afterFamily.immortalPath.visibility || beforeFamily.immortalPath.favor !== afterFamily.immortalPath.favor) familyLines.push(`Tiên lộ: favor ${round2(afterFamily.immortalPath.favor)}, mức chú ý ${round2(afterFamily.immortalPath.visibility)}, linh điền cấp ${afterFamily.immortalPath.spiritFieldLevel}.`);
  const rumors = events.filter(item => item.type === "IMMORTAL_RUMOR_DISCOVERED").length;
  const verified = events.filter(item => item.type === "IMMORTAL_OPPORTUNITY_VERIFIED").length;
  if (rumors || verified) familyLines.push(`Tin tiên: phát hiện ${rumors} tin mới, xác thực ${verified} cơ hội.`);
  const hired = count("SERVANT_HIRED"); const joined = count("SERVANT_JOINED_CLAN");
  if (hired || joined) familyLines.push(`Nhân sự: tuyển ${hired} người hầu, nhận ${joined} người vào tộc.`);
  const retainers = count("MARTIAL_RETAINER_HIRED");
  if (retainers) familyLines.push(`Võ khách: ký hợp đồng ${retainers} người theo trần cảnh giới gia tộc.`);
  const martialRevenue = events.filter(item => item.type === "MARTIAL_SERVICE_REVENUE").reduce((sum, item) => sum + Number(item.payload.revenue ?? 0), 0);
  const cultivationRevenue = events.filter(item => item.type === "CULTIVATION_SERVICE_REVENUE").reduce((sum, item) => sum + Number(item.payload.revenue ?? 0), 0);
  if (martialRevenue || cultivationRevenue) familyLines.push(`Thu nhập sức mạnh: võ vụ +${round2(martialRevenue)} tiền, tiên vụ +${round2(cultivationRevenue)} tiền.`);
  const marriages = count("CHARACTER_MARRIED"); const suites = events.filter(item => item.type === "CHARACTER_MARRIED" && item.payload.requiresFamilySuite).length;
  if (marriages) familyLines.push(`Hôn phối: ${marriages} cuộc${suites ? `, lập ${suites} gia thất mới` : ""}.`);
  const mentorship = martialMentorship(after);
  if (mentorship.activeMentors) familyLines.push(`Dẫn võ truyền mạch: ${mentorship.activeMentors} cường giả kèm ${mentorship.traineeIds.size}/${mentorship.capacity} suất; luyện Sức/Võ +${Math.round((mentorship.multiplier - 1) * 100)}%, phá cảnh -${Math.round(mentorship.requirementDiscount * 100)}%.`);
  const prosperityBonus = Math.round((familyProsperityMultiplier(after) - 1) * 100);
  if (prosperityBonus) familyLines.push(`Gia vận an định: hậu bối dưới 20 tuổi học/làm/luyện +${prosperityBonus}%.`);
  const martialTreasury = martialTreasuryEffects(after);
  if (martialTreasury.level) familyLines.push(`Võ khố cấp ${martialTreasury.level}: luyện thân ×${martialTreasury.bodyTraining}, luyện võ ×${martialTreasury.practice}, bế quan ×${martialTreasury.retreat}; tìm võ ${martialTreasury.searchDays} ngày.`);
  const built = events.filter(item => item.type === "FAMILY_PROJECT_BUILT").map(item => `${String(item.payload.projectId)} cấp ${String(item.payload.level)}`);
  if (built.length) familyLines.push(`Công trình: ${built.join(", ")}.`);
  const strategyChanges = events.filter(item => item.type === "FAMILY_STRATEGY_CHANGED");
  if (strategyChanges.length) familyLines.push(`Đường lối cuối kỳ: ${afterFamily.activeStrategy} (${strategyChanges.length} lần thay đổi).`);
  for (const id of ["agriculture", "commerce", "education"] as const) {
    const startTrack = beforeFamily.expertise[id]; const endTrack = afterFamily.expertise[id]; const gained = round2(endTrack.totalXp - startTrack.totalXp);
    if (gained <= 0) continue;
    const levelText = endTrack.level !== startTrack.level ? `, cấp ${startTrack.level} → ${endTrack.level}` : `, cấp ${endTrack.level}`;
    const remaining = endTrack.level >= MAX_FAMILY_EXPERTISE_LEVEL ? "đã đạt tối đa" : `còn ${round2(expertiseXpToNext(endTrack.level) - endTrack.xp)} XP tới cấp kế`;
    familyLines.push(`${expertiseName(id)}: +${gained} XP${levelText}; ${remaining}.`);
  }

  const eventsByCharacter = new Map<string, DomainEvent[]>();
  for (const item of events) {
    const ids = [item.payload.characterId, item.payload.studentId, item.payload.spouseId, item.payload.motherId, item.payload.fatherId].filter((id): id is string => typeof id === "string");
    for (const id of new Set(ids)) { const list = eventsByCharacter.get(id) ?? []; list.push(item); eventsByCharacter.set(id, list); }
  }
  const reports = [{ title: `Tổng kết gia tộc · ${actualMonths > 0 ? `${actualMonths} tháng` : `${actualDays} ngày`}`, lines: familyLines }];
  const ids = new Set([...Object.keys(before.characters), ...Object.keys(after.characters)]);
  for (const rawId of ids) {
    const id = characterId(rawId); const start = before.characters[id]; const end = after.characters[id];
    if (!end) continue;
    const personalEvents = eventsByCharacter.get(rawId) ?? []; const lines: string[] = [];
    const milestones = new Set<string>();
    if (!start) milestones.add(end.identity.birthMonth >= before.clock.totalMonths ? "chào đời" : "xuất hiện trong gia tộc");
    if (start?.status === "alive" && end.status === "dead") milestones.add(`qua đời, hưởng thọ ${age(end, end.identity.deathMonth ?? after.clock.totalMonths)} tuổi`);
    if (start?.status === "alive" && end.status === "departed") milestones.add("rời khỏi gia tộc");
    if (start && start.householdRole !== end.householdRole && end.householdRole === "clan_member") milestones.add("được nhận làm tộc nhân");
    if (start && start.martialRank !== end.martialRank) milestones.add(`cảnh giới ${start.martialRank} → ${end.martialRank}`);
    if (start?.cultivation?.realm !== end.cultivation?.realm || start?.cultivation?.layer !== end.cultivation?.layer) milestones.add(`tiên đạo ${start ? cultivationName(start) : "phàm nhân"} → ${cultivationName(end)}`);
    for (const item of personalEvents) {
      if (item.type === "SERVANT_HIRED") milestones.add(`được tuyển làm người hầu với giá ${String(item.payload.price)}`);
      if (item.type === "CHARACTER_MARRIED") { const spouse = after.characters[characterId(String(item.payload.spouseId))]; milestones.add(`kết hôn${spouse ? ` với ${nameOf(spouse)}` : ""}`); }
      if (item.type === "CHARACTER_BORN" && item.payload.motherId === rawId) milestones.add(`đón con ${String(item.payload.characterId)} chào đời`);
      if (item.type === "CHARACTER_BORN" && item.payload.fatherId === rawId) milestones.add(`có con ${String(item.payload.characterId)} chào đời`);
      if (item.type === "MARTIAL_ART_STAGE_ADVANCED") milestones.add(`${String(item.payload.martialArtId)} đạt ${String(item.payload.stage)}`);
      if (item.type === "MARTIAL_ART_FOUND") milestones.add(`tìm được võ học ${String(item.payload.martialArtId)} (${String(item.payload.difficulty)})`);
      if (item.type === "MARTIAL_RETREAT_STARTED") milestones.add(`bắt đầu bế quan đột phá ${String(item.payload.targetRank)}`);
      if (item.type === "CHARACTER_CAME_OF_AGE") milestones.add(`thành niên, định hướng ${String(item.payload.track)}`);
      if (item.type === "FAMILY_LEADER_CHANGED") milestones.add("trở thành tộc trưởng");
    }
    if (milestones.size) lines.push(`Đạt/mất: ${[...milestones].join("; ")}.`);
    const gains: string[] = [];
    if (start) {
      const intelligence = end.attributes.intelligence - start.attributes.intelligence;
      const health = end.attributes.health - start.attributes.health;
      const martial = end.skills.martialArts - start.skills.martialArts;
      if (intelligence) gains.push(`Trí ${signed(intelligence)}`);
      if (health) gains.push(`Sức ${signed(health)}`);
      if (martial) gains.push(`Võ ${signed(martial)}`);
      const contribution = end.contributionPoints - start.contributionPoints;
      if (contribution) gains.push(`cống hiến ${signed(contribution)}`);
      if (start.occupation !== end.occupation) gains.push(`chức danh ${start.occupation ?? "—"} → ${end.occupation ?? "—"}`);
    }
    if (gains.length) lines.push(`Thay đổi: ${gains.join(", ")}.`);
    const expertiseContributions = (["agriculture", "commerce", "education"] as const).map(expertiseId => {
      const amount = round2(personalEvents.filter(item => item.payload.characterId === rawId && item.payload.expertiseId === expertiseId).reduce((sum, item) => sum + Number(item.payload.expertiseXp ?? 0), 0));
      return amount > 0 ? `${expertiseName(expertiseId)} +${amount}` : undefined;
    }).filter((item): item is string => Boolean(item));
    if (expertiseContributions.length) lines.push(`Đóng góp truyền thừa: ${expertiseContributions.join(", ")}.`);
    const farmEvents = personalEvents.filter(item => item.type === "FARM_HARVESTED");
    if (farmEvents.length) lines.push(`Làm: nông vụ ${farmEvents.reduce((sum, item) => sum + occurrences(item), 0)} tháng, tạo ${farmEvents.reduce((sum, item) => sum + Number(item.payload.food), 0)} khẩu phần.`);
    const saleEvents = personalEvents.filter(item => item.type === "FOOD_SOLD");
    if (saleEvents.length) lines.push(`Làm: trade ${saleEvents.reduce((sum, item) => sum + occurrences(item), 0)} lượt, thu ${round2(saleEvents.reduce((sum, item) => sum + Number(item.payload.revenue), 0))} tiền.`);
    const wages = personalEvents.filter(item => item.type === "SERVANT_WAGE_PAID").reduce((sum, item) => sum + occurrences(item), 0);
    const welfare = personalEvents.filter(item => item.type === "WELFARE_GRANTED");
    const benefits: string[] = [];
    if (wages) benefits.push(`nhận đủ ${wages} tháng lương`);
    if (welfare.length) benefits.push(`dùng ${welfare.reduce((sum, item) => sum + Number(item.payload.claims ?? 1), 0)} suất phúc lợi, tốn ${round2(welfare.reduce((sum, item) => sum + Number(item.payload.contributionSpent ?? 0), 0))} điểm, hưởng Sức +${welfare.reduce((sum, item) => sum + Number(item.payload.healthGain ?? 0), 0)}${welfare.some(item => Number(item.payload.martialGain ?? 0) > 0) ? ` và Võ +${welfare.reduce((sum, item) => sum + Number(item.payload.martialGain ?? 0), 0)}` : ""}`);
    if (benefits.length) lines.push(`Hưởng: ${benefits.join(", ")}.`);
    if (lines.length) reports.push({ title: nameOf(end), lines });
  }
  return reports;
}

function startActivity(input: GameState, type: ActivityType, participantIds: CharacterId[], investment = 0, target?: string, specialty?: OutsiderSpecialty): CommandResult {
  if (!Number.isFinite(investment) || investment < 0 || investment > 500) return fail(input, "INVALID_ACTIVITY_INVESTMENT", "Activity investment must be between 0 and 500.");
  const uniqueIds = [...new Set(participantIds)];
  if (!uniqueIds.length || uniqueIds.length !== participantIds.length || uniqueIds.length > 3) return fail(input, "INVALID_ACTIVITY_PARTICIPANTS", "An activity needs one to three unique participants.");
  const participants = uniqueIds.map(id => input.characters[id]);
  if (participants.some(person => !availableForActivity(input, person))) return fail(input, "ACTIVITY_PARTICIPANT_UNAVAILABLE", "Every participant must be living and free from another long activity.");
  if (type === "escort_caravan" && participants.every(person => (person?.skills.martialArts ?? 0) < 20)) return fail(input, "ESCORT_REQUIREMENTS", "Escort needs at least one participant with Martial Arts 20.");
  if (type === "investigate" && participants.every(person => (person?.skills.investigation ?? 0) < 10)) return fail(input, "INVESTIGATION_REQUIREMENTS", "Investigation needs at least one participant with Investigation 10.");
  const minimumCost = type === "escort_caravan" ? 10 : type === "investigate" ? 5 : 20;
  const totalCost = Math.max(minimumCost, round2(investment));
  if (input.families[FAMILY_ID].treasury < totalCost) return fail(input, "INSUFFICIENT_FUNDS", `This activity requires ${totalCost} money.`);
  const state = clone(input); const id = activityId(`activity-${state.clock.totalMonths}-${state.rng.cursor}-${Object.keys(state.activities).length}`);
  const duration = type === "escort_caravan" ? 3 : type === "investigate" ? 2 : 1;
  const activity: ActivityInstance = { id, type, familyId: FAMILY_ID, participantIds: uniqueIds, startedAtMonth: state.clock.totalMonths, expectedCompletionMonth: state.clock.totalMonths + duration, progress: 0, status: "active", investment: totalCost, context: { ...(target ? { target } : {}), ...(specialty ? { specialty } : {}) } };
  state.activities[id] = activity; state.families[FAMILY_ID].treasury = round2(state.families[FAMILY_ID].treasury - totalCost);
  for (const participantId of uniqueIds) { state.characters[participantId].currentActivityId = id; delete state.characters[participantId].martialTrainingArtId; delete state.characters[participantId].bodyTraining; }
  return succeed(state, [event(state, "ACTIVITY_STARTED", { activityId: id, activityType: type, participantIds: uniqueIds, investment: totalCost, expectedCompletionMonth: activity.expectedCompletionMonth, target, specialty })]);
}

function assignActivity(input: GameState, id: ActivityInstanceId, participantIds: CharacterId[]): CommandResult {
  const activity = input.activities[id];
  if (!activity || activity.status !== "active") return fail(input, "ACTIVITY_NOT_ACTIVE", "Only an active activity can be reassigned.");
  const uniqueIds = [...new Set(participantIds)];
  if (!uniqueIds.length || uniqueIds.length !== participantIds.length || uniqueIds.length > 3) return fail(input, "INVALID_ACTIVITY_PARTICIPANTS", "An activity needs one to three unique participants.");
  if (uniqueIds.some(characterIdValue => !availableForActivity(input, input.characters[characterIdValue], id))) return fail(input, "ACTIVITY_PARTICIPANT_UNAVAILABLE", "Every participant must be living and free from another long activity.");
  if (activity.type === "escort_caravan" && uniqueIds.every(characterIdValue => input.characters[characterIdValue].skills.martialArts < 20)) return fail(input, "ESCORT_REQUIREMENTS", "Escort needs at least one participant with Martial Arts 20.");
  if (activity.type === "investigate" && uniqueIds.every(characterIdValue => input.characters[characterIdValue].skills.investigation < 10)) return fail(input, "INVESTIGATION_REQUIREMENTS", "Investigation needs at least one participant with Investigation 10.");
  const state = clone(input); const nextActivity = state.activities[id]; clearActivityParticipants(state, nextActivity); nextActivity.participantIds = uniqueIds;
  for (const characterIdValue of uniqueIds) state.characters[characterIdValue].currentActivityId = id;
  return succeed(state, [event(state, "ACTIVITY_ASSIGNED", { activityId: id, participantIds: uniqueIds })]);
}

function cancelActivity(input: GameState, id: ActivityInstanceId): CommandResult {
  const activity = input.activities[id];
  if (!activity || activity.status !== "active") return fail(input, "ACTIVITY_NOT_ACTIVE", "Only an active activity can be cancelled.");
  const state = clone(input); const nextActivity = state.activities[id]; nextActivity.status = "cancelled"; clearActivityParticipants(state, nextActivity);
  const refund = round2(nextActivity.investment * Math.max(0, .5 - nextActivity.progress * .5));
  state.families[FAMILY_ID].treasury = round2(state.families[FAMILY_ID].treasury + refund);
  return succeed(state, [event(state, "ACTIVITY_CANCELLED", { activityId: id, activityType: nextActivity.type, refund, progress: nextActivity.progress })]);
}

function resolvePendingEvent(input: GameState, eventId: string, choiceId: string): CommandResult {
  const pending = input.events.pendingEvents.find(item => item.id === eventId);
  const choice = pending?.choices.find(item => item.id === choiceId);
  if (!pending || !choice) return fail(input, "INVALID_EVENT_CHOICE", "The pending event or choice does not exist.");
  const treasuryCost = -choice.effects.filter((effect): effect is Extract<EffectDefinition, { type: "CHANGE_RESOURCE" }> => effect.type === "CHANGE_RESOURCE" && effect.resource === "treasury").reduce((sum, effect) => sum + Math.min(0, effect.amount), 0);
  if (input.families[FAMILY_ID].treasury < treasuryCost) return fail(input, "INSUFFICIENT_FUNDS", "The family cannot afford this event choice.");
  const state = clone(input); const nextPending = state.events.pendingEvents.find(item => item.id === eventId)!; const emittedEvents: DomainEvent[] = [];
  for (const effect of nextPending.choices.find(item => item.id === choiceId)!.effects) applyEffect(state, effect, emittedEvents);
  applyPersistentEventOutcome(state, nextPending.definitionId, choiceId, emittedEvents);
  state.events.pendingEvents = state.events.pendingEvents.filter(item => item.id !== eventId);
  emittedEvents.push(event(state, "PENDING_EVENT_RESOLVED", { eventId, definitionId: nextPending.definitionId, choiceId }));
  history(state, "major_event", nextPending.title, `${nextPending.description} Gia tộc chọn: ${choice.label}.`, [], 2);
  return succeed(state, emittedEvents);
}

function applyPersistentEventOutcome(state: GameState, definitionId: string, choiceId: string, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const rival = family.rivalClan ??= { name: "Trần gia", pressure: 0, lastChallengeMonth: -120, relation: 0, victories: 0, concessions: 0, grudges: 0 };
  rival.relation ??= 0; rival.victories ??= 0; rival.concessions ??= 0; rival.grudges ??= 0;
  if (definitionId === "debt_collector") {
    if (choiceId === "pay") { rival.pressure = Math.max(0, rival.pressure - 8); rival.relation += 2; family.economy!.bankruptcyCount = Math.max(0, family.economy!.bankruptcyCount - 1); }
    else { rival.pressure += 8; rival.relation -= 4; rival.grudges += 1; }
  } else if (definitionId === "rival_challenge") {
    rival.lastChallengeMonth = state.clock.totalMonths;
    if (choiceId === "duel") { rival.pressure = Math.max(0, rival.pressure - 7); rival.relation -= 2; rival.victories += 1; family.prestige += hasDoctrine(family, "martial_supremacy") ? 5 : 2; }
    else if (choiceId === "gift") { rival.pressure = Math.max(0, rival.pressure - 4); rival.relation += 1; rival.concessions += 1; }
    else { rival.pressure += hasDoctrine(family, "honor_bound") ? 10 : 6; rival.relation -= 3; rival.grudges += 1; }
  } else if (definitionId === "local_fever") {
    if (choiceId === "treat") { family.morality = Math.min(100, family.morality + 3); if (hasDoctrine(family, "merciful_house")) { family.reputation += 3; family.medicine += 2; } }
    else { family.morality = Math.max(0, family.morality - 4); }
  } else return;
  events.push(event(state, "PERSISTENT_EVENT_OUTCOME", { definitionId, choiceId, rivalPressure: rival.pressure, rivalRelation: rival.relation }));
}

export function execute(state: GameState, command: GameCommand): CommandResult {
  if (command.type === "ENTER_CHARACTER") return enterCharacter(state, command.characterId);
  if (command.type === "LEAVE_CHARACTER") return leaveCharacter(state);
  if (command.type === "START_PERSONAL_ACTION") return startPersonalAction(state, command.action, command.targetRegionId);
  if (command.type === "CANCEL_PERSONAL_ACTION") return cancelPersonalAction(state);
  if (command.type === "RESPOND_PERSONAL_EVENT") return respondPersonalEvent(state, command.choiceId);
  if (command.type === "START_ACTIVITY") return startActivity(state, command.activityType, command.participantIds, command.investment, command.target, command.specialty);
  if (command.type === "ASSIGN_ACTIVITY") return assignActivity(state, command.activityId, command.participantIds);
  if (command.type === "CANCEL_ACTIVITY") return cancelActivity(state, command.activityId);
  if (command.type === "RESOLVE_EVENT") return resolvePendingEvent(state, command.eventId, command.choiceId);
  if (command.type === "ADVANCE_DAYS") return advanceDays(state, command.days);
  if (command.type === "PRACTICE_MARTIAL_ART") return practiceMartialArt(state, command.characterId, command.martialArtId, command.days);
  if (command.type === "START_MARTIAL_BREAKTHROUGH") return startMartialBreakthrough(state, command.characterId);
  if (command.type === "SEARCH_MARTIAL_ART") return searchMartialArt(state, command.characterId);
  if (command.type === "START_IMMORTAL_INVESTIGATION") return startImmortalInvestigation(state, command.intelId, command.investigatorId, command.approach, command.investment);
  if (command.type === "CONTACT_IMMORTAL_OPPORTUNITY") return contactImmortalOpportunity(state, command.intelId, command.representativeId, command.approach);
  if (command.type === "TEST_SPIRITUAL_APTITUDE") return testSpiritualAptitude(state, command.characterId);
  if (command.type === "START_CULTIVATION") return startCultivation(state, command.characterId, command.affiliation);
  if (command.type === "SET_CULTIVATION_DUTY") return setCultivationDuty(state, command.characterId, command.duty);
  if (command.type === "START_CULTIVATION_BREAKTHROUGH") return startCultivationBreakthrough(state, command.characterId);
  if (command.type === "PERFORM_IMMORTAL_RITUAL") return performImmortalRitual(state, command.ritualId, command.officiantId);
  if (command.type === "BUILD_SPIRIT_FIELD") return buildSpiritField(state);
  if (command.type === "SET_OCCUPATION") return setOccupation(state, command.characterId, command.occupation);
  if (command.type === "SET_ALL_OCCUPATIONS") return setAllOccupations(state, command.occupation);
  if (command.type === "SET_STEWARD_AUTOMATION") return setStewardAutomation(state, command.enabled);
  if (command.type === "SET_GOVERNANCE_MODE") return setGovernanceMode(state, command.mode);
  if (command.type === "SET_FAMILY_STRATEGY") return setFamilyStrategy(state, command.strategy);
  if (command.type === "SET_LEGACY_OBJECTIVE") return setLegacyObjective(state, command.objective);
  if (command.type === "SET_POLITICAL_STANCE") return setPoliticalStance(state, command.stance);
  if (command.type === "ADOPT_DOCTRINE") return adoptDoctrine(state, command.doctrine);
  if (command.type === "DROP_DOCTRINE") return dropDoctrine(state, command.doctrine);
  if (command.type === "RESPOND_CHARACTER_REQUEST") return respondCharacterRequest(state, command.characterId, command.support);
  if (command.type === "BUILD_FAMILY_PROJECT") return buildFamilyProject(state, command.projectId);
  if (command.type === "SET_RESEARCH_FOCUS") return setResearchFocus(state, command.researchId);
  if (command.type === "BUY_FAMILY_ASSET") return buyFamilyAsset(state, command.assetId);
  if (command.type === "BUY_SUPPORT_SUPPLY") return buySupportSupply(state, command.supplyId);
  if (command.type === "HIRE_SERVANT") return hireServant(state, command.price);
  if (command.type === "HIRE_MARTIAL_RETAINER") return hireMartialRetainer(state, command.rank);
  if (command.type === "DECIDE_SERVANT_CITIZENSHIP") return decideServantCitizenship(state, command.characterId, command.accept);
  if (command.type === "START_TEACHING") return startTeaching(state, command.teacherId, command.studentId);
  if (command.type === "STOP_TEACHING") return stopTeaching(state, command.studentId);
  if (command.type === "SELL_FOOD") return sellFood(state, command.characterId, command.amount);
  if (state.perspective.mode === "character") return fail(state, "CHARACTER_TIME_SCALE", "Character perspective advances in days, not months.");
  if (!Number.isInteger(command.months) || command.months < 1 || command.months > 1200) return fail(state, "INVALID_COMMAND", "ADVANCE_TIME requires 1–1200 whole months.");
  const nextState = clone(state); const emittedEvents: DomainEvent[] = [];
  const runtime: AdvanceRuntime = {};
  for (let index = 0; index < command.months * 30 && !nextState.gameOver; index += 1) advanceOneDayInPlace(nextState, emittedEvents, runtime);
  assertInvariants(nextState);
  return { success: true, state: nextState, emittedEvents, reports: buildAdvanceReports(state, nextState, emittedEvents, command.months * 30), errors: [] };
}

function advanceDays(state: GameState, days: number): CommandResult {
  if (!Number.isInteger(days) || days < 1 || days > 36000) return fail(state, "INVALID_COMMAND", "ADVANCE_DAYS requires 1–36000 whole days.");
  if (state.perspective.pendingEvent) return fail(state, "PERSONAL_EVENT_PENDING", "Resolve the current personal event before advancing time.");
  const nextState = clone(state); const emittedEvents: DomainEvent[] = [];
  const runtime: AdvanceRuntime = {};
  for (let index = 0; index < days && !nextState.gameOver && !nextState.perspective.pendingEvent; index += 1) advanceOneDayInPlace(nextState, emittedEvents, runtime);
  assertInvariants(nextState);
  return { success: true, state: nextState, emittedEvents, reports: buildAdvanceReports(state, nextState, emittedEvents, days), errors: [] };
}

const MARTIAL_STAGE_ORDER = ["untrained", "novice", "knowledgeable", "proficient", "expert"] as const;
function processDailyMartial(state: GameState, events: DomainEvent[], runtime: AdvanceRuntime): void {
  const family = state.families[FAMILY_ID];
  if (!runtime.martialPlan || runtime.martialPlan.month !== state.clock.totalMonths) {
    const protectedIds = new Set<CharacterId | undefined>([family.stewardId, family.coStewardId, controlledCharacterId(state)]);
    if (!fullAutonomy(family)) { protectedIds.add(family.leaderId); if (family.coLeaderId) protectedIds.add(family.coLeaderId); }
    const mentorship = martialMentorship(state);
    runtime.martialPlan = { month: state.clock.totalMonths, storedFoodMonths: foodMonths(state), protectedIds, martialCohort: new Set([...selectMartialSeeds(state, protectedIds, martialCohortLimit(state)), ...mentorship.traineeIds]), activeIds: new Set(), aura: familyMartialAura(state), trainingAssigned: false };
  }
  const { storedFoodMonths, protectedIds, martialCohort } = runtime.martialPlan;
  if (!runtime.martialPlan.trainingAssigned) {
    const focusId = fullAutonomy(family) ? autonomousMartialFocus(state, protectedIds)?.id : undefined;
    for (const person of Object.values(state.characters)) {
      if (person.status !== "alive" || isPlayerControlled(state, person.id) || person.cultivation || !autonomyEnabled(family) || protectedIds.has(person.id)) continue;
      if (fullAutonomy(family) && family.activeStrategy === "martial" && martialCohort.has(person.id) && person.occupation === "teacher") {
        delete person.occupation; delete person.occupationSource;
        state.teachingAssignments = state.teachingAssignments.filter(assignment => assignment.teacherId !== person.id);
      }
      const target = nextMartialRank(person, state);
      const persistentFocus = person.id === focusId && storedFoodMonths >= 12;
      const activeMartialTraining = (family.activeStrategy === "martial" && storedFoodMonths >= 15 && martialCohort.has(person.id)) || persistentFocus;
      if (activeMartialTraining && target && person.attributes.health < target.health) { person.bodyTraining = true; delete person.martialTrainingArtId; }
      else if (activeMartialTraining && target) { person.martialTrainingArtId = martialArtForNextRank(state, person); delete person.bodyTraining; }
      else { delete person.martialTrainingArtId; delete person.bodyTraining; }
    }
    for (const person of Object.values(state.characters)) if (person.status === "alive" && !person.cultivation && (!isPlayerControlled(state, person.id) || person.martialRetreat || person.martialJourney || person.martialSearch) && (person.martialRetreat || person.martialJourney || person.martialSearch || person.bodyTraining || person.martialTrainingArtId || martialCohort.has(person.id) || person.id === focusId || martialTier(person) >= 1)) runtime.martialPlan.activeIds.add(person.id);
    runtime.martialPlan.trainingAssigned = true;
  }
  for (const id of runtime.martialPlan.activeIds) {
    const person = state.characters[id]; if (!person || person.status !== "alive") continue;
    if (person.martialRetreat) {
      person.martialRetreat.remainingDays -= 1;
      if (person.martialRetreat.remainingDays <= 0) {
        person.martialRank = person.martialRetreat.targetRank;
        invalidateFamilyEffects(state);
        const family = state.families[FAMILY_ID]; const previousLegacy = family.lineage.highestMartialRank;
        if (person.householdRole === "clan_member" && martialTier(person) > Math.max(0, RANK_ORDER.indexOf(previousLegacy))) family.lineage.highestMartialRank = person.martialRank;
        runtime.martialPlan.aura = familyMartialAura(state);
        events.push(event(state, "MARTIAL_RANK_ADVANCED", { characterId: person.id, rank: person.martialRank, lineageAdvanced: family.lineage.highestMartialRank !== previousLegacy })); delete person.martialRetreat;
      }
      continue;
    }
    if (person.martialJourney) {
      person.martialJourney.remainingDays -= 1;
      if (person.martialJourney.remainingDays <= 0) completeMartialJourney(state, person, events);
      continue;
    }
    const selectedForBreakthrough = !fullAutonomy(family) || martialCohort.has(person.id) || martialTier(person) >= 1;
    if (state.clock.day === 1 && autonomyEnabled(family) && selectedForBreakthrough && canBreakthroughMartial(person, state) && canSupplyAutonomousBreakthrough(person, state) && startMartialBreakthroughOnState(state, person, events, "steward")) {
      recordDecision(state, events, "steward", "Cho bế quan đột phá", "Đã đủ điều kiện và kho vẫn nuôi nổi cảnh giới kế tiếp trong 12 tháng.", [person.id]);
      continue;
    }
    if (person.occupation === "teacher") continue;
    if (person.martialSearch) {
      person.martialSearch.remainingDays -= 1;
      if (person.martialSearch.remainingDays <= 0) {
        const roll = next(state); const treasuryLevel = person.martialSearch.treasuryLevel ?? 0;
        const rolledDifficulty = treasuryLevel >= 3 ? (roll < .2 ? "easy" : roll < .6 ? "medium" : roll < .9 ? "hard" : "brutal")
          : treasuryLevel === 2 ? (roll < .3 ? "easy" : roll < .7 ? "medium" : roll < .95 ? "hard" : "brutal")
          : treasuryLevel === 1 ? (roll < .4 ? "easy" : roll < .75 ? "medium" : roll < .95 ? "hard" : "brutal")
          : (roll < .5 ? "easy" : roll < .8 ? "medium" : roll < .95 ? "hard" : "brutal");
        const difficulty = (person.metadata.martialSearchDifficulty as typeof rolledDifficulty | undefined) ?? rolledDifficulty;
        const artId = `found-art-${state.clock.totalDays}-${state.rng.cursor}`;
        const heritage = (person.metadata.martialSearchFocus as MartialHeritage | undefined) ?? pick(state, Object.keys(MARTIAL_HERITAGE) as MartialHeritage[]);
        state.martialArts[artId] = { id: artId, name: `${MARTIAL_HERITAGE[heritage].name} phổ ${state.clock.totalDays}`, difficulty, description: `Bí kíp ${MARTIAL_HERITAGE[heritage].description}, được lưu vào Võ khố.`, heritage };
        events.push(event(state, "MARTIAL_ART_FOUND", { characterId: person.id, martialArtId: artId, difficulty, treasuryLevel, heritage })); delete person.metadata.martialSearchFocus; delete person.metadata.martialSearchDifficulty; delete person.martialSearch;
      }
      continue;
    }
    if (person.bodyTraining) { const learning = workLearningOf(person); const mentorship = martialMentorship(state); const guidance = mentorship.traineeIds.has(person.id) ? mentorship.multiplier : 1; learning.bodyTrainingDays += 1; const days = Math.ceil((supplyActive(state, "body_tonics") ? 20 : 30) / (martialTreasuryEffects(state).bodyTraining * martialInstitutionMultiplier(state).body * martialJourneyInsight(person).training * martialLibraryEffects(state).body * guidance)); if (learning.bodyTrainingDays >= days) { person.attributes.health += 1; learning.bodyTrainingDays -= days; events.push(event(state, "BODY_TRAINING_HEALTH_INCREASED", { characterId: person.id, newValue: person.attributes.health })); } }
    if (person.martialTrainingArtId) performMartialPracticeDay(state, person.id, person.martialTrainingArtId, events, runtime.martialPlan.aura);
  }
}
function martialRequirement(stage: typeof MARTIAL_STAGE_ORDER[number], difficulty: "easy" | "medium" | "hard" | "brutal"): number {
  const base = stage === "untrained" ? 10 : stage === "novice" ? 100 : stage === "knowledgeable" ? 1000 : stage === "proficient" ? 10000 : Number.POSITIVE_INFINITY;
  const multiplier = difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : difficulty === "hard" ? 4 : 8;
  return base * multiplier;
}
function martialPracticeGain(stage: typeof MARTIAL_STAGE_ORDER[number]): number { return stage === "untrained" ? 1 : stage === "novice" ? 2 : stage === "knowledgeable" ? 3 : stage === "proficient" ? 4 : 0; }
const MARTIAL_RANKS = [
  { rank: "body_tempering", martial: 20, health: 30, difficulty: "easy", stage: "novice", retreatDays: 30 },
  { rank: "bone_strengthening", martial: 80, health: 80, difficulty: "easy", stage: "knowledgeable", retreatDays: 90 },
  { rank: "strongman", martial: 180, health: 140, difficulty: "easy", stage: "proficient", retreatDays: 180 },
  { rank: "hero", martial: 350, health: 220, difficulty: "easy", stage: "expert", retreatDays: 360 },
  { rank: "national_champion", martial: 700, health: 350, difficulty: "medium", stage: "expert", retreatDays: 720 },
  { rank: "grandmaster", martial: 1400, health: 550, difficulty: "hard", stage: "proficient", retreatDays: 1440 },
  { rank: "great_grandmaster", martial: 2800, health: 850, difficulty: "hard", stage: "expert", retreatDays: 2880 },
  { rank: "martial_saint", martial: 5600, health: 1300, difficulty: "brutal", stage: "expert", retreatDays: 5760 },
] as const;
function nextMartialRank(person: CharacterState, state: GameState) {
  const currentIndex = person.martialRank === "ordinary" ? -1 : MARTIAL_RANKS.findIndex(item => item.rank === person.martialRank);
  return MARTIAL_RANKS[currentIndex + 1];
}
function stageAtLeast(actual: string, needed: string): boolean { return MARTIAL_STAGE_ORDER.indexOf(actual as typeof MARTIAL_STAGE_ORDER[number]) >= MARTIAL_STAGE_ORDER.indexOf(needed as typeof MARTIAL_STAGE_ORDER[number]); }
function canBreakthroughMartial(person: CharacterState, state: GameState): boolean {
  const target = nextMartialRank(person, state);
  const insight = martialJourneyInsight(person);
  const mentorship = martialMentorship(state); const guidanceDiscount = mentorship.traineeIds.has(person.id) ? mentorship.requirementDiscount : 0;
  const discount = Math.min(.24, insight.requirementDiscount + martialLibraryEffects(state).breakthroughDiscount + guidanceDiscount);
  return Boolean(target && person.skills.martialArts >= target.martial * (1 - discount) && person.attributes.health >= target.health * (1 - discount) && Object.values(person.martialArtProgress).some(progress => state.martialArts[progress.artId]?.difficulty === target.difficulty && stageAtLeast(progress.stage, target.stage)));
}
function canSupplyAutonomousBreakthrough(person: CharacterState, state: GameState): boolean {
  const target = nextMartialRank(person, state); if (!target) return false;
  const targetTier = Math.max(0, RANK_ORDER.indexOf(target.rank));
  const projectedDemand = monthlyFoodDemand(state) - (2 ** martialTier(person)) + (2 ** targetTier);
  return state.families[FAMILY_ID].food >= projectedDemand * 12;
}
function startMartialBreakthroughOnState(state: GameState, person: CharacterState, events: DomainEvent[], decidedBy: "player" | "steward"): boolean {
  const target = nextMartialRank(person, state);
  if (!target || !canBreakthroughMartial(person, state) || person.martialRetreat) return false;
  person.martialRetreat = { targetRank: target.rank, remainingDays: Math.ceil(target.retreatDays * (state.families[FAMILY_ID].coLeaderId && state.families[FAMILY_ID].activeStrategy === "martial" ? .9 : 1) * martialTreasuryEffects(state).retreat) };
  delete person.martialTrainingArtId;
  if (person.occupation === "teacher") { delete person.occupation; delete person.occupationSource; state.teachingAssignments = state.teachingAssignments.filter(assignment => assignment.teacherId !== person.id); }
  events.push(event(state, "MARTIAL_RETREAT_STARTED", { characterId: person.id, targetRank: target.rank, days: target.retreatDays, decidedBy }));
  return true;
}
function startMartialBreakthrough(input: GameState, id: CharacterId): CommandResult {
  const state = clone(input); const person = state.characters[id];
  if (!person || person.status !== "alive") return fail(input, "INVALID_CHARACTER", "Breakthrough requires a living character.");
  if (person.cultivation) return fail(input, "CULTIVATOR_UNAVAILABLE", "A cultivator cannot enter a martial retreat.");
  const events: DomainEvent[] = [];
  if (!startMartialBreakthroughOnState(state, person, events, "player")) return fail(input, "BREAKTHROUGH_REQUIREMENTS", "Character does not meet the next martial rank requirements.");
  return succeed(state, events);
}
function searchMartialArt(input: GameState, id: CharacterId): CommandResult {
  const state = clone(input); const person = state.characters[id]; const family = state.families[FAMILY_ID];
  if (!person || person.status !== "alive" || person.martialSearch || person.martialRetreat) return fail(input, "SEARCH_REQUIREMENTS", "Search requires an available living character.");
  if (person.cultivation) return fail(input, "CULTIVATOR_UNAVAILABLE", "A cultivator must use a cultivation duty instead of searching for mortal martial arts.");
  if (family.treasury < 10) return fail(input, "INSUFFICIENT_FUNDS", "Searching for martial arts costs 10 money.");
  if (family.contributionTreasury < 20) return fail(input, "INSUFFICIENT_CONTRIBUTION", "Searching for martial arts costs 20 family contribution.");
  family.treasury -= 10; family.contributionTreasury = round2(family.contributionTreasury - 20); person.martialSearch = { remainingDays: 30 }; delete person.martialTrainingArtId;
  return succeed(state, [event(state, "MARTIAL_SEARCH_STARTED", { characterId: id, days: 30, cost: 10, contributionCost: 20 })]);
}
function performMartialPracticeDay(state: GameState, id: CharacterId, martialArtId: string, events: DomainEvent[], aura = familyMartialAura(state)): void {
  const person = state.characters[id]; const art = state.martialArts[martialArtId];
  if (!person || person.status !== "alive" || person.martialRetreat || person.martialSearch || !art) return;
  const progress = person.martialArtProgress[martialArtId] ??= { artId: martialArtId, stage: "untrained", practicePoints: 0 };
  const highRealmAura = martialTier(person) >= 4 ? 1 : aura.practice;
  const mentorship = martialMentorship(state); const guidance = mentorship.traineeIds.has(person.id) ? mentorship.multiplier : 1;
  const learningMultiplier = youthCatchUpMultiplier(state, person, "martialArts") * martialLegacyMultiplier(state, person) * youthNaturalMultiplier(state, person) * martialTreasuryEffects(state).practice * martialInstitutionMultiplier(state).practice * martialJourneyInsight(person).training * martialLibraryEffects(state).practice * (age(person, state.clock.totalMonths) < 20 ? martialLibraryEffects(state).inheritance : 1) * guidance;
  if (progress.stage !== "expert") {
    const coLeaderBonus = state.families[FAMILY_ID].coLeaderId && state.families[FAMILY_ID].activeStrategy === "martial" ? 1.1 : 1;
    progress.practicePoints += martialPracticeGain(progress.stage) * policyMultiplier(state, "martial") * projectMultiplier(state, "training_ground") * RANK_POWER[person.martialRank][2] * highRealmAura * (supplyActive(state, "training_gear") ? 1.2 : 1) * coLeaderBonus * learningMultiplier;
    const required = martialRequirement(progress.stage, art.difficulty);
    if (progress.practicePoints >= required) { const stageIndex = MARTIAL_STAGE_ORDER.indexOf(progress.stage); progress.stage = MARTIAL_STAGE_ORDER[stageIndex + 1]!; progress.practicePoints = 0; events.push(event(state, "MARTIAL_ART_STAGE_ADVANCED", { characterId: id, martialArtId, stage: progress.stage })); }
  }
  const learning = workLearningOf(person); learning.martialPracticeDays += 1; grantContribution(state, person, 1);
  const baseDays = person.skills.martialArts < 30 ? 60 : 120;
  const requiredDays = Math.ceil((baseDays + ((person.skills.martialArts + 1) % 10 === 0 ? 60 : 0)) / learningMultiplier);
  if (learning.martialPracticeDays >= requiredDays) {
    person.skills.martialArts += 1; learning.martialPracticeDays -= requiredDays; learning.martialBreakthroughDays = 0;
    events.push(event(state, "MARTIAL_ARTS_INCREASED", { characterId: id, newValue: person.skills.martialArts }));
  }
}
function practiceMartialArt(input: GameState, id: CharacterId, martialArtId: string, days: number): CommandResult {
  if (!Number.isInteger(days) || days < 1 || days > 36000) return fail(input, "INVALID_PRACTICE", "Practice requires 1–36000 whole days.");
  if (!input.characters[id] || input.characters[id].status !== "alive") return fail(input, "INVALID_CHARACTER", "Practice requires a living character.");
  if (input.characters[id].cultivation) return fail(input, "CULTIVATOR_UNAVAILABLE", "A cultivator must use a cultivation duty instead of mortal martial practice.");
  if (!input.martialArts[martialArtId]) return fail(input, "UNKNOWN_MARTIAL_ART", "The family does not know that martial art.");
  let state = clone(input); const events: DomainEvent[] = []; const runtime: AdvanceRuntime = {};
  for (let index = 0; index < days && state.characters[id].status === "alive"; index += 1) {
    performMartialPracticeDay(state, id, martialArtId, events);
    advanceOneDayInPlace(state, events, runtime);
  }
  assertInvariants(state);
  return succeed(state, events);
}

function startImmortalInvestigation(input: GameState, intelId: IntelId, investigatorId: CharacterId, approach: InvestigationApproach, investment: number): CommandResult {
  if (!Number.isInteger(investment) || investment < 0 || investment > 100) return fail(input, "INVALID_INVESTMENT", "Immortal investigation investment must be a whole amount from 0 to 100.");
  const intel = input.immortalIntels[intelId]; const investigator = input.characters[investigatorId]; const family = input.families[FAMILY_ID];
  if (!intel || (intel.status !== "rumor" && intel.status !== "lead")) return fail(input, "INTEL_UNAVAILABLE", "The rumor is not available for investigation.");
  if (input.clock.totalMonths > intel.expiresAtMonth) return fail(input, "INTEL_EXPIRED", "The rumor has expired.");
  if (!investigator || investigator.status !== "alive" || investigator.martialJourney || investigator.martialRetreat || investigator.cultivation?.breakthrough) return fail(input, "INVESTIGATOR_UNAVAILABLE", "Investigation requires an available living character.");
  if (input.immortalInvestigations.some(item => item.investigatorId === investigatorId || item.intelId === intelId)) return fail(input, "INVESTIGATION_ACTIVE", "The investigator or rumor is already assigned.");
  if (family.treasury < investment) return fail(input, "INSUFFICIENT_FUNDS", "The family cannot fund this investigation.");
  const state = clone(input); const nextFamily = state.families[FAMILY_ID]; const person = state.characters[investigatorId];
  nextFamily.treasury = round2(nextFamily.treasury - investment);
  const days = Math.max(30, 75 - Math.floor((person.skills.investigation + person.attributes.intelligence) / 4));
  state.immortalInvestigations.push({ intelId, investigatorId, approach, investment, remainingDays: days });
  delete person.martialTrainingArtId; delete person.bodyTraining;
  return succeed(state, [event(state, "IMMORTAL_INVESTIGATION_STARTED", { intelId, investigatorId, approach, investment, days })]);
}

function contactImmortalOpportunity(input: GameState, intelId: IntelId, representativeId: CharacterId, approach: "respectful" | "gift" | "service"): CommandResult {
  const intel = input.immortalIntels[intelId]; const representative = input.characters[representativeId]; const family = input.families[FAMILY_ID];
  if (!intel || intel.status !== "verified" || input.clock.totalMonths > intel.expiresAtMonth) return fail(input, "OPPORTUNITY_UNAVAILABLE", "A verified, unexpired immortal opportunity is required.");
  if (!representative || representative.status !== "alive" || representative.martialJourney || representative.martialRetreat || representative.cultivation?.breakthrough) return fail(input, "REPRESENTATIVE_UNAVAILABLE", "Contact requires an available living representative.");
  const giftCost = approach === "gift" ? 100 : 0;
  if (family.treasury < giftCost) return fail(input, "INSUFFICIENT_FUNDS", "The selected gift costs 100 money.");
  const servicePower = cultivationPower(representative) * 10 + martialTier(representative) * 4 + representative.skills.martialArts * .02;
  const chanceValue = Math.min(.92, .28 + representative.attributes.social * .006 + representative.attributes.luck * .002 + family.reputation * .002 + family.morality * .001 + intel.detailLevel * .05 + (approach === "gift" ? .16 : approach === "service" ? Math.min(.18, servicePower * .01) : .06));
  const state = clone(input); const nextFamily = state.families[FAMILY_ID]; const nextIntel = state.immortalIntels[intelId]; const nextRepresentative = state.characters[representativeId];
  nextFamily.treasury = round2(nextFamily.treasury - giftCost);
  if (!chanceImmortal(state, chanceValue)) {
    nextIntel.status = "lead"; nextIntel.detailLevel = 2; nextIntel.expiresAtMonth += 12;
    nextFamily.reputation = Math.max(0, round2(nextFamily.reputation - 2)); nextFamily.immortalPath.visibility = Math.min(100, nextFamily.immortalPath.visibility + 4);
    return succeed(state, [event(state, "IMMORTAL_CONTACT_FAILED", { intelId, representativeId, approach, chance: chanceValue })]);
  }
  const path = nextFamily.immortalPath;
  nextIntel.status = "resolved"; grantContribution(state, nextRepresentative, 30);
  if (nextIntel.truth === "spirit_herb") {
    nextFamily.spiritFood = round2(nextFamily.spiritFood + 36); nextFamily.reputation = round2(nextFamily.reputation + 3); path.visibility = Math.min(100, path.visibility + 2);
    history(state, "major_event", "Phạm gia thu được linh dược", `${nameOf(nextRepresentative)} đổi được một phần linh dược, nhưng chưa có pháp môn nhập đạo.`, [representativeId], 4);
    return succeed(state, [event(state, "IMMORTAL_SPIRIT_HERB_ACQUIRED", { intelId, representativeId, approach, spiritFood: 36 })]);
  }
  if (nextIntel.truth === "ancient_trace") {
    path.aptitudeTestingUnlocked = true;
    if (!path.unlocked) { path.contactKind = "ancient_legacy"; path.contactName = "Thanh Vân cổ truyền"; }
    path.legacy += 10; path.visibility = Math.min(100, path.visibility + 3);
    nextFamily.spiritFood = round2(nextFamily.spiritFood + 8); nextFamily.reputation = round2(nextFamily.reputation + 4); nextFamily.prestige = round2(nextFamily.prestige + 5);
    history(state, "major_event", "Phạm gia giải được cổ tích", `${nameOf(nextRepresentative)} thu được phép thử linh căn và manh mối cổ truyền, nhưng chưa đủ để tự khai linh.`, [representativeId], 4);
    return succeed(state, [event(state, "IMMORTAL_ANCIENT_TRACE_ACQUIRED", { intelId, representativeId, approach, contactName: path.contactName, spiritFood: 8, legacy: 10 })]);
  }
  path.unlocked = true; path.aptitudeTestingUnlocked = true; path.initiationMethodUnlocked = true;
  const offeredKind = nextIntel.truth === "sect_envoy" ? "sect_envoy" : "wandering_cultivator";
  const retainSectSponsorship = path.contactKind === "sect_envoy" && offeredKind === "wandering_cultivator";
  if (!retainSectSponsorship) {
    path.contactKind = offeredKind;
    path.contactName = offeredKind === "sect_envoy" ? "Thanh Vân môn ngoại sứ" : "Thanh Huyền đạo nhân";
  }
  const favorGain = offeredKind === "sect_envoy" ? (approach === "service" ? 25 : 20) : 10;
  const spiritFoodGain = offeredKind === "sect_envoy" ? 24 : 18;
  path.favor = Math.min(100, path.favor + favorGain); path.visibility = Math.min(100, path.visibility + (offeredKind === "sect_envoy" ? 8 : 5)); path.legacy += offeredKind === "sect_envoy" ? 5 : 8;
  nextFamily.spiritFood = round2(nextFamily.spiritFood + spiritFoodGain); nextFamily.reputation = round2(nextFamily.reputation + 8); nextFamily.prestige = round2(nextFamily.prestige + 10);
  history(state, "major_event", "Phạm gia kết được tiên duyên", `${nameOf(nextRepresentative)} đại diện gia tộc kết duyên với ${path.contactName}, nhận phép thử linh căn và ${path.contactKind === "sect_envoy" ? "sự bảo chứng của tông môn" : "một pháp môn tại gia"}.`, [representativeId], 5);
  return succeed(state, [event(state, "IMMORTAL_PATH_UNLOCKED", { intelId, representativeId, approach, contactName: path.contactName, contactKind: path.contactKind, spiritFood: spiritFoodGain, favor: favorGain })]);
}

function testSpiritualAptitude(input: GameState, id: CharacterId): CommandResult {
  const person = input.characters[id]; const family = input.families[FAMILY_ID];
  if (!family.immortalPath.aptitudeTestingUnlocked) return fail(input, "APTITUDE_TEST_LOCKED", "The family has not learned how to test spiritual aptitude.");
  if (!person || person.status !== "alive") return fail(input, "INVALID_CHARACTER", "Testing requires a living character.");
  if (person.spiritualAptitudeRevealed) return fail(input, "ALREADY_TESTED", "This character's spiritual aptitude is already known.");
  if (family.spiritFood < 1) return fail(input, "INSUFFICIENT_SPIRIT_FOOD", "A spiritual aptitude test costs 1 spirit food.");
  const state = clone(input); const nextPerson = state.characters[id]; state.families[FAMILY_ID].spiritFood = round2(state.families[FAMILY_ID].spiritFood - 1); nextPerson.spiritualAptitudeRevealed = true;
  return succeed(state, [event(state, "SPIRITUAL_APTITUDE_REVEALED", { characterId: id, aptitude: nextPerson.spiritualAptitude })]);
}

export type CultivationInitiationQuote = {
  characterId: CharacterId;
  affiliation: "clan" | "sect";
  spiritFoodCost: number;
  favorCost: number;
  teachingCapacity: number;
  residentStudents: number;
  canStart: boolean;
  blockCode?: "path_locked" | "invalid_character" | "aptitude_unconfirmed" | "already_cultivating" | "faint_requires_sponsor" | "sect_sponsorship_required" | "insufficient_spirit_food" | "insufficient_favor" | "teacher_required";
};
export function cultivationInitiationQuote(input: GameState, id: CharacterId, affiliation: "clan" | "sect"): CultivationInitiationQuote {
  const person = input.characters[id]; const family = input.families[FAMILY_ID];
  const spiritFoodCost = initiationSpiritFoodCost(person?.spiritualAptitude ?? "none");
  const favorCost = affiliation === "sect" ? person?.spiritualAptitude === "faint" ? 20 : 10 : 0;
  const residentTeachers = Object.values(input.characters).filter(candidate => candidate.status === "alive" && candidate.cultivation?.duty === "teach" && candidate.cultivation.affiliation === "clan");
  const residentCultivators = Object.values(input.characters).filter(candidate => candidate.status === "alive" && candidate.cultivation?.affiliation === "clan");
  const teachingCapacity = residentTeachers.reduce((sum, teacher) => sum + (teacher.cultivation!.realm === "foundation_establishment" ? 5 : teacher.cultivation!.realm === "qi_refining" ? Math.min(3, Math.max(1, Math.ceil(teacher.cultivation!.layer / 3))) : teacher.cultivation!.realm === "qi_sensing" ? 1 : 0), 0);
  const residentStudents = residentCultivators.filter(candidate => candidate.id !== id && candidate.cultivation?.duty !== "teach").length;
  let blockCode: CultivationInitiationQuote["blockCode"];
  if (!family.immortalPath.initiationMethodUnlocked) blockCode = "path_locked";
  else if (!person || person.status !== "alive" || age(person, input.clock.totalMonths) < 12) blockCode = "invalid_character";
  else if (person.cultivation) blockCode = "already_cultivating";
  else if (!person.spiritualAptitudeRevealed || person.spiritualAptitude === "none") blockCode = "aptitude_unconfirmed";
  else if (person.spiritualAptitude === "faint" && affiliation !== "sect" && !canWanderingGuideFaintInitiation(input)) blockCode = "faint_requires_sponsor";
  else if (affiliation === "sect" && !hasSectSponsorship(family)) blockCode = "sect_sponsorship_required";
  else if (family.spiritFood < spiritFoodCost) blockCode = "insufficient_spirit_food";
  else if (affiliation === "sect" && family.immortalPath.favor < favorCost) blockCode = "insufficient_favor";
  else if (affiliation === "clan" && residentCultivators.length > 0 && (teachingCapacity === 0 || residentStudents >= teachingCapacity)) blockCode = "teacher_required";
  return { characterId: id, affiliation, spiritFoodCost, favorCost, teachingCapacity, residentStudents, canStart: !blockCode, blockCode };
}

function startCultivation(input: GameState, id: CharacterId, affiliation: "clan" | "sect"): CommandResult {
  const person = input.characters[id]; const family = input.families[FAMILY_ID];
  if (!family.immortalPath.initiationMethodUnlocked) return fail(input, "CULTIVATION_LOCKED", "The family has no initiation method.");
  if (!person || person.status !== "alive" || age(person, input.clock.totalMonths) < 12) return fail(input, "INVALID_CHARACTER", "Cultivation initiation requires a living character aged at least twelve.");
  if (!person.spiritualAptitudeRevealed || person.spiritualAptitude === "none") return fail(input, "NO_CULTIVATION_APTITUDE", "The character has no confirmed aptitude for cultivation.");
  if (person.cultivation) return fail(input, "ALREADY_CULTIVATING", "This character has already entered the immortal path.");
  if (person.spiritualAptitude === "faint" && affiliation !== "sect" && !canWanderingGuideFaintInitiation(input)) return fail(input, "FAINT_APTITUDE_REQUIRES_SPONSOR", "A faint aptitude requires sect support or a wandering cultivator's first guidance.");
  if (affiliation === "sect" && !hasSectSponsorship(family)) return fail(input, "SECT_SPONSORSHIP_REQUIRED", "This immortal connection cannot sponsor a sect disciple.");
  const initiationCost = initiationSpiritFoodCost(person.spiritualAptitude);
  const favorCost = person.spiritualAptitude === "faint" ? 20 : 10;
  if (family.spiritFood < initiationCost) return fail(input, "INSUFFICIENT_SPIRIT_FOOD", `Initiation costs ${initiationCost} spirit food.`);
  if (affiliation === "sect" && family.immortalPath.favor < favorCost) return fail(input, "INSUFFICIENT_FAVOR", `Sect initiation requires ${favorCost} immortal favor.`);
  const residentTeachers = Object.values(input.characters).filter(candidate => candidate.status === "alive" && candidate.cultivation?.duty === "teach" && candidate.cultivation.affiliation === "clan");
  const residentCultivators = Object.values(input.characters).filter(candidate => candidate.status === "alive" && candidate.cultivation?.affiliation === "clan");
  const teachingCapacity = residentTeachers.reduce((sum, teacher) => sum + (teacher.cultivation!.realm === "foundation_establishment" ? 5 : teacher.cultivation!.realm === "qi_refining" ? Math.min(3, Math.max(1, Math.ceil(teacher.cultivation!.layer / 3))) : teacher.cultivation!.realm === "qi_sensing" ? 1 : 0), 0);
  const residentStudents = residentCultivators.filter(candidate => candidate.id !== id && candidate.cultivation?.duty !== "teach").length;
  if (affiliation === "clan" && residentCultivators.length > 0 && (teachingCapacity === 0 || residentStudents >= teachingCapacity)) return fail(input, "CULTIVATION_TEACHER_REQUIRED", "Further resident initiates require a cultivator assigned to teaching with free capacity.");
  const state = clone(input); const nextPerson = state.characters[id]; const nextFamily = state.families[FAMILY_ID];
  nextFamily.spiritFood = round2(nextFamily.spiritFood - initiationCost);
  if (affiliation === "sect") nextFamily.immortalPath.favor = round2(nextFamily.immortalPath.favor - favorCost);
  nextFamily.immortalPath.visibility = Math.min(100, nextFamily.immortalPath.visibility + 5);
  nextPerson.cultivation = { realm: "awakening", layer: 0, progress: 0, duty: affiliation === "sect" ? "sect_service" : "cultivate", affiliation, stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
  delete nextPerson.occupation; delete nextPerson.occupationSource; delete nextPerson.martialTrainingArtId; delete nextPerson.bodyTraining;
  state.teachingAssignments = state.teachingAssignments.filter(item => item.teacherId !== id && item.studentId !== id);
  history(state, "major_event", `${nameOf(nextPerson)} bắt đầu khai linh`, `${nameOf(nextPerson)} rời công việc phàm tục, dùng linh thực để dẫn khí nhập thể${affiliation === "sect" ? " dưới sự dẫn dắt của tông môn" : " tại gia tộc"}.`, [id], 5);
  return succeed(state, [event(state, "CULTIVATION_STARTED", { characterId: id, affiliation, spiritFoodCost: initiationCost, favorCost: affiliation === "sect" ? favorCost : 0 })]);
}

function setCultivationDuty(input: GameState, id: CharacterId, duty: CultivationDuty): CommandResult {
  const person = input.characters[id];
  if (!person || person.status !== "alive" || !person.cultivation) return fail(input, "NOT_A_CULTIVATOR", "Duty assignment requires a living cultivator.");
  if (person.cultivation.breakthrough) return fail(input, "CULTIVATOR_UNAVAILABLE", "A cultivator in breakthrough retreat cannot change duty.");
  if (person.cultivation.affiliation === "sect" && (duty === "guard" || duty === "spirit_farming" || duty === "conceal")) return fail(input, "SECT_DUTY_RESTRICTED", "A sect disciple cannot perform a resident clan duty.");
  const state = clone(input); state.characters[id].cultivation!.duty = duty;
  return succeed(state, [event(state, "CULTIVATION_DUTY_CHANGED", { characterId: id, duty })]);
}

function cultivationBreakthroughTarget(person: CharacterState): { realm: CultivationRealm; layer: number; progress: number; cost: number; days: number; risk: number } | undefined {
  const cultivation = person.cultivation; if (!cultivation) return undefined;
  const risk = (base: number) => Math.max(.01, Math.min(.5, base + aptitudeRiskModifier(person.spiritualAptitude)));
  if (cultivation.realm === "awakening") return { realm: "qi_sensing", layer: 0, progress: 8, cost: 6, days: 90, risk: risk(.04) };
  if (cultivation.realm === "qi_sensing") return { realm: "qi_refining", layer: 1, progress: 16, cost: 12, days: 120, risk: risk(.08) };
  if (cultivation.realm === "qi_refining" && cultivation.layer < 9) {
    const nextLayer = cultivation.layer + 1;
    return { realm: "qi_refining", layer: nextLayer, progress: 18 + cultivation.layer * 8, cost: 8 + nextLayer * 4, days: 60 + nextLayer * 20, risk: risk(.05 + nextLayer * .02) };
  }
  if (cultivation.realm === "qi_refining" && cultivation.layer === 9) return { realm: "foundation_establishment", layer: 0, progress: 120, cost: 300, days: 1080, risk: risk(.30) };
  return undefined;
}
export type CultivationBreakthroughQuote = {
  characterId: CharacterId;
  target?: { realm: CultivationRealm; layer: number; progress: number; cost: number; days: number; risk: number };
  canStart: boolean;
  blockCode?: "not_cultivator" | "max_realm" | "aptitude_ceiling" | "already_breaking_through" | "dao_injury" | "unstable" | "progress_required" | "foundation_support_required" | "insufficient_spirit_food";
};
export function cultivationBreakthroughQuote(input: GameState, id: CharacterId): CultivationBreakthroughQuote {
  const person = input.characters[id]; const family = input.families[FAMILY_ID];
  const target = person ? cultivationBreakthroughTarget(person) : undefined;
  let blockCode: CultivationBreakthroughQuote["blockCode"];
  if (!person || person.status !== "alive" || !person.cultivation) blockCode = "not_cultivator";
  else if (!target) blockCode = "max_realm";
  else if (!supportsCultivationTarget(person, target)) blockCode = "aptitude_ceiling";
  else if (person.cultivation.breakthrough) blockCode = "already_breaking_through";
  else if (person.cultivation.daoInjuryMonths > 0) blockCode = "dao_injury";
  else if (person.cultivation.stability < 50) blockCode = "unstable";
  else if (person.cultivation.progress < target.progress) blockCode = "progress_required";
  else if (target.realm === "foundation_establishment" && family.immortalPath.spiritFieldLevel < 3 && !(person.cultivation.affiliation === "sect" && family.immortalPath.favor >= 40)) blockCode = "foundation_support_required";
  else if (family.spiritFood < target.cost) blockCode = "insufficient_spirit_food";
  return { characterId: id, target, canStart: !blockCode, blockCode };
}

function startCultivationBreakthrough(input: GameState, id: CharacterId): CommandResult {
  const person = input.characters[id]; const family = input.families[FAMILY_ID];
  if (!person || person.status !== "alive" || !person.cultivation) return fail(input, "NOT_A_CULTIVATOR", "Breakthrough requires a living cultivator.");
  const target = cultivationBreakthroughTarget(person);
  if (!target) return fail(input, "NO_CULTIVATION_BREAKTHROUGH", "No further cultivation breakthrough is available in this version.");
  if (!supportsCultivationTarget(person, target)) return fail(input, "CULTIVATION_APTITUDE_CEILING", "This spiritual aptitude cannot support the next cultivation realm.");
  if (person.cultivation.breakthrough || person.cultivation.daoInjuryMonths > 0 || person.cultivation.stability < 50) return fail(input, "CULTIVATOR_UNSTABLE", "The cultivator must be healthy and stable before breakthrough.");
  if (person.cultivation.progress < target.progress) return fail(input, "CULTIVATION_PROGRESS_REQUIRED", `Breakthrough requires ${target.progress} cultivation progress.`);
  if (target.realm === "foundation_establishment" && family.immortalPath.spiritFieldLevel < 3 && !(person.cultivation.affiliation === "sect" && family.immortalPath.favor >= 40)) return fail(input, "FOUNDATION_SUPPORT_REQUIRED", "Trúc Cơ requires spirit field level 3, or a sect disciple with at least 40 favor.");
  if (family.spiritFood < target.cost) return fail(input, "INSUFFICIENT_SPIRIT_FOOD", `Breakthrough requires ${target.cost} spirit food.`);
  const state = clone(input); const nextPerson = state.characters[id]; state.families[FAMILY_ID].spiritFood = round2(state.families[FAMILY_ID].spiritFood - target.cost);
  if (target.realm === "foundation_establishment" && nextPerson.cultivation!.affiliation === "sect") state.families[FAMILY_ID].immortalPath.favor = round2(state.families[FAMILY_ID].immortalPath.favor - 20);
  nextPerson.cultivation!.breakthrough = { targetRealm: target.realm, targetLayer: target.layer, remainingDays: target.days, cost: target.cost, risk: target.risk };
  return succeed(state, [event(state, "CULTIVATION_BREAKTHROUGH_STARTED", { characterId: id, targetRealm: target.realm, targetLayer: target.layer, days: target.days, cost: target.cost, risk: target.risk })]);
}

export type ImmortalRitualQuote = {
  ritualId: ImmortalRitualId;
  officiantId?: CharacterId;
  spiritFoodCost: number;
  favorCost: number;
  visibilityDelta: number;
  cooldownMonths: number;
  remainingCooldownMonths: number;
  concealment?: number;
  mortalFoodGain?: number;
  cultivationProgressGain?: number;
  cultivationStabilityGain?: number;
  affectedCultivators: number;
  canPerform: boolean;
  blockCode?: "path_locked" | "spirit_field_required" | "invalid_officiant" | "officiant_unavailable" | "ritual_cooldown" | "insufficient_spirit_food" | "insufficient_favor" | "veil_not_needed";
};

export function immortalRitualQuote(input: GameState, ritualId: ImmortalRitualId, officiantId?: CharacterId): ImmortalRitualQuote {
  const family = input.families[FAMILY_ID]; const path = family.immortalPath;
  const officiant = officiantId ? input.characters[officiantId] : undefined;
  const residentCultivators = Object.values(input.characters).filter(person =>
    person.status === "alive" && person.householdRole === "clan_member" && person.cultivation?.affiliation === "clan" && !person.cultivation.breakthrough,
  );
  const officiantPower = officiant?.cultivation ? cultivationPower(officiant) : 0;
  const spiritFoodCost = ritualId === "veil_heaven" ? 8 : ritualId === "bless_harvest" ? 12 : 10 + residentCultivators.length * 2;
  const favorCost = ritualId === "veil_heaven" ? 2 : ritualId === "dao_communion" ? 3 : 0;
  const concealment = ritualId === "veil_heaven" ? Math.min(30, 12 + Math.floor(officiantPower * 2)) : undefined;
  const mortalFoodGain = ritualId === "bless_harvest" ? Math.ceil(monthlyFoodDemand(input) * 1.5 + path.spiritFieldLevel * 20) : undefined;
  const cultivationProgressGain = ritualId === "dao_communion" ? round2(4 + officiantPower * 1.5) : undefined;
  const cultivationStabilityGain = ritualId === "dao_communion" ? 6 : undefined;
  const visibilityDelta = ritualId === "veil_heaven" ? -Math.min(path.visibility, concealment ?? 0) : ritualId === "bless_harvest" ? 6 : 8;
  const remainingCooldownMonths = path.lastRitualMonth === undefined ? 0 : Math.max(0, IMMORTAL_RITUAL_COOLDOWN_MONTHS - (input.clock.totalMonths - path.lastRitualMonth));
  let blockCode: ImmortalRitualQuote["blockCode"];
  if (!path.unlocked) blockCode = "path_locked";
  else if (path.spiritFieldLevel < 1) blockCode = "spirit_field_required";
  else if (!officiant || officiant.status !== "alive" || officiant.householdRole !== "clan_member" || officiant.cultivation?.affiliation !== "clan") blockCode = "invalid_officiant";
  else if (officiant.cultivation.breakthrough || officiant.cultivation.daoInjuryMonths > 0 || officiant.cultivation.stability < 60) blockCode = "officiant_unavailable";
  else if (remainingCooldownMonths > 0) blockCode = "ritual_cooldown";
  else if (ritualId === "veil_heaven" && path.visibility <= 0) blockCode = "veil_not_needed";
  else if (family.spiritFood < spiritFoodCost) blockCode = "insufficient_spirit_food";
  else if (path.favor < favorCost) blockCode = "insufficient_favor";
  return {
    ritualId, officiantId, spiritFoodCost, favorCost, visibilityDelta,
    cooldownMonths: IMMORTAL_RITUAL_COOLDOWN_MONTHS, remainingCooldownMonths,
    concealment, mortalFoodGain, cultivationProgressGain, cultivationStabilityGain,
    affectedCultivators: residentCultivators.length, canPerform: !blockCode, blockCode,
  };
}

function performImmortalRitual(input: GameState, ritualId: ImmortalRitualId, officiantId: CharacterId): CommandResult {
  const quote = immortalRitualQuote(input, ritualId, officiantId);
  if (!quote.canPerform) {
    const failures: Record<NonNullable<ImmortalRitualQuote["blockCode"]>, [string, string]> = {
      path_locked: ["IMMORTAL_PATH_LOCKED", "Gia tộc chưa mở tiên lộ."],
      spirit_field_required: ["SPIRIT_FIELD_REQUIRED", "Nghi thức tiên gia cần ít nhất linh điền cấp một làm đàn tràng."],
      invalid_officiant: ["INVALID_RITUAL_OFFICIANT", "Chủ lễ phải là tu sĩ tại gia còn sống."],
      officiant_unavailable: ["RITUAL_OFFICIANT_UNAVAILABLE", "Chủ lễ cần ổn định từ 60, không đạo thương và không đang phá cảnh."],
      ritual_cooldown: ["IMMORTAL_RITUAL_COOLDOWN", `Đạo đàn cần tĩnh dưỡng thêm ${quote.remainingCooldownMonths} tháng.`],
      insufficient_spirit_food: ["INSUFFICIENT_SPIRIT_FOOD", `Nghi thức cần ${quote.spiritFoodCost} linh thực.`],
      insufficient_favor: ["INSUFFICIENT_IMMORTAL_FAVOR", `Nghi thức cần ${quote.favorCost} favor.`],
      veil_not_needed: ["VEIL_NOT_NEEDED", "Tiên khí hiện đã hoàn toàn ẩn kín."],
    };
    const [code, message] = failures[quote.blockCode!];
    return fail(input, code, message);
  }
  const state = clone(input); const family = state.families[FAMILY_ID]; const path = family.immortalPath;
  const officiant = state.characters[officiantId]!; const cultivation = officiant.cultivation!;
  family.spiritFood = round2(family.spiritFood - quote.spiritFoodCost);
  path.favor = round2(path.favor - quote.favorCost);
  path.visibility = Math.max(0, Math.min(100, round2(path.visibility + quote.visibilityDelta)));
  path.lastRitualMonth = state.clock.totalMonths;
  cultivation.stability = Math.max(0, cultivation.stability - (ritualId === "dao_communion" ? 6 : 4));
  let title: string; let description: string; let eventType: string;
  if (ritualId === "veil_heaven") {
    title = "Thiên cơ quy ẩn";
    description = `${nameOf(officiant)} chủ trì Tàng Thiên Mạc, ép tiên khí của gia tộc chìm khỏi ánh mắt ngoại đạo.`;
    eventType = "IMMORTAL_RITUAL_VEIL_PERFORMED";
  } else if (ritualId === "bless_harvest") {
    family.food = round2(family.food + (quote.mortalFoodGain ?? 0));
    family.morality = Math.min(100, round2(family.morality + 1));
    family.prestige = round2(family.prestige + 1);
    title = "Linh vũ xuống phàm";
    description = `${nameOf(officiant)} dẫn linh vũ tưới ruộng phàm, đổi thiên cơ hiển lộ lấy ${quote.mortalFoodGain} lương thực.`;
    eventType = "IMMORTAL_RITUAL_HARVEST_BLESSED";
  } else {
    for (const person of Object.values(state.characters)) {
      if (person.status !== "alive" || person.householdRole !== "clan_member" || person.cultivation?.affiliation !== "clan" || person.cultivation.breakthrough) continue;
      person.cultivation.progress = round2(person.cultivation.progress + (quote.cultivationProgressGain ?? 0));
      if (person.id !== officiantId) person.cultivation.stability = Math.min(100, round2(person.cultivation.stability + (quote.cultivationStabilityGain ?? 0)));
    }
    path.legacy = round2(path.legacy + 1);
    title = "Cộng minh đạo đàn";
    description = `${nameOf(officiant)} khai đàn cộng minh, đồng thời dẫn dắt ${quote.affectedCultivators} tu sĩ tại gia lĩnh ngộ.`;
    eventType = "IMMORTAL_RITUAL_DAO_COMMUNION";
  }
  history(state, "major_event", title, description, [officiantId], 4);
  return succeed(state, [event(state, eventType, {
    ritualId, officiantId, spiritFoodCost: quote.spiritFoodCost, favorCost: quote.favorCost,
    visibilityDelta: quote.visibilityDelta, mortalFoodGain: quote.mortalFoodGain,
    cultivationProgressGain: quote.cultivationProgressGain, affectedCultivators: quote.affectedCultivators,
  })]);
}

function buildSpiritField(input: GameState): CommandResult {
  const family = input.families[FAMILY_ID]; const level = family.immortalPath.spiritFieldLevel;
  if (!family.immortalPath.unlocked) return fail(input, "IMMORTAL_PATH_LOCKED", "The family must first establish an immortal connection.");
  if (level >= 5) return fail(input, "SPIRIT_FIELD_MAX", "The spirit field is already level five.");
  const nextLevel = level + 1; const requiredFavor = spiritFieldFavorRequirement(nextLevel); const favorCost = spiritFieldFavorCost(nextLevel);
  if (!spiritFieldCultivationGate(input, nextLevel)) return fail(input, "SPIRIT_FIELD_CULTIVATION_REQUIRED", `Spirit field level ${nextLevel} requires a cultivator at the matching realm.`);
  if (family.immortalPath.favor < requiredFavor) return fail(input, "INSUFFICIENT_SPIRIT_FIELD_FAVOR", `Spirit field level ${nextLevel} requires ${requiredFavor} favor.`);
  const cost = SPIRIT_FIELD_BASE_COST * nextLevel; const contributionCost = 100 * nextLevel;
  if (family.treasury < cost) return fail(input, "INSUFFICIENT_FUNDS", `Spirit field level ${level + 1} costs ${cost} money.`);
  if (family.contributionTreasury < contributionCost) return fail(input, "INSUFFICIENT_CONTRIBUTION", `Spirit field level ${level + 1} costs ${contributionCost} family contribution.`);
  const state = clone(input); const nextFamily = state.families[FAMILY_ID];
  nextFamily.treasury = round2(nextFamily.treasury - cost); nextFamily.contributionTreasury = round2(nextFamily.contributionTreasury - contributionCost); nextFamily.immortalPath.favor = round2(nextFamily.immortalPath.favor - favorCost); nextFamily.immortalPath.spiritFieldLevel += 1; nextFamily.immortalPath.visibility = Math.min(100, nextFamily.immortalPath.visibility + 5);
  return succeed(state, [event(state, "SPIRIT_FIELD_BUILT", { level: nextFamily.immortalPath.spiritFieldLevel, cost, contributionCost, requiredFavor, favorCost })]);
}

function enterCharacter(input: GameState, id: CharacterId): CommandResult {
  const person = input.characters[id];
  if (!person || person.status !== "alive" || person.householdRole !== "clan_member") return fail(input, "INVALID_CHARACTER", "Only a living clan member can be controlled.");
  if (age(person, input.clock.totalMonths) < 12) return fail(input, "CHARACTER_TOO_YOUNG", "Character perspective requires a clan member aged at least twelve.");
  if (input.perspective.pendingEvent || input.perspective.action) return fail(input, "PERSONAL_ACTIVITY_ACTIVE", "Finish the current personal action or event before switching characters.");
  const family = input.families[FAMILY_ID];
  const groupBusy = family.martialTournament?.participantIds.includes(id) || family.jianghuExpedition?.participantIds.includes(id);
  if (person.martialRetreat || person.martialJourney || person.martialSearch || person.cultivation?.breakthrough || groupBusy) return fail(input, "CHARACTER_BUSY", "This character is already committed to a long-running activity.");
  const state = clone(input); const next = state.characters[id];
  const priorId = state.perspective.controlledCharacterId;
  if (priorId && priorId !== id && state.characters[priorId]) state.characters[priorId].metadata.personalLocationId = state.perspective.locationId;
  delete next.bodyTraining; delete next.martialTrainingArtId;
  state.perspective.mode = "character"; state.perspective.controlledCharacterId = id;
  state.perspective.locationId = String(next.metadata.personalLocationId ?? "nam-son");
  personalJournal(state, id, "Bắt đầu nhập thân", `Người chơi bắt đầu quan sát và hành động qua ${nameOf(next)}.`, "neutral");
  return succeed(state, [event(state, "CHARACTER_PERSPECTIVE_ENTERED", { characterId: id, locationId: state.perspective.locationId })]);
}

function leaveCharacter(input: GameState): CommandResult {
  const id = input.perspective.controlledCharacterId;
  if (input.perspective.mode !== "character" || !id) return fail(input, "NOT_IN_CHARACTER", "No character perspective is active.");
  if (input.perspective.pendingEvent || input.perspective.action) return fail(input, "PERSONAL_ACTIVITY_ACTIVE", "Finish the current personal action or event before returning to family view.");
  const state = clone(input); const person = state.characters[id];
  if (person) person.metadata.personalLocationId = state.perspective.locationId;
  state.perspective.mode = "family"; delete state.perspective.controlledCharacterId;
  personalJournal(state, id, "Trở về gia tộc", "Người chơi trở lại góc nhìn quản trị toàn gia tộc.", "neutral");
  return succeed(state, [event(state, "CHARACTER_PERSPECTIVE_LEFT", { characterId: id })]);
}

function startPersonalAction(input: GameState, actionType: PersonalActionType, targetRegionId?: string): CommandResult {
  const perspective = input.perspective; const id = perspective.controlledCharacterId;
  if (perspective.mode !== "character" || !id) return fail(input, "NOT_IN_CHARACTER", "Enter a living clan member before choosing a personal action.");
  if (perspective.action || perspective.pendingEvent) return fail(input, "PERSONAL_ACTIVITY_ACTIVE", "Finish the current personal action or event first.");
  const person = input.characters[id];
  if (!person || person.status !== "alive") return fail(input, "INVALID_CHARACTER", "The controlled character is no longer alive.");
  if (actionType === "martial_training" && person.cultivation) return fail(input, "PERSONAL_ACTION_UNAVAILABLE", "A cultivator should use personal cultivation instead of ordinary martial training.");
  if (actionType === "cultivate" && (!person.cultivation || person.cultivation.breakthrough || person.cultivation.daoInjuryMonths > 0 || person.cultivation.stability < 50)) return fail(input, "PERSONAL_ACTION_UNAVAILABLE", "Personal cultivation requires a stable cultivator who is not breaking through.");
  if (actionType === "cultivate") {
    const target = cultivationBreakthroughTarget(person);
    if (!target || !supportsCultivationTarget(person, target)) return fail(input, "PERSONAL_ACTION_UNAVAILABLE", "This cultivator has reached the current aptitude or content ceiling.");
    if (input.families[FAMILY_ID].spiritFood < 1) return fail(input, "INSUFFICIENT_SPIRIT_FOOD", "Personal cultivation needs at least one spirit food.");
  }
  let days: number; let destinationName: string | undefined;
  if (actionType === "travel") {
    const region = input.world.regions.find(item => item.id === targetRegionId);
    if (!region) return fail(input, "INVALID_REGION", "Travel requires a valid destination.");
    if (region.id === perspective.locationId) return fail(input, "ALREADY_THERE", "The character is already in that region.");
    days = 3 + region.danger * 2; destinationName = region.name;
  } else days = PERSONAL_ACTION_DAYS[actionType];
  const state = clone(input);
  state.perspective.action = { type: actionType, startedAtDay: state.clock.totalDays, remainingDays: days, totalDays: days, ...(actionType === "travel" ? { targetRegionId } : {}) };
  const description = actionType === "travel" ? `Lên đường tới ${destinationName}, dự kiến ${days} ngày.` : `Bắt đầu ${actionType} trong ${days} ngày.`;
  personalJournal(state, id, "Bắt đầu hành động", description, "neutral");
  return succeed(state, [event(state, "PERSONAL_ACTION_STARTED", { characterId: id, action: actionType, days, targetRegionId })]);
}

function cancelPersonalAction(input: GameState): CommandResult {
  const action = input.perspective.action; const id = input.perspective.controlledCharacterId;
  if (input.perspective.mode !== "character" || !id || !action) return fail(input, "NO_PERSONAL_ACTION", "There is no personal action to cancel.");
  if (input.perspective.pendingEvent) return fail(input, "PERSONAL_EVENT_PENDING", "Resolve the current personal event before changing plans.");
  const state = clone(input); const elapsed = action.totalDays - action.remainingDays;
  delete state.perspective.action;
  personalJournal(state, id, "Hủy hành động", `Dừng ${action.type} sau ${elapsed}/${action.totalDays} ngày; chưa nhận kết quả.`, "neutral");
  return succeed(state, [event(state, "PERSONAL_ACTION_CANCELLED", { characterId: id, action: action.type, elapsedDays: elapsed, totalDays: action.totalDays })]);
}

function respondPersonalEvent(input: GameState, choiceId: string): CommandResult {
  const pending = input.perspective.pendingEvent; const id = input.perspective.controlledCharacterId;
  if (!pending || !id || input.perspective.mode !== "character") return fail(input, "NO_PERSONAL_EVENT", "There is no personal event awaiting a decision.");
  if (!pending.choices.some(choice => choice.id === choiceId)) return fail(input, "INVALID_PERSONAL_CHOICE", "That choice is not available for this event.");
  const state = clone(input); const person = state.characters[id]; const family = state.families[FAMILY_ID]; const events: DomainEvent[] = [];
  let description = ""; let outcome: "positive" | "neutral" | "negative" = "neutral";
  if (pending.kind === "martial_challenge") {
    if (choiceId === "decline") description = "Khước từ lời khiêu chiến và rời đi trong bình an.";
    else {
      const success = chancePersonal(state, Math.min(.9, .35 + martialTier(person) * .1 + person.skills.martialArts / 1200));
      person.skills.martialArts += success ? 3 : 1; family.prestige = round2(Math.max(0, family.prestige + (success ? 3 : -1)));
      if (!success) person.healthConditions.push({ id: "injury", severity: 1, remainingMonths: 1 });
      description = success ? "Thắng cuộc so chiêu, Võ +3 và uy danh gia tộc +3." : "Thất thế nhưng có lĩnh ngộ, Võ +1 và chịu thương nhẹ."; outcome = success ? "positive" : "negative";
    }
  } else if (pending.kind === "clan_dispute") {
    if (choiceId === "withdraw") description = "Không can dự; tranh chấp được giao lại cho quản gia.";
    else {
      const success = chancePersonal(state, Math.min(.9, .45 + person.attributes.social / 200 + person.attributes.intelligence / 400));
      if (success) { person.attributes.social += 1; family.reputation = round2(family.reputation + 2); grantContribution(state, person, 4); }
      description = success ? "Hòa giải thành công, Xã giao +1, danh tiếng +2 và nhận thêm công đức." : "Lời phân xử chưa đủ sức thuyết phục, đôi bên tạm thời giải tán."; outcome = success ? "positive" : "neutral";
    }
  } else if (pending.kind === "merchant_offer") {
    if (choiceId === "pass") description = "Từ chối mối hàng chưa rõ.";
    else if (family.treasury < 20) { description = "Ngân quỹ không đủ 20 tiền để góp vốn."; outcome = "negative"; }
    else {
      family.treasury = round2(family.treasury - 20); const success = chancePersonal(state, .68);
      const revenue = success ? round2(35 + nextPersonal(state) * 35) : round2(5 + nextPersonal(state) * 8);
      family.treasury = round2(family.treasury + revenue); person.skills.commerce += 1;
      description = success ? `Chuyến hàng thuận lợi, thu về ${revenue} tiền và Thương vụ +1.` : `Chuyến hàng thất bại, chỉ thu hồi ${revenue} tiền nhưng Thương vụ +1.`; outcome = success ? "positive" : "negative";
    }
  } else if (pending.kind === "bandit_road") {
    if (choiceId === "detour") description = "Chọn đường vòng và tránh được xung đột.";
    else {
      const success = chancePersonal(state, Math.min(.92, .25 + martialTier(person) * .12 + person.skills.martialArts / 1000 + person.attributes.health / 1000));
      if (success) { const reward = round2(12 + nextPersonal(state) * 28); family.treasury = round2(family.treasury + reward); family.reputation = round2(family.reputation + 2); person.skills.martialArts += 2; description = `Đánh lui sơn tặc, thu ${reward} tiền, Võ +2 và danh tiếng +2.`; outcome = "positive"; }
      else { person.healthConditions.push({ id: "injury", severity: 2, remainingMonths: 2 }); person.skills.martialArts += 1; description = "Không phá được vòng vây, chịu thương hai tháng nhưng Võ +1."; outcome = "negative"; }
    }
  } else if (pending.kind === "spirit_trace") {
    if (choiceId === "leave") description = "Chủ động rời khỏi dấu vết linh khí.";
    else if (person.cultivation) {
      const target = cultivationBreakthroughTarget(person); if (target && supportsCultivationTarget(person, target)) person.cultivation.progress = round2(person.cultivation.progress + 4);
      family.immortalPath.visibility = Math.min(100, family.immortalPath.visibility + 1);
      const hidden = Object.values(state.world.factions).filter(faction => faction.kind === "immortal_clan" && !faction.discovered);
      if (hidden.length && chancePersonal(state, .35)) {
        const faction = hidden[Math.floor(nextPersonal(state) * hidden.length)]!; faction.discovered = true; faction.discoveredAtMonth = state.clock.totalMonths;
        description = `Lần theo khí tức và nhận ra dấu vết của ${faction.name}; tiến độ tu luyện +4.`;
        recordWorldEncounter(state, events, faction, "discovery", `Thoáng thấy ${faction.name}`, description, "positive", [person.id], "WORLD_IMMORTAL_FACTION_DISCOVERED"); outcome = "positive";
      } else { description = "Tìm được một chỗ linh khí mỏng, tiến độ tu luyện +4."; outcome = "positive"; }
    } else { family.information = round2(family.information + 2); description = "Không thể chạm đến linh khí nhưng ghi lại được manh mối, thông tin +2."; outcome = "neutral"; }
  } else {
    if (choiceId === "decline") description = "Không nhận chữa trị từ người lạ.";
    else if (family.treasury < 10) { description = "Không đủ 10 tiền trả phí chữa trị."; outcome = "negative"; }
    else {
      family.treasury = round2(family.treasury - 10);
      person.healthConditions = person.healthConditions.map(condition => ({ ...condition, remainingMonths: Math.max(0, condition.remainingMonths - 2) })).filter(condition => condition.remainingMonths > 0);
      if (person.cultivation) person.cultivation.daoInjuryMonths = Math.max(0, person.cultivation.daoInjuryMonths - 2);
      description = "Ẩn y chữa trị thành công, giảm hai tháng thương bệnh."; outcome = "positive";
    }
  }
  personalJournal(state, person.id, pending.title, description, outcome);
  delete state.perspective.pendingEvent;
  events.push(event(state, "PERSONAL_EVENT_RESOLVED", { characterId: person.id, eventId: pending.id, kind: pending.kind, choiceId, outcome, description }));
  return succeed(state, events);
}

function fail(state: GameState, code: string, message: string): CommandResult { return { success: false, state, emittedEvents: [], reports: [], errors: [{ code, message }] }; }
function succeed(state: GameState, emittedEvents: DomainEvent[]): CommandResult { return { success: true, state, emittedEvents, reports: [], errors: [] }; }
function setOccupation(input: GameState, id: CharacterId, occupation: CharacterState["occupation"]): CommandResult {
  const state = clone(input); const person = state.characters[id];
  if (!person || person.status !== "alive") return fail(input, "INVALID_CHARACTER", "Occupation requires a living family member.");
  if (person.cultivation && occupation) return fail(input, "CULTIVATOR_OCCUPATION", "A cultivator must use a cultivation duty instead of an ordinary occupation.");
  if (occupation === "teacher" && (person.attributes.intelligence < 40 || person.attributes.health < 40)) return fail(input, "TEACHER_REQUIREMENTS", "A teacher needs at least 40 intelligence and 40 health.");
  if (occupation === "scholar" && (state.families[FAMILY_ID].projects.academy < 1 || person.attributes.intelligence < 35)) return fail(input, "SPECIALIST_REQUIREMENTS", "A scholar needs Academy level 1 and 35 intelligence.");
  if (occupation === "physician" && (state.families[FAMILY_ID].projects.clinic < 1 || person.attributes.intelligence < 30 || person.attributes.health < 30)) return fail(input, "SPECIALIST_REQUIREMENTS", "A physician needs Clinic level 1 and 30 intelligence/health.");
  if (occupation === "trainer" && (martialHallLevel(state) < 1 || martialTier(person) < 1)) return fail(input, "SPECIALIST_REQUIREMENTS", "A trainer needs Martial Hall level 1 and Body Tempering.");
  if (occupation === "artisan" && (state.families[FAMILY_ID].projects.farmland + state.families[FAMILY_ID].projects.caravan < 2 || person.attributes.intelligence < 30 || person.attributes.health < 30)) return fail(input, "SPECIALIST_REQUIREMENTS", "An artisan needs two economic project levels and 30 intelligence/health.");
  person.occupation = occupation;
  person.occupationSource = occupation ? "manual" : undefined;
  return succeed(state, [event(state, "OCCUPATION_SET", { characterId: id, occupation: occupation ?? null })]);
}
function setAllOccupations(input: GameState, occupation: "farmer" | "trader"): CommandResult {
  const state = clone(input);
  const assignedIds = Object.values(state.characters).filter(person => person.status === "alive" && !person.cultivation).map(person => {
    person.occupation = occupation;
    person.occupationSource = "manual";
    return person.id;
  });
  return succeed(state, [event(state, "ALL_OCCUPATIONS_SET", { occupation, characterIds: assignedIds })]);
}
function setStewardAutomation(input: GameState, enabled: boolean): CommandResult {
  return setGovernanceMode(input, enabled ? "assisted" : "manual");
}
function setGovernanceMode(input: GameState, mode: GovernanceMode): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID];
  family.governanceMode = mode; family.stewardAutomationEnabled = mode !== "manual";
  if (mode === "full_autonomy") {
    // Entering Full Autonomy is a fresh mandate: let the leader choose once
    // immediately, then start the normal commitment window from that choice.
    family.autonomousStrategySinceMonth = state.clock.totalMonths - 36;
    if (!family.research.active) family.research.selectionSource = "autonomous";
  }
  const emittedEvents: DomainEvent[] = [event(state, "GOVERNANCE_MODE_CHANGED", { mode }), event(state, "STEWARD_AUTOMATION_CHANGED", { enabled: mode !== "manual" })];
  if (mode === "manual") return succeed(state, emittedEvents);
  syncStewards(state, emittedEvents); reviewAutonomousStrategy(state, emittedEvents, true); processStewardAssignments(state, emittedEvents);
  recordDecision(state, emittedEvents, "leader", "Ủy quyền quản trị", `Chuyển sang chế độ ${mode}.`);
  return succeed(state, emittedEvents);
}
function setFamilyStrategy(input: GameState, strategy: FamilyStrategy): CommandResult {
  if (input.families[FAMILY_ID].governanceMode === "full_autonomy") return fail(input, "FULL_AUTONOMY", "Full autonomy lets the clan leader choose the family strategy. Switch to assisted or manual mode to issue a strategic order.");
  const state = clone(input); const family = state.families[FAMILY_ID];
  family.activeStrategy = strategy;
  const events = [event(state, "FAMILY_STRATEGY_CHANGED", { strategy })];
  recordDecision(state, events, "leader", "Đổi chiến lược gia tộc", `Ưu tiên ${strategy}.`);
  return succeed(state, events);
}
function setLegacyObjective(input: GameState, objective: LegacyObjectiveId): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID];
  family.objective = objective; family.flags[`objective_${objective}_completed`] = false;
  return succeed(state, [event(state, "LEGACY_OBJECTIVE_SET", { objective })]);
}
function setPoliticalStance(input: GameState, stance: PoliticalStance): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID];
  family.politicalStance = stance;
  return succeed(state, [event(state, "POLITICAL_STANCE_SET", { stance, polityId: homePolity(state).id })]);
}
function adoptDoctrine(input: GameState, doctrine: DoctrineId): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID]; family.doctrines ??= [];
  if (!family.doctrines.includes(doctrine)) family.doctrines = [...family.doctrines, doctrine].slice(0, 2);
  return succeed(state, [event(state, "DOCTRINE_ADOPTED", { doctrine })]);
}
function dropDoctrine(input: GameState, doctrine: DoctrineId): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID];
  family.doctrines = (family.doctrines ?? []).filter(item => item !== doctrine);
  return succeed(state, [event(state, "DOCTRINE_DROPPED", { doctrine })]);
}
function respondCharacterRequest(input: GameState, characterIdValue: CharacterId, support: boolean): CommandResult {
  const person = input.characters[characterIdValue];
  if (!person?.personalRequest || person.personalRequest.status !== "pending") return fail(input, "NO_CHARACTER_REQUEST", "This character has no pending request.");
  const state = clone(input); const next = state.characters[characterIdValue];
  const request = next.personalRequest!;
  next.personalRequest = { ...request, status: support ? "supported" : "rejected" };
  const family = state.families[FAMILY_ID];
  const rejectionPenalty = hasDoctrine(family, "survival_first") ? 3 : 5;
  next.attributes.loyalty = Math.max(0, next.attributes.loyalty + (support ? 4 : -rejectionPenalty));
  next.stress = Math.max(0, (next.stress ?? 0) + (support ? -3 : hasDoctrine(family, "survival_first") ? 3 : 5));
  if (support) {
    const supportCount = Number(next.metadata.requestSupportCount ?? 0) + 1;
    next.metadata.requestSupportCount = supportCount;
    next.metadata.lastSupportedAmbition = request.ambition;
    if (request.ambition === "martial_glory" || request.ambition === "immortality") next.skills.martialArts += 2;
    if (request.ambition === "wealth" || request.ambition === "wanderlust") next.skills.commerce += 2;
    if (request.ambition === "scholarship") next.skills.literacy += 2;
    if (request.ambition === "healing") next.skills.medicine += 2;
    if (request.ambition === "security" || request.ambition === "family") next.attributes.social += 1;
    if (request.ambition === "wealth" && hasDoctrine(family, "profit_seeking")) family.treasury = round2(family.treasury + 12 + supportCount * 3);
    if (request.ambition === "scholarship" && hasDoctrine(family, "scholar_gentry")) { family.contributionTreasury += 20; family.reputation += 1; }
    if (request.ambition === "martial_glory" && hasDoctrine(family, "martial_supremacy")) { next.contributionPoints += 20; family.prestige += 1; }
    if (request.ambition === "healing" && hasDoctrine(family, "merciful_house")) { family.medicine += 2; family.morality = Math.min(100, family.morality + 1); }
    if (request.ambition === "wanderlust") family.information += 2;
    if (request.ambition === "immortality") family.information += 1;
  } else {
    const rejections = Number(next.metadata.requestRejectionCount ?? 0) + 1;
    next.metadata.requestRejectionCount = rejections;
    if (rejections >= 2) { next.flags.request_resentment = true; next.stress = Math.min(100, (next.stress ?? 0) + 3); }
  }
  return succeed(state, [event(state, support ? "CHARACTER_REQUEST_SUPPORTED" : "CHARACTER_REQUEST_REJECTED", { characterId: characterIdValue, requestId: request.id, ambition: request.ambition })]);
}
function setResearchFocus(input: GameState, researchId: FamilyResearchId): CommandResult {
  const state = clone(input); const research = state.families[FAMILY_ID].research;
  research.active = researchId; research.selectionSource = "manual"; research.focusSinceMonth = state.clock.totalMonths;
  return succeed(state, [event(state, "FAMILY_RESEARCH_FOCUS_SET", { researchId })]);
}
function buildFamilyProject(input: GameState, projectId: FamilyProjectId): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID]; const level = family.projects[projectId];
  if ((projectId === "martial_hall" && level >= 3) || (projectId !== "housing" && projectId !== "martial_hall" && level >= 5)) return fail(input, "PROJECT_MAX_LEVEL", "This family project is already at its maximum level.");
  if (projectId === "martial_hall" && family.projects.training_ground < 2) return fail(input, "MARTIAL_HALL_PREREQUISITE", "Martial Hall requires Training Ground level 2.");
  if (projectId === "martial_hall" && !Object.values(state.characters).some(person => person.status === "alive" && person.householdRole === "clan_member" && martialTier(person) >= 1)) return fail(input, "MARTIAL_HALL_PREREQUISITE", "Martial Hall requires one Body Tempering clan member.");
  const cost = familyProjectCost(input, projectId, level); const contributionCost = 50 * (level + 1);
  if (family.treasury < cost) return fail(input, "INSUFFICIENT_FUNDS", `Project costs ${cost} money.`);
  if (family.contributionTreasury < contributionCost) return fail(input, "INSUFFICIENT_CONTRIBUTION", `Project costs ${contributionCost} family contribution.`);
  family.treasury -= cost; family.contributionTreasury = round2(family.contributionTreasury - contributionCost); family.projects[projectId] += 1;
  return succeed(state, [event(state, "FAMILY_PROJECT_BUILT", { projectId, level: family.projects[projectId], cost, contributionCost, housingCapacity: projectId === "housing" ? housingCapacity(state) : undefined, familySuites: projectId === "housing" ? familySuiteCapacity(state) : undefined })]);
}
function buySupportSupply(input: GameState, supplyId: SupportSupplyId): CommandResult {
  const state = clone(input); const cost = supportSupplyCost(input, supplyId); const family = state.families[FAMILY_ID];
  if (family.treasury < cost) return fail(input, "INSUFFICIENT_FUNDS", `Supply costs ${cost} money.`);
  family.treasury -= cost; family.activeSupplies[supplyId] = state.clock.totalMonths + 1;
  const medicineAdded = supplyId === "medicine" ? 5 : 0;
  if (medicineAdded) family.medicine = round2(family.medicine + medicineAdded);
  return succeed(state, [event(state, "SUPPORT_SUPPLY_BOUGHT", { supplyId, cost, medicineAdded })]);
}
function hireServant(input: GameState, price: number): CommandResult {
  if (!Number.isInteger(price) || price < 1 || price > 10) return fail(input, "INVALID_PRICE", "A servant price must be a whole number from 1 to 10.");
  if (input.families[FAMILY_ID].treasury < price) return fail(input, "INSUFFICIENT_FUNDS", "The family does not have enough money to hire this servant.");
  const state = clone(input); const person = createServant(state, price);
  state.characters[person.id] = person;
  state.families[FAMILY_ID].treasury -= price;
  state.families[FAMILY_ID].lastServantHireMonth = state.clock.totalMonths;
  const emittedEvents = [event(state, "SERVANT_HIRED", { characterId: person.id, price, age: age(person, state.clock.totalMonths), intelligence: person.attributes.intelligence, health: person.attributes.health })];
  syncStewards(state, emittedEvents); processStewardAssignments(state, emittedEvents);
  return succeed(state, emittedEvents);
}
function hireMartialRetainer(input: GameState, rank: MartialRank): CommandResult {
  const contract = martialRetainerAvailability(input, rank);
  if (!MARTIAL_RETAINER_CONTRACTS[rank]) return fail(input, "INVALID_RETAINER_RANK", "Only Body Tempering through Martial Saint can be hired as martial retainers.");
  if (!contract) return fail(input, "RETAINER_RANK_LOCKED", "A martial retainer must be at least one realm below the strongest living clan member; hired outsiders never raise this ceiling.");
  if (livingPopulation(input) >= housingCapacity(input)) return fail(input, "HOUSING_FULL", "The family has no housing space for another retainer.");
  const family = input.families[FAMILY_ID]; const addedDemand = 2 ** RANK_ORDER.indexOf(rank);
  const protectedTreasury = safeTreasury(input) + addedDemand * 6 * FOOD_MARKET_PRICE + contract.monthlyWage * 12;
  if (family.treasury - contract.signingCost < protectedTreasury) return fail(input, "INSUFFICIENT_RETAINER_RESERVE", `Hiring costs ${contract.signingCost} money and must leave six months of food funding plus one year of the ${contract.monthlyWage}/month wage.`);
  const state = clone(input); const person = createMartialRetainer(state, rank, contract);
  state.characters[person.id] = person; state.families[FAMILY_ID].treasury = round2(state.families[FAMILY_ID].treasury - contract.signingCost); state.families[FAMILY_ID].lastMartialRetainerHireMonth = state.clock.totalMonths;
  return succeed(state, [event(state, "MARTIAL_RETAINER_HIRED", { characterId: person.id, rank, signingCost: contract.signingCost, monthlyWage: contract.monthlyWage })]);
}
function decideServantCitizenship(input: GameState, id: CharacterId, accept: boolean): CommandResult {
  const person = input.characters[id]; const employment = person?.servantEmployment;
  if (!person || person.status !== "alive" || person.householdRole !== "servant" || employment?.citizenshipRequestStatus !== "pending") return fail(input, "NO_CITIZENSHIP_REQUEST", "This character has no pending servant citizenship request.");
  const state = clone(input); const servant = state.characters[id]; const currentEmployment = servant.servantEmployment!;
  if (!accept) { currentEmployment.citizenshipRequestStatus = "rejected"; return succeed(state, [event(state, "SERVANT_CITIZENSHIP_REJECTED", { characterId: id })]); }
  return succeed(state, [promoteServant(state, servant, "player")]);
}
function startTeaching(input: GameState, teacherId: CharacterId, studentId: CharacterId): CommandResult {
  if (teacherId === studentId) return fail(input, "INVALID_ASSIGNMENT", "A teacher cannot teach themself.");
  if (input.characters[teacherId]?.cultivation || input.characters[studentId]?.cultivation) return fail(input, "CULTIVATOR_UNAVAILABLE", "Cultivators use the dedicated teaching duty instead of mortal classes.");
  if (!isQualifiedTeacher(input.characters[teacherId]) || input.characters[studentId]?.status !== "alive") return fail(input, "TEACHING_REQUIREMENTS", "Teaching requires a qualified teacher and a living student.");
  const student = input.characters[studentId]!; const concurrentWorkMultiplier = adultStudyMultiplier(input, student);
  if (concurrentWorkMultiplier === undefined) return fail(input, "TEACHING_REQUIREMENTS", "Adult students need 300 contribution points, may keep one job, and cannot teach while studying.");
  const state = clone(input); state.teachingAssignments = state.teachingAssignments.filter(item => item.studentId !== studentId);
  state.teachingAssignments.push({ teacherId, studentId, literatureProgress: 0, martialProgress: 0, intelligenceExamPreparation: 0, martialExamPreparation: 0, ...(age(student, input.clock.totalMonths) >= 20 ? { concurrentWorkMultiplier } : {}) });
  return succeed(state, [event(state, "TEACHING_STARTED", { teacherId, studentId, subjects: ["literature", "martial"], teacherMultiplier: teacherTeachingMultiplier(input.characters[teacherId]!), concurrentWorkMultiplier: age(student, input.clock.totalMonths) >= 20 ? concurrentWorkMultiplier : undefined })]);
}
function buyFamilyAsset(input: GameState, assetId: FamilyAssetId): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID]; const asset = FAMILY_ASSETS[assetId];
  if (family.assets[assetId]) return fail(input, "ASSET_OWNED", "This family asset has already been acquired.");
  if (martialHallLevel(state) < asset.hallLevel) return fail(input, "ASSET_PREREQUISITE", `${asset.name} requires Martial Hall level ${asset.hallLevel}.`);
  if (asset.research && researchLevel(state, asset.research) < 1) return fail(input, "ASSET_PREREQUISITE", `${asset.name} requires ${asset.research} research level 1.`);
  if (family.treasury < asset.cost) return fail(input, "INSUFFICIENT_FUNDS", `${asset.name} costs ${asset.cost} money.`);
  if (family.contributionTreasury < asset.contributionCost) return fail(input, "INSUFFICIENT_CONTRIBUTION", `${asset.name} costs ${asset.contributionCost} family contribution.`);
  family.treasury = round2(family.treasury - asset.cost); family.contributionTreasury = round2(family.contributionTreasury - asset.contributionCost); family.assets[assetId] = true;
  return succeed(state, [event(state, "FAMILY_ASSET_BOUGHT", { assetId, cost: asset.cost, contributionCost: asset.contributionCost })]);
}
function stopTeaching(input: GameState, studentId: CharacterId): CommandResult {
  const state = clone(input); const before = state.teachingAssignments.length; state.teachingAssignments = state.teachingAssignments.filter(item => item.studentId !== studentId);
  if (state.teachingAssignments.length === before) return fail(input, "NO_TEACHING_ASSIGNMENT", "Student has no active teaching assignment.");
  return succeed(state, [event(state, "TEACHING_STOPPED", { studentId })]);
}
function sellFood(input: GameState, characterIdValue: CharacterId, amount: number): CommandResult {
  const trader = input.characters[characterIdValue];
  if (!trader || trader.status !== "alive" || trader.occupation !== "trader" || trader.currentActivityId) return fail(input, "TRADING_REQUIREMENTS", "Selling requires a living, available trader.");
  if (!Number.isInteger(amount) || amount < 1) return fail(input, "INVALID_AMOUNT", "Sale amount must be a positive whole number.");
  const family = input.families[FAMILY_ID]; const surplus = family.food - monthlyFoodDemand(input) * 6;
  if (amount > surplus) return fail(input, "RESERVE_PROTECTED", "Only food above the six-month alarm reserve may be sold.");
  const multiplier = (1 + attributeBonus(trader.attributes.intelligence)) * (1 + expertiseLevel(input, "commerce") * .01);
  const marketPrice = family.economy?.market.foodPrice ?? FOOD_BASE_PRICE;
  const revenue = Number((amount * marketPrice * (FOOD_BASE_PRICE / FOOD_MARKET_PRICE) * multiplier).toFixed(2));
  const state = clone(input); state.families[FAMILY_ID].food -= amount; state.families[FAMILY_ID].treasury += revenue;
  const events: DomainEvent[] = []; const expertiseXp = grantFamilyExpertise(state, events, "commerce", Math.min(10, 1 + Math.log2(Math.max(1, revenue / FOOD_BASE_PRICE))));
  events.push(event(state, "FOOD_SOLD", { characterId: characterIdValue, amount, revenue, multiplier, marketPrice, expertiseId: "commerce", expertiseXp }));
  return succeed(state, events);
}

export function assertInvariants(state: GameState): void {
  if (!Array.isArray(state.teachingAssignments)) throw new Error("Game state has no teaching assignments.");
  if (!Array.isArray(state.marriages)) throw new Error("Game state has no marriage registry.");
  if (!state.immortalIntels || !Array.isArray(state.immortalInvestigations)) throw new Error("Game state has no immortal-path state.");
  if (!state.activities || !state.events || !Array.isArray(state.events.pendingEvents)) throw new Error("Game state has no activity/event runtime.");
  if (!state.world || !Array.isArray(state.world.regions) || !state.world.factions || !Array.isArray(state.world.encounters)) throw new Error("Game state has no world map state.");
  if (!state.perspective || !Array.isArray(state.perspective.journal) || !state.perspective.rng) throw new Error("Game state has no player perspective state.");
  for (const character of Object.values(state.characters)) {
    if (!state.families[character.familyId]) throw new Error(`Character ${character.id} has no family.`);
    if (!Array.isArray(character.spouseIds)) throw new Error(`Character ${character.id} has no spouse list.`);
    if (!["none", "faint", "low", "medium", "high"].includes(character.spiritualAptitude)) throw new Error(`Character ${character.id} has invalid spiritual aptitude.`);
    if (character.servantEmployment && (!Number.isFinite(character.servantEmployment.monthlyWage ?? 1) || (character.servantEmployment.monthlyWage ?? 1) <= 0)) throw new Error(`Character ${character.id} has an invalid employment wage.`);
    if (character.cultivation && (!Number.isFinite(character.cultivation.progress) || character.cultivation.progress < 0 || character.cultivation.layer < 0 || character.cultivation.layer > 9 || character.cultivation.stability < 0 || character.cultivation.stability > 100)) throw new Error(`Character ${character.id} has invalid cultivation state.`);
    if (character.pregnancy && (character.identity.gender !== "female" || character.pregnancy.dueAtMonth <= character.pregnancy.conceivedAtMonth || !state.characters[character.pregnancy.fatherId])) throw new Error(`Character ${character.id} has invalid pregnancy state.`);
    if (character.currentActivityId && (!state.activities[character.currentActivityId] || state.activities[character.currentActivityId].status !== "active" || !state.activities[character.currentActivityId].participantIds.includes(character.id))) throw new Error(`Character ${character.id} has an invalid activity assignment.`);
    for (const spouseId of character.spouseIds) if (!state.characters[spouseId]?.spouseIds.includes(character.id)) throw new Error(`Spouse relationship is not mutual for ${character.id}.`);
    for (const parent of character.parents) if (!state.characters[parent]?.children.includes(character.id)) throw new Error(`Parent relation is not mutual for ${character.id}.`);
    for (const child of character.children) if (!state.characters[child]?.parents.includes(character.id)) throw new Error(`Child relation is not mutual for ${character.id}.`);
  }
  const family = state.families[state.playerFamilyId];
  if (family && [family.food, family.spiritFood].some(value => !Number.isFinite(value) || value < 0)) throw new Error("Family provisions are invalid.");
  if (family && Object.values(family.expertise).some(track => !Number.isFinite(track.xp) || !Number.isFinite(track.totalXp) || !Number.isInteger(track.level) || track.xp < 0 || track.totalXp < 0 || track.level < 0 || track.level > MAX_FAMILY_EXPERTISE_LEVEL)) throw new Error("Family expertise is invalid.");
  if (family && Object.values(family.research.tracks).some(track => !Number.isFinite(track.xp) || !Number.isFinite(track.totalXp) || !Number.isInteger(track.level) || track.xp < 0 || track.totalXp < 0 || track.level < 0 || track.level > MAX_FAMILY_RESEARCH_LEVEL)) throw new Error("Family research is invalid.");
  if (family && Object.values(family.vocationalTraditions).some(track => !Number.isFinite(track.xp) || !Number.isFinite(track.totalXp) || !Number.isInteger(track.level) || track.xp < 0 || track.totalXp < 0 || track.level < 0 || track.level > 5)) throw new Error("Family vocational traditions are invalid.");
  if (family && !RANK_ORDER.includes(family.lineage.highestMartialRank)) throw new Error("Family martial lineage is invalid.");
  if (family && (!family.immortalPath || family.immortalPath.spiritFieldLevel < 0 || family.immortalPath.spiritFieldLevel > 5 || family.immortalPath.favor < 0 || family.immortalPath.favor > 100 || family.immortalPath.visibility < 0 || family.immortalPath.visibility > 100)) throw new Error("Family immortal path is invalid.");
  if (family?.economy && (!Number.isFinite(family.economy.market.foodPrice) || family.economy.market.foodPrice <= 0 || family.economy.monthlyIncome < 0 || family.economy.monthlyExpenses < 0)) throw new Error("Family economy state is invalid.");
  for (const activity of Object.values(state.activities)) {
    if (!Number.isFinite(activity.progress) || activity.progress < 0 || activity.progress > 1 || new Set(activity.participantIds).size !== activity.participantIds.length) throw new Error(`Activity ${activity.id} is invalid.`);
    if (activity.status === "active" && activity.participantIds.some(id => state.characters[id]?.currentActivityId !== activity.id)) throw new Error(`Activity ${activity.id} has inconsistent participants.`);
  }
  if (family?.immortalPath.lastRitualMonth !== undefined && (!Number.isInteger(family.immortalPath.lastRitualMonth) || family.immortalPath.lastRitualMonth < 0 || family.immortalPath.lastRitualMonth > state.clock.totalMonths)) throw new Error("Family immortal ritual cadence is invalid.");
  if (state.world && Object.values(state.world.factions).some(faction => faction.relation < -100 || faction.relation > 100 || faction.power < 0 || faction.secrecy < 0 || faction.secrecy > 100)) throw new Error("World faction state is invalid.");
  if (state.perspective && !state.world.regions.some(region => region.id === state.perspective.locationId)) throw new Error("Player perspective has an invalid location.");
  if (state.perspective?.mode === "character" && (!state.perspective.controlledCharacterId || state.characters[state.perspective.controlledCharacterId]?.status !== "alive")) throw new Error("Character perspective requires a living controlled character.");
  if (state.perspective?.mode === "family" && state.perspective.controlledCharacterId) throw new Error("Family perspective cannot retain a controlled character.");
  if (state.perspective?.action && (!Number.isInteger(state.perspective.action.remainingDays) || state.perspective.action.remainingDays < 1 || state.perspective.action.remainingDays > state.perspective.action.totalDays)) throw new Error("Personal action duration is invalid.");
  if (!state.gameOver && family && state.characters[family.leaderId]?.status !== "alive") throw new Error("A living family must have a living leader.");
}

export function serializeSave(state: GameState): string { return JSON.stringify({ schemaVersion: 16, gameVersion: "0.16.0", state } satisfies SaveGame, null, 2); }
export function loadSave(json: string): GameState {
  const save: unknown = JSON.parse(json);
  const schemaVersion = save && typeof save === "object" ? (save as Partial<SaveGame>).schemaVersion : undefined;
  if (!save || typeof save !== "object" || !Number.isInteger(schemaVersion) || Number(schemaVersion) < 1 || Number(schemaVersion) > 16 || !(save as Partial<SaveGame>).state) throw new Error("Invalid save: expected schema version 1 through 16.");
  const state = (save as SaveGame).state;
  state.marriages ??= [];
  state.immortalIntels ??= {} as Record<IntelId, ImmortalIntelState>;
  state.immortalInvestigations ??= [];
  state.activities ??= {};
  state.events ??= { pendingEvents: [], occurrenceCounts: {}, cooldownUntil: {} };
  state.events.pendingEvents ??= [];
  state.events.occurrenceCounts ??= {};
  state.events.cooldownUntil ??= {};
  state.meta.enabledModules ??= [];
  for (const module of ["health", "economy", "activity", "event", "legacy"] as const) if (!state.meta.enabledModules.includes(module)) state.meta.enabledModules.push(module);
  if (!state.meta.enabledModules.includes("world")) state.meta.enabledModules.push("world");
  if (!state.meta.enabledModules.includes("perspective")) state.meta.enabledModules.push("perspective");
  if (!state.meta.enabledModules.includes("polity")) state.meta.enabledModules.push("polity");
  state.world ??= createWorld(state.meta.seed);
  state.world.regions ??= createWorld(state.meta.seed).regions;
  state.world.factions ??= createWorld(state.meta.seed).factions;
  state.world.polities ??= createWorld(state.meta.seed).polities;
  for (const region of state.world.regions) region.polityId ??= "great-liang";
  state.world.encounters ??= [];
  state.world.rng ??= createRandomState(`${state.meta.seed}|world`);
  state.perspective ??= createPerspective(state.meta.seed);
  state.perspective.locationId ??= "nam-son";
  state.perspective.journal ??= [];
  state.perspective.rng ??= createRandomState(`${state.meta.seed}|personal`);
  if (state.perspective.mode === "character" && (!state.perspective.controlledCharacterId || state.characters[state.perspective.controlledCharacterId]?.status !== "alive")) {
    state.perspective.mode = "family"; delete state.perspective.controlledCharacterId; delete state.perspective.action; delete state.perspective.pendingEvent;
  }
  for (const family of Object.values(state.families)) {
    const legacy = family as FamilyState & { warehouse?: { fruit: number; meat: number; rice: number; fruitSeeds: number } };
    if (legacy.warehouse) {
      family.food = Math.max(0, Math.min(legacy.warehouse.fruit, legacy.warehouse.meat, legacy.warehouse.rice));
      delete legacy.warehouse;
    }
    family.spiritFood ??= 0;
    family.economy ??= { market: { foodPrice: FOOD_MARKET_PRICE, volatility: 0, lastUpdatedMonth: state.clock.totalMonths }, monthlyIncome: 0, monthlyExpenses: 0, outsideIncome: 0, accruedOutsideIncome: 0, bankrupt: false, bankruptcyCount: 0, lastSettlementMonth: state.clock.totalMonths };
    family.immortalPath ??= { unlocked: false, aptitudeTestingUnlocked: false, initiationMethodUnlocked: false, spiritFieldLevel: 0, favor: 0, visibility: 0, legacy: 0 };
    family.expertise ??= createFamilyExpertise();
    family.vocationalTraditions ??= createVocationalTraditions();
    for (const id of ["scholarship", "wellness", "martial_instruction", "craftsmanship"] as const) { family.vocationalTraditions[id] ??= { xp: 0, level: 0, totalXp: 0 }; family.vocationalTraditions[id].totalXp ??= family.vocationalTraditions[id].xp; }
    family.lineage ??= { highestMartialRank: Object.values(state.characters).filter(person => person.familyId === family.id).sort((a, b) => martialTier(b) - martialTier(a))[0]?.martialRank ?? "ordinary" };
    for (const id of ["agriculture", "commerce", "education"] as const) {
      family.expertise[id] ??= { xp: 0, level: 0, totalXp: 0 };
      family.expertise[id].totalXp ??= family.expertise[id].xp;
    }
    family.governanceMode ??= family.stewardAutomationEnabled ? "assisted" : "manual";
    family.activeStrategy ??= "survival";
    family.origin ??= "balanced";
    family.objective ??= "survive_century";
    family.politicalStance ??= "compliant";
    family.doctrines ??= ["survival_first"];
    family.legacyScore ??= 0;
    family.rivalClan ??= { name: "Trần gia", pressure: 0, lastChallengeMonth: -120, relation: 0, victories: 0, concessions: 0, grudges: 0 };
    family.rivalClan.relation ??= 0; family.rivalClan.victories ??= 0; family.rivalClan.concessions ??= 0; family.rivalClan.grudges ??= 0;
    family.eventDirector ??= { threatClock: 0, opportunityClock: 0, lastRequestMonth: -24, requestMomentum: 0 };
    family.eventDirector.requestMomentum ??= 0;
    family.autonomousStrategySinceMonth ??= state.clock.totalMonths;
    family.decisionLog ??= [];
    family.analytics ??= { trackingSinceMonth: state.clock.totalMonths, annual: [] };
    family.contributionTreasury ??= 0;
    family.projects ??= { farmland: 0, caravan: 0, academy: 0, training_ground: 0, martial_hall: 0, housing: 0, clinic: 0 };
    family.projects.martial_hall ??= 0;
    family.research ??= { tracks: { agriculture: { xp: 0, totalXp: 0, level: 0 }, wellness: { xp: 0, totalXp: 0, level: 0 }, martial: { xp: 0, totalXp: 0, level: 0 } } };
    family.research.selectionSource ??= "autonomous";
    family.research.focusSinceMonth ??= state.clock.totalMonths;
    for (const id of ["agriculture", "wellness", "martial"] as const) { family.research.tracks[id] ??= { xp: 0, totalXp: 0, level: 0 }; family.research.tracks[id].totalXp ??= family.research.tracks[id].xp; }
    family.assets ??= {};
    family.branchEstates ??= 0;
    family.activeSupplies ??= {};
    family.stewardAutomationEnabled = family.governanceMode !== "manual";
  }
  if ((state.gameOver as { reason?: string } | undefined)?.reason === "legacy_victory") delete state.gameOver;
  state.meta.schemaVersion = 16; state.meta.gameVersion = "0.16.0";
  if (!state.meta.enabledModules.includes("immortal-path")) state.meta.enabledModules.push("immortal-path");
  for (const person of Object.values(state.characters)) {
    person.educationGrantPoints ??= age(person, state.clock.totalMonths) < 16 ? Math.min(120, person.contributionPoints) : 0;
    person.totalContributionPoints ??= person.contributionPoints;
    person.flags ??= {}; person.metadata ??= {};
    person.personality ??= "diligent";
    person.ambition ??= "family";
    person.stress ??= 0;
    person.personalRequest ??= undefined;
    person.healthConditions ??= [];
    person.spiritualAptitude ??= spiritualAptitudeFor(state.meta.seed, String(person.id));
    person.spiritualAptitudeRevealed ??= false;
    person.spouseIds ??= person.spouseId ? [person.spouseId] : [];
    if (person.cultivation) {
      delete person.occupation;
      delete person.occupationSource;
      delete person.martialTrainingArtId;
      delete person.bodyTraining;
    }
    if (person.servantEmployment) {
      person.servantEmployment.monthlyWage ??= 1;
      person.servantEmployment.contractKind ??= "household";
    }
    if (age(person, state.clock.totalMonths) >= 16) person.flags.cameOfAge = true;
  }
  for (const activity of Object.values(state.activities)) {
    activity.progress = Math.max(0, Math.min(1, activity.progress ?? 0));
    activity.investment ??= 0;
    activity.context ??= {};
    if (activity.status === "active") for (const id of activity.participantIds) if (state.characters[id]?.status === "alive") state.characters[id].currentActivityId = activity.id;
  }
  for (const person of Object.values(state.characters)) {
    for (const spouseId of person.spouseIds) {
      const spouse = state.characters[spouseId];
      if (spouse && !spouse.spouseIds.includes(person.id)) spouse.spouseIds.push(person.id);
      if (spouse && !state.marriages.some(marriage => marriage.spouseIds.includes(person.id) && marriage.spouseIds.includes(spouseId))) state.marriages.push({ id: `migration-marriage-${state.marriages.length}`, spouseIds: [person.id, spouseId], startedAtMonth: 0, requiresFamilySuite: false });
    }
    syncPrimarySpouse(person);
  }
  for (const family of Object.values(state.families)) {
    if (!family.analytics.annual.length) recordAnnualSnapshot(state);
    if (family.analytics.annual.length > MAX_ANNUAL_SNAPSHOTS) family.analytics.annual.splice(0, family.analytics.annual.length - MAX_ANNUAL_SNAPSHOTS);
  }
  assertInvariants(state); return state;
}
