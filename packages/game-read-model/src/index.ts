import type {
  CharacterId, CharacterState, CultivationDuty, FamilyAnnualSnapshot, FamilyProjectId, GameCommand, GameState, ImmortalRitualId, MartialRank, Occupation, PersonalActionType,
} from "../../domain-common/src/index.js";
import {
  autonomousProjectPlan, cultivationBreakthroughQuote, cultivationInitiationQuote, familyProjectQuote, immortalRitualQuote,
} from "../../simulation-core/src/index.js";

export const MARTIAL_RANK_ORDER: MartialRank[] = [
  "ordinary", "body_tempering", "bone_strengthening", "strongman", "hero",
  "national_champion", "grandmaster", "great_grandmaster", "martial_saint", "human_immortal",
];

export const MARTIAL_RANK_NAMES: Record<MartialRank, string> = {
  ordinary: "Người thường", body_tempering: "Luyện Thân", bone_strengthening: "Cường Cốt",
  strongman: "Tráng Sĩ", hero: "Hào Kiệt", national_champion: "Quốc Sĩ",
  grandmaster: "Tông Sư", great_grandmaster: "Đại Tông Sư", martial_saint: "Võ Thánh",
  human_immortal: "Nhân Tiên",
};

export const OCCUPATION_NAMES: Record<Occupation, string> = {
  farmer: "Nông vụ", teacher: "Gia sư", trader: "Thương vụ", scholar: "Học giả",
  physician: "Dược sư", trainer: "Võ sư", artisan: "Thợ công", cultivator: "Võ bị",
};

export const DUTY_NAMES: Record<CultivationDuty, string> = {
  cultivate: "Chuyên tu", guard: "Trấn thủ", teach: "Truyền pháp", spirit_farming: "Chăm linh điền",
  sect_service: "Phụng sự tông môn", conceal: "Ẩn khí",
};

export const PERSONAL_ACTION_NAMES: Record<PersonalActionType, string> = {
  work: "Chuyên tâm làm việc", martial_training: "Khổ luyện võ đạo", cultivate: "Tĩnh tu",
  socialize: "Giao tế", investigate: "Điều tra", travel: "Du hành", rest: "Tĩnh dưỡng",
};

export const PROJECT_NAMES: Record<FamilyProjectId, string> = {
  farmland: "Ruộng đất", caravan: "Thương đội", academy: "Học đường", training_ground: "Võ trường",
  martial_hall: "Võ đường", housing: "Nhà ở", clinic: "Dược phòng",
};
export const APTITUDE_NAMES = {
  none: "Không có", faint: "Mỏng", low: "Thấp", medium: "Trung bình", high: "Cao",
} as const;

export function ageOf(person: CharacterState, month: number): number {
  return Math.max(0, Math.floor(((person.identity.deathMonth ?? month) - person.identity.birthMonth) / 12));
}

export function nameOf(person: CharacterState | undefined): string {
  return person ? `${person.identity.familyName} ${person.identity.firstName}` : "—";
}

export function martialTier(person: CharacterState): number {
  return Math.max(0, MARTIAL_RANK_ORDER.indexOf(person.martialRank));
}

export function cultivationPower(person: CharacterState): number {
  const cultivation = person.cultivation;
  if (!cultivation) return 0;
  if (cultivation.realm === "awakening") return .25;
  if (cultivation.realm === "qi_sensing") return 1;
  if (cultivation.realm === "qi_refining") return 1 + cultivation.layer;
  if (cultivation.realm === "foundation_establishment") return 15;
  return 0;
}

export function cultivationName(person: CharacterState): string {
  const cultivation = person.cultivation;
  if (!cultivation) return "Phàm nhân";
  if (cultivation.realm === "awakening") return "Khai linh";
  if (cultivation.realm === "qi_sensing") return "Dẫn Khí";
  if (cultivation.realm === "foundation_establishment") return "Trúc Cơ";
  return `Luyện Khí tầng ${cultivation.layer}`;
}

export function spiritFoodDemand(person: CharacterState): number {
  const cultivation = person.cultivation;
  if (!cultivation) return 0;
  const base = cultivation.realm === "awakening" || cultivation.realm === "qi_sensing" ? 1
    : cultivation.realm === "foundation_establishment" ? 20
      : cultivation.layer <= 3 ? 2 : cultivation.layer <= 6 ? 4 : 8;
  return cultivation.duty === "cultivate" ? Math.ceil(base * 1.5) : base;
}

export function housingCapacity(state: GameState): number {
  const family = state.families[state.playerFamilyId]; const level = family.projects.housing;
  return 60 + 10 * Math.min(level, 5) + 15 * Math.max(0, level - 5) + family.branchEstates * 30;
}

