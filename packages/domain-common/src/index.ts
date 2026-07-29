export type Brand<T, Name extends string> = T & { readonly __brand: Name };
export type CharacterId = Brand<string, "CharacterId">;
export type FamilyId = Brand<string, "FamilyId">;
export type ActivityInstanceId = Brand<string, "ActivityInstanceId">;
export type IntelId = Brand<string, "IntelId">;

export const characterId = (value: string) => value as CharacterId;
export const familyId = (value: string) => value as FamilyId;
export const activityId = (value: string) => value as ActivityInstanceId;

export type Gender = "male" | "female";
export type CharacterStatus = "alive" | "dead" | "departed";
export type Occupation = "farmer" | "teacher" | "trader" | "scholar" | "physician" | "trainer" | "artisan" | "cultivator";
export type OccupationAssignmentSource = "manual" | "steward" | "upbringing";
/** How much authority the player delegates to the leader and steward. */
export type GovernanceMode = "manual" | "assisted" | "full_autonomy";
export type FamilyStrategy = "survival" | "prosperity" | "education" | "martial";
export type FamilyExpertiseId = "agriculture" | "commerce" | "education";
export type FamilyVocationalId = "scholarship" | "wellness" | "martial_instruction" | "craftsmanship";
export type FamilyProjectId = "farmland" | "caravan" | "academy" | "training_ground" | "martial_hall" | "housing" | "clinic";
export type FamilyResearchId = "agriculture" | "wellness" | "martial";
export type FamilyAssetId = "wooden_training_array" | "medicine_chamber" | "martial_library";
export type SupportSupplyId = "medicine" | "books" | "training_gear" | "farm_tools" | "body_tonics";
export type MartialArtDifficulty = "easy" | "medium" | "hard" | "brutal";
export type MartialArtStage = "untrained" | "novice" | "knowledgeable" | "proficient" | "expert";
export type MartialRank = "ordinary" | "body_tempering" | "bone_strengthening" | "strongman" | "hero" | "national_champion" | "grandmaster" | "great_grandmaster" | "martial_saint" | "human_immortal";
export type SpiritualAptitude = "none" | "faint" | "low" | "medium" | "high";
export type CultivationRealm = "mortal" | "awakening" | "qi_sensing" | "qi_refining" | "foundation_establishment";
export type CultivationDuty = "cultivate" | "guard" | "teach" | "spirit_farming" | "sect_service" | "conceal";
export type CultivationAffiliation = "clan" | "sect";
export type ImmortalIntelStatus = "rumor" | "lead" | "verified" | "false" | "expired" | "resolved";
export type ImmortalRumorTruth = "scam" | "spirit_herb" | "ancient_trace" | "wandering_cultivator" | "sect_envoy";
export type InvestigationApproach = "inquire" | "purchase" | "track" | "decode";
export type WorldFactionKind = "martial_clan" | "immortal_clan";
export type WorldEncounterKind = "discovery" | "exchange" | "rivalry" | "alliance" | "warning" | "rescue";
export type PolityEra = "prosperity" | "militarization" | "corruption" | "succession" | "fragmentation" | "restoration";
export type PoliticalStance = "compliant" | "mercantile" | "martial" | "independent";
export type ActivityType = "escort_caravan" | "investigate" | "hire_outsider";
export type ActivityStatus = "active" | "completed" | "failed" | "cancelled";
export type OutsiderSpecialty = "merchant" | "detective" | "guide" | "martial_trainer";
export type ResourceId = "treasury" | "food" | "medicine" | "influence" | "information" | "reputation" | "prestige" | "contribution";
export type RunOriginId = "balanced" | "exiled_branch" | "fallen_martial_hall" | "merchant_debt" | "healer_lineage" | "frontier_settlers";
export type LegacyObjectiveId = "survive_century" | "martial_house" | "merchant_league" | "healer_legacy" | "immortal_foothold";
export type DoctrineId = "survival_first" | "honor_bound" | "profit_seeking" | "scholar_gentry" | "martial_supremacy" | "merciful_house";
export type CharacterPersonality = "diligent" | "brave" | "cautious" | "studious" | "loyal" | "lucky" | "honest" | "ambitious" | "greedy" | "proud" | "compassionate";
export type CharacterAmbition = "security" | "wealth" | "martial_glory" | "scholarship" | "healing" | "wanderlust" | "immortality" | "family";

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
  /** Optional content-facing label; old saves only have the id/severity pair. */
  name?: string;
  source?: "disease" | "accident" | "activity" | "combat" | "dao";
  treated?: boolean;
}

