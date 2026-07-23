import {
  characterId, familyId, type CharacterId, type CharacterState, type DomainEvent,
  type GameCommand, type GameState, type CommandResult, type FamilyState, type RandomState,
  type SaveGame,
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
    traits: [pick(state, TRAITS)], parents: input.parents ?? [], children: [], householdRole: "clan_member", workLearning: { farmHealthProgress: 0, farmHealthBreakthroughMonths: 0, tradeIntelligenceProgress: 0, tradeIntelligenceBreakthroughMonths: 0, martialPracticeDays: 0, martialBreakthroughDays: 0 }, contributionPoints: input.age < 16 ? 120 : 20, martialArtProgress: {}, martialRank: "ordinary", healthConditions: [], status: "alive", flags: {}, metadata: {},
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
  state.characters[characterId("duc-binh")].martialArtProgress[FAMILY_MARTIAL_ART_ID] = { artId: FAMILY_MARTIAL_ART_ID, stage: "knowledgeable", practicePoints: 0 };
  marry(state, characterId("duc-thanh"), characterId("thi-lan")); marry(state, characterId("van-hung"), characterId("thi-mai")); marry(state, characterId("duc-binh"), characterId("thi-nguyet"));
  for (const child of ["van-hung", "minh-quan", "ngoc-ha"]) { state.characters[characterId(child)].parents = [characterId("duc-thanh"), characterId("thi-lan")]; for (const parent of ["duc-thanh", "thi-lan"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  for (const child of ["gia-bao", "thanh-van"]) { state.characters[characterId(child)].parents = [characterId("van-hung"), characterId("thi-mai")]; for (const parent of ["van-hung", "thi-mai"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  for (const child of ["tuan-kiet", "minh-chau"]) { state.characters[characterId(child)].parents = [characterId("duc-binh"), characterId("thi-nguyet")]; for (const parent of ["duc-binh", "thi-nguyet"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  const annualFoodReserve = Object.keys(state.characters).length * 12;
  state.families[FAMILY_ID] = { id: FAMILY_ID, name: "Phạm gia", founderId: characterId("duc-thanh"), leaderId: characterId("van-hung"), stewardAutomationEnabled: false, reputation: 15, prestige: 5, morality: 55, treasury: 30, food: annualFoodReserve * 3, warehouse: { fruit: annualFoodReserve, meat: annualFoodReserve, rice: annualFoodReserve, fruitSeeds: 12 }, medicine: 3, influence: 2, information: 0, flags: {} };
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
  if (Object.values(state.characters).length >= 60) return;
  const eligible = Object.values(state.characters).filter(character =>
    isAdult(character, state.clock.totalMonths) && !character.spouseId && age(character, state.clock.totalMonths) >= 18 && age(character, state.clock.totalMonths) <= 35,
  );
  for (const character of eligible) {
    if (character.spouseId || !chance(state, 0.006)) continue;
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
    const probability = years < 55 ? 0.00025 : Math.min(0.45, 0.002 + ((years - 55) ** 2) / 11000 + sickness / 1200);
    if (!chance(state, probability)) continue;
    character.status = "dead"; character.identity.deathMonth = state.clock.totalMonths;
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
function syncStewards(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!family.stewardAutomationEnabled) return;
  const selected = selectStewards(state);
  if (family.stewardId === selected.steward?.id && family.coStewardId === selected.coSteward?.id) return;
  if (selected.steward) family.stewardId = selected.steward.id; else delete family.stewardId;
  if (selected.coSteward) family.coStewardId = selected.coSteward.id; else delete family.coStewardId;
  events.push(event(state, "STEWARD_ASSIGNED", { stewardId: selected.steward?.id, coStewardId: selected.coSteward?.id }));
}
function processStewardAssignments(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  if (!family.stewardAutomationEnabled || !family.stewardId) return;
  const monthlyFoodNeed = livingPopulation(state) * 3;
  const totalFood = family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice;
  const occupation: "farmer" | "trader" = totalFood >= monthlyFoodNeed * 24 ? "trader" : "farmer";
  const protectedIds = new Set([family.leaderId, family.coLeaderId, family.stewardId, family.coStewardId]);
  const assignedIds: CharacterId[] = [];
  for (const person of Object.values(state.characters)) {
    if (!isAdult(person, state.clock.totalMonths) || protectedIds.has(person.id)) continue;
    if (person.occupation === occupation && person.occupationSource === "steward") continue;
    person.occupation = occupation;
    person.occupationSource = "steward";
    assignedIds.push(person.id);
  }
  if (assignedIds.length) events.push(event(state, "STEWARD_ASSIGNED_WORK", { stewardId: family.stewardId, occupation, characterIds: assignedIds, foodMonths: totalFood / monthlyFoodNeed }));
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
    if (employment.citizenshipRequestStatus === "pending" && family.stewardAutomationEnabled && employment.citizenshipRequestedAtMonth! < state.clock.totalMonths) {
      events.push(promoteServant(state, person, "steward"));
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
    const yieldAmount = farmYield(farmer.attributes.health);
    let fruit = 0; let seeds = 0;
    if (family.warehouse.fruitSeeds >= 1) {
      family.warehouse.fruitSeeds -= 1;
      fruit = yieldAmount; seeds = 3;
      family.warehouse.fruit += fruit;
      family.warehouse.fruitSeeds += seeds;
    }
    family.warehouse.meat += yieldAmount;
    family.warehouse.rice += yieldAmount;
    farmer.contributionPoints += 1;
    events.push(event(state, "FARM_HARVESTED", { characterId: farmer.id, fruit, meat: yieldAmount, rice: yieldAmount, seeds }));
  }
  for (const resource of ["fruit", "meat", "rice"] as const) family.warehouse[resource] = Math.max(0, family.warehouse[resource] - population);
  const target = annualFoodReserve(state);
  const threshold = population * 6;
  for (const resource of ["fruit", "meat", "rice"] as const) {
    if (family.warehouse[resource] >= threshold) continue;
    const amount = target - family.warehouse[resource];
    family.warehouse[resource] = target;
    events.push(event(state, "FOOD_AUTO_REPLENISHED", { resource, amount, target }));
  }
  family.food = family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice;
}
function processAutomaticTrading(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID];
  const alarmThreshold = livingPopulation(state) * 6;
  const traders = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "trader" && !person.martialTrainingArtId && !person.martialRetreat && !person.martialSearch);
  for (const trader of traders) {
    const multiplier = 1 + attributeBonus(trader.attributes.intelligence);
    for (const resource of ["fruit", "meat", "rice"] as const) {
      const amount = family.warehouse[resource] - alarmThreshold;
      if (amount <= 0) continue;
      family.warehouse[resource] -= amount;
      const revenue = Number((amount * multiplier).toFixed(2));
      family.treasury += revenue;
      trader.contributionPoints += Math.floor(revenue);
      events.push(event(state, "FOOD_SOLD", { characterId: trader.id, resource, amount, revenue, multiplier, automatic: true }));
    }
  }
  family.food = family.warehouse.fruit + family.warehouse.meat + family.warehouse.rice;
}

function workLearningOf(character: CharacterState) {
  return character.workLearning ??= { farmHealthProgress: 0, farmHealthBreakthroughMonths: 0, tradeIntelligenceProgress: 0, tradeIntelligenceBreakthroughMonths: 0, martialPracticeDays: 0, martialBreakthroughDays: 0 };
}
function processWorkAttribute(state: GameState, events: DomainEvent[], person: CharacterState, attribute: "health" | "intelligence", progressKey: "farmHealthProgress" | "tradeIntelligenceProgress", breakthroughKey: "farmHealthBreakthroughMonths" | "tradeIntelligenceBreakthroughMonths"): void {
  const learning = workLearningOf(person);
  learning[progressKey] += 0.25;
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
    if (person.occupation === "farmer") processWorkAttribute(state, events, person, "health", "farmHealthProgress", "farmHealthBreakthroughMonths");
    if (person.occupation === "trader") processWorkAttribute(state, events, person, "intelligence", "tradeIntelligenceProgress", "tradeIntelligenceBreakthroughMonths");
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
  if (currentValue >= teacherValue + 10) return;
  const intelligenceBonus = attributeBonus(student.attributes.intelligence);
  const healthBonus = isMartial ? attributeBonus(student.attributes.health) / 2 : 0;
  assignment[progressKey] += 1 + intelligenceBonus + healthBonus;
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
    if (student.contributionPoints < 1) continue;
    student.contributionPoints -= 1;
    teacher.contributionPoints += 1;
    teachAttribute(state, events, index, "intelligence");
    teachAttribute(state, events, index, "martialArts");
  }
}

function resolveOneMonth(state: GameState, events: DomainEvent[]): void {
  state.clock.totalMonths += 1; state.clock.month = ((state.clock.totalMonths % 12) + 1); state.clock.year = YEAR_ZERO + Math.floor(state.clock.totalMonths / 12);
  events.push(event(state, "MONTH_ADVANCED", { year: state.clock.year, month: state.clock.month }));
  processMarriages(state, events); processBirths(state, events); processDeaths(state, events); processSuccession(state, events); processServantCitizenship(state, events); processServantWages(state, events); syncStewards(state, events); processStewardAssignments(state, events); processFood(state, events); processAutomaticTrading(state, events); processWorkLearning(state, events); processTeaching(state, events);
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
  const protectedIds = new Set([family.leaderId, family.coLeaderId, family.stewardId, family.coStewardId]);
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive") continue;
    if (person.martialRetreat) {
      person.martialRetreat.remainingDays -= 1;
      if (person.martialRetreat.remainingDays <= 0) { person.martialRank = person.martialRetreat.targetRank; events.push(event(state, "MARTIAL_RANK_ADVANCED", { characterId: person.id, rank: person.martialRank })); delete person.martialRetreat; }
      continue;
    }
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
    if (family.stewardAutomationEnabled && !protectedIds.has(person.id)) {
      if (foodMonths >= 24) person.martialTrainingArtId = FAMILY_MARTIAL_ART_ID;
      else delete person.martialTrainingArtId;
    }
    if (person.martialTrainingArtId) performMartialPracticeDay(state, person.id, person.martialTrainingArtId, events);
    if (family.stewardAutomationEnabled && canBreakthroughMartial(person, state)) startMartialBreakthroughOnState(state, person, events, "steward");
  }
}
function martialRequirement(stage: typeof MARTIAL_STAGE_ORDER[number], difficulty: "easy" | "medium" | "hard" | "brutal"): number {
  const base = stage === "untrained" ? 10 : stage === "novice" ? 100 : stage === "knowledgeable" ? 1000 : stage === "proficient" ? 10000 : Number.POSITIVE_INFINITY;
  const multiplier = difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : difficulty === "hard" ? 4 : 8;
  return base * multiplier;
}
function martialPracticeGain(stage: typeof MARTIAL_STAGE_ORDER[number]): number { return stage === "untrained" ? 1 : stage === "novice" ? 2 : stage === "knowledgeable" ? 3 : stage === "proficient" ? 4 : 0; }
const MARTIAL_RANKS = [
  { rank: "body_tempering", martial: 30, health: 40, difficulty: "easy", stage: "novice", retreatDays: 30 },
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
  person.martialRetreat = { targetRank: target.rank, remainingDays: target.retreatDays };
  delete person.martialTrainingArtId;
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
  family.treasury -= 10; person.martialSearch = { remainingDays: 30 }; delete person.martialTrainingArtId;
  return succeed(state, [event(state, "MARTIAL_SEARCH_STARTED", { characterId: id, days: 30, cost: 10 })]);
}
function performMartialPracticeDay(state: GameState, id: CharacterId, martialArtId: string, events: DomainEvent[]): void {
  const person = state.characters[id]; const art = state.martialArts[martialArtId];
  if (!person || person.status !== "alive" || person.martialRetreat || person.martialSearch || !art) return;
  const progress = person.martialArtProgress[martialArtId] ??= { artId: martialArtId, stage: "untrained", practicePoints: 0 };
  if (progress.stage !== "expert") {
    progress.practicePoints += martialPracticeGain(progress.stage);
    const required = martialRequirement(progress.stage, art.difficulty);
    if (progress.practicePoints >= required) { const stageIndex = MARTIAL_STAGE_ORDER.indexOf(progress.stage); progress.stage = MARTIAL_STAGE_ORDER[stageIndex + 1]!; progress.practicePoints = 0; events.push(event(state, "MARTIAL_ART_STAGE_ADVANCED", { characterId: id, martialArtId, stage: progress.stage })); }
  }
  const learning = workLearningOf(person); learning.martialPracticeDays += 1; person.contributionPoints += 1;
  if (learning.martialPracticeDays >= 120) {
    if ((person.skills.martialArts + 1) % 10 === 0) learning.martialBreakthroughDays += 1;
    else { person.skills.martialArts += 1; learning.martialPracticeDays -= 120; events.push(event(state, "MARTIAL_ARTS_INCREASED", { characterId: id, newValue: person.skills.martialArts })); }
    if (learning.martialBreakthroughDays >= 60) { person.skills.martialArts += 1; learning.martialPracticeDays -= 120; learning.martialBreakthroughDays = 0; events.push(event(state, "MARTIAL_ARTS_INCREASED", { characterId: id, newValue: person.skills.martialArts })); }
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
  const state = clone(input); const family = state.families[FAMILY_ID]; family.stewardAutomationEnabled = enabled;
  if (!enabled) return succeed(state, [event(state, "STEWARD_AUTOMATION_CHANGED", { enabled })]);
  const emittedEvents: DomainEvent[] = [event(state, "STEWARD_AUTOMATION_CHANGED", { enabled })];
  syncStewards(state, emittedEvents); processStewardAssignments(state, emittedEvents);
  return succeed(state, emittedEvents);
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
  const state = (save as SaveGame).state; assertInvariants(state); return state;
}