export function monthlyFoodDemand(state: GameState): number {
  return Object.values(state.characters).filter(person => person.status === "alive")
    .reduce((sum, person) => sum + 2 ** martialTier(person), 0);
}

export function selectGuardianAssessment(state: GameState) {
  const family = state.families[state.playerFamilyId];
  const guardians = Object.values(state.characters)
    .filter(person => person.status === "alive" && person.cultivation?.duty === "guard" && person.cultivation.affiliation === "clan" && !person.cultivation.breakthrough);
  const guardianPower = guardians.reduce((sum, person) => sum + cultivationPower(person), 0);
  const threatPower = family.immortalPath.visibility >= 25 ? Math.ceil(family.immortalPath.visibility / 20) : 0;
  const deficit = Math.max(0, threatPower - Math.floor(guardianPower));
  return {
    visibility: family.immortalPath.visibility, guardians, guardianPower, threatPower, deficit,
    estimatedMoneyLoss: deficit * 30, estimatedSpiritLoss: deficit * 3,
  };
}

export function selectFamilySummary(state: GameState) {
  const family = state.families[state.playerFamilyId];
  const living = Object.values(state.characters).filter(person => person.status === "alive");
  const foodDemand = monthlyFoodDemand(state);
  const pillar = [...living].sort((a, b) => martialTier(b) - martialTier(a) || b.skills.martialArts - a.skills.martialArts)[0];
  const cultivators = living.filter(person => person.cultivation);
  const strongestCultivator = [...cultivators].sort((a, b) => cultivationPower(b) - cultivationPower(a))[0];
  const servants = living.filter(person => person.householdRole === "servant");
  const wages = servants.reduce((sum, person) => sum + (person.servantEmployment?.monthlyWage ?? 1), 0);
  return {
    family, living, population: living.length, capacity: housingCapacity(state), foodDemand,
    foodMonths: family.food / Math.max(1, foodDemand), pillar, cultivators, strongestCultivator,
    servants, retainers: servants.filter(person => person.servantEmployment?.contractKind === "martial_retainer"),
    wages, guardian: selectGuardianAssessment(state),
  };
}

export function selectAutonomyAssessment(state: GameState) {
  const family = state.families[state.playerFamilyId];
  const living = Object.values(state.characters).filter(person => person.status === "alive");
  const officials = new Set([family.leaderId, family.coLeaderId, family.stewardId, family.coStewardId, family.autonomousMartialFocusId]);
  const idleAdults = living.filter(person => !person.cultivation && !person.occupation && !officials.has(person.id) && !person.bodyTraining && !person.martialTrainingArtId && ageOf(person, state.clock.totalMonths) >= 16);
  const strategyAgeMonths = Math.max(0, state.clock.totalMonths - (family.autonomousStrategySinceMonth ?? state.clock.totalMonths));
  const commitmentMonths = state.clock.totalMonths < 720 ? 36 : 60;
  return {
    strategyAgeMonths, commitmentMonths,
    strategyLockedMonths: Math.max(0, commitmentMonths - strategyAgeMonths),
    martialFocus: family.autonomousMartialFocusId ? state.characters[family.autonomousMartialFocusId] : undefined,
    cultivationFocus: family.autonomousCultivationFocusId ? state.characters[family.autonomousCultivationFocusId] : undefined,
    idleAdults,
  };
}

export function selectCharacterBenefits(state: GameState, id: CharacterId) {
  const person = state.characters[id];
  if (!person) return undefined;
  const power = cultivationPower(person); const cultivation = person.cultivation;
  if (!cultivation) return { person, power: 0, lines: [`Võ lực quy đổi: bậc ${martialTier(person)}.`] };
  const longevityOffset = cultivation.realm === "awakening" ? 15 : cultivation.realm === "qi_sensing" ? 40
    : cultivation.realm === "foundation_establishment" ? 260 : 55 + cultivation.layer * 12;
  const guardRevenue = 4 + power * 8;
  const teachingCapacity = cultivation.realm === "foundation_establishment" ? 5
    : cultivation.realm === "qi_refining" ? Math.min(3, Math.max(1, Math.ceil(cultivation.layer / 3)))
      : cultivation.realm === "qi_sensing" ? 1 : 0;
  const teachingRevenue = 3 + power * 4;
  const sectRevenue = 2 + power * 2;
  const sectSpiritSupport = Math.max(1, Math.ceil((spiritFoodDemand(person) - 1) * .4));
  return {
    person, power, longevityOffset, spiritDemand: spiritFoodDemand(person), guardRevenue,
    teachingCapacity, teachingRevenue, sectRevenue, sectSpiritSupport,
    lines: [
      `Sức mạnh tiên đạo ${power}.`,
      `Tiêu hao ${spiritFoodDemand(person)} linh thực/tháng với nhiệm vụ hiện tại.`,
      `Mốc tuổi thọ cộng thêm tương đương ${longevityOffset} năm.`,
      `Trấn thủ: ${power} phòng thủ, tối đa ${guardRevenue} tiền/tháng.`,
      `Truyền pháp: ${teachingCapacity} suất, tối đa ${teachingRevenue} tiền/tháng.`,
      `Phụng sự tông môn: ${sectRevenue} tiền + ${sectSpiritSupport} linh thực + 0,15 favor/tháng.`,
    ],
  };
}

