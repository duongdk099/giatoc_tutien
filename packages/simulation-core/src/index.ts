import {
  characterId, familyId, type CharacterId, type CharacterState, type DomainEvent,
  type GameCommand, type GameState, type CommandResult, type FamilyState, type RandomState,
  type SaveGame, type FamilyStrategy, type GovernanceMode, type FamilyProjectId, type SupportSupplyId, type FamilyExpertiseId, type FamilyResearchId, type FamilyAssetId, type FamilyVocationalId,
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
type MartialHeritage = "body" | "technique" | "breakthrough" | "inheritance";
const MARTIAL_HERITAGE: Record<MartialHeritage, { name: string; description: string }> = {
  body: { name: "Luyện thể", description: "bồi bổ căn cơ và rèn sức" },
  technique: { name: "Chiến kỹ", description: "mở rộng võ lý và chiêu thức" },
  breakthrough: { name: "Phá cảnh", description: "lưu lại yếu quyết vượt quan" },
  inheritance: { name: "Truyền thừa", description: "để hậu bối nhập môn nhanh hơn" },
};
const TRAITS = ["diligent", "brave", "cautious", "studious", "loyal", "lucky", "honest", "ambitious"];

function hashSeed(seed: string): number {
  let value = 2166136261;
  for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

export function createRandomState(seed: string): RandomState {
  return { seed, cursor: 0, internalState: [hashSeed(seed) || 1] };
}

function next(state: GameState): number {
  let value = state.rng.internalState[0] ?? 1;
  value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
  state.rng.internalState[0] = value >>> 0;
  state.rng.cursor += 1;
  return (value >>> 0) / 4294967296;
}
function int(state: GameState, min: number, max: number): number { return Math.floor(next(state) * (max - min + 1)) + min; }
function chance(state: GameState, probability: number): boolean { return next(state) < Math.max(0, Math.min(1, probability)); }
function pick<T>(state: GameState, values: readonly T[]): T { return values[int(state, 0, values.length - 1)]!; }

function clone<T>(value: T): T { return structuredClone(value); }
function nameOf(character: CharacterState): string { return `${character.identity.familyName} ${character.identity.firstName}`; }
function age(character: CharacterState, month: number): number { return Math.max(0, Math.floor((month - character.identity.birthMonth) / 12)); }
function isAdult(character: CharacterState, month: number): boolean { return character.status === "alive" && age(character, month) >= 16; }

function makeCharacter(state: GameState, input: {
  id: string; firstName: string; gender: "male" | "female"; generation: number; age: number;
  parents?: CharacterId[]; newborn?: boolean;
}): CharacterState {
  const newbornAttribute = () => int(state, 1, 10);
  const lowNormalAttribute = () => input.newborn || input.age < 16 ? newbornAttribute() : int(state, 8, 25);
  return {
    id: characterId(input.id), familyId: FAMILY_ID,
    identity: { firstName: input.firstName, familyName: "Phạm", gender: input.gender, generation: input.generation, birthMonth: state.clock.totalMonths - input.age * 12 - int(state, 0, 11) },
    attributes: input.newborn || input.age < 16
      ? { health: newbornAttribute(), intelligence: newbornAttribute(), martialTalent: newbornAttribute(), social: newbornAttribute(), luck: newbornAttribute(), loyalty: newbornAttribute() }
      : { health: lowNormalAttribute(), intelligence: lowNormalAttribute(), martialTalent: lowNormalAttribute(), social: lowNormalAttribute(), luck: lowNormalAttribute(), loyalty: int(state, 45, 75) },
    skills: { literacy: int(state, 0, 10), martialArts: input.age < 16 ? 0 : int(state, 0, 10), commerce: int(state, 0, 10), teaching: int(state, 0, 10), investigation: int(state, 0, 10), medicine: int(state, 0, 10) },
    traits: [pick(state, TRAITS)], parents: input.parents ?? [], children: [], spouseIds: [], householdRole: "clan_member", workLearning: { farmHealthProgress: 0, farmIntelligenceProgress: 0, farmHealthBreakthroughMonths: 0, tradeIntelligenceProgress: 0, tradeHealthProgress: 0, tradeIntelligenceBreakthroughMonths: 0, bodyTrainingDays: 0, martialPracticeDays: 0, martialBreakthroughDays: 0 }, contributionPoints: input.age < 16 ? 120 : 20, educationGrantPoints: input.age < 16 ? 120 : 0, martialArtProgress: {}, martialRank: "ordinary", healthConditions: [], status: "alive", flags: input.age >= 16 ? { cameOfAge: true } : {}, metadata: {},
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

export function createGame(seed = "normal-001"): GameState {
  const state: GameState = {
    meta: { saveId: `save-${seed}`, saveName: "Phạm Gia Ký", schemaVersion: 10, gameVersion: "0.10.0", seed, difficulty: "normal", createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(), enabledModules: ["character", "family", "history"] },
    clock: { year: YEAR_ZERO, month: 1, totalMonths: 0, day: 1, totalDays: 0 }, rng: createRandomState(seed), playerFamilyId: FAMILY_ID, families: {} as Record<typeof FAMILY_ID, FamilyState>, characters: {}, marriages: [], history: [], teachingAssignments: [], martialArts: { [FAMILY_MARTIAL_ART_ID]: { id: FAMILY_MARTIAL_ART_ID, name: "Phạm Gia Cơ Sở Quyền", difficulty: "easy", description: "Võ học gia truyền đơn giản, phù hợp để rèn nền tảng." } },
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
  state.families[FAMILY_ID] = { id: FAMILY_ID, name: "Phạm gia", founderId: characterId("duc-thanh"), leaderId: characterId("van-hung"), stewardAutomationEnabled: false, governanceMode: "manual", activeStrategy: "survival", decisionLog: [], expertise: createFamilyExpertise(), vocationalTraditions: createVocationalTraditions(), lineage: { highestMartialRank: "ordinary" }, contributionTreasury: 0, projects: { farmland: 0, caravan: 0, academy: 0, training_ground: 0, martial_hall: 0, housing: 0, clinic: 0 }, activeSupplies: {}, research: { tracks: { agriculture: { xp: 0, totalXp: 0, level: 0 }, wellness: { xp: 0, totalXp: 0, level: 0 }, martial: { xp: 0, totalXp: 0, level: 0 } } }, assets: {}, branchEstates: 0, reputation: 15, prestige: 5, morality: 55, treasury: 100000, food: annualFoodReserve*500, spiritFood: 0, medicine: 3, influence: 2, information: 0, flags: {} };
  history(state, "succession", "Phạm Văn Hưng trở thành tộc trưởng", "Phạm Văn Hưng, con trai của gia chủ Phạm Đức Thành, dẫn dắt Phạm gia trong những năm đầu lập nghiệp tại huyện Nam Sơn.", [characterId("van-hung")], 4);
  return state;
}

function processBirths(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const adults = Object.values(state.characters).filter(c => isAdult(c, state.clock.totalMonths) && c.identity.gender === "female" && activeSpouses(state, c).length > 0 && age(c, state.clock.totalMonths) <= 42);
  for (const mother of adults) {
    const minimumBirthFoodMonths = fullAutonomy(family) && populationEmergency(state) ? 9 : 12;
    if (livingPopulation(state) >= housingCapacity(state) || foodMonths(state) < minimumBirthFoodMonths) break;
    const birthChance = 0.012 * (fullAutonomy(family) && populationEmergency(state) ? 1.5 : 1);
    if (!chance(state, birthChance)) continue;
    const fathers = activeSpouses(state, mother); const father = fathers.sort((a, b) => martialTier(b) - martialTier(a) || b.attributes.health - a.attributes.health)[0];
    if (!father) continue;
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
    history(state, "birth", `${nameOf(child)} chào đời`, `${nameOf(mother)} sinh ${gender === "male" ? "con trai" : "con gái"} là ${nameOf(child)}.${strongestTier >= 2 ? " Thừa hưởng nền tảng cường giả." : ""}`, [mother.id, father.id, id], 3);
    const inherited = child.metadata.martialBirthBlessing as { healthBonus?: number; talentBonus?: number; foundation?: { id: string; chance: number } } | undefined;
    events.push(event(state, "CHARACTER_BORN", { characterId: id, motherId: mother.id, fatherId: father.id, strongestTier, healthBonus: inherited?.healthBonus ?? 0, talentBonus: inherited?.talentBonus ?? 0, foundationId: inherited?.foundation?.id, foundationChance: inherited?.foundation?.chance }));
  }
}
function processMarriages(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (livingPopulation(state) >= housingCapacity(state)) return;
  const eligible = Object.values(state.characters).filter(character =>
    isAdult(character, state.clock.totalMonths) && age(character, state.clock.totalMonths) >= 18 && age(character, state.clock.totalMonths) <= 35 && activeSpouses(state, character).length < marriageCapacity(character),
  );
  for (const character of eligible) {
    const existing = activeSpouses(state, character).length; const tier = martialTier(character); const candidateTier = Math.max(0, tier - 1);
    const extraMarriage = existing > 0;
    if (extraMarriage && familySuiteUsage(state) >= familySuiteCapacity(state)) continue;
    const candidateDemand = 2 ** candidateTier;
    if (family.food / Math.max(1, monthlyFoodDemand(state) + candidateDemand) < 12 || family.treasury < safeTreasury(state) + candidateDemand * 6 * FOOD_MARKET_PRICE) continue;
    const ceremonyBonus = family.ceremonyUntilMonth !== undefined && state.clock.totalMonths <= family.ceremonyUntilMonth ? 1.15 : 1;
    const recoveryMarriageBonus = fullAutonomy(family) && populationEmergency(state) ? 1.5 : 1;
    if (!chance(state, .02 * recoveryMarriageBonus * marriageRateMultiplier(tier) * ceremonyBonus * [1, .3, .1, .03][Math.min(existing, 3)]!)) continue;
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
  }
}
function processDeaths(state: GameState, events: DomainEvent[]): void {
  for (const character of Object.values(state.characters)) {
    if (character.status !== "alive") continue;
    const years = age(character, state.clock.totalMonths);
    const sickness = character.healthConditions.reduce((sum, item) => sum + item.severity, 0);
    const probability = (years < 55 ? 0.0001 : Math.min(0.12, 0.0005 + ((years - 55) ** 2) / 30000 + sickness / 1200)) * RANK_POWER[character.martialRank][0] * familyMartialAura(state).death * bodyCorpsEffects(state).death * (1 - researchLevel(state, "wellness") * .01 - vocationalLevel(state, "wellness") * .01) / projectMultiplier(state, "clinic") * (supplyActive(state, "medicine") ? .6 : 1);
    if (!chance(state, probability)) continue;
    character.status = "dead"; character.identity.deathMonth = state.clock.totalMonths;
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
    history(state, "death", `${nameOf(character)} qua đời`, `${nameOf(character)} qua đời, hưởng thọ ${years} tuổi.`, [character.id], 4);
    events.push(event(state, "CHARACTER_DIED", { characterId: character.id, age: years }));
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
function martialTier(character: CharacterState): number { return Math.max(0, RANK_ORDER.indexOf(character.martialRank)); }
function monthlyFoodDemand(state: GameState): number { return Object.values(state.characters).filter(person => person.status === "alive").reduce((sum, person) => sum + (2 ** martialTier(person)), 0); }
function foodReserveTargetMonths(state: GameState): number {
  const population = livingPopulation(state); const family = state.families[FAMILY_ID];
  if (family && fullAutonomy(family) && populationEmergency(state)) return 18;
  if (family && fullAutonomy(family) && family.activeStrategy === "martial") return 24;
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
function familyProjectCost(state: GameState, projectId: FamilyProjectId, level: number): number {
  const matchingExpertise: Partial<Record<FamilyProjectId, FamilyExpertiseId>> = { farmland: "agriculture", caravan: "commerce", academy: "education" };
  const expertiseId = matchingExpertise[projectId]; const discount = expertiseId && expertiseLevel(state, expertiseId) >= 5 ? .1 : 0;
  const scale = projectId === "housing" ? (level + 1) ** 1.25 : level + 1;
  const bodyCorpsDiscount = projectId === "housing" ? bodyCorpsEffects(state).housingDiscount : 0;
  return round2(PROJECT_BASE_COST[projectId] * scale * (1 - discount - bodyCorpsDiscount - vocationalLevel(state, "craftsmanship") * .015));
}
function supportSupplyCost(state: GameState, supplyId: SupportSupplyId): number {
  let discount = expertiseLevel(state, "commerce") >= 10 ? .1 : 0;
  if (supplyId === "farm_tools" && expertiseLevel(state, "agriculture") >= 5) discount += .1;
  if (supplyId === "books" && expertiseLevel(state, "education") >= 5) discount += .1;
  return round2(SUPPLY_COST[supplyId] * (1 - discount));
}
function familyTeacherCapacity(state: GameState): number { return 5 + state.families[FAMILY_ID].projects.academy * 2 + Math.floor(expertiseLevel(state, "education") / 5); }
function safeTreasury(state: GameState): number { const servants = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant").length; return monthlyFoodDemand(state) * 6 * FOOD_MARKET_PRICE + servants * 12 + 20; }
type MartialTreasuryEffects = { level: number; practice: number; bodyTraining: number; retreat: number; searchDays: number; searchSlots: number; maxArts: number };
function martialTreasuryEffects(state: GameState): MartialTreasuryEffects {
  const cached = effectCache(state); if (cached.treasury) return cached.treasury;
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family) || family.activeStrategy !== "martial") return cached.treasury = { level: 0, practice: 1, bodyTraining: 1, retreat: 1, searchDays: 30, searchSlots: 1, maxArts: 3 };
  const surplus = family.treasury - safeTreasury(state);
  const level = surplus >= 3000 ? 3 : surplus >= 1000 ? 2 : surplus >= 300 ? 1 : 0;
  return cached.treasury = { level, practice: 1 + level * .5, bodyTraining: [1, 1.5, 2, 3][level]!, retreat: [1, .8, .6, .45][level]!, searchDays: [30, 22, 14, 7][level]!, searchSlots: 1 + Math.max(0, level - 1), maxArts: 3 + level * 2 };
}
function martialLibraryEffects(state: GameState): { body: number; practice: number; breakthroughDiscount: number; inheritance: number; counts: Record<MartialHeritage, number> } {
  const counts: Record<MartialHeritage, number> = { body: 0, technique: 0, breakthrough: 0, inheritance: 0 };
  for (const art of Object.values(state.martialArts)) if (art.heritage) counts[art.heritage] += 1;
  for (const id of Object.keys(counts) as MartialHeritage[]) counts[id] = Math.min(3, counts[id]);
  return { body: 1 + counts.body * .12, practice: 1 + counts.technique * .12, breakthroughDiscount: counts.breakthrough * .08, inheritance: 1 + counts.inheritance * .1, counts };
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
  const focus: FamilyResearchId = family.research.active ?? (family.activeStrategy === "martial" ? "martial" : family.activeStrategy === "education" ? "wellness" : "agriculture");
  family.research.active = focus;
  const track = family.research.tracks[focus]; if (track.level >= MAX_FAMILY_RESEARCH_LEVEL) return;
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); const rate = .03; const spend = round2(surplus * rate);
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
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive" || person.martialJourney || !person.occupation) continue;
    const tradition = traditions[person.occupation]; if (!tradition) continue;
    const aptitude = person.occupation === "scholar" ? person.attributes.intelligence : person.occupation === "physician" ? (person.attributes.intelligence + person.attributes.health) / 2 : person.occupation === "trainer" ? (person.skills.martialArts + person.attributes.health) / 2 : (person.attributes.intelligence + person.attributes.health) / 2;
    const xp = grantVocationalTradition(state, events, tradition, 1 + Math.max(0, aptitude - 40) * .02);
    grantContribution(state, person, 1);
    events.push(event(state, "SPECIALIST_WORK_COMPLETED", { characterId: person.id, occupation: person.occupation, traditionId: tradition, xp }));
  }
}
function martialJourneyInsight(person: CharacterState): { training: number; requirementDiscount: number } {
  const raw = person.metadata.martialJourneyInsight as Partial<{ training: number; requirementDiscount: number }> | undefined;
  return { training: Math.max(1, Number(raw?.training ?? 1)), requirementDiscount: Math.max(0, Math.min(.35, Number(raw?.requirementDiscount ?? 0))) };
}
function beginMartialJourney(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; if (!fullAutonomy(family) || populationEmergency(state) || family.activeStrategy !== "martial") return;
  if (Object.values(state.characters).some(person => person.martialJourney)) return;
  const candidates = Object.values(state.characters).filter(person => person.status === "alive" && martialTier(person) >= 4 && !person.martialRetreat && !person.martialSearch && !person.martialJourney && state.clock.totalMonths - Number(person.metadata.lastMartialJourneyMonth ?? -999) >= 120 && nextMartialRank(person, state));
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
  if (roll < excellent) { martialGain = 55; healthGain = 35; training = 1.8; discount = .28; result = "đại cơ duyên"; }
  else if (roll < good) { martialGain = 30; healthGain = 20; training = 1.45; discount = .15; result = "danh sư chỉ điểm"; }
  else if (roll < .92) { martialGain = 16; healthGain = 10; training = 1.2; discount = .06; result = "võ đạo lĩnh ngộ"; }
  else { martialGain = 6; healthGain = 4; training = 1.08; discount = .02; result = "trở về bình an"; }
  person.skills.martialArts += martialGain; person.attributes.health += healthGain;
  const prior = martialJourneyInsight(person); person.metadata.martialJourneyInsight = { training: Math.max(prior.training, training), requirementDiscount: Math.max(prior.requirementDiscount, discount) };
  events.push(event(state, "MARTIAL_JOURNEY_COMPLETED", { characterId: person.id, kind: journey.kind, result, expense: journey.expense, quality: journey.quality, martialGain, healthGain, trainingMultiplier: training, requirementDiscount: discount })); delete person.martialJourney;
}
function establishBranchEstate(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const surplus = Math.max(0, family.treasury - safeTreasury(state));
  if (!fullAutonomy(family) || family.branchEstates >= 5 || livingPopulation(state) < 100 + family.branchEstates * 40 || surplus < 1_000 || family.contributionTreasury < 500 * (family.branchEstates + 1)) return;
  const cost = round2(Math.max(500, surplus * .12)); const contributionCost = 500 * (family.branchEstates + 1);
  family.treasury = round2(family.treasury - cost); family.contributionTreasury = round2(family.contributionTreasury - contributionCost); family.branchEstates += 1;
  events.push(event(state, "BRANCH_ESTATE_ESTABLISHED", { estate: family.branchEstates, cost, contributionCost, housingCapacity: housingCapacity(state), farmMultiplier: 1 + family.branchEstates * .08 }));
  recordDecision(state, events, "steward", "Lập chi tộc", `Dân số và ngân quỹ đã đủ; dựng chi tộc thứ ${family.branchEstates}, mở thêm 30 chỗ ở và nền kinh tế mới.`);
}
function beginMartialTournament(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; if (!fullAutonomy(family) || populationEmergency(state) || family.activeStrategy !== "martial" || family.martialTournament || Object.values(state.characters).some(person => person.martialJourney) || (family.lastMartialTournamentMonth !== undefined && state.clock.totalMonths - family.lastMartialTournamentMonth < 60)) return;
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); const participants = Object.values(state.characters).filter(person => person.status === "alive" && martialTier(person) >= 2 && !person.martialRetreat && !person.martialSearch).sort((a, b) => martialTier(b) - martialTier(a) || b.skills.martialArts - a.skills.martialArts).slice(0, 3);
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
  const surplus = Math.max(0, family.treasury - safeTreasury(state)); const participants = Object.values(state.characters).filter(person => person.status === "alive" && martialTier(person) >= 2 && !person.martialRetreat && !person.martialSearch).sort((a, b) => martialTier(b) - martialTier(a) || b.attributes.health - a.attributes.health).slice(0, 3);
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
function grantContribution(state: GameState, person: CharacterState, amount: number): void { person.contributionPoints = round2(person.contributionPoints + amount * 0.7); state.families[FAMILY_ID].contributionTreasury = round2(state.families[FAMILY_ID].contributionTreasury + amount * 0.3); }
const RANK_POWER = { ordinary: [1, 1, 1], body_tempering: [.65, 1.35, 1.1], bone_strengthening: [.4, 1.2, 1.15], strongman: [.25, 1.35, 1.2], hero: [.1, 1.5, 1.3], national_champion: [.06, 1.7, 1.4], grandmaster: [.03, 2, 1.5], great_grandmaster: [.015, 2.4, 1.6], martial_saint: [.005, 3, 1.8], human_immortal: [0, 4, 2] } as const;
const RANK_ORDER = ["ordinary", "body_tempering", "bone_strengthening", "strongman", "hero", "national_champion", "grandmaster", "great_grandmaster", "martial_saint", "human_immortal"] as const;
type FamilyEffectCache = { month: number; corps?: { members: number; level: number; farm: number; death: number; housingDiscount: number }; aura?: { death: number; farm: number; practice: number; leader?: CharacterState }; treasury?: MartialTreasuryEffects };
const familyEffectCache = new WeakMap<GameState, FamilyEffectCache>();
function effectCache(state: GameState): FamilyEffectCache {
  const cached = familyEffectCache.get(state);
  if (cached?.month === state.clock.totalMonths) return cached;
  const fresh: FamilyEffectCache = { month: state.clock.totalMonths }; familyEffectCache.set(state, fresh); return fresh;
}
function invalidateFamilyEffects(state: GameState): void { familyEffectCache.delete(state); }
function bodyCorpsEffects(state: GameState): { members: number; level: number; farm: number; death: number; housingDiscount: number } {
  const cached = effectCache(state); if (cached.corps) return cached.corps;
  const members = Object.values(state.characters).filter(person => person.status === "alive" && martialTier(person) >= 1).length;
  const level = Math.min(5, Math.floor(members / 5));
  return cached.corps = { members, level, farm: 1 + level * .12, death: 1 - level * .09, housingDiscount: level * .12 };
}
function housingCapacity(state: GameState): number { const family = state.families[FAMILY_ID]; const level = family.projects.housing; return 60 + 10 * Math.min(level, 5) + 15 * Math.max(0, level - 5) + family.branchEstates * 30; }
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
  return familyProsperityMultiplier(state) * (1 + bodyCorpsEffects(state).level * .05) * researchMultiplier(state, "wellness") * (1 + vocationalLevel(state, "wellness") * .02) * ceremonyBonus;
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
function familyMartialAura(state: GameState): { death: number; farm: number; practice: number; leader?: CharacterState } {
  const cached = effectCache(state); if (cached.aura) return cached.aura;
  const leader = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member").sort((a, b) => (RANK_ORDER.indexOf(b.martialRank) - RANK_ORDER.indexOf(a.martialRank)) || (b.skills.martialArts - a.skills.martialArts) || (b.attributes.health - a.attributes.health))[0];
  const rank = leader?.martialRank ?? "ordinary";
  const tier = RANK_ORDER.indexOf(rank);
  return cached.aura = { leader, death: 1 - Math.min(.75, tier * .25), farm: 1 + tier * .25, practice: 1 + tier * .25 };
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
    if (family.activeStrategy !== "survival") { family.activeStrategy = "survival"; events.push(event(state, "FAMILY_STRATEGY_CHANGED", { strategy: "survival", autonomous: true, populationEmergency: true })); }
    recordDecision(state, events, "leader", "Ổn định nhân khẩu", `Dân số chỉ còn ${livingPopulation(state)} người; ưu tiên kho 18 tháng, hôn phối và sinh sản trước mọi kế hoạch khác.`);
    return;
  }
  const storedFoodMonths = foodMonths(state);
  const pupilsNeedTeaching = Object.values(state.characters).filter(person => person.status === "alive" && age(person, state.clock.totalMonths) < 16 && person.contributionPoints > 0);
  const hasTeacher = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && person.attributes.intelligence >= 40 && person.attributes.health >= 40);
  const hasMartialCandidate = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && person.skills.martialArts >= 10 && person.attributes.health >= 25);
  let strategy: FamilyStrategy = "survival";
  let reason = `Kho chỉ có ${storedFoodMonths.toFixed(1)} tháng thức ăn.`;
  if (storedFoodMonths >= 12 && family.treasury >= 100 && hasMartialCandidate) {
    strategy = "martial"; reason = `Ngân quỹ ${family.treasury} đã đủ nền tảng; chuyển sang nuôi hạt giống võ đạo và tích kho để luyện.`;
  } else if (storedFoodMonths >= 12 && pupilsNeedTeaching.length > 0 && hasTeacher) {
    strategy = "education"; reason = `${pupilsNeedTeaching.length} trẻ còn cần học, gia tộc có người đủ điều kiện dạy.`;
  } else if (storedFoodMonths >= 24 && family.treasury < 100) {
    strategy = "prosperity"; reason = `Kho đạt ${storedFoodMonths.toFixed(1)} tháng nhưng ngân quỹ mới ${family.treasury}.`;
  } else if (storedFoodMonths >= 24 && hasMartialCandidate) {
    strategy = "martial"; reason = `Kho và ngân quỹ đã ổn, có người đủ nền tảng võ đạo.`;
  } else if (storedFoodMonths >= 12) {
    strategy = "prosperity"; reason = `Kho ổn định ${storedFoodMonths.toFixed(1)} tháng; cần tích lũy ngân quỹ.`;
  }
  if (family.activeStrategy === strategy) return;
  family.activeStrategy = strategy;
  events.push(event(state, "FAMILY_STRATEGY_CHANGED", { strategy, autonomous: true }));
  recordDecision(state, events, "leader", "Đổi đường lối gia tộc", reason);
}
function farmYield(health: number): number {
  const efficiencyTier = health > 100 ? 4 : health > 50 ? 3 : 2;
  return Math.max(3, Math.round(3 * (1 + attributeBonus(health) * efficiencyTier)));
}
function farmYieldFor(state: GameState, farmer: CharacterState): number {
  const family = state.families[FAMILY_ID];
  return Math.round(farmYield(farmer.attributes.health) * policyMultiplier(state, "survival") * projectMultiplier(state, "farmland") * RANK_POWER[farmer.martialRank][1] * familyMartialAura(state).farm * bodyCorpsEffects(state).farm * (supplyActive(state, "farm_tools") ? 1.15 : 1) * (1 + stewardManagementBonus(state)) * (1 + expertiseLevel(state, "agriculture") * .015) * researchMultiplier(state, "agriculture") * (1 + family.branchEstates * .08));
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
function selectMartialSeeds(state: GameState, excludedIds: Set<CharacterId | undefined>, limit = 3): CharacterId[] {
  const candidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !excludedIds.has(person.id));
  const viable = candidates.filter(person => person.attributes.health >= 30);
  const pool = viable.length >= 3 ? viable : candidates;
  return pool.sort((a, b) => (b.skills.martialArts - a.skills.martialArts) || (b.attributes.health - a.attributes.health) || (b.contributionPoints - a.contributionPoints) || (b.attributes.martialTalent - a.attributes.martialTalent)).slice(0, limit).map(person => person.id);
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
  const reservedForMartial = martialMode ? new Set(selectMartialSeeds(state, new Set([family.stewardId, family.coStewardId]), martialCohortLimit(state))) : new Set<CharacterId>();
  const children = Object.values(state.characters).filter(person => person.status === "alive" && age(person, state.clock.totalMonths) < 16 && person.contributionPoints > 0);
  const teacherCandidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !reservedForMartial.has(person.id) && person.id !== family.stewardId && person.id !== family.coStewardId && (fullAutonomy(family) || (person.id !== family.leaderId && person.id !== family.coLeaderId)) && person.attributes.intelligence >= 40 && person.attributes.health >= 40)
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
  const protectedIds = new Set([family.stewardId, family.coStewardId, ...teacherIds]);
  if (!fullAutonomy(family)) { protectedIds.add(family.leaderId); if (family.coLeaderId) protectedIds.add(family.coLeaderId); }
  const assignedIds: CharacterId[] = [];
  const martialSeeds = selectMartialSeeds(state, protectedIds);
  const martialCohort = selectMartialSeeds(state, protectedIds, martialCohortLimit(state));
  const candidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !protectedIds.has(person.id));
  const productiveCandidates = martialMode && storedFoodMonths >= 24 ? candidates.filter(person => !martialCohort.includes(person.id)) : candidates;
  const farmerIds = new Set(selectRequiredFarmers(state, productiveCandidates).map(person => person.id));
  const specialistPool = productiveCandidates.filter(person => !farmerIds.has(person.id));
  const takeSpecialists = (count: number, score: (person: CharacterState) => number, minimum: number) => specialistPool.filter(person => score(person) >= minimum).sort((a, b) => score(b) - score(a)).slice(0, count);
  const specialistOccupations = new Map<CharacterId, CharacterState["occupation"]>();
  const consume = (people: CharacterState[], occupation: CharacterState["occupation"]) => { for (const person of people) { specialistOccupations.set(person.id, occupation); const index = specialistPool.indexOf(person); if (index >= 0) specialistPool.splice(index, 1); } };
  consume(takeSpecialists(Math.min(5, family.projects.academy + Math.floor(livingPopulation(state) / 60)), person => person.attributes.intelligence, 35), "scholar");
  consume(takeSpecialists(family.projects.clinic >= 1 ? Math.max(1, Math.floor(livingPopulation(state) / 25)) : 0, person => (person.attributes.intelligence + person.attributes.health) / 2, 35), "physician");
  consume(takeSpecialists(martialHallLevel(state) >= 1 ? Math.max(1, Math.ceil(bodyCorpsEffects(state).members / 5)) : 0, person => (person.skills.martialArts + person.attributes.health) / 2, 25), "trainer");
  consume(takeSpecialists(family.projects.farmland + family.projects.caravan >= 2 ? Math.min(3, 1 + Math.floor(livingPopulation(state) / 50)) : 0, person => (person.attributes.intelligence + person.attributes.health) / 2, 30), "artisan");
  const traderTarget = family.activeStrategy === "prosperity" ? Math.max(1, Math.ceil(livingPopulation(state) / 3)) : family.activeStrategy === "martial" ? Math.max(1, Math.ceil(livingPopulation(state) / 8)) : Math.max(1, Math.ceil(livingPopulation(state) / 12));
  const traderIds = new Set(specialistPool.sort((a, b) => b.attributes.intelligence - a.attributes.intelligence || b.skills.commerce - a.skills.commerce).slice(0, traderTarget).map(person => person.id));
  for (const person of Object.values(state.characters)) {
    if (!isAdult(person, state.clock.totalMonths) || protectedIds.has(person.id)) continue;
    const martialTarget = martialMode && martialSeeds.includes(person.id) ? nextMartialRank(person, state) : undefined;
    const assignedOccupation = martialMode && martialCohort.includes(person.id) ? "cultivator" : martialTarget && person.attributes.health < martialTarget.health ? "cultivator" : farmerIds.has(person.id) ? "farmer" : specialistOccupations.get(person.id) ?? (traderIds.has(person.id) ? "trader" : undefined);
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
      + (Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant").length + 1) * 12 + 20;
    if (family.treasury - price >= projectedReserve) return price;
  }
  return 0;
}
function autonomousLaborPlan(state: GameState): { demand: number; supply: number; farmers: number; teachers: number; traders: number; development: number } {
  const family = state.families[FAMILY_ID];
  const adults = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths));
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
  person.servantEmployment = { hiredAtMonth: state.clock.totalMonths, hiringPrice: price, unpaidWageMonths: 0, citizenshipRequestStatus: "none" };
  return person;
}
function processFullAutonomyDecisions(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family)) return;
  const projectForStrategy: Record<FamilyStrategy, FamilyProjectId> = { survival: "farmland", prosperity: "caravan", education: "academy", martial: family.projects.training_ground >= 2 && family.projects.martial_hall < 3 ? "martial_hall" : "training_ground" };
  if (state.clock.totalMonths % 3 === 0) {
    const wantsAdditionalHousehold = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && martialTier(person) >= 1 && activeSpouses(state, person).length > 0 && activeSpouses(state, person).length < marriageCapacity(person));
    const housingNeeded = livingPopulation(state) >= housingCapacity(state) - 5 || (wantsAdditionalHousehold && familySuiteUsage(state) >= familySuiteCapacity(state));
    const population = livingPopulation(state); const institutionTarget = population >= 80 ? Math.min(3, 1 + Math.floor(population / 100)) : 0;
    const institutionProject: FamilyProjectId | undefined = family.projects.academy < institutionTarget ? "academy" : family.projects.clinic < institutionTarget ? "clinic" : undefined;
    const projectId = housingNeeded ? "housing" : institutionProject ?? projectForStrategy[family.activeStrategy]; const level = family.projects[projectId]; const cost = familyProjectCost(state, projectId, level);
    const wageReserve = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant").length * 12 + 20;
    const contributionCost = 50 * (level + 1);
    const canAutonomouslyBuild = projectId === "housing" ? level < autonomousHousingCap(state) : projectId === "martial_hall" ? level < 3 : level < 5;
    if (canAutonomouslyBuild && family.treasury - cost >= wageReserve && family.contributionTreasury >= contributionCost) { family.treasury -= cost; family.contributionTreasury = round2(family.contributionTreasury - contributionCost); family.projects[projectId] += 1; events.push(event(state, "FAMILY_PROJECT_BUILT", { projectId, level: family.projects[projectId], cost, contributionCost, autonomous: true })); recordDecision(state, events, "steward", "Đầu tư công trình", `${projectId === "housing" ? "Cần thêm sức chứa/gia thất" : institutionProject ? "Gia tộc đông người cần Academy và Clinic" : `Đường lối ${family.activeStrategy}`}; vẫn giữ quỹ dự phòng ${wageReserve}.`); }
  }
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
  const workers = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && person.id !== family.stewardId && person.id !== family.coStewardId);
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
  const treasuryEffects = martialTreasuryEffects(state);
  if (family.activeStrategy !== "martial" || Object.keys(state.martialArts).length >= treasuryEffects.maxArts || family.treasury < 40 || family.contributionTreasury < 20) return;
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
    if (family.treasury >= 1) {
      family.treasury -= 1;
      employment.unpaidWageMonths = 0;
      events.push(event(state, "SERVANT_WAGE_PAID", { characterId: person.id, amount: 1 }));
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
  const farmers = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "farmer" && !person.martialTrainingArtId && !person.bodyTraining && !person.martialRetreat && !person.martialSearch && !person.martialJourney);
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
    const unitPrice = FOOD_MARKET_PRICE * (1 - stewardManagementBonus(state)) * (1 - commerceDiscount - agricultureMilestoneDiscount - researchLevel(state, "agriculture") * .01); const wanted = target - family.food; const affordable = Math.floor(family.treasury / unitPrice); const amount = Math.min(wanted, affordable);
    if (amount > 0) { family.food += amount; family.treasury = Number((family.treasury - amount * unitPrice).toFixed(2)); events.push(event(state, "FOOD_MARKET_PURCHASED", { amount, cost: amount * unitPrice, target })); }
    if (amount < wanted) events.push(event(state, "FOOD_SHORTAGE", { missing: wanted - amount }));
  }
}
function processAutomaticTrading(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const reserveThreshold = annualFoodReserve(state);
  const traders = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "trader" && !person.martialTrainingArtId && !person.martialRetreat && !person.martialSearch && !person.martialJourney);
  for (const trader of traders) {
    const multiplier = (1 + attributeBonus(trader.attributes.intelligence)) * policyMultiplier(state, "prosperity") * projectMultiplier(state, "caravan") * (1 + stewardManagementBonus(state)) * (1 + expertiseLevel(state, "commerce") * .01);
    const amount = family.food - reserveThreshold;
    if (amount <= 0) continue;
    family.food -= amount;
    const revenue = Number((amount * FOOD_BASE_PRICE * multiplier).toFixed(2));
    family.treasury += revenue;
    grantContribution(state, trader, Math.floor(revenue));
    const expertiseXp = grantFamilyExpertise(state, events, "commerce", Math.min(10, 1 + Math.log2(Math.max(1, revenue / FOOD_BASE_PRICE))));
    events.push(event(state, "FOOD_SOLD", { characterId: trader.id, amount, revenue, multiplier, automatic: true, expertiseId: "commerce", expertiseXp }));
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
    if (person.status !== "alive") continue;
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

const COMPACTABLE_ADVANCE_EVENTS = new Set(["FARM_HARVESTED", "FOOD_SOLD", "SERVANT_WAGE_PAID", "TEACHING_SESSION_COMPLETED"]);
const DROPPABLE_ADVANCE_EVENTS = new Set([
  "EXAM_PREPARATION_PROGRESS", "WORK_ATTRIBUTE_INCREASED", "WORK_BREAKTHROUGH_PROGRESS", "TEACHING_ATTRIBUTE_INCREASED",
  "STEWARD_ENROLLED_STUDENT", "STEWARD_WITHDREW_TEACHER_FOR_MARTIAL", "STEWARD_ASSIGNED_WORK", "AUTONOMOUS_DECISION",
  "SUPPORT_SUPPLY_BOUGHT", "LEADER_INTELLIGENCE_INCREASED", "STEWARD_INTELLIGENCE_INCREASED", "MARTIAL_ARTS_INCREASED", "BODY_TRAINING_HEALTH_INCREASED",
]);
function compactAdvanceEvents(events: DomainEvent[]): void {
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
    for (const field of ["food", "amount", "revenue", "expertiseXp", "personalContributionSpent"] as const) {
      if (item.payload[field] !== undefined) payload[field] = Number(payload[field] ?? 0) + Number(item.payload[field] ?? 0);
    }
  }
  events.splice(0, events.length, ...compacted);
}
function needsAutonomyReplan(state: GameState, events: DomainEvent[]): boolean {
  const family = state.families[FAMILY_ID];
  if (!autonomyEnabled(family)) return false;
  if (state.clock.totalMonths <= 3 || !family.stewardId || state.characters[family.stewardId]?.status !== "alive" || state.clock.totalMonths % 3 === 0 || foodMonths(state) < 6) return true;
  return events.some(item => item.type === "CHARACTER_BORN" || item.type === "CHARACTER_DIED" || item.type === "CHARACTER_MARRIED" || item.type === "SERVANT_LEFT_UNPAID" || item.type === "SERVANT_JOINED_CLAN");
}

