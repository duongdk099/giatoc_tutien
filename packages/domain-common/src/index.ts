export type Brand<T, Name extends string> = T & { readonly __brand: Name };
export type CharacterId = Brand<string, "CharacterId">;
export type FamilyId = Brand<string, "FamilyId">;
export type ActivityInstanceId = Brand<string, "ActivityInstanceId">;

export const characterId = (value: string) => value as CharacterId;
export const familyId = (value: string) => value as FamilyId;

export type Gender = "male" | "female";
export type CharacterStatus = "alive" | "dead" | "departed";
export type FoodResource = "fruit" | "meat" | "rice";
export type Occupation = "farmer" | "teacher" | "trader";
export type OccupationAssignmentSource = "manual" | "steward";
/** How much authority the player delegates to the leader and steward. */
export type GovernanceMode = "manual" | "assisted" | "full_autonomy";
export type FamilyStrategy = "survival" | "prosperity" | "education" | "martial";
export type FamilyProjectId = "farmland" | "caravan" | "academy" | "training_ground" | "housing" | "clinic";
export type SupportSupplyId = "medicine" | "books" | "training_gear" | "farm_tools" | "body_tonics";
export type MartialArtDifficulty = "easy" | "medium" | "hard" | "brutal";
export type MartialArtStage = "untrained" | "novice" | "knowledgeable" | "proficient" | "expert";
export type MartialRank = "ordinary" | "body_tempering" | "bone_strengthening" | "strongman" | "hero" | "national_champion" | "grandmaster" | "great_grandmaster" | "martial_saint" | "human_immortal";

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
  day: number;
  totalDays: number;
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
  occupation?: Occupation;
  occupationSource?: OccupationAssignmentSource;
  householdRole: "clan_member" | "servant";
  servantEmployment?: ServantEmployment;
  workLearning: WorkLearningState;
  contributionPoints: number;
  educationGrantPoints: number;
  martialArtProgress: Record<string, MartialArtProgress>;
  martialRank: MartialRank;
  martialTrainingArtId?: string;
  martialRetreat?: { targetRank: MartialRank; remainingDays: number };
  martialSearch?: { remainingDays: number };
  bodyTraining?: boolean;
  healthConditions: HealthCondition[];
  status: CharacterStatus;
  flags: Record<string, boolean>;
  metadata: Record<string, unknown>;
}

export interface WorkLearningState {
  farmHealthProgress: number;
  farmIntelligenceProgress: number;
  farmHealthBreakthroughMonths: number;
  tradeIntelligenceProgress: number;
  tradeHealthProgress: number;
  bodyTrainingDays: number;
  tradeIntelligenceBreakthroughMonths: number;
  martialPracticeDays: number;
  martialBreakthroughDays: number;
}

export interface MartialArtDefinition {
  id: string;
  name: string;
  difficulty: MartialArtDifficulty;
  description: string;
}

export interface MartialArtProgress {
  artId: string;
  stage: MartialArtStage;
  practicePoints: number;
}

export interface ServantEmployment {
  hiredAtMonth: number;
  hiringPrice: number;
  unpaidWageMonths: number;
  citizenshipRequestStatus: "none" | "pending" | "rejected";
  citizenshipRequestedAtMonth?: number;
}

export interface SharedWarehouseState {
  fruit: number;
  meat: number;
  rice: number;
  fruitSeeds: number;
}

export interface TeachingAssignment {
  teacherId: CharacterId;
  studentId: CharacterId;
  /** Months of exam preparation for each attribute before crossing a multiple of ten. */
  literatureProgress: number;
  martialProgress: number;
  intelligenceExamPreparation: number;
  martialExamPreparation: number;
}

export interface FamilyState {
  id: FamilyId;
  name: string;
  founderId: CharacterId;
  leaderId: CharacterId;
  /** Present when intelligence and martial leadership are shared. */
  coLeaderId?: CharacterId;
  stewardId?: CharacterId;
  coStewardId?: CharacterId;
  stewardAutomationEnabled: boolean;
  /** Kept in sync with governanceMode for compatibility with existing saves and UI. */
  governanceMode: GovernanceMode;
  /** The leader's standing policy. It guides the steward when autonomy is enabled. */
  activeStrategy: FamilyStrategy;
  /** A bounded, player-visible record of autonomous decisions. */
  decisionLog: FamilyDecision[];
  contributionTreasury: number;
  projects: Record<FamilyProjectId, number>;
  activeSupplies: Partial<Record<SupportSupplyId, number>>;
  reputation: number;
  prestige: number;
  morality: number;
  treasury: number;
  food: number;
  warehouse: SharedWarehouseState;
  medicine: number;
  influence: number;
  information: number;
  flags: Record<string, boolean>;
}

export interface FamilyDecision {
  month: number;
  day: number;
  decidedBy: "leader" | "steward";
  action: string;
  reason: string;
  characterIds?: CharacterId[];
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
  teachingAssignments: TeachingAssignment[];
  martialArts: Record<string, MartialArtDefinition>;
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

export type GameCommand =
  | { type: "ADVANCE_TIME"; months: number }
  | { type: "ADVANCE_DAYS"; days: number }
  | { type: "SET_OCCUPATION"; characterId: CharacterId; occupation?: Occupation }
  | { type: "SET_ALL_OCCUPATIONS"; occupation: "farmer" | "trader" }
  | { type: "SET_STEWARD_AUTOMATION"; enabled: boolean }
  | { type: "SET_GOVERNANCE_MODE"; mode: GovernanceMode }
  | { type: "SET_FAMILY_STRATEGY"; strategy: FamilyStrategy }
  | { type: "BUILD_FAMILY_PROJECT"; projectId: FamilyProjectId }
  | { type: "BUY_SUPPORT_SUPPLY"; supplyId: SupportSupplyId; characterId?: CharacterId }
  | { type: "HIRE_SERVANT"; price: number }
  | { type: "DECIDE_SERVANT_CITIZENSHIP"; characterId: CharacterId; accept: boolean }
  | { type: "PRACTICE_MARTIAL_ART"; characterId: CharacterId; martialArtId: string; days: number }
  | { type: "START_MARTIAL_BREAKTHROUGH"; characterId: CharacterId }
  | { type: "SEARCH_MARTIAL_ART"; characterId: CharacterId }
  | { type: "START_TEACHING"; teacherId: CharacterId; studentId: CharacterId }
  | { type: "STOP_TEACHING"; studentId: CharacterId }
  | { type: "SELL_FOOD"; characterId: CharacterId; resource: FoodResource; amount: number };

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
