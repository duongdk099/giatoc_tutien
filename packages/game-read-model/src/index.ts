import type {
  CharacterId, CharacterState, CultivationDuty, FamilyProjectId, GameState, MartialRank, Occupation,
} from "../../domain-common/src/index.js";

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

export const PROJECT_NAMES: Record<FamilyProjectId, string> = {
  farmland: "Ruộng đất", caravan: "Thương đội", academy: "Học đường", training_ground: "Võ trường",
  martial_hall: "Võ đường", housing: "Nhà ở", clinic: "Dược phòng",
};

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
  const sectRevenue = 6 + power * 5;
  return {
    person, power, longevityOffset, spiritDemand: spiritFoodDemand(person), guardRevenue,
    teachingCapacity, teachingRevenue, sectRevenue,
    lines: [
      `Sức mạnh tiên đạo ${power}.`,
      `Tiêu hao ${spiritFoodDemand(person)} linh thực/tháng với nhiệm vụ hiện tại.`,
      `Mốc tuổi thọ cộng thêm tương đương ${longevityOffset} năm.`,
      `Trấn thủ: ${power} phòng thủ, tối đa ${guardRevenue} tiền/tháng.`,
      `Truyền pháp: ${teachingCapacity} suất, tối đa ${teachingRevenue} tiền/tháng.`,
      `Tông môn: ${sectRevenue} tiền + 1 linh thực + 0,5 favor/tháng.`,
    ],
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