export interface PregnancyState {
  fatherId: CharacterId;
  conceivedAtMonth: number;
  dueAtMonth: number;
  /** Complications are deterministic state, not a second birth roll. */
  risk: number;
  prenatalCare: number;
}

export interface CharacterState {
  id: CharacterId;
  familyId: FamilyId;
  identity: CharacterIdentity;
  attributes: CharacterAttributes;
  skills: CharacterSkills;
  traits: string[];
  personality?: CharacterPersonality;
  ambition?: CharacterAmbition;
  stress?: number;
  personalRequest?: CharacterRequestState;
  parents: CharacterId[];
  children: CharacterId[];
  /** All current active spouses. spouseId remains as a legacy primary-spouse alias for old clients. */
  spouseIds: CharacterId[];
  spouseId?: CharacterId;
  occupation?: Occupation;
  occupationSource?: OccupationAssignmentSource;
  householdRole: "clan_member" | "servant";
  servantEmployment?: ServantEmployment;
  workLearning: WorkLearningState;
  contributionPoints: number;
  totalContributionPoints?: number;
  educationGrantPoints: number;
  martialArtProgress: Record<string, MartialArtProgress>;
  martialRank: MartialRank;
  /** Hidden until the clan obtains and uses a spiritual aptitude test. */
  spiritualAptitude: SpiritualAptitude;
  spiritualAptitudeRevealed: boolean;
  cultivation?: CultivationState;
  martialTrainingArtId?: string;
  martialRetreat?: { targetRank: MartialRank; remainingDays: number };
  martialSearch?: { remainingDays: number; treasuryLevel?: number };
  /** A macro off-site journey for high-rank martial artists. */
  martialJourney?: { kind: "pilgrimage" | "expedition" | "rivalry"; remainingDays: number; expense: number; quality: number };
  bodyTraining?: boolean;
  healthConditions: HealthCondition[];
  pregnancy?: PregnancyState;
  /** General activities use this optional index instead of overloading occupation. */
  currentActivityId?: ActivityInstanceId;
  status: CharacterStatus;
  flags: Record<string, boolean>;
  metadata: Record<string, unknown>;
}

export interface CharacterRequestState {
  id: string;
  ambition: CharacterAmbition;
  /** A repeated ambition becomes a visible multi-step personal arc. */
  chain?: string;
  step?: number;
  title: string;
  description: string;
  createdAtMonth: number;
  expiresAtMonth: number;
  status: "pending" | "supported" | "rejected" | "expired";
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
  /** A discovered manual enriches the clan library even when nobody practices it directly. */
  heritage?: "body" | "technique" | "breakthrough" | "inheritance";
}

export interface CultivationState {
  realm: CultivationRealm;
  /** Qi-refining uses layers 1–9; earlier realms remain at layer 0. */
  layer: number;
  progress: number;
  duty: CultivationDuty;
  affiliation: CultivationAffiliation;
  stability: number;
  shortageMonths: number;
  daoInjuryMonths: number;
  breakthrough?: { targetRealm: CultivationRealm; targetLayer: number; remainingDays: number; cost: number; risk: number };
}

export interface MartialArtProgress {
  artId: string;
  stage: MartialArtStage;
  practicePoints: number;
}

export interface ServantEmployment {
  hiredAtMonth: number;
  hiringPrice: number;
  /** Martial retainers receive rank-scaled wages; ordinary household servants remain at one money. */
  monthlyWage?: number;
  contractKind?: "household" | "martial_retainer";
  unpaidWageMonths: number;
  citizenshipRequestStatus: "none" | "pending" | "rejected";
  citizenshipRequestedAtMonth?: number;
}