function resolveOneMonth(state: GameState, events: DomainEvent[]): void {
  state.clock.totalMonths += 1; state.clock.month = ((state.clock.totalMonths % 12) + 1); state.clock.year = YEAR_ZERO + Math.floor(state.clock.totalMonths / 12);
  events.push(event(state, "MONTH_ADVANCED", { year: state.clock.year, month: state.clock.month }));
  processMarriages(state, events); processBirths(state, events); processDeaths(state, events); processSuccession(state, events); processMartialBloodlineUpbringing(state); processComingOfAge(state, events); processLeadershipBenefits(state, events); processServantCitizenship(state, events); processServantWages(state, events);
  if (needsAutonomyReplan(state, events)) { syncStewards(state, events); reviewAutonomousStrategy(state, events, true); processStewardAssignments(state, events); processFullAutonomyDecisions(state, events); }
  investMartialTreasury(state, events); processSpecialistProfessions(state, events); processResearch(state, events);
  processStewardBenefits(state, events); processFood(state, events); processAutomaticTrading(state, events); processWorkLearning(state, events); processTeaching(state, events); processAnnualWelfare(state, events);
  if (events.length >= 5000) compactAdvanceEvents(events);
  state.meta.updatedAt = new Date(state.clock.totalMonths * 30 * 86400000).toISOString();
}
type AdvanceRuntime = { martialPlan?: { month: number; storedFoodMonths: number; protectedIds: Set<CharacterId | undefined>; martialCohort: Set<CharacterId>; aura: ReturnType<typeof familyMartialAura>; trainingAssigned: boolean } };
function advanceOneDayInPlace(state: GameState, events: DomainEvent[], runtime: AdvanceRuntime): void {
  processMartialTournament(state, events);
  processJianghuExpedition(state, events);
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
  const hired = count("SERVANT_HIRED"); const joined = count("SERVANT_JOINED_CLAN");
  if (hired || joined) familyLines.push(`Nhân sự: tuyển ${hired} người hầu, nhận ${joined} người vào tộc.`);
  const marriages = count("CHARACTER_MARRIED"); const suites = events.filter(item => item.type === "CHARACTER_MARRIED" && item.payload.requiresFamilySuite).length;
  if (marriages) familyLines.push(`Hôn phối: ${marriages} cuộc${suites ? `, lập ${suites} gia thất mới` : ""}.`);
  const corps = bodyCorpsEffects(after);
  if (corps.members) familyLines.push(`Lực sĩ hộ tộc: ${corps.members} người, cấp ${corps.level}/5; farm +${corps.level * 12}%, tử vong -${corps.level * 9}%, Housing -${corps.level * 12}%.`);
  const prosperityBonus = Math.round((familyProsperityMultiplier(after) - 1) * 100);
  if (prosperityBonus) familyLines.push(`Gia vận an định: hậu bối dưới 20 tuổi học/làm/luyện +${prosperityBonus}%${corps.level ? `, dưỡng mạch Lực sĩ +${corps.level * 5}%` : ""}.`);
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

export function execute(state: GameState, command: GameCommand): CommandResult {
  if (command.type === "ADVANCE_DAYS") return advanceDays(state, command.days);
  if (command.type === "PRACTICE_MARTIAL_ART") return practiceMartialArt(state, command.characterId, command.martialArtId, command.days);
  if (command.type === "START_MARTIAL_BREAKTHROUGH") return startMartialBreakthrough(state, command.characterId);
  if (command.type === "SEARCH_MARTIAL_ART") return searchMartialArt(state, command.characterId);
  if (command.type === "SET_OCCUPATION") return setOccupation(state, command.characterId, command.occupation);
  if (command.type === "SET_ALL_OCCUPATIONS") return setAllOccupations(state, command.occupation);
  if (command.type === "SET_STEWARD_AUTOMATION") return setStewardAutomation(state, command.enabled);
  if (command.type === "SET_GOVERNANCE_MODE") return setGovernanceMode(state, command.mode);
  if (command.type === "SET_FAMILY_STRATEGY") return setFamilyStrategy(state, command.strategy);
  if (command.type === "BUILD_FAMILY_PROJECT") return buildFamilyProject(state, command.projectId);
  if (command.type === "SET_RESEARCH_FOCUS") return setResearchFocus(state, command.researchId);
  if (command.type === "BUY_FAMILY_ASSET") return buyFamilyAsset(state, command.assetId);
  if (command.type === "BUY_SUPPORT_SUPPLY") return buySupportSupply(state, command.supplyId);
  if (command.type === "HIRE_SERVANT") return hireServant(state, command.price);
  if (command.type === "DECIDE_SERVANT_CITIZENSHIP") return decideServantCitizenship(state, command.characterId, command.accept);
  if (command.type === "START_TEACHING") return startTeaching(state, command.teacherId, command.studentId);
  if (command.type === "STOP_TEACHING") return stopTeaching(state, command.studentId);
  if (command.type === "SELL_FOOD") return sellFood(state, command.characterId, command.amount);
  if (!Number.isInteger(command.months) || command.months < 1 || command.months > 1200) return fail(state, "INVALID_COMMAND", "ADVANCE_TIME requires 1–1200 whole months.");
  const nextState = clone(state); const emittedEvents: DomainEvent[] = [];
  const runtime: AdvanceRuntime = {};
  for (let index = 0; index < command.months * 30 && !nextState.gameOver; index += 1) advanceOneDayInPlace(nextState, emittedEvents, runtime);
  assertInvariants(nextState);
  return { success: true, state: nextState, emittedEvents, reports: buildAdvanceReports(state, nextState, emittedEvents, command.months * 30), errors: [] };
}

function advanceDays(state: GameState, days: number): CommandResult {
  if (!Number.isInteger(days) || days < 1 || days > 36000) return fail(state, "INVALID_COMMAND", "ADVANCE_DAYS requires 1–36000 whole days.");
  const nextState = clone(state); const emittedEvents: DomainEvent[] = [];
  const runtime: AdvanceRuntime = {};
  for (let index = 0; index < days && !nextState.gameOver; index += 1) advanceOneDayInPlace(nextState, emittedEvents, runtime);
  assertInvariants(nextState);
  return { success: true, state: nextState, emittedEvents, reports: buildAdvanceReports(state, nextState, emittedEvents, days), errors: [] };
}

const MARTIAL_STAGE_ORDER = ["untrained", "novice", "knowledgeable", "proficient", "expert"] as const;
function processDailyMartial(state: GameState, events: DomainEvent[], runtime: AdvanceRuntime): void {
  const family = state.families[FAMILY_ID];
  if (!runtime.martialPlan || runtime.martialPlan.month !== state.clock.totalMonths) {
    const protectedIds = new Set<CharacterId | undefined>([family.stewardId, family.coStewardId]);
    if (!fullAutonomy(family)) { protectedIds.add(family.leaderId); if (family.coLeaderId) protectedIds.add(family.coLeaderId); }
    runtime.martialPlan = { month: state.clock.totalMonths, storedFoodMonths: foodMonths(state), protectedIds, martialCohort: new Set(selectMartialSeeds(state, protectedIds, martialCohortLimit(state))), aura: familyMartialAura(state), trainingAssigned: false };
  }
  const { storedFoodMonths, protectedIds, martialCohort } = runtime.martialPlan;
  if (!runtime.martialPlan.trainingAssigned) {
    for (const person of Object.values(state.characters)) {
      if (person.status !== "alive" || !autonomyEnabled(family) || protectedIds.has(person.id)) continue;
      if (fullAutonomy(family) && family.activeStrategy === "martial" && martialCohort.has(person.id) && person.occupation === "teacher") {
        delete person.occupation; delete person.occupationSource;
        state.teachingAssignments = state.teachingAssignments.filter(assignment => assignment.teacherId !== person.id);
      }
      const target = nextMartialRank(person, state);
      if (storedFoodMonths >= 24 && family.activeStrategy === "martial" && martialCohort.has(person.id) && target && person.attributes.health < target.health) { person.bodyTraining = true; delete person.martialTrainingArtId; }
      else if (storedFoodMonths >= 24 && family.activeStrategy === "martial" && martialCohort.has(person.id)) { person.martialTrainingArtId = martialArtForNextRank(state, person); delete person.bodyTraining; }
      else { delete person.martialTrainingArtId; delete person.bodyTraining; }
    }
    runtime.martialPlan.trainingAssigned = true;
  }
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive") continue;
    if (person.martialRetreat) {
      person.martialRetreat.remainingDays -= 1;
      if (person.martialRetreat.remainingDays <= 0) {
        person.martialRank = person.martialRetreat.targetRank;
        invalidateFamilyEffects(state);
        const family = state.families[FAMILY_ID]; const previousLegacy = family.lineage.highestMartialRank;
        if (martialTier(person) > Math.max(0, RANK_ORDER.indexOf(previousLegacy))) family.lineage.highestMartialRank = person.martialRank;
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
    if (person.bodyTraining) { const learning = workLearningOf(person); learning.bodyTrainingDays += 1; const days = Math.ceil((supplyActive(state, "body_tonics") ? 20 : 30) / (martialTreasuryEffects(state).bodyTraining * martialInstitutionMultiplier(state).body * martialJourneyInsight(person).training * martialLibraryEffects(state).body)); if (learning.bodyTrainingDays >= days) { person.attributes.health += 1; learning.bodyTrainingDays -= days; events.push(event(state, "BODY_TRAINING_HEALTH_INCREASED", { characterId: person.id, newValue: person.attributes.health })); } }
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
  const discount = Math.min(.45, insight.requirementDiscount + martialLibraryEffects(state).breakthroughDiscount);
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
  const events: DomainEvent[] = [];
  if (!startMartialBreakthroughOnState(state, person, events, "player")) return fail(input, "BREAKTHROUGH_REQUIREMENTS", "Character does not meet the next martial rank requirements.");
  return succeed(state, events);
}
function searchMartialArt(input: GameState, id: CharacterId): CommandResult {
  const state = clone(input); const person = state.characters[id]; const family = state.families[FAMILY_ID];
  if (!person || person.status !== "alive" || person.martialSearch || person.martialRetreat) return fail(input, "SEARCH_REQUIREMENTS", "Search requires an available living character.");
  if (family.treasury < 10) return fail(input, "INSUFFICIENT_FUNDS", "Searching for martial arts costs 10 money.");
  if (family.contributionTreasury < 20) return fail(input, "INSUFFICIENT_CONTRIBUTION", "Searching for martial arts costs 20 family contribution.");
  family.treasury -= 10; family.contributionTreasury = round2(family.contributionTreasury - 20); person.martialSearch = { remainingDays: 30 }; delete person.martialTrainingArtId;
  return succeed(state, [event(state, "MARTIAL_SEARCH_STARTED", { characterId: id, days: 30, cost: 10, contributionCost: 20 })]);
}
function performMartialPracticeDay(state: GameState, id: CharacterId, martialArtId: string, events: DomainEvent[], aura = familyMartialAura(state)): void {
  const person = state.characters[id]; const art = state.martialArts[martialArtId];
  if (!person || person.status !== "alive" || person.martialRetreat || person.martialSearch || !art) return;
  const progress = person.martialArtProgress[martialArtId] ??= { artId: martialArtId, stage: "untrained", practicePoints: 0 };
  const learningMultiplier = youthCatchUpMultiplier(state, person, "martialArts") * martialLegacyMultiplier(state, person) * youthNaturalMultiplier(state, person) * martialTreasuryEffects(state).practice * martialInstitutionMultiplier(state).practice * martialJourneyInsight(person).training * martialLibraryEffects(state).practice * (age(person, state.clock.totalMonths) < 20 ? martialLibraryEffects(state).inheritance : 1);
  if (progress.stage !== "expert") {
    const coLeaderBonus = state.families[FAMILY_ID].coLeaderId && state.families[FAMILY_ID].activeStrategy === "martial" ? 1.1 : 1;
    progress.practicePoints += martialPracticeGain(progress.stage) * policyMultiplier(state, "martial") * projectMultiplier(state, "training_ground") * RANK_POWER[person.martialRank][2] * aura.practice * (supplyActive(state, "training_gear") ? 1.2 : 1) * coLeaderBonus * learningMultiplier;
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
  if (!input.martialArts[martialArtId]) return fail(input, "UNKNOWN_MARTIAL_ART", "The family does not know that martial art.");
  let state = clone(input); const events: DomainEvent[] = []; const runtime: AdvanceRuntime = {};
  for (let index = 0; index < days && state.characters[id].status === "alive"; index += 1) {
    performMartialPracticeDay(state, id, martialArtId, events);
    advanceOneDayInPlace(state, events, runtime);
  }
  assertInvariants(state);
  return succeed(state, events);
}

function fail(state: GameState, code: string, message: string): CommandResult { return { success: false, state, emittedEvents: [], reports: [], errors: [{ code, message }] }; }
function succeed(state: GameState, emittedEvents: DomainEvent[]): CommandResult { return { success: true, state, emittedEvents, reports: [], errors: [] }; }
function setOccupation(input: GameState, id: CharacterId, occupation: CharacterState["occupation"]): CommandResult {
  const state = clone(input); const person = state.characters[id];
  if (!person || person.status !== "alive") return fail(input, "INVALID_CHARACTER", "Occupation requires a living family member.");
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
  const assignedIds = Object.values(state.characters).filter(person => person.status === "alive").map(person => {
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
function setResearchFocus(input: GameState, researchId: FamilyResearchId): CommandResult {
  const state = clone(input); state.families[FAMILY_ID].research.active = researchId;
  return succeed(state, [event(state, "FAMILY_RESEARCH_FOCUS_SET", { researchId })]);
}
function buildFamilyProject(input: GameState, projectId: FamilyProjectId): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID]; const level = family.projects[projectId];
  if ((projectId === "martial_hall" && level >= 3) || (projectId !== "housing" && projectId !== "martial_hall" && level >= 5)) return fail(input, "PROJECT_MAX_LEVEL", "This family project is already at its maximum level.");
  if (projectId === "martial_hall" && family.projects.training_ground < 2) return fail(input, "MARTIAL_HALL_PREREQUISITE", "Martial Hall requires Training Ground level 2.");
  if (projectId === "martial_hall" && !Object.values(state.characters).some(person => person.status === "alive" && martialTier(person) >= 1)) return fail(input, "MARTIAL_HALL_PREREQUISITE", "Martial Hall requires one Body Tempering clan member.");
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
  return succeed(state, [event(state, "SUPPORT_SUPPLY_BOUGHT", { supplyId, cost })]);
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
function decideServantCitizenship(input: GameState, id: CharacterId, accept: boolean): CommandResult {
  const person = input.characters[id]; const employment = person?.servantEmployment;
  if (!person || person.status !== "alive" || person.householdRole !== "servant" || employment?.citizenshipRequestStatus !== "pending") return fail(input, "NO_CITIZENSHIP_REQUEST", "This character has no pending servant citizenship request.");
  const state = clone(input); const servant = state.characters[id]; const currentEmployment = servant.servantEmployment!;
  if (!accept) { currentEmployment.citizenshipRequestStatus = "rejected"; return succeed(state, [event(state, "SERVANT_CITIZENSHIP_REJECTED", { characterId: id })]); }
  return succeed(state, [promoteServant(state, servant, "player")]);
}
function startTeaching(input: GameState, teacherId: CharacterId, studentId: CharacterId): CommandResult {
  if (teacherId === studentId) return fail(input, "INVALID_ASSIGNMENT", "A teacher cannot teach themself.");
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
  if (!trader || trader.status !== "alive" || trader.occupation !== "trader") return fail(input, "TRADING_REQUIREMENTS", "Selling requires a living trader.");
  if (!Number.isInteger(amount) || amount < 1) return fail(input, "INVALID_AMOUNT", "Sale amount must be a positive whole number.");
  const family = input.families[FAMILY_ID]; const surplus = family.food - monthlyFoodDemand(input) * 6;
  if (amount > surplus) return fail(input, "RESERVE_PROTECTED", "Only food above the six-month alarm reserve may be sold.");
  const multiplier = (1 + attributeBonus(trader.attributes.intelligence)) * (1 + expertiseLevel(input, "commerce") * .01);
  const revenue = Number((amount * FOOD_BASE_PRICE * multiplier).toFixed(2));
  const state = clone(input); state.families[FAMILY_ID].food -= amount; state.families[FAMILY_ID].treasury += revenue;
  const events: DomainEvent[] = []; const expertiseXp = grantFamilyExpertise(state, events, "commerce", Math.min(10, 1 + Math.log2(Math.max(1, revenue / FOOD_BASE_PRICE))));
  events.push(event(state, "FOOD_SOLD", { characterId: characterIdValue, amount, revenue, multiplier, expertiseId: "commerce", expertiseXp }));
  return succeed(state, events);
}

export function assertInvariants(state: GameState): void {
  if (!Array.isArray(state.teachingAssignments)) throw new Error("Game state has no teaching assignments.");
  if (!Array.isArray(state.marriages)) throw new Error("Game state has no marriage registry.");
  for (const character of Object.values(state.characters)) {
    if (!state.families[character.familyId]) throw new Error(`Character ${character.id} has no family.`);
    if (!Array.isArray(character.spouseIds)) throw new Error(`Character ${character.id} has no spouse list.`);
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
  if (!state.gameOver && family && state.characters[family.leaderId]?.status !== "alive") throw new Error("A living family must have a living leader.");
}

export function serializeSave(state: GameState): string { return JSON.stringify({ schemaVersion: 10, gameVersion: "0.10.0", state } satisfies SaveGame, null, 2); }
export function loadSave(json: string): GameState {
  const save: unknown = JSON.parse(json);
  const schemaVersion = save && typeof save === "object" ? (save as Partial<SaveGame>).schemaVersion : undefined;
  if (!save || typeof save !== "object" || (schemaVersion !== 1 && schemaVersion !== 2 && schemaVersion !== 3 && schemaVersion !== 4 && schemaVersion !== 5 && schemaVersion !== 6 && schemaVersion !== 7 && schemaVersion !== 8 && schemaVersion !== 9 && schemaVersion !== 10) || !(save as Partial<SaveGame>).state) throw new Error("Invalid save: expected schema version 1 through 10.");
  const state = (save as SaveGame).state;
  state.marriages ??= [];
  for (const family of Object.values(state.families)) {
    const legacy = family as FamilyState & { warehouse?: { fruit: number; meat: number; rice: number; fruitSeeds: number } };
    if (legacy.warehouse) {
      family.food = Math.max(0, Math.min(legacy.warehouse.fruit, legacy.warehouse.meat, legacy.warehouse.rice));
      delete legacy.warehouse;
    }
    family.spiritFood ??= 0;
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
    family.decisionLog ??= [];
    family.contributionTreasury ??= 0;
    family.projects ??= { farmland: 0, caravan: 0, academy: 0, training_ground: 0, martial_hall: 0, housing: 0, clinic: 0 };
    family.projects.martial_hall ??= 0;
    family.research ??= { tracks: { agriculture: { xp: 0, totalXp: 0, level: 0 }, wellness: { xp: 0, totalXp: 0, level: 0 }, martial: { xp: 0, totalXp: 0, level: 0 } } };
    for (const id of ["agriculture", "wellness", "martial"] as const) { family.research.tracks[id] ??= { xp: 0, totalXp: 0, level: 0 }; family.research.tracks[id].totalXp ??= family.research.tracks[id].xp; }
    family.assets ??= {};
    family.branchEstates ??= 0;
    family.activeSupplies ??= {};
    family.stewardAutomationEnabled = family.governanceMode !== "manual";
  }
  state.meta.schemaVersion = 10; state.meta.gameVersion = "0.10.0";
  for (const person of Object.values(state.characters)) {
    person.educationGrantPoints ??= age(person, state.clock.totalMonths) < 16 ? Math.min(120, person.contributionPoints) : 0;
    person.flags ??= {}; person.metadata ??= {};
    person.spouseIds ??= person.spouseId ? [person.spouseId] : [];
    if (age(person, state.clock.totalMonths) >= 16) person.flags.cameOfAge = true;
  }
  for (const person of Object.values(state.characters)) {
    for (const spouseId of person.spouseIds) {
      const spouse = state.characters[spouseId];
      if (spouse && !spouse.spouseIds.includes(person.id)) spouse.spouseIds.push(person.id);
      if (spouse && !state.marriages.some(marriage => marriage.spouseIds.includes(person.id) && marriage.spouseIds.includes(spouseId))) state.marriages.push({ id: `migration-marriage-${state.marriages.length}`, spouseIds: [person.id, spouseId], startedAtMonth: 0, requiresFamilySuite: false });
    }
    syncPrimarySpouse(person);
  }
  assertInvariants(state); return state;
}
