import {
  characterId, familyId, type CharacterId, type CharacterState, type DomainEvent,
  type GameCommand, type GameState, type CommandResult, type FamilyState, type RandomState,
  type SaveGame, type FamilyStrategy, type GovernanceMode, type FamilyProjectId, type SupportSupplyId,
} from "../../domain-common/src/index.js";

const YEAR_ZERO = 1;
const FAMILY_ID = familyId("pham-family");
const FIRST_NAMES_MALE = ["Đức Thành", "Văn Hưng", "Minh Sơn", "Quang Vũ", "Gia Bảo", "Hạo Nhiên", "Tuấn Kiệt", "Minh An"];
const FIRST_NAMES_FEMALE = ["Thị Lan", "Thị Mai", "Ngọc Hà", "Thanh Vân", "Bích Ngọc", "Thu Nguyệt", "Tú Anh", "Minh Châu"];
const OUTSIDER_FAMILY_NAMES = ["Lưu", "Trần", "Ngô", "Đỗ", "Vũ", "Lê", "Tạ", "Hồ"];
const FAMILY_MARTIAL_ART_ID = "pham-basic-fist";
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
    traits: [pick(state, TRAITS)], parents: input.parents ?? [], children: [], householdRole: "clan_member", workLearning: { farmHealthProgress: 0, farmIntelligenceProgress: 0, farmHealthBreakthroughMonths: 0, tradeIntelligenceProgress: 0, tradeHealthProgress: 0, tradeIntelligenceBreakthroughMonths: 0, bodyTrainingDays: 0, martialPracticeDays: 0, martialBreakthroughDays: 0 }, contributionPoints: input.age < 16 ? 120 : 20, educationGrantPoints: input.age < 16 ? 120 : 0, martialArtProgress: {}, martialRank: "ordinary", healthConditions: [], status: "alive", flags: {}, metadata: {},
  };
}

function marry(state: GameState, a: CharacterId, b: CharacterId, record = false): void {
  state.characters[a].spouseId = b; state.characters[b].spouseId = a;
  if (record) history(state, "marriage", `${nameOf(state.characters[a])} kết hôn`, `${nameOf(state.characters[a])} kết hôn với ${nameOf(state.characters[b])}.`, [a, b], 3);
}
function history(state: GameState, category: "birth" | "death" | "marriage" | "succession" | "major_event", title: string, description: string, characterIds: CharacterId[], importance: 1 | 2 | 3 | 4 | 5): void {
  state.history.push({ id: `history-${state.clock.totalMonths}-${state.history.length}`, month: state.clock.totalMonths, category, title, description, characterIds, familyIds: [FAMILY_ID], importance });
}
function event(state: GameState, type: string, payload: Record<string, unknown>): DomainEvent {
  return { id: `event-${state.clock.totalMonths}-${state.rng.cursor}`, type, occurredAtMonth: state.clock.totalMonths, sourceModule: "simulation-core", payload };
}