const PROJECT_BLOCK_NAMES = {
  max_level: "Đã đạt cấp tối đa.",
  training_ground_required: "Cần Võ trường cấp 2.",
  martial_clan_member_required: "Cần một tộc nhân đạt Luyện Thân.",
  insufficient_funds: "Ngân quỹ chưa đủ.",
  insufficient_contribution: "Công đức gia tộc chưa đủ.",
  housing_policy_cap: "Nhà ở đã chạm trần thận trọng của Toàn quyền.",
  project_level_cap: "Quy mô dân số hoặc võ lực hiện tại chưa cần nâng công trình này thêm.",
  reserve_protected: "Xây lúc này sẽ xâm phạm quỹ an toàn.",
} as const;
function projectEffect(state: GameState, id: FamilyProjectId, level: number): string {
  if (id === "farmland") return `Sản lượng nông vụ +${level * 10}%.`;
  if (id === "caravan") return `Hiệu suất thương vụ +${level * 10}%, cầu thị trường +${level * 30}.`;
  if (id === "academy") return `Thêm ${level * 2} chỗ học, chất lượng nghiên cứu +${level * 5}%.`;
  if (id === "training_ground") return `Tốc độ thực hành võ học +${level * 10}%.`;
  if (id === "martial_hall") return level ? `Võ đường cấp ${level}: mở võ vụ, tài sản và nhân sự võ học.` : "Chưa có nguồn thu võ vụ.";
  if (id === "clinic") return `Giảm rủi ro tử vong theo hệ số bảo hộ cấp ${level}.`;
  const capacity = 60 + 10 * Math.min(level, 5) + 15 * Math.max(0, level - 5) + state.families[state.playerFamilyId].branchEstates * 30;
  return `Sức chứa ${capacity} người; ${level <= 5 ? level : 5 + (level - 5) * 2} gia thất.`;
}
export function selectProjectDevelopment(state: GameState) {
  const plan = autonomousProjectPlan(state);
  const plannedById = new Map(plan.candidates.map(item => [item.projectId, item]));
  const projects = (Object.keys(PROJECT_NAMES) as FamilyProjectId[]).map(projectId => {
    const quote = familyProjectQuote(state, projectId); const planned = plannedById.get(projectId);
    const nextLevel = quote.currentLevel + 1;
    const blockCode = planned?.autonomyBlockCode ?? quote.blockCode;
    return {
      ...quote, name: PROJECT_NAMES[projectId], currentEffect: projectEffect(state, projectId, quote.currentLevel),
      nextEffect: quote.maxLevel !== undefined && nextLevel > quote.maxLevel ? undefined : projectEffect(state, projectId, nextLevel),
      manualBlockReason: quote.blockCode ? PROJECT_BLOCK_NAMES[quote.blockCode] : undefined,
      autonomyPriority: planned?.priority, autonomyReason: planned?.reason,
      autonomyBlockReason: blockCode ? PROJECT_BLOCK_NAMES[blockCode] : undefined,
      canBuildAutonomously: planned?.canBuildAutonomously ?? false,
    };
  });
  return { ...plan, projects, next: plan.candidates.find(item => item.canBuildAutonomously) };
}

