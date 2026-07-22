import {
  characterId, familyId, type CharacterId, type CharacterState, type DomainEvent,
  type GameCommand, type GameState, type CommandResult, type FamilyState, type RandomState,
  type SaveGame,
} from "../../domain-common/src/index.js";

const YEAR_ZERO = 1;
const FAMILY_ID = familyId("pham-family");
const FIRST_NAMES_MALE = ["Đức Thành", "Văn Hưng", "Minh Sơn", "Quang Vũ", "Gia Bảo", "Hạo Nhiên", "Tuấn Kiệt", "Minh An"];
const FIRST_NAMES_FEMALE = ["Thị Lan", "Thị Mai", "Ngọc Hà", "Thanh Vân", "Bích Ngọc", "Thu Nguyệt", "Tú Anh", "Minh Châu"];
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
  parents?: CharacterId[];
}): CharacterState {
  return {
    id: characterId(input.id), familyId: FAMILY_ID,
    identity: { firstName: input.firstName, familyName: "Phạm", gender: input.gender, generation: input.generation, birthMonth: state.clock.totalMonths - input.age * 12 - int(state, 0, 11) },
    attributes: { health: int(state, 45, 85), intelligence: int(state, 35, 85), martialTalent: int(state, 25, 80), social: int(state, 30, 85), luck: int(state, 25, 80), loyalty: int(state, 55, 95) },
    skills: { literacy: int(state, 0, 55), martialArts: int(state, 0, 55), commerce: int(state, 0, 50), teaching: int(state, 0, 45), investigation: int(state, 0, 45), medicine: int(state, 0, 35) },
    traits: [pick(state, TRAITS)], parents: input.parents ?? [], children: [], healthConditions: [], status: "alive", flags: {}, metadata: {},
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
    clock: { year: YEAR_ZERO, month: 1, totalMonths: 0 }, rng: createRandomState(seed), playerFamilyId: FAMILY_ID, families: {} as Record<typeof FAMILY_ID, FamilyState>, characters: {}, history: [],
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
  marry(state, characterId("duc-thanh"), characterId("thi-lan")); marry(state, characterId("van-hung"), characterId("thi-mai")); marry(state, characterId("duc-binh"), characterId("thi-nguyet"));
  for (const child of ["van-hung", "minh-quan", "ngoc-ha"]) { state.characters[characterId(child)].parents = [characterId("duc-thanh"), characterId("thi-lan")]; for (const parent of ["duc-thanh", "thi-lan"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  for (const child of ["gia-bao", "thanh-van"]) { state.characters[characterId(child)].parents = [characterId("van-hung"), characterId("thi-mai")]; for (const parent of ["van-hung", "thi-mai"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  for (const child of ["tuan-kiet", "minh-chau"]) { state.characters[characterId(child)].parents = [characterId("duc-binh"), characterId("thi-nguyet")]; for (const parent of ["duc-binh", "thi-nguyet"]) state.characters[characterId(parent)].children.push(characterId(child)); }
  state.families[FAMILY_ID] = { id: FAMILY_ID, name: "Phạm gia", founderId: characterId("duc-thanh"), leaderId: characterId("duc-thanh"), reputation: 15, prestige: 5, morality: 55, treasury: 30, food: 60, medicine: 3, influence: 2, information: 0, flags: {} };
  history(state, "succession", "Phạm Đức Thành trở thành tộc trưởng", "Phạm Đức Thành dẫn dắt Phạm gia trong những năm đầu lập nghiệp tại huyện Nam Sơn.", [characterId("duc-thanh")], 4);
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
    const child = makeCharacter(state, { id, firstName: pick(state, gender === "male" ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE), gender, generation: Math.max(mother.identity.generation, father.identity.generation) + 1, age: 0, parents: [mother.id, father.id] });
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
    if (character.status === "dead") continue;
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
function processSuccession(state: GameState, events: DomainEvent[]): void {
  const family = state.families[FAMILY_ID]; const leader = state.characters[family.leaderId];
  if (leader?.status === "alive") return;
  const candidates = Object.values(state.characters).filter(c => isAdult(c, state.clock.totalMonths));
  if (!candidates.length) { state.gameOver = { reason: "extinct", month: state.clock.totalMonths }; history(state, "major_event", "Phạm gia tuyệt tự", "Không còn thành viên trưởng thành nào có thể duy trì gia tộc.", [], 5); events.push(event(state, "FAMILY_EXTINCT", {})); return; }
  candidates.sort((a, b) => (b.identity.generation - a.identity.generation) || (b.attributes.loyalty + b.attributes.intelligence - a.attributes.loyalty - a.attributes.intelligence) || (age(b, state.clock.totalMonths) - age(a, state.clock.totalMonths)));
  family.leaderId = candidates[0].id;
  history(state, "succession", `${nameOf(candidates[0])} trở thành tộc trưởng`, `${nameOf(candidates[0])} kế vị, trở thành tộc trưởng đời thứ ${candidates[0].identity.generation}.`, [candidates[0].id], 5);
  events.push(event(state, "FAMILY_LEADER_CHANGED", { characterId: candidates[0].id }));
}

function advanceOneMonth(input: GameState): { state: GameState; events: DomainEvent[] } {
  const state = clone(input); const events: DomainEvent[] = [];
  state.clock.totalMonths += 1; state.clock.month = ((state.clock.totalMonths % 12) + 1); state.clock.year = YEAR_ZERO + Math.floor(state.clock.totalMonths / 12);
  events.push(event(state, "MONTH_ADVANCED", { year: state.clock.year, month: state.clock.month }));
  processMarriages(state, events); processBirths(state, events); processDeaths(state, events); processSuccession(state, events);
  state.meta.updatedAt = new Date(state.clock.totalMonths * 30 * 86400000).toISOString();
  assertInvariants(state); return { state, events };
}

export function execute(state: GameState, command: GameCommand): CommandResult {
  if (command.type !== "ADVANCE_TIME" || !Number.isInteger(command.months) || command.months < 1 || command.months > 1200) return { success: false, state, emittedEvents: [], reports: [], errors: [{ code: "INVALID_COMMAND", message: "ADVANCE_TIME requires 1–1200 whole months." }] };
  let nextState = state; const emittedEvents: DomainEvent[] = [];
  for (let index = 0; index < command.months && !nextState.gameOver; index += 1) { const result = advanceOneMonth(nextState); nextState = result.state; emittedEvents.push(...result.events); }
  return { success: true, state: nextState, emittedEvents, reports: [{ title: `Năm ${nextState.clock.year}, tháng ${nextState.clock.month}`, lines: emittedEvents.filter(item => item.type !== "MONTH_ADVANCED").map(item => item.type) }], errors: [] };
}

export function assertInvariants(state: GameState): void {
  for (const character of Object.values(state.characters)) {
    if (!state.families[character.familyId]) throw new Error(`Character ${character.id} has no family.`);
    if (character.spouseId && state.characters[character.spouseId]?.spouseId !== character.id) throw new Error(`Spouse relationship is not mutual for ${character.id}.`);
    for (const parent of character.parents) if (!state.characters[parent]?.children.includes(character.id)) throw new Error(`Parent relation is not mutual for ${character.id}.`);
    for (const child of character.children) if (!state.characters[child]?.parents.includes(character.id)) throw new Error(`Child relation is not mutual for ${character.id}.`);
  }
  const family = state.families[state.playerFamilyId];
  if (!state.gameOver && family && state.characters[family.leaderId]?.status !== "alive") throw new Error("A living family must have a living leader.");
}

export function serializeSave(state: GameState): string { return JSON.stringify({ schemaVersion: 1, gameVersion: "0.1.0", state } satisfies SaveGame, null, 2); }
export function loadSave(json: string): GameState {
  const save: unknown = JSON.parse(json);
  if (!save || typeof save !== "object" || (save as Partial<SaveGame>).schemaVersion !== 1 || !(save as Partial<SaveGame>).state) throw new Error("Invalid save: expected schema version 1.");
  const state = (save as SaveGame).state; assertInvariants(state); return state;
}