export function createGame(seed = "normal-001"): GameState {
  const state: GameState = {
    meta: { saveId: `save-${seed}`, saveName: "Phạm Gia Ký", schemaVersion: 1, gameVersion: "0.1.0", seed, difficulty: "normal", createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(), enabledModules: ["character", "family", "history"] },
    clock: { year: YEAR_ZERO, month: 1, totalMonths: 0, day: 1, totalDays: 0 }, rng: createRandomState(seed), playerFamilyId: FAMILY_ID, families: {} as Record<typeof FAMILY_ID, FamilyState>, characters: {}, history: [], teachingAssignments: [], martialArts: { [FAMILY_MARTIAL_ART_ID]: { id: FAMILY_MARTIAL_ART_ID, name: "Phạm Gia Cơ Sở Quyền", difficulty: "easy", description: "Võ học gia truyền đơn giản, phù hợp để rèn nền tảng." } },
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
  const annualFoodReserve = Object.keys(state.characters).length * 12;
  state.families[FAMILY_ID] = { id: FAMILY_ID, name: "Phạm gia", founderId: characterId("duc-thanh"), leaderId: characterId("van-hung"), stewardAutomationEnabled: false, governanceMode: "manual", activeStrategy: "survival", decisionLog: [], contributionTreasury: 0, projects: { farmland: 0, caravan: 0, academy: 0, training_ground: 0, housing: 0, clinic: 0 }, activeSupplies: {}, reputation: 15, prestige: 5, morality: 55, treasury: 30, food: annualFoodReserve * 3, warehouse: { fruit: annualFoodReserve, meat: annualFoodReserve, rice: annualFoodReserve, fruitSeeds: 12 }, medicine: 3, influence: 2, information: 0, flags: {} };
  history(state, "succession", "Phạm Văn Hưng trở thành tộc trưởng", "Phạm Văn Hưng, con trai của gia chủ Phạm Đức Thành, dẫn dắt Phạm gia trong những năm đầu lập nghiệp tại huyện Nam Sơn.", [characterId("van-hung")], 4);
  return state;
}

function processBirths(state: GameState, events: DomainEvent[]): void {
  const adults = Object.values(state.characters).filter(c => isAdult(c, state.clock.totalMonths) && c.identity.gender === "female" && c.spouseId && age(c, state.clock.totalMonths) <= 42);
  for (const mother of adults) {
    if (!chance(state, 0.012)) continue;
    const father = state.characters[mother.spouseId!];
    if (!father || father.status !== "alive") continue;
    const gender = chance(state, 0.5) ? "male" : "female";
    const id = characterId(`child-${state.clock.totalMonths}-${state.rng.cursor}`);
    const child = makeCharacter(state, { id, firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE), gender, generation: Math.max(mother.identity.generation, father.identity.generation) + 1, age: 0, parents: [mother.id, father.id], newborn: true });
    child.identity.birthMonth = state.clock.totalMonths;
    state.characters[id] = child; mother.children.push(id); father.children.push(id);
    history(state, "birth", `${nameOf(child)} chào đời`, `${nameOf(mother)} sinh ${gender === "male" ? "con trai" : "con gái"} là ${nameOf(child)}.`, [mother.id, father.id, id], 3);
    events.push(event(state, "CHARACTER_BORN", { characterId: id, motherId: mother.id, fatherId: father.id }));
  }
}
function processMarriages(state: GameState, events: DomainEvent[]): void {
  if (livingPopulation(state) >= 60 + state.families[FAMILY_ID].projects.housing * 10) return;
  const eligible = Object.values(state.characters).filter(character =>
    isAdult(character, state.clock.totalMonths) && !character.spouseId && age(character, state.clock.totalMonths) >= 18 && age(character, state.clock.totalMonths) <= 35,
  );
  for (const character of eligible) {
    if (character.spouseId || !chance(state, 0.02)) continue;
    const gender = character.identity.gender === "male" ? "female" : "male";
    const spouseId = `spouse-${state.clock.totalMonths}-${state.rng.cursor}`;
    const spouse = makeCharacter(state, {
      id: spouseId,
      firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE),
      gender,
      generation: character.identity.generation,
      age: int(state, Math.max(18, age(character, state.clock.totalMonths) - 5), age(character, state.clock.totalMonths) + 3),
    });
    state.characters[spouse.id] = spouse;
    marry(state, character.id, spouse.id, true);
    events.push(event(state, "CHARACTER_MARRIED", { characterId: character.id, spouseId: spouse.id }));
  }
}
function processDeaths(state: GameState, events: DomainEvent[]): void {
  for (const character of Object.values(state.characters)) {
    if (character.status !== "alive") continue;
    const years = age(character, state.clock.totalMonths);
    const sickness = character.healthConditions.reduce((sum, item) => sum + item.severity, 0);
    const probability = (years < 55 ? 0.00025 : Math.min(0.45, 0.002 + ((years - 55) ** 2) / 11000 + sickness / 1200)) * RANK_POWER[character.martialRank][0] * familyMartialAura(state).death / projectMultiplier(state, "clinic") * (supplyActive(state, "medicine") ? .6 : 1);
    if (!chance(state, probability)) continue;
    character.status = "dead"; character.identity.deathMonth = state.clock.totalMonths;
    const transferable = Math.max(0, character.contributionPoints - character.educationGrantPoints);
    const family = state.families[FAMILY_ID]; const inherited = transferable * 0.5; family.contributionTreasury += transferable * 0.5;
    const heirs = [...character.children, ...(character.spouseId ? [character.spouseId] : [])].map(id => state.characters[id]).filter((person): person is CharacterState => person?.status === "alive");
    if (heirs.length) for (const heir of heirs) heir.contributionPoints += inherited / heirs.length;
    else family.contributionTreasury += inherited;
    if (transferable > 0) events.push(event(state, "CONTRIBUTION_INHERITED", { characterId: character.id, transferable, heirs: heirs.map(person => person.id), familyShare: transferable * 0.5 }));
    if (character.spouseId) { const spouse = state.characters[character.spouseId]; if (spouse) delete spouse.spouseId; delete character.spouseId; }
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
function annualFoodReserve(state: GameState): number { return livingPopulation(state) * 12; }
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
  if (!fullAutonomy(family) || state.clock.totalMonths === 0 || state.clock.totalMonths % 12 !== 0) return;
  const reserve = safeTreasury(state); const surplus = Math.max(0, family.treasury - reserve);
  const rate = surplus < reserve ? .1 : surplus < reserve * 3 ? .2 : .3;
  const budget = round2(surplus * rate); if (budget < 1) return;
  const contributionNeed = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200] as const;
  const weight = [1, 3, 6, 12, 20, 32, 50, 80, 120, 180] as const;
  const recipients = Object.values(state.characters).filter(person => {
    if (person.status !== "alive") return false;
    const tier = Math.max(0, RANK_ORDER.indexOf(person.martialRank));
    return person.contributionPoints >= contributionNeed[tier]!;
  });
  const totalWeight = recipients.reduce((sum, person) => sum + weight[Math.max(0, RANK_ORDER.indexOf(person.martialRank))]!, 0);
  if (!totalWeight) return;
  let spent = 0;
  for (const person of recipients) {
    const tier = Math.max(0, RANK_ORDER.indexOf(person.martialRank)); const share = round2(budget * weight[tier]! / totalWeight);
    person.contributionPoints = round2(person.contributionPoints - contributionNeed[tier]!);
    const healthGain = Math.min(2 + tier * 2, Math.floor(share / Math.max(5, 15 * weight[tier]!)));
    if (healthGain > 0) person.attributes.health += healthGain;
    if (tier > 0 && share >= 30 * weight[tier]!) person.skills.martialArts += 1;
    spent += share;
    events.push(event(state, "WELFARE_GRANTED", { characterId: person.id, tier, share, healthGain }));
  }
  family.treasury = round2(Math.max(reserve, family.treasury - spent));
  family.prestige = round2(family.prestige + spent / 1000);
  events.push(event(state, "ANNUAL_WELFARE_SPENT", { budget: spent, rate, recipients: recipients.length }));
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
const PROJECT_BASE_COST: Record<FamilyProjectId, number> = { farmland: 100, caravan: 150, academy: 120, training_ground: 150, housing: 100, clinic: 200 };
const SUPPLY_COST: Record<SupportSupplyId, number> = { medicine: 20, books: 15, training_gear: 30, farm_tools: 30, body_tonics: 25 };
function safeTreasury(state: GameState): number { const family = state.families[FAMILY_ID]; const servants = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant").length; return livingPopulation(state) * 3 * 6 * 1.2 + servants * 12 + 20; }
function projectMultiplier(state: GameState, project: FamilyProjectId): number { return 1 + state.families[FAMILY_ID].projects[project] * 0.1; }
function supplyActive(state: GameState, supply: SupportSupplyId): boolean { return (state.families[FAMILY_ID].activeSupplies[supply] ?? -1) >= state.clock.totalMonths; }
function round2(value: number): number { return Number(value.toFixed(2)); }
function grantContribution(state: GameState, person: CharacterState, amount: number): void { person.contributionPoints = round2(person.contributionPoints + amount * 0.7); state.families[FAMILY_ID].contributionTreasury = round2(state.families[FAMILY_ID].contributionTreasury + amount * 0.3); }
const RANK_POWER = { ordinary: [1, 1, 1], body_tempering: [.65, 1.1, 1.1], bone_strengthening: [.4, 1.2, 1.15], strongman: [.25, 1.35, 1.2], hero: [.1, 1.5, 1.3], national_champion: [.06, 1.7, 1.4], grandmaster: [.03, 2, 1.5], great_grandmaster: [.015, 2.4, 1.6], martial_saint: [.005, 3, 1.8], human_immortal: [0, 4, 2] } as const;
const RANK_ORDER = ["ordinary", "body_tempering", "bone_strengthening", "strongman", "hero", "national_champion", "grandmaster", "great_grandmaster", "martial_saint", "human_immortal"] as const;
function familyMartialAura(state: GameState): { death: number; farm: number; practice: number; leader?: CharacterState } {
  const leader = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member").sort((a, b) => (RANK_ORDER.indexOf(b.martialRank) - RANK_ORDER.indexOf(a.martialRank)) || (b.skills.martialArts - a.skills.martialArts) || (b.attributes.health - a.attributes.health))[0];
  const rank = leader?.martialRank ?? "ordinary";
  const tier = RANK_ORDER.indexOf(rank);
  return { leader, death: 1 - Math.min(.45, tier * .05), farm: 1 + tier * .05, practice: 1 + tier * .05 };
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
  const foodMonths = (family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice) / Math.max(1, livingPopulation(state) * 3);
  const pupilsNeedTeaching = Object.values(state.characters).filter(person => person.status === "alive" && age(person, state.clock.totalMonths) < 16 && person.contributionPoints > 0);
  const hasTeacher = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && person.attributes.intelligence >= 40 && person.attributes.health >= 40);
  const hasMartialCandidate = Object.values(state.characters).some(person => isAdult(person, state.clock.totalMonths) && person.skills.martialArts >= 10 && person.attributes.health >= 25);
  let strategy: FamilyStrategy = "survival";
  let reason = `Kho chỉ có ${foodMonths.toFixed(1)} tháng thức ăn.`;
  if (family.treasury >= 100 && hasMartialCandidate) {
    strategy = "martial"; reason = `Ngân quỹ ${family.treasury} đã đủ nền tảng; chuyển sang nuôi hạt giống võ đạo và tích kho để luyện.`;
  } else if (foodMonths >= 12 && pupilsNeedTeaching.length > 0 && hasTeacher) {
    strategy = "education"; reason = `${pupilsNeedTeaching.length} trẻ còn cần học, gia tộc có người đủ điều kiện dạy.`;
  } else if (foodMonths >= 24 && family.treasury < 100) {
    strategy = "prosperity"; reason = `Kho đạt ${foodMonths.toFixed(1)} tháng nhưng ngân quỹ mới ${family.treasury}.`;
  } else if (foodMonths >= 24 && hasMartialCandidate) {
    strategy = "martial"; reason = `Kho và ngân quỹ đã ổn, có người đủ nền tảng võ đạo.`;
  } else if (foodMonths >= 12) {
    strategy = "prosperity"; reason = `Kho ổn định ${foodMonths.toFixed(1)} tháng; cần tích lũy ngân quỹ.`;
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
  const monthlyFoodNeed = livingPopulation(state) * 3;
  const totalFood = family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice;
  const martialMode = fullAutonomy(family) && family.activeStrategy === "martial";
  const occupation: "farmer" | "trader" = martialMode ? "farmer" : totalFood >= monthlyFoodNeed * 24 ? "trader" : "farmer";
  const foodMonths = totalFood / Math.max(1, monthlyFoodNeed);
  const children = Object.values(state.characters).filter(person => person.status === "alive" && age(person, state.clock.totalMonths) < 16 && person.contributionPoints > 0);
  const teacherCandidates = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && person.id !== family.stewardId && person.id !== family.coStewardId && (fullAutonomy(family) || (person.id !== family.leaderId && person.id !== family.coLeaderId)) && person.attributes.intelligence >= 40 && person.attributes.health >= 40)
    .sort((a, b) => b.attributes.intelligence - a.attributes.intelligence || b.attributes.health - a.attributes.health);
  const teacherCapacity = 5 + family.projects.academy * 2;
  const teachers = foodMonths >= 6 ? teacherCandidates.slice(0, Math.ceil(children.length / teacherCapacity)) : [];
  const teacherIds = new Set(teachers.map(person => person.id));
  for (const teacher of teachers) { teacher.occupation = "teacher"; teacher.occupationSource = "steward"; }
  if (foodMonths < 6) state.teachingAssignments = [];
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
  const farmerIds = martialMode && foodMonths >= 24 ? new Set(Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && !protectedIds.has(person.id) && !martialSeeds.includes(person.id)).sort((a, b) => b.attributes.health - a.attributes.health).slice(0, Math.max(1, Math.ceil(livingPopulation(state) / 3))).map(person => person.id)) : undefined;
  for (const person of Object.values(state.characters)) {
    if (!isAdult(person, state.clock.totalMonths) || protectedIds.has(person.id)) continue;
    const martialTarget = martialMode && martialSeeds.includes(person.id) ? nextMartialRank(person, state) : undefined;
    const assignedOccupation = martialTarget && person.attributes.health < martialTarget.health ? "farmer" : farmerIds ? (farmerIds.has(person.id) ? "farmer" : "trader") : occupation;
    if (person.occupation === assignedOccupation && person.occupationSource === "steward") continue;
    person.occupation = assignedOccupation;
    person.occupationSource = "steward";
    assignedIds.push(person.id);
  }
  if (assignedIds.length) {
    events.push(event(state, "STEWARD_ASSIGNED_WORK", { stewardId: family.stewardId, occupation, characterIds: assignedIds, foodMonths: totalFood / monthlyFoodNeed }));
    recordDecision(state, events, "steward", `Phân công ${martialMode ? "võ bị" : occupation}`, `Kho hiện có ${foodMonths.toFixed(1)} tháng thức ăn.`, assignedIds);
  }
}
function processFullAutonomyDecisions(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!fullAutonomy(family)) return;
  const projectForStrategy: Record<FamilyStrategy, FamilyProjectId> = { survival: "farmland", prosperity: "caravan", education: "academy", martial: "training_ground" };
  if (state.clock.totalMonths % 3 === 0) {
    const projectId = projectForStrategy[family.activeStrategy]; const level = family.projects[projectId]; const cost = PROJECT_BASE_COST[projectId] * (level + 1);
    const wageReserve = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant").length * 12 + 20;
    const contributionCost = 50 * (level + 1);
    if (level < 5 && family.treasury - cost >= wageReserve && family.contributionTreasury >= contributionCost) { family.treasury -= cost; family.contributionTreasury = round2(family.contributionTreasury - contributionCost); family.projects[projectId] += 1; events.push(event(state, "FAMILY_PROJECT_BUILT", { projectId, level: family.projects[projectId], cost, contributionCost, autonomous: true })); recordDecision(state, events, "steward", "Đầu tư công trình", `Đường lối ${family.activeStrategy}; vẫn giữ quỹ dự phòng ${wageReserve}.`); }
  }
  const needsBodyTraining = Object.values(state.characters).some(person => { const target = nextMartialRank(person, state); return person.status === "alive" && target && person.attributes.health < target.health; });
  const supplyForStrategy: Record<FamilyStrategy, SupportSupplyId> = { survival: "farm_tools", prosperity: "farm_tools", education: "books", martial: needsBodyTraining ? "body_tonics" : "training_gear" };
  const supplyId = supplyForStrategy[family.activeStrategy]; const supplyCost = SUPPLY_COST[supplyId];
  if (!supplyActive(state, supplyId) && family.treasury - supplyCost >= safeTreasury(state)) { family.treasury -= supplyCost; family.activeSupplies[supplyId] = state.clock.totalMonths + 1; events.push(event(state, "SUPPORT_SUPPLY_BOUGHT", { supplyId, cost: supplyCost, autonomous: true })); }
  const workers = Object.values(state.characters).filter(person => isAdult(person, state.clock.totalMonths) && person.id !== family.stewardId && person.id !== family.coStewardId);
  const servants = workers.filter(person => person.householdRole === "servant");
  if (workers.length < 3 && servants.length < 3 && family.treasury >= 15) {
    const gender = chance(state, 0.5) ? "male" : "female";
    const id = `servant-${state.clock.totalMonths}-${state.rng.cursor}`;
    const person = makeCharacter(state, { id, firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE), gender, generation: 0, age: int(state, 16, 40) });
    person.householdRole = "servant"; person.identity.familyName = pick(state, OUTSIDER_FAMILY_NAMES);
    person.attributes.intelligence = int(state, 1, 3); person.attributes.health = int(state, 1, 3);
    person.servantEmployment = { hiredAtMonth: state.clock.totalMonths, hiringPrice: 1, unpaidWageMonths: 0, citizenshipRequestStatus: "none" };
    state.characters[person.id] = person; family.treasury -= 1;
    events.push(event(state, "SERVANT_HIRED", { characterId: person.id, price: 1, autonomous: true }));
    recordDecision(state, events, "steward", "Tuyển người hầu", "Thiếu nhân lực trưởng thành; ngân quỹ vẫn bảo đảm trả lương.", [person.id]);
  }
  if (family.activeStrategy !== "martial" || Object.keys(state.martialArts).length >= 3 || family.treasury < 40 || family.contributionTreasury < 20) return;
  const seeker = workers.find(person => person.status === "alive" && !person.martialSearch && !person.martialRetreat && person.id !== family.leaderId && person.id !== family.coLeaderId);
  if (!seeker) return;
  family.treasury -= 10; family.contributionTreasury = round2(family.contributionTreasury - 20); seeker.martialSearch = { remainingDays: 30 }; delete seeker.martialTrainingArtId;
  events.push(event(state, "MARTIAL_SEARCH_STARTED", { characterId: seeker.id, days: 30, cost: 10, contributionCost: 20, autonomous: true }));
  recordDecision(state, events, "steward", "Cử tìm võ học", "Đường lối võ bị cần thêm võ học; ngân quỹ còn ít nhất 40 tiền.", [seeker.id]);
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
    events.push(event(state, "SERVANT_LEFT_UNPAID", { characterId: person.id }));
  }
}
function isQualifiedTeacher(character: CharacterState | undefined): boolean {
  return character?.status === "alive" && character.occupation === "teacher" && character.attributes.intelligence >= 40 && character.attributes.health >= 40;
}