const INITIATION_BLOCK_NAMES = {
  path_locked: "Gia tộc chưa có pháp môn khai linh.",
  invalid_character: "Cần tộc nhân còn sống, từ 12 tuổi.",
  aptitude_unconfirmed: "Chưa xác nhận linh căn phù hợp.",
  already_cultivating: "Người này đã nhập đạo.",
  faint_requires_sponsor: "Linh căn Mỏng cần tông môn, hoặc lần chỉ dẫn đầu tiên của một tán tu.",
  insufficient_spirit_food: "Không đủ linh thực khai linh.",
  insufficient_favor: "Không đủ favor của tông môn.",
  sect_sponsorship_required: "Cơ duyên hiện tại không bảo chứng cho đệ tử tông môn.",
  teacher_required: "Tu tại gia đang thiếu suất Truyền pháp.",
} as const;
const BREAKTHROUGH_BLOCK_NAMES = {
  not_cultivator: "Không phải tu sĩ đang sống.",
  max_realm: "Đã đạt trần cảnh giới của phiên bản này.",
  already_breaking_through: "Đang bế quan phá cảnh.",
  dao_injury: "Còn đạo thương, chưa thể phá cảnh.",
  unstable: "Ổn định phải đạt ít nhất 50%.",
  progress_required: "Chưa đủ tiến độ tu luyện.",
  aptitude_ceiling: "Linh căn hiện tại không chống nổi cảnh giới kế tiếp.",
  foundation_support_required: "Trúc Cơ cần Linh điền cấp 3 hoặc hỗ trợ tông môn đủ mạnh.",
  insufficient_spirit_food: "Không đủ linh thực phá cảnh.",
} as const;
export function selectCultivationCandidates(state: GameState) {
  return Object.values(state.characters)
    .filter(person => person.status === "alive" && person.householdRole === "clan_member" && ageOf(person, state.clock.totalMonths) >= 12 && !person.cultivation)
    .map(person => {
      const clan = cultivationInitiationQuote(state, person.id, "clan");
      const sect = cultivationInitiationQuote(state, person.id, "sect");
      return {
        person, aptitudeName: person.spiritualAptitudeRevealed ? APTITUDE_NAMES[person.spiritualAptitude] : "Chưa thử",
        canTest: !person.spiritualAptitudeRevealed && state.families[state.playerFamilyId].immortalPath.aptitudeTestingUnlocked && state.families[state.playerFamilyId].spiritFood >= 1,
        testBlockReason: person.spiritualAptitudeRevealed ? "Đã thử linh căn." : state.families[state.playerFamilyId].spiritFood < 1 ? "Cần 1 linh thực." : undefined,
        clan: { ...clan, blockReason: clan.blockCode ? INITIATION_BLOCK_NAMES[clan.blockCode] : undefined },
        sect: { ...sect, blockReason: sect.blockCode ? INITIATION_BLOCK_NAMES[sect.blockCode] : undefined },
      };
    });
}
export function selectBreakthrough(state: GameState, id: CharacterId) {
  const quote = cultivationBreakthroughQuote(state, id);
  return { ...quote, blockReason: quote.blockCode ? BREAKTHROUGH_BLOCK_NAMES[quote.blockCode] : undefined };
}
export function selectImmortalJourney(state: GameState) {
  const family = state.families[state.playerFamilyId]; const intels = Object.values(state.immortalIntels);
  const hasIntel = intels.length > 0; const hasVerified = intels.some(intel => intel.status === "verified");
  const hasResolvedContact = Boolean(family.immortalPath.contactKind) || intels.some(intel => intel.status === "resolved");
  const hasTested = Object.values(state.characters).some(person => person.spiritualAptitudeRevealed);
  const hasCultivator = Object.values(state.characters).some(person => person.status === "alive" && person.cultivation);
  const completion = [hasIntel || family.immortalPath.unlocked, hasVerified || hasResolvedContact || family.immortalPath.unlocked, hasResolvedContact || family.immortalPath.unlocked, hasTested, hasCultivator];
  const labels = ["Tìm tiên tung", "Xác thực manh mối", "Kết tiên duyên", "Thử linh căn", "Khai linh nhập đạo"];
  const currentIndex = completion.findIndex(done => !done);
  const steps = labels.map((label, index) => ({ label, status: completion[index] ? "complete" as const : index === currentIndex ? "current" as const : "pending" as const }));
  const nextAction = family.immortalPath.unlocked
    ? !hasTested ? "Dùng linh thực thử linh căn cho tộc nhân từ 12 tuổi."
      : !hasCultivator ? "Chọn người có linh căn để khai linh tại gia hoặc vào tông môn."
        : "Duy trì linh thực, phân nhiệm vụ, tích tiến độ và phá cảnh."
    : family.immortalPath.contactKind === "ancient_legacy" ? "Cổ tích mới cho phép thử linh căn; tiếp tục tìm tán tu hoặc sứ giả để có pháp môn khai linh."
      : hasResolvedContact ? "Cơ duyên vừa qua chưa trao pháp môn khai linh; tiếp tục lần theo manh mối khác."
    : !hasIntel ? "Advance thời gian và phát triển thương nghiệp, học thuật hoặc giang hồ để xuất hiện tin tiên."
      : !hasVerified ? "Chọn người điều tra manh mối cho tới khi được xác thực."
        : "Chọn đại diện và cách tiếp xúc cơ hội đã xác thực.";
  return { steps, nextAction, currentIndex, hasIntel, hasVerified, hasResolvedContact, hasTested, hasCultivator };
}