export interface TeachingAssignment {
  teacherId: CharacterId;
  studentId: CharacterId;
  /** Adults who earned this privilege keep their day job and pay personal contribution points each month. */
  concurrentWorkMultiplier?: number;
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
  origin?: RunOriginId;
  objective?: LegacyObjectiveId;
  politicalStance?: PoliticalStance;
  doctrines?: DoctrineId[];
  legacyScore?: number;
  /** Memory shared by origin content and future faction content. */
  rivalClan?: { name: string; pressure: number; lastChallengeMonth: number; relation?: number; victories?: number; concessions?: number; grudges?: number };
  eventDirector?: { threatClock: number; opportunityClock: number; lastRequestMonth: number; requestMomentum?: number };
  /** Full Autonomy uses commitment windows instead of changing policy at every threshold crossing. */
  autonomousStrategySinceMonth?: number;
  /** Persistent elite target prevents short policy changes from resetting all high-rank progress. */
  autonomousMartialFocusId?: CharacterId;
  /** Persistent breakthrough target reserves spirit food until the selected attempt is funded. */
  autonomousCultivationFocusId?: CharacterId;
  /** A bounded, player-visible record of autonomous decisions. */
  decisionLog: FamilyDecision[];
  /** Deterministic annual telemetry used by the UI; it never affects simulation rules or RNG. */
  analytics: FamilyAnalyticsState;
  /** Permanent institutional knowledge accumulated through productive work across generations. */
  expertise: Record<FamilyExpertiseId, FamilyExpertiseTrackState>;
  /** Long-term institutional traditions built by specialist occupations. */
  vocationalTraditions: Record<FamilyVocationalId, FamilyExpertiseTrackState>;
  /** Milestones that remain useful after the people who established them have died. */
  lineage: { highestMartialRank: MartialRank };
  contributionTreasury: number;
  projects: Record<FamilyProjectId, number>;
  activeSupplies: Partial<Record<SupportSupplyId, number>>;
  research: {
    active?: FamilyResearchId;
    tracks: Record<FamilyResearchId, { xp: number; totalXp: number; level: number }>;
    selectionSource?: "manual" | "autonomous";
    focusSinceMonth?: number;
  };
  assets: Partial<Record<FamilyAssetId, true>>;
  /** Settled branch estates that permanently expand the clan's economic base. */
  branchEstates: number;
  martialTournament?: { remainingDays: number; expense: number; quality: number; participantIds: CharacterId[] };
  lastMartialTournamentMonth?: number;
  jianghuExpedition?: { kind: "suppress_bandits" | "contend" | "escort"; remainingDays: number; expense: number; quality: number; participantIds: CharacterId[] };
  lastJianghuExpeditionMonth?: number;
  ceremonyUntilMonth?: number;
  lastCeremonyMonth?: number;
  reputation: number;
  prestige: number;
  morality: number;
  treasury: number;
  /** Ordinary household rations. One unit feeds one ordinary living person for one month. */
  food: number;
  /** Cultivation-grade provisions. Dormant until the immortal-path module unlocks production and allocation. */
  spiritFood: number;
  /** Prevents autonomous hiring from reacting repeatedly to a transient monthly labor gap. */
  lastServantHireMonth?: number;
  /** Martial retainers use a separate, slower recruitment market. */
  lastMartialRetainerHireMonth?: number;
  medicine: number;
  influence: number;
  information: number;
  /** Dynamic market and cash-flow accounting. Optional only for pre-v14 saves. */
  economy?: FamilyEconomyState;
  flags: Record<string, boolean>;
  immortalPath: ImmortalPathState;
}

export interface FamilyEconomyState {
  market: { foodPrice: number; volatility: number; lastUpdatedMonth: number };
  monthlyIncome: number;
  monthlyExpenses: number;
  /** Last settled month's non-trade income; accruedOutsideIncome is in-flight. */
  outsideIncome: number;
  accruedOutsideIncome?: number;
  bankrupt: boolean;
  bankruptcyCount: number;
  lastSettlementMonth: number;
}

export interface FamilyAnalyticsState {
  /** Old saves begin tracking at migration time instead of inventing historical values. */
  trackingSinceMonth: number;
  /** At most one snapshot per simulated year, bounded by the simulation core. */
  annual: FamilyAnnualSnapshot[];
}