function processFood(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const population = livingPopulation(state);
  const farmers = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "farmer" && !person.martialTrainingArtId && !person.martialRetreat && !person.martialSearch);
  for (const farmer of farmers) {
    const yieldAmount = Math.round(farmYield(farmer.attributes.health) * policyMultiplier(state, "survival") * projectMultiplier(state, "farmland") * RANK_POWER[farmer.martialRank][1] * familyMartialAura(state).farm * (supplyActive(state, "farm_tools") ? 1.15 : 1) * (1 + stewardManagementBonus(state)));
    let fruit = 0; let seeds = 0;
    if (family.warehouse.fruitSeeds >= 1) {
      family.warehouse.fruitSeeds -= 1;
      fruit = yieldAmount; seeds = 3;
      family.warehouse.fruit += fruit;
      family.warehouse.fruitSeeds += seeds;
    }
    family.warehouse.meat += yieldAmount;
    family.warehouse.rice += yieldAmount;
    grantContribution(state, farmer, 1);
    events.push(event(state, "FARM_HARVESTED", { characterId: farmer.id, fruit, meat: yieldAmount, rice: yieldAmount, seeds }));
  }
  for (const resource of ["fruit", "meat", "rice"] as const) family.warehouse[resource] = Math.max(0, family.warehouse[resource] - population);
  const target = annualFoodReserve(state);
  const threshold = population * 6;
  for (const resource of ["fruit", "meat", "rice"] as const) {
    if (family.warehouse[resource] >= threshold) continue;
    const unitPrice = 1.2 * (1 - stewardManagementBonus(state)); const wanted = target - family.warehouse[resource]; const affordable = Math.floor(family.treasury / unitPrice); const amount = Math.min(wanted, affordable);
    if (amount > 0) { family.warehouse[resource] += amount; family.treasury = Number((family.treasury - amount * unitPrice).toFixed(2)); events.push(event(state, "FOOD_MARKET_PURCHASED", { resource, amount, cost: amount * unitPrice, target })); }
    if (amount < wanted) events.push(event(state, "FOOD_SHORTAGE", { resource, missing: wanted - amount }));
  }
  family.food = family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice;
}
function processAutomaticTrading(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const alarmThreshold = livingPopulation(state) * (fullAutonomy(family) && family.activeStrategy === "martial" ? 24 : 6);
  const traders = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "trader" && !person.martialTrainingArtId && !person.martialRetreat && !person.martialSearch);
  for (const trader of traders) {
    const multiplier = (1 + attributeBonus(trader.attributes.intelligence)) * policyMultiplier(state, "prosperity") * projectMultiplier(state, "caravan") * (1 + stewardManagementBonus(state));
    for (const resource of ["fruit", "meat", "rice"] as const) {
      const amount = family.warehouse[resource] - alarmThreshold;
      if (amount <= 0) continue;
      family.warehouse[resource] -= amount;
      const revenue = Number((amount * multiplier).toFixed(2));
      family.treasury += revenue;
      grantContribution(state, trader, Math.floor(revenue));
      events.push(event(state, "FOOD_SOLD", { characterId: trader.id, resource, amount, revenue, multiplier, automatic: true }));
    }
  }
  family.food = family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice;
}