const IMMORTAL_RITUAL_IDS: ImmortalRitualId[] = ["veil_heaven", "bless_harvest", "dao_communion"];
const IMMORTAL_RITUAL_COPY: Record<ImmortalRitualId, { name: string; domain: string; description: string; tradeoff: string }> = {
  veil_heaven: {
    name: "Tàng Thiên Mạc", domain: "Ẩn tiên",
    description: "Dùng linh lực và nhân tình tông môn che dấu khí cơ, hạ nguy cơ bị ngoại đạo chú ý.",
    tradeoff: "An toàn hơn nhưng chủ lễ hao ổn định và gia tộc mất favor.",
  },
  bless_harvest: {
    name: "Linh Vũ Ban Phúc", domain: "Tiên giáng phàm",
    description: "Dẫn linh vũ xuống ruộng phàm, cứu kho lương bằng tài nguyên vốn dành cho tu hành.",
    tradeoff: "Nuôi sống phàm nhân nhanh nhưng làm tiên khí hiển lộ.",
  },
  dao_communion: {
    name: "Đạo Đàn Cộng Minh", domain: "Truyền đạo",
    description: "Cho toàn bộ tu sĩ tại gia cùng cộng minh, đổi linh thực lấy lĩnh ngộ đồng loạt.",
    tradeoff: "Tiến cảnh nhanh nhưng tiêu favor, tăng hiển lộ và làm chủ lễ mệt mỏi.",
  },
};

const IMMORTAL_RITUAL_BLOCK_NAMES: Record<string, string> = {
  path_locked: "Gia tộc chưa mở tiên lộ.",
  spirit_field_required: "Cần linh điền cấp 1 để dựng đạo đàn.",
  invalid_officiant: "Cần một tu sĩ tại gia làm chủ lễ.",
  officiant_unavailable: "Chủ lễ cần ổn định từ 60, không đạo thương và không đang phá cảnh.",
  insufficient_spirit_food: "Không đủ linh thực.",
  insufficient_favor: "Không đủ favor.",
  veil_not_needed: "Tiên khí đang hoàn toàn ẩn kín.",
};

export function selectImmortalRituals(state: GameState, officiantId?: CharacterId) {
  const officiants = Object.values(state.characters)
    .filter(person => person.status === "alive" && person.householdRole === "clan_member" && person.cultivation?.affiliation === "clan")
    .sort((a, b) => {
      const unavailableA = Number(Boolean(a.cultivation?.breakthrough) || (a.cultivation?.daoInjuryMonths ?? 0) > 0 || (a.cultivation?.stability ?? 0) < 60);
      const unavailableB = Number(Boolean(b.cultivation?.breakthrough) || (b.cultivation?.daoInjuryMonths ?? 0) > 0 || (b.cultivation?.stability ?? 0) < 60);
      return unavailableA - unavailableB || (b.cultivation?.layer ?? 0) - (a.cultivation?.layer ?? 0) || (b.cultivation?.progress ?? 0) - (a.cultivation?.progress ?? 0);
    });
  const selectedOfficiantId = officiantId && officiants.some(person => person.id === officiantId) ? officiantId : officiants[0]?.id;
  return {
    officiants,
    selectedOfficiantId,
    rituals: IMMORTAL_RITUAL_IDS.map(ritualId => {
      const quote = immortalRitualQuote(state, ritualId, selectedOfficiantId);
      const copy = IMMORTAL_RITUAL_COPY[ritualId];
      const payoff = ritualId === "veil_heaven"
        ? `Giảm ${Math.abs(quote.visibilityDelta)} hiển lộ`
        : ritualId === "bless_harvest"
          ? `Nhận ${quote.mortalFoodGain ?? 0} lương phàm`
          : `+${quote.cultivationProgressGain ?? 0} tiến độ · +${quote.cultivationStabilityGain ?? 0} ổn định cho ${quote.affectedCultivators} tu sĩ`;
      const blockReason = quote.blockCode === "ritual_cooldown"
        ? `Đạo đàn cần tĩnh dưỡng thêm ${quote.remainingCooldownMonths} tháng.`
        : quote.blockCode ? IMMORTAL_RITUAL_BLOCK_NAMES[quote.blockCode] : undefined;
      return { ...copy, ...quote, payoff, blockReason };
    }),
  };
}