export interface FamilyAnnualSnapshot {
  year: number;
  month: number;
  population: number;
  clanMembers: number;
  servants: number;
  children: number;
  capacity: number;
  treasury: number;
  food: number;
  foodMonths: number;
  spiritFood: number;
  contributionTreasury: number;
  wages: number;
  reputation: number;
  prestige: number;
  martialPeak: MartialRank;
  cultivationPeak?: { realm: CultivationRealm; layer: number };
  visibility: number;
  favor: number;
}

export interface ImmortalPathState {
  unlocked: boolean;
  aptitudeTestingUnlocked: boolean;
  initiationMethodUnlocked: boolean;
  spiritFieldLevel: number;
  favor: number;
  visibility: number;
  legacy: number;
  contactName?: string;
  contactKind?: "wandering_cultivator" | "sect_envoy" | "ancient_legacy";
  lastRumorMonth?: number;
  lastThreatMonth?: number;
  /** Clan-wide immortal rites share a cadence so they remain strategic interventions, not spam actions. */
  lastRitualMonth?: number;
  /** Dedicated stream prevents immortal choices from perturbing births, deaths and martial rolls. */
  rng?: RandomState;
}

export type ImmortalRitualId = "veil_heaven" | "bless_harvest" | "dao_communion";

export interface ImmortalIntelState {
  id: IntelId;
  title: string;
  description: string;
  source: "trade" | "scholar" | "jianghu" | "fortune";
  reliability: number;
  detailLevel: number;
  freshness: number;
  status: ImmortalIntelStatus;
  truth: ImmortalRumorTruth;
  difficulty: number;
  discoveredAtMonth: number;
  expiresAtMonth: number;
  investigationCount: number;
}

export interface ImmortalInvestigationState {
  intelId: IntelId;
  investigatorId: CharacterId;
  approach: InvestigationApproach;
  investment: number;
  remainingDays: number;
}

export interface ActivityInstance {
  id: ActivityInstanceId;
  type: ActivityType;
  familyId: FamilyId;
  participantIds: CharacterId[];
  startedAtMonth: number;
  expectedCompletionMonth: number;
  progress: number;
  status: ActivityStatus;
  investment: number;
  context: Record<string, unknown>;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  /** Locale-neutral presentation data. The legacy text fields remain for old saves. */
  labelText?: LocalizedText;
  descriptionText?: LocalizedText;
  effects: EffectDefinition[];
}

/**
 * A player-facing text token stored by the simulation without choosing a
 * language. Renderers resolve it through their own locale catalog.
 */
export interface LocalizedText {
  key: string;
  values?: Record<string, string | number | boolean>;
}

export interface PendingEvent {
  id: string;
  definitionId: string;
  title: string;
  description: string;
  /** Locale-neutral content for new events; title/description support old saves. */
  titleText?: LocalizedText;
  descriptionText?: LocalizedText;
  createdAtMonth: number;
  choices: EventChoice[];
  context: Record<string, unknown>;
}

export interface EventRuntimeState {
  pendingEvents: PendingEvent[];
  occurrenceCounts: Record<string, number>;
  cooldownUntil: Record<string, number>;
}

export type EffectDefinition =
  | { type: "CHANGE_RESOURCE"; resource: ResourceId; amount: number }
  | { type: "CHANGE_REPUTATION"; amount: number }
  | { type: "CHANGE_CHARACTER_ATTRIBUTE"; characterId: CharacterId; attribute: keyof CharacterAttributes; amount: number }
  | { type: "HEAL_CHARACTER"; characterId: CharacterId; amount: number }
  | { type: "INJURE_CHARACTER"; characterId: CharacterId; severity: number; name?: string }
  | { type: "SET_FLAG"; scope: "game" | "family" | "character"; key: string; value: boolean; characterId?: CharacterId };

export interface FamilyExpertiseTrackState {
  /** Progress retained toward the next level. */
  xp: number;
  level: number;
  /** Lifetime total used for reports even when level-ups consume progress XP. */
  totalXp: number;
}