function workLearningOf(character: CharacterState) {
  const learning = character.workLearning ??= { farmHealthProgress: 0, farmIntelligenceProgress: 0, farmHealthBreakthroughMonths: 0, tradeIntelligenceProgress: 0, tradeHealthProgress: 0, tradeIntelligenceBreakthroughMonths: 0, bodyTrainingDays: 0, martialPracticeDays: 0, martialBreakthroughDays: 0 };
  learning.farmIntelligenceProgress ??= 0; learning.tradeHealthProgress ??= 0; learning.bodyTrainingDays ??= 0;
  return learning;
}
function processWorkAttribute(state: GameState, events: DomainEvent[], person: CharacterState, attribute: "health" | "intelligence", progressKey: "farmHealthProgress" | "farmIntelligenceProgress" | "tradeIntelligenceProgress" | "tradeHealthProgress", breakthroughKey: "farmHealthBreakthroughMonths" | "tradeIntelligenceBreakthroughMonths", rate = .25): void {
  const learning = workLearningOf(person);
  learning[progressKey] += rate;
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
  const isMartial = subject === "martialArts";
  const progressKey = isMartial ? "martialProgress" : "literatureProgress";
  const preparationKey = isMartial ? "martialExamPreparation" : "intelligenceExamPreparation";
  const teacherValue = isMartial ? teacher.skills.martialArts : teacher.attributes.intelligence;
  const currentValue = isMartial ? student.skills.martialArts : student.attributes.intelligence;
  const maximum = isMartial ? Math.min(teacherValue + 10, student.attributes.health * 1.5 + 20) : teacherValue + 10;
  if (currentValue >= maximum) return;
  const intelligenceBonus = attributeBonus(student.attributes.intelligence);
  const healthBonus = isMartial ? attributeBonus(student.attributes.health) / 2 : 0;
  assignment[progressKey] += (1 + intelligenceBonus + healthBonus) * policyMultiplier(state, "education") * (supplyActive(state, "books") ? 1.15 : 1);
  if (assignment[progressKey] < 1) return;
  if ((currentValue + 1) % 10 === 0) {
    assignment[preparationKey] += 1;
    if (assignment[preparationKey] < 3) {
      events.push(event(state, "EXAM_PREPARATION_PROGRESS", { studentId: student.id, attribute: subject, months: assignment[preparationKey] }));
      return;
    }
    assignment[preparationKey] = 0;
  }
  if (isMartial) student.skills.martialArts += 1; else student.attributes.intelligence += 1;
  assignment[progressKey] -= 1;
  events.push(event(state, "TEACHING_ATTRIBUTE_INCREASED", { studentId: student.id, attribute: subject, newValue: isMartial ? student.skills.martialArts : student.attributes.intelligence }));
}
function processTeaching(state: GameState, events: DomainEvent[]): void {
  state.teachingAssignments = state.teachingAssignments.filter(assignment => {
    const student = state.characters[assignment.studentId];
    return isQualifiedTeacher(state.characters[assignment.teacherId]) && student?.status === "alive";
  });
  for (let index = 0; index < state.teachingAssignments.length; index += 1) {
    const assignment = state.teachingAssignments[index]!;
    const teacher = state.characters[assignment.teacherId]!;
    const student = state.characters[assignment.studentId]!;
    if (student.contributionPoints >= 1) { student.contributionPoints -= 1; student.educationGrantPoints = Math.max(0, student.educationGrantPoints - 1); }
    else if (state.families[FAMILY_ID].contributionTreasury >= 1) state.families[FAMILY_ID].contributionTreasury -= 1;
    else continue;
    grantContribution(state, teacher, 1);
    teachAttribute(state, events, index, "intelligence");
    teachAttribute(state, events, index, "martialArts");
  }
}