export function selectOccupationCounts(state: GameState) {
  const result = {} as Record<Occupation | "unassigned", number>;
  for (const id of ["farmer", "teacher", "trader", "scholar", "physician", "trainer", "artisan", "cultivator", "unassigned"] as const) result[id] = 0;
  for (const person of Object.values(state.characters)) {
    if (person.status !== "alive" || person.cultivation) continue;
    result[person.occupation ?? "unassigned"] += 1;
  }
  return result;
}

export type ActionSeverity = "critical" | "recommended" | "opportunity" | "info";
export type ConfirmationKind = "none" | "spend" | "risk" | "destructive";
export interface ActionQuote {
  id: string;
  label: string;
  enabled: boolean;
  blockedReason?: string;
  costs: Array<{ resource: "money" | "food" | "spiritFood" | "contribution" | "favor" | "time"; amount: number; unit?: string }>;
  effects: string[];
  duration?: number;
  riskLabel?: "Không đáng kể" | "Thấp" | "Trung bình" | "Cao";
  confirmationKind: ConfirmationKind;
  command?: GameCommand;
}

export interface ActionCenterItem {
  id: string;
  severity: ActionSeverity;
  title: string;
  description: string;
  route: string;
  characterId?: CharacterId;
}

export function selectActionCenter(state: GameState): ActionCenterItem[] {
  const summary = selectFamilySummary(state);
  const autonomy = selectAutonomyAssessment(state);
  const family = summary.family;
  const items: ActionCenterItem[] = [];
  if (summary.foodMonths < 6) items.push({ id: "food-critical", severity: "critical", title: "Kho lương nguy cấp", description: `Chỉ còn ${summary.foodMonths.toFixed(1)} tháng lương thực.`, route: "/management/economy" });
  else if (summary.foodMonths < 12) items.push({ id: "food-low", severity: "recommended", title: "Kho lương dưới mục tiêu", description: `Dự trữ hiện tại đủ ${summary.foodMonths.toFixed(1)} tháng.`, route: "/management/economy" });
  if (summary.guardian.deficit > 0) items.push({ id: "guardian-deficit", severity: "critical", title: "Thiếu người trấn thủ", description: `Áp lực tiên đạo đang vượt phòng thủ ${summary.guardian.deficit} điểm.`, route: "/paths/immortal" });
  if (summary.population >= summary.capacity) items.push({ id: "housing-full", severity: "critical", title: "Gia trạch đã đầy", description: `${summary.population}/${summary.capacity} chỗ đang được sử dụng.`, route: "/management/projects" });
  if (family.governanceMode !== "full_autonomy" && autonomy.idleAdults.length) items.push({ id: "idle-adults", severity: "recommended", title: "Có người trưởng thành nhàn rỗi", description: `${autonomy.idleAdults.length} người chưa có nhiệm vụ rõ ràng.`, route: "/clan/members", characterId: autonomy.idleAdults[0]?.id });
  const verified = Object.values(state.immortalIntels).filter(intel => intel.status === "verified").length;
  if (verified) items.push({ id: "verified-intel", severity: "opportunity", title: "Tiên duyên chờ tiếp xúc", description: `${verified} manh mối đã được xác thực.`, route: "/paths/immortal" });
  if (state.events.pendingEvents.length) items.push({ id: "pending-events", severity: "opportunity", title: "Biến cố chờ quyết định", description: `${state.events.pendingEvents.length} biến cố đang chờ chọn cách xử lý.`, route: "/management/economy" });
  if (family.economy?.bankrupt) items.push({ id: "bankruptcy", severity: "critical", title: "Gia tộc đang phá sản", description: "Cần khôi phục ngân quỹ, sáu tháng lương thực và giải quyết nợ lương.", route: "/management/economy" });
  if (!items.length) items.push({ id: "stable", severity: "info", title: "Gia tộc đang ổn định", description: family.governanceMode === "full_autonomy" ? "Có thể tiếp tục advance và theo dõi quyết sách của quản gia." : "Có thể phát triển cơ nghiệp hoặc tiếp tục thời gian.", route: "/chronicle/timeline" });
  return items;
}

export function selectDashboardModel(state: GameState) {
  const summary = selectFamilySummary(state);
  const annual = summary.family.analytics.annual;
  const previous = annual.length > 1 ? annual[annual.length - 2] : undefined;
  return {
    ...summary,
    actionCenter: selectActionCenter(state),
    autonomy: selectAutonomyAssessment(state),
    latestSnapshot: annual[annual.length - 1],
    trends: {
      population: previous ? summary.population - previous.population : undefined,
      treasury: previous ? summary.family.treasury - previous.treasury : undefined,
      foodMonths: previous ? summary.foodMonths - previous.foodMonths : undefined,
      spiritFood: previous ? summary.family.spiritFood - previous.spiritFood : undefined,
    },
  };
}