export interface FamilyDecision {
  month: number;
  day: number;
  decidedBy: "leader" | "steward";
  action: string;
  actionText?: LocalizedText;
  reason: string;
  reasonText?: LocalizedText;
  characterIds?: CharacterId[];
}

export interface HistoryEntry {
  id: string;
  month: number;
  category: "birth" | "death" | "marriage" | "succession" | "major_event";
  title: string;
  titleText?: LocalizedText;
  description: string;
  descriptionText?: LocalizedText;
  characterIds?: CharacterId[];
  familyIds?: FamilyId[];
  importance: 1 | 2 | 3 | 4 | 5;
}

export interface MarriageState {
  id: string;
  spouseIds: [CharacterId, CharacterId];
  startedAtMonth: number;
  /** An additional household suite is required for this marriage. */
  requiresFamilySuite: boolean;
  endedAtMonth?: number;
}

export interface WorldRegionState {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  danger: number;
  prosperity: number;
  polityId?: string;
}

export interface WorldPolityState {
  id: string;
  name: string;
  dynasty: string;
  rulerName: string;
  capitalRegionId: string;
  era: PolityEra;
  stability: number;
  taxRate: number;
  commerceModifier: number;
  martialPolicy: "restrict" | "neutral" | "encourage";
  immortalPolicy: "ignore" | "watch" | "suppress";
  atWar: boolean;
  lastTransitionMonth: number;
}

export interface WorldFactionState {
  id: string;
  name: string;
  kind: WorldFactionKind;
  regionId: string;
  specialty: string;
  power: number;
  secrecy: number;
  discovered: boolean;
  relation: number;
  traits: string[];
  discoveredAtMonth?: number;
  lastInteractionMonth?: number;
}

export interface WorldEncounterState {
  id: string;
  month: number;
  factionId: string;
  kind: WorldEncounterKind;
  title: string;
  description: string;
  outcome: "positive" | "neutral" | "negative";
  characterIds: CharacterId[];
}

export interface WorldState {
  regions: WorldRegionState[];
  polities?: Record<string, WorldPolityState>;
  factions: Record<string, WorldFactionState>;
  encounters: WorldEncounterState[];
  rng: RandomState;
}

export type PersonalActionType = "work" | "martial_training" | "cultivate" | "socialize" | "investigate" | "travel" | "rest";
export type PersonalEventKind = "martial_challenge" | "clan_dispute" | "merchant_offer" | "bandit_road" | "spirit_trace" | "hidden_healer";

export interface PersonalActionState {
  type: PersonalActionType;
  startedAtDay: number;
  remainingDays: number;
  totalDays: number;
  targetRegionId?: string;
}

export interface PersonalEventChoice {
  id: string;
  label: string;
  description: string;
}

export interface PendingPersonalEvent {
  id: string;
  kind: PersonalEventKind;
  title: string;
  description: string;
  characterId: CharacterId;
  regionId: string;
  createdAtDay: number;
  choices: PersonalEventChoice[];
}

export interface PersonalJournalEntry {
  id: string;
  day: number;
  characterId: CharacterId;
  title: string;
  description: string;
  outcome: "positive" | "neutral" | "negative";
}

export interface PlayerPerspectiveState {
  mode: "family" | "character";
  controlledCharacterId?: CharacterId;
  locationId: string;
  action?: PersonalActionState;
  pendingEvent?: PendingPersonalEvent;
  journal: PersonalJournalEntry[];
  rng: RandomState;
}