function resolveOneMonth(state: GameState, events: DomainEvent[]): void {
  state.clock.totalMonths += 1; state.clock.month = ((state.clock.totalMonths % 12) + 1); state.clock.year = YEAR_ZERO + Math.floor(state.clock.totalMonths / 12);
  events.push(event(state, "MONTH_ADVANCED", { year: state.clock.year, month: state.clock.month }));
  processMarriages(state, events); processBirths(state, events); processDeaths(state, events); processSuccession(state, events); processLeadershipBenefits(state, events); processServantCitizenship(state, events); processServantWages(state, events); syncStewards(state, events); processStewardBenefits(state, events); reviewAutonomousStrategy(state, events); processStewardAssignments(state, events); processFullAutonomyDecisions(state, events); processFood(state, events); processAutomaticTrading(state, events); processWorkLearning(state, events); processTeaching(state, events); processAnnualWelfare(state, events);
  state.meta.updatedAt = new Date(state.clock.totalMonths * 30 * 86400000).toISOString();
}
function advanceOneDay(input: GameState): { state: GameState; events: DomainEvent[] } {
  const state = clone(input); const events: DomainEvent[] = [];
  processDailyMartial(state, events);
  state.clock.totalDays += 1;
  state.clock.day += 1;
  if (state.clock.day > 30) { state.clock.day = 1; resolveOneMonth(state, events); }
  assertInvariants(state); return { state, events };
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
  if (command.type === "BUY_SUPPORT_SUPPLY") return buySupportSupply(state, command.supplyId);
  if (command.type === "HIRE_SERVANT") return hireServant(state, command.price);
  if (command.type === "DECIDE_SERVANT_CITIZENSHIP") return decideServantCitizenship(state, command.characterId, command.accept);
  if (command.type === "START_TEACHING") return startTeaching(state, command.teacherId, command.studentId);
  if (command.type === "STOP_TEACHING") return stopTeaching(state, command.studentId);
  if (command.type === "SELL_FOOD") return sellFood(state, command.characterId, command.resource, command.amount);
  if (!Number.isInteger(command.months) || command.months < 1 || command.months > 1200) return fail(state, "INVALID_COMMAND", "ADVANCE_TIME requires 1–1200 whole months.");
  let nextState = state; const emittedEvents: DomainEvent[] = [];
  for (let index = 0; index < command.months * 30 && !nextState.gameOver; index += 1) { const result = advanceOneDay(nextState); nextState = result.state; emittedEvents.push(...result.events); }
  return { success: true, state: nextState, emittedEvents, reports: [{ title: `Năm ${nextState.clock.year}, tháng ${nextState.clock.month}`, lines: emittedEvents.filter(item => item.type !== "MONTH_ADVANCED").map(item => item.type) }], errors: [] };
}