export function selectCharacterProfile(state: GameState, id: CharacterId) {
  const person = state.characters[id];
  if (!person) return undefined;
  return {
    person,
    age: ageOf(person, state.clock.totalMonths),
    parents: person.parents.map(parentId => state.characters[parentId]).filter((item): item is CharacterState => Boolean(item)),
    spouses: person.spouseIds.map(spouseId => state.characters[spouseId]).filter((item): item is CharacterState => Boolean(item)),
    children: person.children.map(childId => state.characters[childId]).filter((item): item is CharacterState => Boolean(item)),
    history: state.history.filter(item => item.characterIds?.includes(id)).sort((a, b) => b.month - a.month),
    benefits: selectCharacterBenefits(state, id),
    breakthrough: person.cultivation ? selectBreakthrough(state, id) : undefined,
  };
}

export interface GenealogyUnit {
  id: string;
  personIds: CharacterId[];
  childIds: CharacterId[];
  parentUnitIds: string[];
  generation: number;
  living: boolean;
}

export function selectGenealogyModel(state: GameState) {
  const clan = Object.values(state.characters).filter(person => person.householdRole === "clan_member");
  const clanIds = new Set(clan.map(person => person.id));
  const parent = new Map<CharacterId, CharacterId>(clan.map(person => [person.id, person.id]));
  const root = (id: CharacterId): CharacterId => {
    const current = parent.get(id) ?? id;
    if (current === id) return id;
    const resolved = root(current); parent.set(id, resolved); return resolved;
  };
  const join = (left: CharacterId, right: CharacterId) => {
    const a = root(left); const b = root(right); if (a !== b) parent.set(b, a);
  };
  for (const marriage of state.marriages) {
    const [left, right] = marriage.spouseIds;
    if (clanIds.has(left) && clanIds.has(right)) join(left, right);
  }
  const groups = new Map<CharacterId, CharacterId[]>();
  for (const person of clan) {
    const key = root(person.id); const group = groups.get(key) ?? []; group.push(person.id); groups.set(key, group);
  }
  const units: GenealogyUnit[] = [...groups.values()].map((personIds, index) => {
    const people = personIds.map(id => state.characters[id]!);
    const childIds = [...new Set(people.flatMap(person => person.children).filter(id => clanIds.has(id)))];
    return {
      id: `family-unit-${index}`,
      personIds,
      childIds,
      parentUnitIds: [],
      generation: Math.min(...people.map(person => person.identity.generation)),
      living: people.some(person => person.status === "alive"),
    };
  });
  const unitByPerson = new Map<CharacterId, string>();
  for (const unit of units) for (const id of unit.personIds) unitByPerson.set(id, unit.id);
  for (const unit of units) {
    const parents = new Set<string>();
    for (const personId of unit.personIds) {
      for (const parentId of state.characters[personId]?.parents ?? []) {
        const parentUnit = unitByPerson.get(parentId);
        if (parentUnit && parentUnit !== unit.id) parents.add(parentUnit);
      }
    }
    unit.parentUnitIds = [...parents];
  }
  return {
    units,
    roots: units.filter(unit => !unit.parentUnitIds.length).map(unit => unit.id),
    unitByPerson,
    people: Object.fromEntries(clan.map(person => [person.id, person])),
  };
}

export function selectAnalyticsSeries(state: GameState): {
  trackingSinceMonth: number;
  annual: FamilyAnnualSnapshot[];
  coverageLabel: string;
} {
  const analytics = state.families[state.playerFamilyId].analytics;
  return {
    trackingSinceMonth: analytics.trackingSinceMonth,
    annual: analytics.annual,
    coverageLabel: `Dữ liệu được ghi từ năm ${Math.floor(analytics.trackingSinceMonth / 12) + 1}.`,
  };
}