export interface GameState {
  meta: GameMetaState;
  clock: GameClockState;
  rng: RandomState;
  playerFamilyId: FamilyId;
  families: Record<FamilyId, FamilyState>;
  characters: Record<CharacterId, CharacterState>;
  marriages: MarriageState[];
  history: HistoryEntry[];
  teachingAssignments: TeachingAssignment[];
  martialArts: Record<string, MartialArtDefinition>;
  immortalIntels: Record<IntelId, ImmortalIntelState>;
  immortalInvestigations: ImmortalInvestigationState[];
  activities: Record<ActivityInstanceId, ActivityInstance>;
  events: EventRuntimeState;
  world: WorldState;
  perspective: PlayerPerspectiveState;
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
  | { type: "ENTER_CHARACTER"; characterId: CharacterId }
  | { type: "LEAVE_CHARACTER" }
  | { type: "START_PERSONAL_ACTION"; action: PersonalActionType; targetRegionId?: string }
  | { type: "CANCEL_PERSONAL_ACTION" }
  | { type: "RESPOND_PERSONAL_EVENT"; choiceId: string }
  | { type: "SET_OCCUPATION"; characterId: CharacterId; occupation?: Occupation }
  | { type: "SET_ALL_OCCUPATIONS"; occupation: "farmer" | "trader" }
  | { type: "SET_STEWARD_AUTOMATION"; enabled: boolean }
  | { type: "SET_GOVERNANCE_MODE"; mode: GovernanceMode }
  | { type: "SET_FAMILY_STRATEGY"; strategy: FamilyStrategy }
  | { type: "SET_LEGACY_OBJECTIVE"; objective: LegacyObjectiveId }
  | { type: "SET_POLITICAL_STANCE"; stance: PoliticalStance }
  | { type: "ADOPT_DOCTRINE"; doctrine: DoctrineId }
  | { type: "DROP_DOCTRINE"; doctrine: DoctrineId }
  | { type: "RESPOND_CHARACTER_REQUEST"; characterId: CharacterId; support: boolean }
  | { type: "BUILD_FAMILY_PROJECT"; projectId: FamilyProjectId }
  | { type: "SET_RESEARCH_FOCUS"; researchId: FamilyResearchId }
  | { type: "BUY_FAMILY_ASSET"; assetId: FamilyAssetId }
  | { type: "BUY_SUPPORT_SUPPLY"; supplyId: SupportSupplyId; characterId?: CharacterId }
  | { type: "HIRE_SERVANT"; price: number }
  | { type: "HIRE_MARTIAL_RETAINER"; rank: MartialRank }
  | { type: "DECIDE_SERVANT_CITIZENSHIP"; characterId: CharacterId; accept: boolean }
  | { type: "PRACTICE_MARTIAL_ART"; characterId: CharacterId; martialArtId: string; days: number }
  | { type: "START_MARTIAL_BREAKTHROUGH"; characterId: CharacterId }
  | { type: "SEARCH_MARTIAL_ART"; characterId: CharacterId }
  | { type: "START_IMMORTAL_INVESTIGATION"; intelId: IntelId; investigatorId: CharacterId; approach: InvestigationApproach; investment: number }
  | { type: "CONTACT_IMMORTAL_OPPORTUNITY"; intelId: IntelId; representativeId: CharacterId; approach: "respectful" | "gift" | "service" }
  | { type: "TEST_SPIRITUAL_APTITUDE"; characterId: CharacterId }
  | { type: "START_CULTIVATION"; characterId: CharacterId; affiliation: CultivationAffiliation }
  | { type: "SET_CULTIVATION_DUTY"; characterId: CharacterId; duty: CultivationDuty }
  | { type: "START_CULTIVATION_BREAKTHROUGH"; characterId: CharacterId }
  | { type: "PERFORM_IMMORTAL_RITUAL"; ritualId: ImmortalRitualId; officiantId: CharacterId }
  | { type: "BUILD_SPIRIT_FIELD" }
  | { type: "START_TEACHING"; teacherId: CharacterId; studentId: CharacterId }
  | { type: "STOP_TEACHING"; studentId: CharacterId }
  | { type: "SELL_FOOD"; characterId: CharacterId; amount: number }
  | { type: "START_ACTIVITY"; activityType: ActivityType; participantIds: CharacterId[]; investment?: number; target?: string; specialty?: OutsiderSpecialty }
  | { type: "ASSIGN_ACTIVITY"; activityId: ActivityInstanceId; participantIds: CharacterId[] }
  | { type: "CANCEL_ACTIVITY"; activityId: ActivityInstanceId }
  | { type: "RESOLVE_EVENT"; eventId: string; choiceId: string };

export interface GameReport {
  title: string;
  titleText?: LocalizedText;
  lines: string[];
  lineTexts?: LocalizedText[];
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