function advanceDays(state: GameState, days: number): CommandResult {
  if (!Number.isInteger(days) || days < 1 || days > 36000) return fail(state, "INVALID_COMMAND", "ADVANCE_DAYS requires 1–36000 whole days.");
  let nextState = state; const emittedEvents: DomainEvent[] = [];
  for (let index = 0; index < days && !nextState.gameOver; index += 1) { const result = advanceOneDay(nextState); nextState = result.state; emittedEvents.push(...result.events); }
  return { success: true, state: nextState, emittedEvents, reports: [], errors: [] };
}

const MARTIAL_STAGE_ORDER = ["untrained", "novice", "knowledgeable", "proficient", "expert"] as const;
function processDailyMartial(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const foodMonths = (family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice) / Math.max(1, livingPopulation(state) * 3);
  const protectedIds = new Set([family.stewardId, family.coStewardId]);
  if (!fullAutonomy(family)) { protectedIds.add(family.leaderId); if (family.coLeaderId) protectedIds.add(family.coLeaderId); }
  const martialSeeds = selectMartialSeeds(state, protectedIds);
  const martialCohort = selectMartialSeeds(state, protectedIds, martialCohortLimit(state));
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive") continue;
    if (person.martialRetreat) {
      person.martialRetreat.remainingDays -= 1;
      if (person.martialRetreat.remainingDays <= 0) { person.martialRank = person.martialRetreat.targetRank; events.push(event(state, "MARTIAL_RANK_ADVANCED", { characterId: person.id, rank: person.martialRank })); delete person.martialRetreat; }
      continue;
    }
    if (autonomyEnabled(family) && canBreakthroughMartial(person, state) && startMartialBreakthroughOnState(state, person, events, "steward")) {
      recordDecision(state, events, "steward", "Cho bế quan đột phá", "Đã đủ điều kiện cảnh giới kế tiếp.", [person.id]);
      continue;
    }
    if (fullAutonomy(family) && family.activeStrategy === "martial" && martialCohort.includes(person.id) && person.occupation === "teacher") {
      delete person.occupation; delete person.occupationSource;
      state.teachingAssignments = state.teachingAssignments.filter(assignment => assignment.teacherId !== person.id);
      events.push(event(state, "STEWARD_WITHDREW_TEACHER_FOR_MARTIAL", { characterId: person.id }));
    }
    if (person.occupation === "teacher") continue;
    if (person.martialSearch) {
      person.martialSearch.remainingDays -= 1;
      if (person.martialSearch.remainingDays <= 0) {
        const roll = next(state); const difficulty = roll < 0.5 ? "easy" : roll < 0.8 ? "medium" : roll < 0.95 ? "hard" : "brutal";
        const artId = `found-art-${state.clock.totalDays}-${state.rng.cursor}`;
        state.martialArts[artId] = { id: artId, name: `Võ phổ tìm được ${state.clock.totalDays}`, difficulty, description: "Bí kíp do tộc nhân tìm được." };
        events.push(event(state, "MARTIAL_ART_FOUND", { characterId: person.id, martialArtId: artId, difficulty })); delete person.martialSearch;
      }
      continue;
    }
    if (autonomyEnabled(family) && !protectedIds.has(person.id)) {
      const target = nextMartialRank(person, state);
      if (foodMonths >= 24 && family.activeStrategy === "martial" && martialCohort.includes(person.id) && target && person.attributes.health < target.health) { person.bodyTraining = true; delete person.martialTrainingArtId; }
      else if (foodMonths >= 24 && family.activeStrategy === "martial" && martialCohort.includes(person.id)) { person.martialTrainingArtId = FAMILY_MARTIAL_ART_ID; delete person.bodyTraining; }
      else { delete person.martialTrainingArtId; delete person.bodyTraining; }
    }
    if (person.bodyTraining) { const learning = workLearningOf(person); learning.bodyTrainingDays += 1; const days = supplyActive(state, "body_tonics") ? 20 : 30; if (learning.bodyTrainingDays >= days) { person.attributes.health += 1; learning.bodyTrainingDays -= days; events.push(event(state, "BODY_TRAINING_HEALTH_INCREASED", { characterId: person.id, newValue: person.attributes.health })); } }
    if (person.martialTrainingArtId) performMartialPracticeDay(state, person.id, person.martialTrainingArtId, events);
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
  return Boolean(target && person.skills.martialArts >= target.martial && person.attributes.health >= target.health && Object.values(person.martialArtProgress).some(progress => state.martialArts[progress.artId]?.difficulty === target.difficulty && stageAtLeast(progress.stage, target.stage)));
}
function startMartialBreakthroughOnState(state: GameState, person: CharacterState, events: DomainEvent[], decidedBy: "player" | "steward"): boolean {
  const target = nextMartialRank(person, state);
  if (!target || !canBreakthroughMartial(person, state) || person.martialRetreat) return false;
  person.martialRetreat = { targetRank: target.rank, remainingDays: Math.ceil(target.retreatDays * (state.families[FAMILY_ID].coLeaderId && state.families[FAMILY_ID].activeStrategy === "martial" ? .9 : 1)) };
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
function performMartialPracticeDay(state: GameState, id: CharacterId, martialArtId: string, events: DomainEvent[]): void {
  const person = state.characters[id]; const art = state.martialArts[martialArtId];
  if (!person || person.status !== "alive" || person.martialRetreat || person.martialSearch || !art) return;
  const progress = person.martialArtProgress[martialArtId] ??= { artId: martialArtId, stage: "untrained", practicePoints: 0 };
  if (progress.stage !== "expert") {
    const coLeaderBonus = state.families[FAMILY_ID].coLeaderId && state.families[FAMILY_ID].activeStrategy === "martial" ? 1.1 : 1;
    progress.practicePoints += martialPracticeGain(progress.stage) * policyMultiplier(state, "martial") * projectMultiplier(state, "training_ground") * RANK_POWER[person.martialRank][2] * familyMartialAura(state).practice * (supplyActive(state, "training_gear") ? 1.2 : 1) * coLeaderBonus;
    const required = martialRequirement(progress.stage, art.difficulty);
    if (progress.practicePoints >= required) { const stageIndex = MARTIAL_STAGE_ORDER.indexOf(progress.stage); progress.stage = MARTIAL_STAGE_ORDER[stageIndex + 1]!; progress.practicePoints = 0; events.push(event(state, "MARTIAL_ART_STAGE_ADVANCED", { characterId: id, martialArtId, stage: progress.stage })); }
  }
  const learning = workLearningOf(person); learning.martialPracticeDays += 1; grantContribution(state, person, 1);
  const baseDays = person.skills.martialArts < 30 ? 60 : 120;
  const requiredDays = baseDays + ((person.skills.martialArts + 1) % 10 === 0 ? 60 : 0);
  if (learning.martialPracticeDays >= requiredDays) {
    person.skills.martialArts += 1; learning.martialPracticeDays -= requiredDays; learning.martialBreakthroughDays = 0;
    events.push(event(state, "MARTIAL_ARTS_INCREASED", { characterId: id, newValue: person.skills.martialArts }));
  }
}
function practiceMartialArt(input: GameState, id: CharacterId, martialArtId: string, days: number): CommandResult {
  if (!Number.isInteger(days) || days < 1 || days > 36000) return fail(input, "INVALID_PRACTICE", "Practice requires 1–36000 whole days.");
  if (!input.characters[id] || input.characters[id].status !== "alive") return fail(input, "INVALID_CHARACTER", "Practice requires a living character.");
  if (!input.martialArts[martialArtId]) return fail(input, "UNKNOWN_MARTIAL_ART", "The family does not know that martial art.");
  let state = clone(input); const events: DomainEvent[] = [];
  for (let index = 0; index < days && state.characters[id].status === "alive"; index += 1) {
    performMartialPracticeDay(state, id, martialArtId, events);
    const advanced = advanceOneDay(state); state = advanced.state; events.push(...advanced.events);
  }
  return succeed(state, events);
}

function fail(state: GameState, code: string, message: string): CommandResult { return { success: false, state, emittedEvents: [], reports: [], errors: [{ code, message }] }; }
function succeed(state: GameState, emittedEvents: DomainEvent[]): CommandResult { return { success: true, state, emittedEvents, reports: [], errors: [] }; }
function setOccupation(input: GameState, id: CharacterId, occupation: CharacterState["occupation"]): CommandResult {
  const state = clone(input); const person = state.characters[id];
  if (!person || person.status !== "alive") return fail(input, "INVALID_CHARACTER", "Occupation requires a living family member.");
  if (occupation === "teacher" && (person.attributes.intelligence < 40 || person.attributes.health < 40)) return fail(input, "TEACHER_REQUIREMENTS", "A teacher needs at least 40 intelligence and 40 health.");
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
function buildFamilyProject(input: GameState, projectId: FamilyProjectId): CommandResult {
  const state = clone(input); const family = state.families[FAMILY_ID]; const level = family.projects[projectId];
  if (level >= 5) return fail(input, "PROJECT_MAX_LEVEL", "This family project is already level 5.");
  const cost = PROJECT_BASE_COST[projectId] * (level + 1); const contributionCost = 50 * (level + 1);
  if (family.treasury < cost) return fail(input, "INSUFFICIENT_FUNDS", `Project costs ${cost} money.`);
  if (family.contributionTreasury < contributionCost) return fail(input, "INSUFFICIENT_CONTRIBUTION", `Project costs ${contributionCost} family contribution.`);
  family.treasury -= cost; family.contributionTreasury = round2(family.contributionTreasury - contributionCost); family.projects[projectId] += 1;
  return succeed(state, [event(state, "FAMILY_PROJECT_BUILT", { projectId, level: family.projects[projectId], cost, contributionCost })]);
}
function buySupportSupply(input: GameState, supplyId: SupportSupplyId): CommandResult {
  const state = clone(input); const cost = SUPPLY_COST[supplyId]; const family = state.families[FAMILY_ID];
  if (family.treasury < cost) return fail(input, "INSUFFICIENT_FUNDS", `Supply costs ${cost} money.`);
  family.treasury -= cost; family.activeSupplies[supplyId] = state.clock.totalMonths + 1;
  return succeed(state, [event(state, "SUPPORT_SUPPLY_BOUGHT", { supplyId, cost })]);
}
function hireServant(input: GameState, price: number): CommandResult {
  if (!Number.isInteger(price) || price < 1 || price > 10) return fail(input, "INVALID_PRICE", "A servant price must be a whole number from 1 to 10.");
  if (input.families[FAMILY_ID].treasury < price) return fail(input, "INSUFFICIENT_FUNDS", "The family does not have enough money to hire this servant.");
  const state = clone(input); const gender = chance(state, 0.5) ? "male" : "female";
  const id = `servant-${state.clock.totalMonths}-${state.rng.cursor}`;
  const person = makeCharacter(state, { id, firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE), gender, generation: 0, age: int(state, 16, 40) });
  person.householdRole = "servant";
  person.identity.familyName = pick(state, OUTSIDER_FAMILY_NAMES);
  person.attributes.intelligence = int(state, price, Math.min(10, price + 2));
  person.attributes.health = int(state, price, Math.min(10, price + 2));
  person.servantEmployment = { hiredAtMonth: state.clock.totalMonths, hiringPrice: price, unpaidWageMonths: 0, citizenshipRequestStatus: "none" };
  state.characters[person.id] = person;
  state.families[FAMILY_ID].treasury -= price;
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
  const state = clone(input); state.teachingAssignments = state.teachingAssignments.filter(item => item.studentId !== studentId);
  state.teachingAssignments.push({ teacherId, studentId, literatureProgress: 0, martialProgress: 0, intelligenceExamPreparation: 0, martialExamPreparation: 0 });
  return succeed(state, [event(state, "TEACHING_STARTED", { teacherId, studentId, subjects: ["literature", "martial"] })]);
}
function stopTeaching(input: GameState, studentId: CharacterId): CommandResult {
  const state = clone(input); const before = state.teachingAssignments.length; state.teachingAssignments = state.teachingAssignments.filter(item => item.studentId !== studentId);
  if (state.teachingAssignments.length === before) return fail(input, "NO_TEACHING_ASSIGNMENT", "Student has no active teaching assignment.");
  return succeed(state, [event(state, "TEACHING_STOPPED", { studentId })]);
}
function sellFood(input: GameState, characterIdValue: CharacterId, resource: "fruit" | "meat" | "rice", amount: number): CommandResult {
  const trader = input.characters[characterIdValue];
  if (!trader || trader.status !== "alive" || trader.occupation !== "trader") return fail(input, "TRADING_REQUIREMENTS", "Selling requires a living trader.");
  if (!Number.isInteger(amount) || amount < 1) return fail(input, "INVALID_AMOUNT", "Sale amount must be a positive whole number.");
  const family = input.families[FAMILY_ID]; const surplus = family.warehouse[resource] - livingPopulation(input) * 6;
  if (amount > surplus) return fail(input, "RESERVE_PROTECTED", "Only food above the six-month alarm reserve may be sold.");
  const multiplier = 1 + attributeBonus(trader.attributes.intelligence);
  const revenue = Number((amount * multiplier).toFixed(2));
  const state = clone(input); state.families[FAMILY_ID].warehouse[resource] -= amount; state.families[FAMILY_ID].food = state.families[FAMILY_ID].warehouse.fruit + state.families[FAMILY_ID].warehouse.meat + state.families[FAMILY_ID].warehouse.rice; state.families[FAMILY_ID].treasury += revenue;
  return succeed(state, [event(state, "FOOD_SOLD", { characterId: characterIdValue, resource, amount, revenue, multiplier })]);
}

export function assertInvariants(state: GameState): void {
  if (!Array.isArray(state.teachingAssignments)) throw new Error("Game state has no teaching assignments.");
  for (const character of Object.values(state.characters)) {
    if (!state.families[character.familyId]) throw new Error(`Character ${character.id} has no family.`);
    if (character.spouseId && state.characters[character.spouseId]?.spouseId !== character.id) throw new Error(`Spouse relationship is not mutual for ${character.id}.`);
    for (const parent of character.parents) if (!state.characters[parent]?.children.includes(character.id)) throw new Error(`Parent relation is not mutual for ${character.id}.`);
    for (const child of character.children) if (!state.characters[child]?.parents.includes(character.id)) throw new Error(`Child relation is not mutual for ${character.id}.`);
  }
  const family = state.families[state.playerFamilyId];
  if (family && (!family.warehouse || [family.warehouse.fruit, family.warehouse.meat, family.warehouse.rice, family.warehouse.fruitSeeds].some(value => !Number.isFinite(value) || value < 0))) throw new Error("Family warehouse is invalid.");
  if (!state.gameOver && family && state.characters[family.leaderId]?.status !== "alive") throw new Error("A living family must have a living leader.");
}

export function serializeSave(state: GameState): string { return JSON.stringify({ schemaVersion: 1, gameVersion: "0.1.0", state } satisfies SaveGame, null, 2); }
export function loadSave(json: string): GameState {
  const save: unknown = JSON.parse(json);
  if (!save || typeof save !== "object" || (save as Partial<SaveGame>).schemaVersion !== 1 || !(save as Partial<SaveGame>).state) throw new Error("Invalid save: expected schema version 1.");
  const state = (save as SaveGame).state;
  for (const family of Object.values(state.families)) {
    family.governanceMode ??= family.stewardAutomationEnabled ? "assisted" : "manual";
    family.activeStrategy ??= "survival";
    family.decisionLog ??= [];
    family.contributionTreasury ??= 0;
    family.projects ??= { farmland: 0, caravan: 0, academy: 0, training_ground: 0, housing: 0, clinic: 0 };
    family.activeSupplies ??= {};
    family.stewardAutomationEnabled = family.governanceMode !== "manual";
  }
  for (const person of Object.values(state.characters)) person.educationGrantPoints ??= age(person, state.clock.totalMonths) < 16 ? Math.min(120, person.contributionPoints) : 0;
  assertInvariants(state); return state;
}