export function selectWorldMap(state: GameState) {
  const world = state.world;
  const polities = Object.values(world.polities ?? {});
  const homeRegion = world.regions.find(region => region.id === "nam-son") ?? world.regions[0];
  const homePolity = homeRegion?.polityId ? world.polities?.[homeRegion.polityId] : polities[0];
  const discovered = Object.values(world.factions).filter(faction => faction.discovered);
  const martial = discovered.filter(faction => faction.kind === "martial_clan");
  const immortal = discovered.filter(faction => faction.kind === "immortal_clan");
  return {
    regions: world.regions,
    polities,
    homePolity,
    politicalStance: state.families[state.playerFamilyId].politicalStance ?? "compliant",
    factions: discovered.sort((a, b) => a.kind.localeCompare(b.kind) || b.power - a.power),
    hiddenCount: Object.values(world.factions).filter(faction => !faction.discovered).length,
    martialCount: martial.length,
    immortalCount: immortal.length,
    recentEncounters: world.encounters.slice(-12).reverse(),
    nextImmortalHint: immortal.length ? "Linh khí đã có đường lần theo; các tiên gia khác sẽ dần lộ diện." : "Tiên gia ẩn rất sâu; có tu sĩ, đạo hạnh và visibility mới giúp nhìn thấy họ.",
  };
}

export function selectPersonalLife(state: GameState) {
  const perspective = state.perspective;
  const person = perspective.controlledCharacterId ? state.characters[perspective.controlledCharacterId] : undefined;
  if (perspective.mode !== "character" || !person) return undefined;
  const region = state.world.regions.find(item => item.id === perspective.locationId) ?? state.world.regions[0]!;
  const busy = Boolean(perspective.action || perspective.pendingEvent);
  const cultivationQuote = cultivationBreakthroughQuote(state, person.id);
  const definitions: Array<{ type: Exclude<PersonalActionType, "travel">; days: number; description: string }> = [
    { type: "work", days: 7, description: "Tự mình hoàn thành bổn phận, tạo tài nguyên và công đức." },
    { type: "martial_training", days: 7, description: "Tăng Võ và Sức; dành cho người chưa nhập tiên đạo." },
    { type: "cultivate", days: 7, description: "Tiêu linh thực để tăng tiến độ tu luyện cá nhân." },
    { type: "socialize", days: 5, description: "Gặp gỡ tộc nhân và người địa phương, vun bồi danh tiếng." },
    { type: "investigate", days: 10, description: "Thu thập thông tin và có thể phát hiện thế lực mới." },
    { type: "rest", days: 7, description: "Giảm thương bệnh và hồi phục độ ổn định tiên đạo." },
  ];
  const actions = definitions.map(item => {
    const unavailable = item.type === "martial_training" && person.cultivation ? "Tu sĩ dùng hành động Tĩnh tu."
      : item.type === "cultivate" && !person.cultivation ? "Nhân vật chưa nhập tiên đạo."
        : item.type === "cultivate" && (person.cultivation?.breakthrough || person.cultivation?.daoInjuryMonths || (person.cultivation?.stability ?? 100) < 50) ? "Đang phá cảnh, bất ổn hoặc chịu đạo thương."
          : item.type === "cultivate" && (!cultivationQuote.target || cultivationQuote.blockCode === "aptitude_ceiling") ? "Đã đạt trần tu luyện hiện tại."
          : item.type === "cultivate" && state.families[state.playerFamilyId].spiritFood < 1 ? "Gia tộc không còn linh thực."
          : busy ? "Đang có hành động hoặc biến cố chưa hoàn tất." : undefined;
    return { ...item, label: PERSONAL_ACTION_NAMES[item.type], enabled: !unavailable, blockedReason: unavailable };
  });
  return {
    person, region, action: perspective.action, pendingEvent: perspective.pendingEvent,
    actions,
    travelRegions: state.world.regions.filter(item => item.id !== region.id).map(item => ({
      ...item, days: 3 + item.danger * 2, enabled: !busy, blockedReason: busy ? "Đang có hành động hoặc biến cố chưa hoàn tất." : undefined,
    })),
    journal: perspective.journal.filter(item => item.characterId === person.id).slice(-20).reverse(),
    canLeave: !busy,
  };
}

export function quoteAdvance(state: GameState, months: number): ActionQuote {
  const warnings = selectActionCenter(state).filter(item => item.severity === "critical");
  return {
    id: `advance-${months}`,
    label: `Tiến ${months} tháng`,
    enabled: !state.gameOver && Number.isInteger(months) && months > 0 && months <= 1_200,
    blockedReason: state.gameOver ? "Gia tộc đã tuyệt tự." : months > 1_200 ? "Mỗi lần chỉ mô phỏng tối đa 1.200 tháng." : undefined,
    costs: [{ resource: "time", amount: months, unit: "tháng" }],
    effects: warnings.length ? [`Có ${warnings.length} cảnh báo nguy cấp chưa xử lý.`] : ["Mô phỏng mọi hoạt động và quyết sách trong khoảng thời gian đã chọn."],
    duration: months,
    confirmationKind: months >= 120 || warnings.length ? "risk" : "none",
    command: { type: "ADVANCE_TIME", months },
  };
}
