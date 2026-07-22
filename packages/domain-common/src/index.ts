export type Brand<T, Name extends string> = T & { readonly __brand: Name };
export type CharacterId = Brand<string, "CharacterId">;
export type FamilyId = Brand<string, "FamilyId">;
export type ActivityInstanceId = Brand<string, "ActivityInstanceId">;

export const characterId = (value: string) => value as CharacterId;
export const familyId = (value: string) => value as FamilyId;

export type Gender = "male" | "female";
export type CharacterStatus = "alive" | "dead";

export interface RandomState {
  seed: string;
  cursor: number;
  internalState: number[];
}

export interface GameMetaState {
  saveId: string;
  saveName: string;
  schemaVersion: number;
  gameVersion: string;
  seed: string;
  difficulty: "normal";
  createdAt: string;
  updatedAt: string;
  enabledModules: string[];
}

export interface GameClockState {
  year: number;
  month: number;
  totalMonths: number;
  eraName?: string;
}

export interface CharacterIdentity {
  firstName: string;
  familyName: string;
  gender: Gender;
  generation: number;
  birthMonth: number;
  deathMonth?: number;
}

export interface CharacterAttributes {
  health: number;
  intelligence: number;
  martialTalent: number;
  social: number;
  luck: number;
  loyalty: number;
}

export interface CharacterSkills {
  literacy: number;
  martialArts: number;
  commerce: number;
  teaching: number;
  investigation: number;
  medicine: number;
}

export interface HealthCondition {
  id: "illness" | "injury";
  severity: number;
  remainingMonths: number;
}

export interface CharacterState {
  id: CharacterId;
  familyId: FamilyId;
  identity: CharacterIdentity;
  attributes: CharacterAttributes;
  skills: CharacterSkills;
  traits: string[];
  parents: CharacterId[];
  children: CharacterId[];
  spouseId?: CharacterId;
  healthConditions: HealthCondition[];
  status: CharacterStatus;
  flags: Record<string, boolean>;
  metadata: Record<string, unknown>;
}

export interface FamilyState {
  id: FamilyId;
  name: string;
  founderId: CharacterId;
  leaderId: CharacterId;
  reputation: number;
  prestige: number;
  morality: number;
  treasury: number;
  food: number;
  medicine: number;
  influence: number;
  information: number;
  flags: Record<string, boolean>;
}

export interface HistoryEntry {
  id: string;
  month: number;
  category: "birth" | "death" | "marriage" | "succession" | "major_event";
  title: string;
  description: string;
  characterIds?: CharacterId[];
  familyIds?: FamilyId[];
  importance: 1 | 2 | 3 | 4 | 5;
}

export interface GameState {
  meta: GameMetaState;
  clock: GameClockState;
  rng: RandomState;
  playerFamilyId: FamilyId;
  families: Record<FamilyId, FamilyState>;
  characters: Record<CharacterId, CharacterState>;
  history: HistoryEntry[];
  gameOver?: { reason: "extinct"; month: number };
}

export interface BaseDomainEvent {
  id: string;
  type: string;
  occurredAtMonth: number;
  sourceModule: string;
}

export type DomainEvent = BaseDomainEvent & {
  payload: Record<string, unknown>;
};

export type GameCommand = { type: "ADVANCE_TIME"; months: number };

export interface GameReport {
  title: string;
  lines: string[];
}

export interface GameError { code: string; message: string }

export interface CommandResult {
  success: boolean;
  state: GameState;
  emittedEvents: DomainEvent[];
  reports: GameReport[];
  errors: GameError[];
}

export interface SaveGame {
  schemaVersion: number;
  gameVersion: string;
  state: GameState;
}
