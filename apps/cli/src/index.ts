import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { activityId, characterId, type CharacterId, type CharacterState, type GameReport, type GameState, type Occupation, type IntelId, type CultivationDuty, type InvestigationApproach, type MartialRank, type ImmortalRitualId, type ActivityType, type OutsiderSpecialty, type RunOriginId, type LegacyObjectiveId, type DoctrineId, type PoliticalStance } from "../../../packages/domain-common/src/index.js";
import { createGame, execute, loadSave, serializeSave, calculateLegacyScore, RUN_ORIGINS, LEGACY_OBJECTIVES, DOCTRINES, POLITY_ERA_NAMES, POLITICAL_STANCE_NAMES } from "../../../packages/simulation-core/src/index.js";
import { renderFamilyTree } from "./genealogy.js";
import { activityLabel, eventDefinitionLabel, type Locale, SUPPORTED_LOCALES } from "../../../packages/i18n/src/index.js";

function argument(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  return index >= 0 ? (process.argv[index + 1] ?? fallback) : fallback;
}
function listArgument(name: string): string[] {
  return argument(name, "").split(",").map(item => item.trim()).filter(Boolean);
}
const requestedLocale = argument("--locale", "vi");
const CLI_LOCALE: Locale = (SUPPORTED_LOCALES as readonly string[]).includes(requestedLocale) ? requestedLocale as Locale : "vi";

function people(state: GameState) { return Object.values(state.characters).filter(person => person.status === "alive"); }
function number(value: number): string { return Number(value.toFixed(2)).toLocaleString("en-US", { maximumFractionDigits: 2 }); }
const RANKS = [
  ["ordinary", "Người thường", 0, 0], ["body_tempering", "Luyện Thân", 30, 40], ["bone_strengthening", "Cường Cốt", 80, 80], ["strongman", "Tráng Sĩ", 180, 140], ["hero", "Hào Kiệt", 350, 220], ["national_champion", "Quốc Sĩ", 700, 350], ["grandmaster", "Tông Sư", 1400, 550], ["great_grandmaster", "Đại Tông Sư", 2800, 850], ["martial_saint", "Võ Thánh", 5600, 1300],
] as const;
const RANK_ART_REQUIREMENTS: Record<string, readonly ["easy" | "medium" | "hard" | "brutal", "novice" | "knowledgeable" | "proficient" | "expert"]> = { body_tempering: ["easy", "novice"], bone_strengthening: ["easy", "knowledgeable"], strongman: ["easy", "proficient"], hero: ["easy", "expert"], national_champion: ["medium", "expert"], grandmaster: ["hard", "proficient"], great_grandmaster: ["hard", "expert"], martial_saint: ["brutal", "expert"] };
const ART_STAGE_ORDER = ["untrained", "novice", "knowledgeable", "proficient", "expert"];
function rankName(rank: string): string { return RANKS.find(item => item[0] === rank)?.[1] ?? rank; }
function cultivationName(person: CharacterState): string {
  if (!person.cultivation) return "—";
  return person.cultivation.realm === "awakening" ? "Khai linh" : person.cultivation.realm === "qi_sensing" ? "Dẫn Khí" : person.cultivation.realm === "foundation_establishment" ? "Trúc Cơ" : `Luyện Khí ${person.cultivation.layer}`;
}
function aptitudeName(value: CharacterState["spiritualAptitude"]): string {
  return ({ none: "không có", faint: "mơ hồ", low: "hạ phẩm", medium: "trung phẩm", high: "thượng phẩm" } as const)[value];
}
function nextRank(person: ReturnType<typeof people>[number]) { const index = RANKS.findIndex(item => item[0] === person.martialRank); return RANKS[index + 1]; }
function nameOf(state: GameState, id: CharacterId): string {
  const person = state.characters[id];
  return person ? `${person.identity.familyName} ${person.identity.firstName}` : String(id);
}
const FOOD_RANK_ORDER = ["ordinary", "body_tempering", "bone_strengthening", "strongman", "hero", "national_champion", "grandmaster", "great_grandmaster", "martial_saint", "human_immortal"];
function martialMentorship(state: GameState): { mentors: number; trainees: number; capacity: number; bonus: number; discount: number } {
  const martialTier = (person: CharacterState) => FOOD_RANK_ORDER.indexOf(person.martialRank);
  const mentors = people(state).filter(person => person.householdRole === "clan_member" && martialTier(person) >= 2);
  const trainees = new Set<string>(); let activeMentors = 0; let capacity = 0;
  for (const mentor of [...mentors].sort((a, b) => martialTier(b) - martialTier(a))) {
    const slots = mentor.occupation === "trainer" ? 5 : 3; const targetTier = martialTier(mentor) - 2;
    const pupils = people(state).filter(person => person.householdRole === "clan_member" && martialTier(person) === targetTier && !trainees.has(String(person.id))).sort((a, b) => b.attributes.martialTalent + b.attributes.health + b.skills.martialArts - a.attributes.martialTalent - a.attributes.health - a.skills.martialArts).slice(0, slots);
    if (!pupils.length) continue;
    activeMentors += 1; capacity += slots; for (const pupil of pupils) trainees.add(String(pupil.id));
  }
  return { mentors: activeMentors, trainees: trainees.size, capacity, bonus: activeMentors >= 6 ? 50 : activeMentors >= 3 ? 35 : activeMentors ? 20 : 0, discount: activeMentors >= 6 ? 10 : activeMentors >= 3 ? 7.5 : activeMentors ? 5 : 0 };
}
function monthlyFoodDemand(state: GameState): number {
  return people(state).reduce((sum, person) => sum + (2 ** Math.max(0, FOOD_RANK_ORDER.indexOf(person.martialRank))), 0);
}
function housingCapacity(state: GameState): number { const family = state.families[state.playerFamilyId]; const level = family.projects.housing; return 60 + 10 * Math.min(level, 5) + 15 * Math.max(0, level - 5) + family.branchEstates * 30; }
function familySuiteCapacity(state: GameState): number { const level = state.families[state.playerFamilyId].projects.housing; return level <= 5 ? level : 5 + (level - 5) * 2; }
function familySuiteUsage(state: GameState): number { return state.marriages.filter(marriage => !marriage.endedAtMonth && marriage.requiresFamilySuite).length; }
function foodMonths(state: GameState, amount: number): string {
  const demand = monthlyFoodDemand(state);
  return demand === 0 ? "0" : (amount / demand).toFixed(1);
}
function giaVanBonus(state: GameState): number {
  const family = state.families[state.playerFamilyId]; const members = people(state); const slack = housingCapacity(state) - members.length;
  const housingSecure = slack >= Math.max(5, Math.ceil(housingCapacity(state) * .1));
  const wagesSecure = members.every(person => person.householdRole !== "servant" || (person.servantEmployment?.unpaidWageMonths ?? 0) === 0);
  if (!housingSecure || !wagesSecure || Number(foodMonths(state, family.food)) < 12) return 0;
  return Number(foodMonths(state, family.food)) >= 24 ? 40 : 20;
}
function martialTreasuryLevel(state: GameState): number {
  const family = state.families[state.playerFamilyId]; if (family.governanceMode !== "full_autonomy" || family.activeStrategy !== "martial") return 0;
  const annualWages = people(state).filter(person => person.householdRole === "servant").reduce((sum, person) => sum + (person.servantEmployment?.monthlyWage ?? 1) * 12, 0);
  const surplus = family.treasury - (monthlyFoodDemand(state) * 18 + annualWages + 20);
  return surplus >= 3000 ? 3 : surplus >= 1000 ? 2 : surplus >= 300 ? 1 : 0;
}
function governanceName(mode: GameState["families"][GameState["playerFamilyId"]]["governanceMode"]): string {
  return ({ manual: "Thủ công", assisted: "Hỗ trợ", full_autonomy: "Toàn quyền" } as const)[mode] ?? "Thủ công";
}
function strategyName(strategy: GameState["families"][GameState["playerFamilyId"]]["activeStrategy"]): string {
  return ({ survival: "Sinh tồn", prosperity: "Thương nghiệp", education: "Giáo dục", martial: "Võ bị" } as const)[strategy] ?? "Sinh tồn";
}
function printStatus(state: GameState): void {
  const family = state.families[state.playerFamilyId];
  const demand = monthlyFoodDemand(state); const reserve = demand * 12;
  console.log(`\nNăm ${state.clock.year}, tháng ${state.clock.month}, ngày ${state.clock.day} · ${people(state).length} người sống · ngân quỹ ${number(family.treasury)}`);
  console.log(`Tộc trưởng: ${nameOf(state, family.leaderId)}${family.coLeaderId ? ` · Đồng tộc trưởng: ${nameOf(state, family.coLeaderId)}` : ""}`);
  console.log(`Quản trị: ${governanceName(family.governanceMode)} · Đường lối: ${strategyName(family.activeStrategy)}${family.stewardId ? ` · Quản gia: ${nameOf(state, family.stewardId)}${family.coStewardId ? ` · Đồng quản gia: ${nameOf(state, family.coStewardId)}` : ""}` : ""}`);
  const legacy = calculateLegacyScore(state);
  console.log(`Khởi nguyên: ${RUN_ORIGINS[family.origin ?? "balanced"].name} · Mục tiêu: ${LEGACY_OBJECTIVES[family.objective ?? "survive_century"].name} · Doctrine: ${(family.doctrines ?? []).join(", ") || "—"}`);
  console.log(`Legacy score: ${legacy.score}${legacy.completed ? " · mục tiêu đã hoàn thành" : ""}`);
  const polity = Object.values(state.world.polities ?? {})[0];
  if (polity) console.log(`Triều cục: ${polity.name} · ${POLITY_ERA_NAMES[polity.era]} · ${polity.rulerName} · ổn định ${number(polity.stability)} · thuế ${(polity.taxRate * 100).toFixed(0)}% · ${polity.atWar ? "đang có chiến sự" : "thái bình"}.`);
  const rankPower = ["ordinary", "body_tempering", "bone_strengthening", "strongman", "hero", "national_champion", "grandmaster", "great_grandmaster", "martial_saint"];
  const pillar = people(state).sort((a, b) => rankPower.indexOf(b.martialRank) - rankPower.indexOf(a.martialRank) || b.skills.martialArts - a.skills.martialArts)[0];
  if (pillar && pillar.martialRank !== "ordinary") { const tier = rankPower.indexOf(pillar.martialRank); const farmBonus = [0, 5, 10, 13, 15, 17, 18, 20, 22, 23][Math.max(0, Math.min(9, tier))]!; const deathReduction = [0, 3, 7, 10, 13, 15, 17, 17, 17, 17][Math.max(0, Math.min(9, tier))]!; console.log(`Võ uy: ${rankName(pillar.martialRank)} — ${nameOf(state, pillar.id)} · Farm +${farmBonus}% · Tử vong tự nhiên -${deathReduction}% · Luyện võ người dưới Hào Kiệt +${farmBonus}%`); }
  console.log(`Kho lương thực: ${number(family.food)} khẩu phần (${foodMonths(state, family.food)} tháng; nhu cầu ${demand}/tháng, mục tiêu ${reserve}).${family.spiritFood > 0 ? ` Linh thực: ${number(family.spiritFood)}.` : ""}`);
  console.log(`Nhà ở: cấp ${family.projects.housing} · sức chứa ${people(state).length}/${housingCapacity(state)} · gia thất ${familySuiteUsage(state)}/${familySuiteCapacity(state)}.`);
  if (family.branchEstates) console.log(`Chi tộc: ${family.branchEstates}/5 · Housing +${family.branchEstates * 30} · Farm +${family.branchEstates * 8}%.`);
  const mentorship = martialMentorship(state); if (mentorship.mentors) console.log(`Dẫn võ truyền mạch: ${mentorship.mentors} cường giả · ${mentorship.trainees}/${mentorship.capacity} suất kèm · luyện Sức/Võ +${mentorship.bonus}% · phá cảnh -${mentorship.discount}%.`);
  const giaVan = giaVanBonus(state); if (giaVan) console.log(`Gia vận an định: food đủ, nhà còn chỗ, không nợ lương · hậu bối dưới 20 tuổi học/làm/luyện +${giaVan}%.`);
  const martialTreasury = martialTreasuryLevel(state); if (martialTreasury) console.log(`Võ khố: cấp ${martialTreasury}/3 · luyện thân ×${[1, 1.5, 2, 3][martialTreasury]} · luyện võ ×${1 + martialTreasury * .5} · tìm võ ${[30, 22, 14, 7][martialTreasury]} ngày.`);
  if (family.martialTournament) console.log(`Võ hội: đang diễn ra · còn ${family.martialTournament.remainingDays} ngày · ${family.martialTournament.participantIds.length} võ giả tham dự.`);
  if (family.jianghuExpedition) console.log(`Hành tẩu giang hồ: ${family.jianghuExpedition.kind === "suppress_bandits" ? "trừ phỉ" : family.jianghuExpedition.kind === "escort" ? "hộ tống" : "tranh bá"} · còn ${family.jianghuExpedition.remainingDays} ngày.`);
  if (family.ceremonyUntilMonth !== undefined && state.clock.totalMonths <= family.ceremonyUntilMonth) console.log(`Đại yến tế tổ: phúc khí còn hiệu lực ${family.ceremonyUntilMonth - state.clock.totalMonths} tháng.`);
  if (family.immortalPath.unlocked) console.log(`Tiên lộ: ${family.immortalPath.contactName ?? "đã kết duyên"} · favor ${number(family.immortalPath.favor)} · chú ý ${number(family.immortalPath.visibility)}/100 · linh điền ${family.immortalPath.spiritFieldLevel}/5 · ${people(state).filter(person => person.cultivation).length} tu sĩ.`);
  console.log(`Truyền thừa: Nông học cấp ${family.expertise.agriculture.level} · Thương đạo cấp ${family.expertise.commerce.level} · Gia học cấp ${family.expertise.education.level} · Võ mạch ${rankName(family.lineage.highestMartialRank)}.`);
  console.log(`Dạy học: ${state.teachingAssignments.length} | Việc cần xử lý: ${tasks(state).length}.`);
}
function clip(value: string, width: number): string { return value.length <= width ? value.padEnd(width) : `${value.slice(0, Math.max(0, width - 1))}…`; }
function occupationName(occupation: Occupation | undefined): string { const names: Record<Occupation, string> = { farmer: "Nông vụ", trader: "Thương vụ", teacher: "Gia sư", scholar: "Học giả", physician: "Dược sư", trainer: "Võ sư", artisan: "Thợ công", cultivator: "Tu luyện" }; return occupation ? names[occupation] : "Nội vụ"; }
function memberNote(state: GameState, person: CharacterState): string {
  const family = state.families[state.playerFamilyId]; const tags: string[] = [];
  if (person.id === family.leaderId) tags.push("Tộc trưởng"); if (person.id === family.coLeaderId) tags.push("Đồng chủ"); if (person.id === family.stewardId) tags.push("Quản gia");
  if (person.cultivation?.breakthrough) tags.push("Phá cảnh tiên đạo"); else if (person.cultivation) tags.push(`${cultivationName(person)} · ${person.cultivation.duty}`); else if (person.currentActivityId) tags.push(`Activity: ${state.activities[person.currentActivityId]?.type ?? person.currentActivityId}`); else if (person.martialRetreat) tags.push("Bế quan"); else if (person.martialJourney) tags.push("Cầu đạo"); else if (person.servantEmployment?.contractKind === "martial_retainer") tags.push(`Võ khách · lương ${person.servantEmployment.monthlyWage}`); else if (person.householdRole === "servant") tags.push("Người hầu");
  if (person.pregnancy) tags.push(`Thai ${state.clock.totalMonths - person.pregnancy.conceivedAtMonth + 1}/9`);
  if (person.healthConditions.length) tags.push(`Thương bệnh ${person.healthConditions.reduce((sum, item) => sum + item.severity, 0)}`);
  if (person.personality) tags.push(person.personality);
  if (person.ambition) tags.push(`chí hướng ${person.ambition}`);
  if (person.stress) tags.push(`căng thẳng ${person.stress}`);
  if (person.personalRequest?.status === "pending") tags.push(`đòi hỏi: ${person.personalRequest.title}`);
  return tags.join(" · ") || "—";
}
function printMemberTable(state: GameState, includeDead = false): void {
  const listed = (includeDead ? Object.values(state.characters).filter(person => person.status === "dead") : people(state))
    .sort((a, b) => Number(a.householdRole === "servant") - Number(b.householdRole === "servant") || b.identity.generation - a.identity.generation || a.identity.birthMonth - b.identity.birthMonth);
  const clan = listed.filter(person => person.householdRole === "clan_member").length; const servants = listed.length - clan;
  const martial = listed.filter(person => person.martialRank !== "ordinary").length;
  console.log(`\n${includeDead ? "TỘC NHÂN ĐÃ KHUẤT" : "NHÂN KHẨU PHẠM GIA"} · ${listed.length} người | ${clan} tộc nhân | ${servants} người hầu | ${martial} võ giả`);
  console.log("ID             Tên                  Tuổi  Cảnh giới      Trí/Sức/Võ  Nhiệm vụ      Ghi chú");
  console.log("─".repeat(104));
  for (const person of listed) {
    const years = Math.max(0, Math.floor(((person.identity.deathMonth ?? state.clock.totalMonths) - person.identity.birthMonth) / 12));
    const stats = `${person.attributes.intelligence}/${person.attributes.health}/${person.skills.martialArts}`;
    console.log(`${clip(String(person.id), 14)} ${clip(`${person.identity.familyName} ${person.identity.firstName}`, 20)} ${String(years).padStart(4)}  ${clip(rankName(person.martialRank), 14)} ${clip(stats, 11)}  ${clip(occupationName(person.occupation), 13)} ${clip(memberNote(state, person), 20)}`);
  }
  if (!includeDead) console.log("Dùng `member <id>` để xem sâu · `members tree` để xem gia phả đầy đủ.");
}
function printFamilyTree(state: GameState, livingOnly = false, compact = false): void {
  console.log(`\n${renderFamilyTree(state, CLI_LOCALE, { livingOnly, maxDepth: compact ? 4 : undefined }).join("\n")}`);
}
function printMembers(state: GameState): void { printMemberTable(state); }
function printHistory(state: GameState): void {
  console.log("\nBiên niên sử gần đây:");
  for (const entry of state.history.slice(-15)) console.log(`- Năm ${Math.floor(entry.month / 12) + 1}: ${entry.description}`);
}
function printImmortalPath(state: GameState): void {
  const family = state.families[state.playerFamilyId]; const path = family.immortalPath;
  console.log("\nTIÊN DUYÊN");
  console.log(`Trạng thái: ${path.unlocked ? `đã kết duyên với ${path.contactName ?? "giới tu hành"}` : "chưa bước vào tiên lộ"} · Linh thực ${number(family.spiritFood)} · Favor ${number(path.favor)} · Chú ý ${number(path.visibility)}/100 · Linh điền ${path.spiritFieldLevel}/5.`);
  console.log("\nTin tức:");
  const intels = Object.values(state.immortalIntels);
  if (!intels.length) console.log("- Chưa có tin đồn tiên nhân.");
  for (const intel of intels.slice(-20)) {
    const reliability = intel.reliability < .2 ? "vô căn cứ" : intel.reliability < .4 ? "mơ hồ" : intel.reliability < .6 ? "có dấu hiệu" : intel.reliability < .8 ? "khá đáng tin" : "rất đáng tin";
    const active = state.immortalInvestigations.find(item => item.intelId === intel.id);
    console.log(`- ${intel.id}: ${intel.title} · ${intel.status} · ${reliability} · chi tiết ${intel.detailLevel}/4 · còn ${Math.max(0, intel.expiresAtMonth - state.clock.totalMonths)} tháng${active ? ` · đang điều tra, còn ${active.remainingDays} ngày` : ""}`);
  }
  if (path.aptitudeTestingUnlocked) {
    const tested = people(state).filter(person => person.spiritualAptitudeRevealed);
    console.log(`\nThử linh căn: ${tested.length}/${people(state).length} người đã thử.`);
    for (const person of tested) console.log(`- ${person.id}: ${nameOf(state, person.id)} · ${aptitudeName(person.spiritualAptitude)}.`);
  }
  console.log("\nNgười tu luyện:");
  const cultivators = people(state).filter(person => person.cultivation);
  if (!cultivators.length) console.log("- Chưa có.");
  for (const person of cultivators) {
    const cultivation = person.cultivation!;
    console.log(`- ${person.id}: ${nameOf(state, person.id)} · ${cultivationName(person)} · ${cultivation.affiliation === "sect" ? "tông môn" : "tại gia"} · ${cultivation.duty} · tiến độ ${number(cultivation.progress)} · ổn định ${number(cultivation.stability)}${cultivation.daoInjuryMonths ? ` · đạo thương ${cultivation.daoInjuryMonths} tháng` : ""}${cultivation.breakthrough ? ` · phá cảnh còn ${cultivation.breakthrough.remainingDays} ngày` : ""}`);
  }
}
let latestReports: GameReport[] = [];
function printGameReports(reports: GameReport[]): void {
  if (!reports.length) { console.log("Chưa có báo cáo advance."); return; }
  for (const report of reports) {
    console.log(`\n${report.title}`);
    for (const line of report.lines) console.log(`- ${line}`);
  }
}
function printMartialArts(state: GameState): void {
  console.log("\nVõ học gia tộc:");
  const heritageName: Record<string, string> = { body: "Luyện thể", technique: "Chiến kỹ", breakthrough: "Phá cảnh", inheritance: "Truyền thừa" };
  const heritageCount: Record<string, number> = { body: 0, technique: 0, breakthrough: 0, inheritance: 0 };
  for (const art of Object.values(state.martialArts)) { if (art.heritage) heritageCount[art.heritage] += 1; console.log(`- ${art.id}: ${art.name} (${art.difficulty}${art.heritage ? ` · ${heritageName[art.heritage]}` : ""}) — ${art.description}`); }
  const capped = (id: string) => Math.min(3, heritageCount[id]);
  if (Object.values(heritageCount).some(count => count > 0)) console.log(`Võ khố truyền thừa: Luyện thân +${capped("body") * 12}% · Luyện võ +${capped("technique") * 12}% · Phá cảnh -${capped("breakthrough") * 8}% yêu cầu · Hậu bối luyện võ +${capped("inheritance") * 10}% (mỗi nhánh tối đa 3 bí kíp).`);
  console.log("\nTiến độ võ đạo:");
  for (const person of people(state)) {
    const arts = Object.values(person.martialArtProgress).map(progress => `${progress.artId}: ${progress.stage} (${progress.practicePoints})`).join(" | ") || "chưa học";
    const next = nextRank(person);
    const target = next ? `→ ${next[1]}: Võ ${person.skills.martialArts}/${next[2]}, Sức ${person.attributes.health}/${next[3]}` : "đã tới đỉnh võ đạo";
    const retreat = person.martialRetreat ? ` | bế quan ${person.martialRetreat.remainingDays} ngày` : "";
    const journey = person.martialJourney ? ` | ${person.martialJourney.kind === "pilgrimage" ? "cầu học" : person.martialJourney.kind === "rivalry" ? "địch luyện" : "lịch luyện"} ${person.martialJourney.remainingDays} ngày` : "";
    console.log(`- ${nameOf(state, person.id)} — ${rankName(person.martialRank)}${retreat}${journey}\n  ${target}\n  ${arts}`);
  }
}
function tasks(state: GameState): string[] {
  const family = state.families[state.playerFamilyId]; const result: string[] = [];
  for (const person of people(state)) {
    if (person.householdRole === "servant" && person.servantEmployment?.citizenshipRequestStatus === "pending") result.push(`${nameOf(state, person.id)} xin nhập tộc: accept-servant ${person.id}`);
    const next = nextRank(person);
    const requirement = next ? RANK_ART_REQUIREMENTS[next[0]] : undefined;
    const hasArt = requirement && Object.values(person.martialArtProgress).some(progress => state.martialArts[progress.artId]?.difficulty === requirement[0] && ART_STAGE_ORDER.indexOf(progress.stage) >= ART_STAGE_ORDER.indexOf(requirement[1]));
    if (!person.martialRetreat && next && person.skills.martialArts >= next[2] && person.attributes.health >= next[3] && hasArt) result.push(`${nameOf(state, person.id)} có thể đột phá ${next[1]}: breakthrough ${person.id}`);
  }
  for (const intel of Object.values(state.immortalIntels)) if (intel.status === "rumor" || intel.status === "lead") result.push(`Tin tiên cần điều tra: investigate ${intel.id} <người> <inquire|purchase|track|decode> <0-100>`);
  for (const intel of Object.values(state.immortalIntels)) if (intel.status === "verified") result.push(`Cơ hội tiên duyên đã xác thực: contact-immortal ${intel.id} <đại-diện> <respectful|gift|service>`);
  if (Number(foodMonths(state, family.food)) < 6) result.push("Kho lương thực dưới báo động 6 tháng.");
  return result;
}
function printTasks(state: GameState): void { const items = tasks(state); console.log("\nViệc cần xử lý:"); if (!items.length) console.log("- Không có việc khẩn."); else for (const item of items) console.log(`- ${item}`); }
function printEconomy(state: GameState): void { const f = state.families[state.playerFamilyId]; const servants = people(state).filter(p => p.householdRole === "servant"); const wages = servants.reduce((sum, person) => sum + (person.servantEmployment?.monthlyWage ?? 1), 0); const retainers = servants.filter(person => person.servantEmployment?.contractKind === "martial_retainer").length; const economy = f.economy; console.log(`\nKinh tế\nTiền: ${number(f.treasury)} | Công đức gia tộc: ${number(f.contributionTreasury)}${economy?.bankrupt ? " | PHÁ SẢN" : ""}\nLương thực: ${number(f.food)} (${foodMonths(state, f.food)} tháng; dùng ${monthlyFoodDemand(state)}/tháng) | Giá chợ ${number(economy?.market.foodPrice ?? 3.6)} | Linh thực: ${number(f.spiritFood)}\nThu/chi tháng: ${number(economy?.monthlyIncome ?? 0)}/${number(economy?.monthlyExpenses ?? 0)} | Thu ngoài trade: ${number(economy?.outsideIncome ?? 0)}\nThuốc: ${number(f.medicine)} | Nhân sự thuê: ${servants.length} (${retainers} võ khách) · tổng lương ${number(wages)}/tháng`); }
function printActivities(state: GameState): void {
  console.log("\nHOẠT ĐỘNG DÀI HẠN");
  const activities = Object.values(state.activities).filter(item => item.status === "active");
  if (!activities.length) console.log("- Không có hoạt động đang chạy.");
  for (const item of activities) console.log(`- ${item.id}: ${activityLabel(CLI_LOCALE, item.type)} · ${Math.round(item.progress * 100)}% · người: ${item.participantIds.join(", ")} · dự kiến xong tháng ${item.expectedCompletionMonth}.`);
  console.log("\nBIẾN CỐ ĐANG CHỜ");
  if (!state.events.pendingEvents.length) console.log("- Không có.");
  for (const item of state.events.pendingEvents) console.log(`- ${item.id}: ${item.title} (${eventDefinitionLabel(CLI_LOCALE, item.definitionId)})\n  ${item.choices.map(choice => `${choice.id}=${choice.label}`).join(" | ")}`);
}
function printProjects(state: GameState): void { const f = state.families[state.playerFamilyId]; const names: Record<string, string> = { training_ground: "Võ trường", martial_hall: "Võ đường" }; console.log("\nCông trình gia tộc:"); for (const [id, level] of Object.entries(f.projects)) console.log(`- ${names[id] ?? id}: cấp ${level}${id === "housing" ? ` (không giới hạn · ${housingCapacity(state)} chỗ, ${familySuiteCapacity(state)} gia thất)` : id === "martial_hall" ? "/3" : "/5"}`); }
function printResearch(state: GameState): void { const research = state.families[state.playerFamilyId].research; const names = { agriculture: "Nông chính", wellness: "Dưỡng sinh", martial: "Võ học" }; console.log("\nTộc học viện:"); for (const id of ["agriculture", "wellness", "martial"] as const) { const track = research.tracks[id]; console.log(`- ${names[id]}: cấp ${track.level}/5 · ${track.level >= 5 ? "đã hoàn thành" : `${number(track.xp)}/${Math.round(200 * ((track.level + 1) ** 1.5))} XP`} · tổng ${number(track.totalXp)}.`); } console.log(`- Trọng tâm: ${research.active ? names[research.active] : "chưa đặt"}.`); }
function printTraditions(state: GameState): void { const tracks = state.families[state.playerFamilyId].vocationalTraditions; const names = { scholarship: "Gia học", wellness: "Dưỡng sinh", martial_instruction: "Võ sư", craftsmanship: "Công nghệ" }; console.log("\nTruyền thừa nghề:"); for (const id of ["scholarship", "wellness", "martial_instruction", "craftsmanship"] as const) { const track = tracks[id]; console.log(`- ${names[id]}: cấp ${track.level}/5 · ${track.level >= 5 ? "đã hoàn thành" : `${number(track.xp)}/${Math.round(200 * ((track.level + 1) ** 1.5))} XP`} · tổng ${number(track.totalXp)}.`); } }
function printWork(state: GameState): void { console.log("\nPhân công:"); for (const key of ["farmer", "trader", "teacher", "scholar", "physician", "trainer", "artisan", "cultivator"] as const) console.log(`- ${key}: ${people(state).filter(p => p.occupation === key && !p.martialTrainingArtId).map(p => nameOf(state, p.id)).join(", ") || "—"}`); console.log(`- Luyện võ: ${people(state).filter(p => p.martialTrainingArtId).map(p => nameOf(state, p.id)).join(", ") || "—"}`); }
function printContribution(state: GameState): void { console.log("\nCống hiến:"); for (const person of people(state).sort((a, b) => b.contributionPoints - a.contributionPoints)) console.log(`- ${nameOf(state, person.id)}: ${number(person.contributionPoints)}`); }
function printExpertise(state: GameState): void {
  const expertise = state.families[state.playerFamilyId].expertise;
  console.log("\nTruyền thừa gia tộc:");
  for (const [id, name] of [["agriculture", "Nông học"], ["commerce", "Thương đạo"], ["education", "Gia học"]] as const) {
    const track = expertise[id]; const needed = Math.round(120 * ((track.level + 1) ** 1.5));
    console.log(`- ${name}: cấp ${track.level}/20 · ${track.level >= 20 ? "đã đạt tối đa" : `${number(track.xp)}/${needed} XP tới cấp kế`} · tổng ${number(track.totalXp)} XP.`);
  }
}
function printDecisions(state: GameState): void {
  const decisions = state.families[state.playerFamilyId].decisionLog;
  console.log("\nNhật ký tự trị:");
  if (!decisions.length) console.log("- Chưa có quyết sách tự động.");
  for (const item of decisions.slice(-20)) console.log(`- Tháng ${item.month}, ngày ${item.day} · ${item.decidedBy === "leader" ? "Tộc trưởng" : "Quản gia"}: ${item.action}. ${item.reason}`);
}
function printOriginSetup(state: GameState): void {
  const family = state.families[state.playerFamilyId];
  const legacy = calculateLegacyScore(state);
  console.log(`\nKhởi nguyên: ${RUN_ORIGINS[family.origin ?? "balanced"].name}`);
  console.log(`Mô tả: ${RUN_ORIGINS[family.origin ?? "balanced"].description}`);
  console.log(`Mục tiêu: ${LEGACY_OBJECTIVES[family.objective ?? "survive_century"].name} — ${LEGACY_OBJECTIVES[family.objective ?? "survive_century"].description}`);
  for (const line of legacy.lines) console.log(line);
  console.log("Doctrine đang dùng:");
  for (const doctrine of family.doctrines ?? []) console.log(`- ${DOCTRINES[doctrine].name}: ${DOCTRINES[doctrine].description}`);
  const rival = family.rivalClan;
  if (rival) console.log(`Rival: ${rival.name} · áp lực ${number(rival.pressure)} · quan hệ ${number(rival.relation ?? 0)} · thắng ${rival.victories ?? 0} · nhún ${rival.concessions ?? 0} · oán ${rival.grudges ?? 0}.`);
  const director = family.eventDirector;
  if (director) console.log(`Nhịp event: nguy cơ ${director.threatClock} · cơ hội ${director.opportunityClock} · đà tâm nguyện ${director.requestMomentum ?? 0}.`);
  console.log(`Có thể đổi bằng objective <id>; doctrine adopt|drop <id>.`);
}
function printPolity(state: GameState): void {
  const family = state.families[state.playerFamilyId]; const polities = Object.values(state.world.polities ?? {});
  console.log("\nQuốc gia & triều đình:");
  if (!polities.length) { console.log("- Thiên hạ chưa có polity state trong save này; hãy save/load lại để migrate."); return; }
  for (const polity of polities) console.log(`- ${polity.name} · ${POLITY_ERA_NAMES[polity.era]} · ${polity.dynasty} triều · ${polity.rulerName}\n  Ổn định ${number(polity.stability)}/100 · thuế ${(polity.taxRate * 100).toFixed(0)}% · thương lộ ×${number(polity.commerceModifier)} · võ ${polity.martialPolicy} · tiên ${polity.immortalPolicy} · ${polity.atWar ? "chiến sự" : "thái bình"}.`);
  console.log(`Lập trường Phạm gia: ${POLITICAL_STANCE_NAMES[family.politicalStance ?? "compliant"]}. Dùng stance compliant|mercantile|martial|independent để đổi.`);
}
function printHelp(): void {
  console.log(`
Lệnh:
  status                                  Xem thời gian, kho chung và ngân quỹ
  members                                 Bảng nhân khẩu gọn, phân cảnh giới/nhiệm vụ
  members tree [living]                   Cây đầy đủ; thêm living để ẩn nhánh không còn người sống
  members dead                            Bảng người đã mất
  member <id>                             Xem chi tiết một người
  assign <id> <farmer|teacher|trader|scholar|physician|trainer|artisan>
                                          Gán nghề; nghề chuyên môn có điều kiện công trình/năng lực
  assign-all <farmer|trader>              Gán toàn bộ người đang sống vào cùng nghề
  governance <manual|assisted|full>       Chọn Thủ công, Hỗ trợ, hoặc Toàn quyền
  strategy <survival|prosperity|education|martial>
                                          Đặt đường lối ở Thủ công/Hỗ trợ (Toàn quyền tự chọn)
  steward <on|off>                        Alias cũ: on = Hỗ trợ, off = Thủ công
  unassign <id>                           Bỏ chức danh
  hire <1-10>                             Tuyển người hầu; giá cao có Trí/Sức ban đầu cao hơn
  hire-martial <cảnh-giới>               Thuê võ khách thấp hơn đỉnh tộc nhân ít nhất một cảnh
                                          body_tempering|bone_strengthening|strongman|hero|national_champion|grandmaster|great_grandmaster|martial_saint
  requests                                Xem đơn xin nhập tộc của người hầu đủ 30 năm
  requests personal                       Xem tâm nguyện đang chờ của nhân vật
  accept-servant <id>                     Nhận người hầu đang xin vào làm tộc nhân
  reject-servant <id>                     Từ chối đơn xin nhập tộc
  request-yes <id>                        Ủng hộ tâm nguyện của nhân vật
  request-no <id>                         Bác bỏ tâm nguyện của nhân vật
  origin                                 Xem khởi nguyên, mục tiêu và doctrine
  objective <id>                          Đặt mục tiêu legacy
  doctrine adopt <id>                     Thêm doctrine
  doctrine drop <id>                      Bỏ doctrine
  polity                                  Xem quốc gia, hoàng đế, triều cục và thuế
  stance <compliant|mercantile|martial|independent>
                                          Chọn lập trường với triều đình
  martial-arts                            Xem võ học gia tộc đang có
  immortal                                Xem tin tiên, liên hệ, linh điền và người tu luyện
  investigate <tin> <người> <cách> <0-100>
                                          Điều tra tin; cách: inquire|purchase|track|decode
  contact-immortal <tin> <đại-diện> <cách>
                                          Tiếp xúc cơ hội đã xác thực; cách: respectful|gift|service
  test-root <id>                          Dùng 1 linh thực kiểm tra tư chất
  cultivate <id> <clan|sect>             Dùng 10–18 linh thực tùy linh căn để bắt đầu khai linh
  cultivation-duty <id> <nhiệm-vụ>       cultivate|guard|teach|spirit_farming|sect_service|conceal
  cultivation-breakthrough <id>           Bắt đầu phá cảnh tiên đạo khi đủ tiến độ
  ritual <veil_heaven|bless_harvest|dao_communion> <chủ-lễ-id>
                                          Cử hành nghi thức tiên gia; đạo đàn hồi sau 3 tháng
  build-spirit-field                      Xây/nâng linh điền (tối đa cấp 5)
  economy | work | contribution | expertise | tasks | decisions
                                          Màn kinh tế, phân công, cống hiến, truyền thừa, việc cần làm, nhật ký bot
  activities                              Xem activity và pending event
  activity <escort|investigate|hire> <người-id> <đầu-tư> [đích/chuyên-môn]
                                          Chuyên môn hire: merchant|detective|guide|martial_trainer
  assign-activity <activity-id> <người-id...>
                                          Phân công lại tối đa ba người
  cancel-activity <activity-id>           Hủy activity, hoàn một phần chi phí chưa dùng
  choose-event <event-id> <choice-id>     Giải quyết pending event bằng effect engine chung
  projects                               Xem công trình gia tộc
  build <farmland|caravan|academy|training_ground|martial_hall|housing|clinic>
                                          Đầu tư nâng một công trình
  research                               Xem Tộc học viện (Toàn quyền chi 3% tiền dư/tháng)
  research <agriculture|wellness|martial> Đặt trọng tâm nghiên cứu
  traditions                             Xem bốn truyền thừa nghề
  asset <wooden_training_array|medicine_chamber|martial_library>
                                          Mua tài sản võ học một lần
  supply <medicine|books|training_gear|farm_tools|body_tonics>
                                          Mua vật tư hỗ trợ dùng trong tháng
  practice <id> <võ-học> <ngày>           Thực hành võ học theo ngày
  breakthrough <id>                       Bắt đầu bế quan đột phá võ đạo
  search-martial <id>                     Cử người tìm võ học mới (30 ngày, 10 tiền)
  teach <teacher-id> <student-id>         Bắt đầu dạy văn và võ cùng lúc
  stop-teach <student-id>                 Dừng dạy học trò
  sell <trader-id> <n>                   Bán n khẩu phần trên ngưỡng báo động 6 tháng
  advance <months|ngàyd|1m|1y>            Cho thời gian trôi, ví dụ advance 2, 10d, 1m, 1y
  Alias: s=status, m=members, e=economy, w=work, v=martial-arts, c=contribution, t=tasks, r=reports
  history                                 Xem biên niên sử gần đây
  save <tên-file>                         Lưu run vào saves/<tên-file>.json
  load <tên-file>                         Nạp run từ saves/<tên-file>.json
  help                                    Hiện trợ giúp
  quit                                    Thoát
`);
}

function describeEvent(state: GameState, item: { type: string; payload: Record<string, unknown> }): string | undefined {
  const name = (id: unknown) => typeof id === "string" ? nameOf(state, characterId(id)) : "?";
  if (item.type === "FARM_HARVESTED") return `${name(item.payload.characterId)} làm ra ${item.payload.food} khẩu phần.`;
  if (item.type === "FOOD_SOLD") return `${name(item.payload.characterId)} bán ${item.payload.amount} khẩu phần, thu ${item.payload.revenue} tiền.`;
  if (item.type === "SERVANT_HIRED") return `Đã tuyển ${name(item.payload.characterId)} giá ${item.payload.price}, Trí ${item.payload.intelligence}, Sức ${item.payload.health}.`;
  if (item.type === "MARTIAL_RETAINER_HIRED") return `Đã ký hợp đồng với ${name(item.payload.characterId)} (${rankName(String(item.payload.rank))}), phí ${item.payload.signingCost}, lương ${item.payload.monthlyWage}/tháng.`;
  if (item.type === "SERVANT_WAGE_PAID") return `Trả ${item.payload.amount} tiền lương cho ${name(item.payload.characterId)}.`;
  if (item.type === "MARTIAL_SERVICE_REVENUE") return `Võ đường thu ${item.payload.revenue} tiền từ huấn luyện, hộ viện và bảo tiêu.`;
  if (item.type === "CULTIVATION_SERVICE_REVENUE") return `${name(item.payload.characterId)} làm tiên vụ ${item.payload.duty}, mang về ${item.payload.revenue} tiền.`;
  if (item.type === "SERVANT_WAGE_UNPAID") return `Chưa trả lương ${name(item.payload.characterId)} (${item.payload.months}/2 tháng nợ).`;
  if (item.type === "SERVANT_LEFT_UNPAID") return `${name(item.payload.characterId)} rời đi vì bị nợ lương 2 tháng.`;
  if (item.type === "SERVANT_CITIZENSHIP_REQUESTED") return `${name(item.payload.characterId)} xin nhập tộc sau 30 năm phục vụ.`;
  if (item.type === "SERVANT_JOINED_CLAN") return `${name(item.payload.characterId)} đã trở thành tộc nhân Phạm gia.`;
  if (item.type === "SERVANT_CITIZENSHIP_REJECTED") return `Đã từ chối đơn nhập tộc của ${name(item.payload.characterId)}.`;
  if (item.type === "STEWARD_ASSIGNED_WORK") return `Quản gia chuyển ${Array.isArray(item.payload.characterIds) ? item.payload.characterIds.length : 0} người sang ${item.payload.occupation}.`;
  if (item.type === "FOOD_MARKET_PURCHASED") return `Gia tộc mua ${item.payload.amount} khẩu phần, tốn ${item.payload.cost} tiền.`;
  if (item.type === "WELFARE_GRANTED") return `${name(item.payload.characterId)} dùng ${item.payload.claims ?? 1} suất phúc lợi, tốn ${item.payload.contributionSpent ?? 0} điểm, tăng Sức ${item.payload.healthGain ?? 0} và Võ ${item.payload.martialGain ?? 0}.`;
  if (item.type === "CHARACTER_CAME_OF_AGE") return `${name(item.payload.characterId)} thành niên, được định hướng ${item.payload.track}; nền tảng tăng Trí ${item.payload.intelligenceGain}, Sức ${item.payload.healthGain}, Võ ${item.payload.martialGain}.`;
  if (item.type === "CHARACTER_MARRIED") return `${name(item.payload.characterId)} kết hôn với ${name(item.payload.spouseId)}${item.payload.requiresFamilySuite ? "; lập thêm một gia thất" : ""}.`;
  if (item.type === "FAMILY_EXPERTISE_LEVEL_UP") return `${({ agriculture: "Nông học", commerce: "Thương đạo", education: "Gia học" } as Record<string, string>)[String(item.payload.expertiseId)] ?? String(item.payload.expertiseId)} đạt cấp ${item.payload.level}.`;
  if (item.type === "WORK_ATTRIBUTE_INCREASED") return `${name(item.payload.characterId)} tăng ${item.payload.attribute} lên ${item.payload.newValue} nhờ làm việc.`;
  if (item.type === "WORK_BREAKTHROUGH_PROGRESS") return `${name(item.payload.characterId)} tích lũy thực tế để vượt mốc ${item.payload.attribute} (${item.payload.months}/2 tháng).`;
  if (item.type === "TEACHING_ATTRIBUTE_INCREASED") return `${name(item.payload.studentId)} tăng ${item.payload.attribute} lên ${item.payload.newValue} nhờ học.`;
  if (item.type === "EXAM_PREPARATION_PROGRESS") return `${name(item.payload.studentId)} ôn mốc ${item.payload.attribute} (${item.payload.months}/3 tháng).`;
  if (item.type === "MARTIAL_ART_STAGE_ADVANCED") return `${name(item.payload.characterId)} đạt ${item.payload.stage} trong võ học ${item.payload.martialArtId}.`;
  if (item.type === "MARTIAL_ARTS_INCREASED") return `${name(item.payload.characterId)} tăng Võ thuật lên ${item.payload.newValue}.`;
  if (item.type === "IMMORTAL_INVESTIGATION_STARTED") return `${name(item.payload.investigatorId)} bắt đầu điều tra ${item.payload.intelId}, dự kiến ${item.payload.days} ngày.`;
  if (item.type === "IMMORTAL_RUMOR_DISCOVERED") return `Phát hiện tin tiên: ${item.payload.title} (${item.payload.intelId}).`;
  if (item.type === "IMMORTAL_INTEL_ADVANCED") return `${name(item.payload.investigatorId)} nâng manh mối ${item.payload.intelId} lên chi tiết ${item.payload.detailLevel}/4.`;
  if (item.type === "IMMORTAL_OPPORTUNITY_VERIFIED") return `Đã xác thực cơ hội tiên duyên ${item.payload.intelId}.`;
  if (item.type === "IMMORTAL_RITUAL_VEIL_PERFORMED") return `${name(item.payload.officiantId)} dựng Tàng Thiên Mạc, hiển lộ ${item.payload.visibilityDelta}.`;
  if (item.type === "IMMORTAL_RITUAL_HARVEST_BLESSED") return `${name(item.payload.officiantId)} gọi linh vũ, kho phàm tăng ${item.payload.mortalFoodGain} lương.`;
  if (item.type === "IMMORTAL_RITUAL_DAO_COMMUNION") return `${name(item.payload.officiantId)} mở đạo đàn cho ${item.payload.affectedCultivators} tu sĩ, mỗi người tăng ${item.payload.cultivationProgressGain} tiến độ.`;
  if (item.type === "IMMORTAL_RUMOR_DISPROVED") return `${name(item.payload.investigatorId)} chứng minh ${item.payload.intelId} là tin giả.`;
  if (item.type === "IMMORTAL_INVESTIGATION_FAILED") return `${name(item.payload.investigatorId)} chưa tìm được chứng cứ mới cho ${item.payload.intelId}.`;
  if (item.type === "IMMORTAL_PATH_UNLOCKED") return `Phạm gia kết duyên với ${item.payload.contactName}, nhận pháp thử linh căn và ${item.payload.spiritFood} linh thực trong kho.`;
  if (item.type === "IMMORTAL_CONTACT_FAILED") return `Lần tiếp xúc tiên duyên chưa thành; manh mối cần được củng cố lại.`;
  if (item.type === "SPIRITUAL_APTITUDE_REVEALED") return `${name(item.payload.characterId)} có tư chất ${aptitudeName(String(item.payload.aptitude) as CharacterState["spiritualAptitude"])}.`;
  if (item.type === "CULTIVATION_STARTED") return `${name(item.payload.characterId)} bắt đầu khai linh theo đường ${item.payload.affiliation}.`;
  if (item.type === "CULTIVATION_BREAKTHROUGH_STARTED") return `${name(item.payload.characterId)} bế quan phá ${item.payload.targetRealm}${item.payload.targetLayer ? ` tầng ${item.payload.targetLayer}` : ""}, còn ${item.payload.days} ngày.`;
  if (item.type === "CULTIVATION_BREAKTHROUGH_SUCCEEDED") return `${name(item.payload.characterId)} đột phá thành công ${item.payload.realm}${item.payload.layer ? ` tầng ${item.payload.layer}` : ""}.`;
  if (item.type === "CULTIVATION_BREAKTHROUGH_FAILED") return `${name(item.payload.characterId)} phá cảnh thất bại, chịu đạo thương ${item.payload.injuryMonths} tháng.`;
  if (item.type === "SPIRIT_FIELD_BUILT") return `Linh điền đạt cấp ${item.payload.level}.`;
  if (item.type === "LEGACY_OBJECTIVE_SET") return `Đặt mục tiêu legacy: ${LEGACY_OBJECTIVES[String(item.payload.objective) as LegacyObjectiveId]?.name ?? item.payload.objective}.`;
  if (item.type === "LEGACY_OBJECTIVE_COMPLETED") return `Hoàn thành mục tiêu legacy ${LEGACY_OBJECTIVES[String(item.payload.objective) as LegacyObjectiveId]?.name ?? item.payload.objective} với ${item.payload.score} điểm.`;
  if (item.type === "DOCTRINE_ADOPTED") return `Gia tộc chọn doctrine ${String(item.payload.doctrine)}.`;
  if (item.type === "DOCTRINE_DROPPED") return `Gia tộc bỏ doctrine ${String(item.payload.doctrine)}.`;
  if (item.type === "CHARACTER_REQUEST_CREATED") return `${name(item.payload.characterId)} có tâm nguyện mới: ${String(item.payload.title)}.`;
  if (item.type === "CHARACTER_REQUEST_SUPPORTED") return `${name(item.payload.characterId)} được ủng hộ tâm nguyện ${String(item.payload.ambition)}.`;
  if (item.type === "CHARACTER_REQUEST_REJECTED") return `${name(item.payload.characterId)} bị bác tâm nguyện ${String(item.payload.ambition)}.`;
  return undefined;
}
function printRequests(state: GameState): void {
  const servantRequests = Object.values(state.characters).filter(person => person.householdRole === "servant" && person.servantEmployment?.citizenshipRequestStatus === "pending" && person.status === "alive");
  const characterRequests = Object.values(state.characters).filter(person => person.personalRequest?.status === "pending" && person.status === "alive");
  if (!servantRequests.length && !characterRequests.length) { console.log("Không có request đang chờ."); return; }
  if (servantRequests.length) {
    console.log("\nĐơn xin nhập tộc:");
    for (const person of servantRequests) console.log(`- ${person.id}: ${nameOf(state, person.id)}. Dùng accept-servant hoặc reject-servant.`);
  }
  if (characterRequests.length) {
    console.log("\nTâm nguyện nhân vật:");
    for (const person of characterRequests) {
      const request = person.personalRequest!;
      console.log(`- ${person.id}: ${nameOf(state, person.id)} · ${request.title} · còn ${Math.max(0, request.expiresAtMonth - state.clock.totalMonths)} tháng · loyalty ${number(person.attributes.loyalty)} · stress ${number(person.stress ?? 0)}.`);
      console.log(`  ${request.description} Dùng request-yes ${person.id} hoặc request-no ${person.id}.`);
    }
  }
}
function saveFileName(value: string | undefined): string {
  const name = value?.endsWith(".json") ? value : `${value ?? ""}.json`;
  if (!value || basename(name) !== name) throw new Error("Tên file chỉ được là tên đơn, không chứa thư mục.");
  return name;
}
function setupFromArgs(): { origin?: RunOriginId; objective?: LegacyObjectiveId; doctrines?: DoctrineId[] } {
  const origin = argument("--origin", "") as RunOriginId | "";
  const objective = argument("--objective", "") as LegacyObjectiveId | "";
  const doctrines = listArgument("--doctrine") as DoctrineId[];
  return {
    origin: origin && ["balanced", "exiled_branch", "fallen_martial_hall", "merchant_debt", "healer_lineage", "frontier_settlers"].includes(origin) ? origin : undefined,
    objective: objective && ["survive_century", "martial_house", "merchant_league", "healer_legacy", "immortal_foothold"].includes(objective) ? objective : undefined,
    doctrines: doctrines.filter(item => ["survival_first", "honor_bound", "profit_seeking", "scholar_gentry", "martial_supremacy", "merciful_house"].includes(item)),
  };
}
async function runCommand(current: GameState, line: string): Promise<{ state: GameState; quit: boolean }> {
  let [verb = "", ...args] = line.trim().split(/\s+/);
  verb = ({ s: "status", m: "members", e: "economy", w: "work", v: "martial-arts", c: "contribution", t: "tasks", r: "reports", h: "help" } as Record<string, string>)[verb] ?? verb;
  if (!verb) return { state: current, quit: false };
  let result: ReturnType<typeof execute> | undefined;
  if (verb === "quit" || verb === "exit") return { state: current, quit: true };
  if (verb === "help") { printHelp(); return { state: current, quit: false }; }
  if (verb === "status") { printStatus(current); return { state: current, quit: false }; }
  if (verb === "members") {
    if (!args.length) printMembers(current);
    else if (args[0] === "dead") printMemberTable(current, true);
    else if (args[0] === "tree" && (!args[1] || args[1] === "living")) printFamilyTree(current, args[1] === "living");
    else console.log("Dùng members, members dead, members tree hoặc members tree living.");
    return { state: current, quit: false };
  }
  if (verb === "history") { printHistory(current); return { state: current, quit: false }; }
  if (verb === "reports") { printGameReports(latestReports); return { state: current, quit: false }; }
  if (verb === "tasks") { printTasks(current); return { state: current, quit: false }; }
  if (verb === "economy") { printEconomy(current); return { state: current, quit: false }; }
  if (verb === "activities" || verb === "events") { printActivities(current); return { state: current, quit: false }; }
  if (verb === "projects") { printProjects(current); return { state: current, quit: false }; }
  if (verb === "research" && !args.length) { printResearch(current); return { state: current, quit: false }; }
  if (verb === "traditions") { printTraditions(current); return { state: current, quit: false }; }
  if (verb === "work") { printWork(current); return { state: current, quit: false }; }
  if (verb === "contribution") { printContribution(current); return { state: current, quit: false }; }
  if (verb === "expertise") { printExpertise(current); return { state: current, quit: false }; }
  if (verb === "decisions") { printDecisions(current); return { state: current, quit: false }; }
  if (verb === "martial-arts") { printMartialArts(current); return { state: current, quit: false }; }
  if (verb === "immortal") { printImmortalPath(current); return { state: current, quit: false }; }
  if (verb === "requests") {
    if (!args.length || args[0] === "servant") printRequests(current);
    else if (args[0] === "personal") printRequests(current);
    else console.log("Dùng requests, requests servant hoặc requests personal.");
    return { state: current, quit: false };
  }
  if (verb === "origin") { printOriginSetup(current); return { state: current, quit: false }; }
  if (verb === "polity") { printPolity(current); return { state: current, quit: false }; }
  if (verb === "objective") {
    const objective = args[0] as LegacyObjectiveId | undefined;
    if (!objective || !["survive_century", "martial_house", "merchant_league", "healer_legacy", "immortal_foothold"].includes(objective)) { console.log("Mục tiêu không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_LEGACY_OBJECTIVE", objective });
  } else if (verb === "doctrine") {
    const action = args[0];
    const doctrine = args[1] as DoctrineId | undefined;
    if (!doctrine || !["survival_first", "honor_bound", "profit_seeking", "scholar_gentry", "martial_supremacy", "merciful_house"].includes(doctrine)) { console.log("Doctrine không hợp lệ."); return { state: current, quit: false }; }
    if (action === "adopt") result = execute(current, { type: "ADOPT_DOCTRINE", doctrine });
    else if (action === "drop") result = execute(current, { type: "DROP_DOCTRINE", doctrine });
    else { console.log("Dùng doctrine adopt <id> hoặc doctrine drop <id>."); return { state: current, quit: false }; }
  } else if (verb === "stance") {
    const stance = args[0] as PoliticalStance | undefined;
    if (!stance || !["compliant", "mercantile", "martial", "independent"].includes(stance)) { console.log("Lập trường không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_POLITICAL_STANCE", stance });
  } else if (verb === "request-yes" || verb === "request-no") {
    result = execute(current, { type: "RESPOND_CHARACTER_REQUEST", characterId: characterId(args[0] ?? ""), support: verb === "request-yes" });
  } else if (verb === "save") {
    try { const file = saveFileName(args[0]); await mkdir(join(process.cwd(), "saves"), { recursive: true }); await writeFile(join(process.cwd(), "saves", file), serializeSave(current), "utf8"); console.log(`Đã lưu saves/${file}.`); }
    catch (error) { console.log(`Không thể lưu: ${error instanceof Error ? error.message : String(error)}`); }
    return { state: current, quit: false };
  }
  if (verb === "load") {
    try { const file = saveFileName(args[0]); const state = loadSave(await readFile(join(process.cwd(), "saves", file), "utf8")); console.log(`Đã nạp saves/${file}.`); return { state, quit: false }; }
    catch (error) { console.log(`Không thể nạp: ${error instanceof Error ? error.message : String(error)}`); return { state: current, quit: false }; }
  }
  if (verb === "member") {
    const person = current.characters[characterId(args[0] ?? "")];
    if (!person) console.log("Không tìm thấy người có ID đó.");
    else console.log(`${nameOf(current, person.id)} (${person.id})\nTrí tuệ ${person.attributes.intelligence}, Sức khỏe ${person.attributes.health}, chức danh ${person.occupation ?? "chưa có"}.\nLinh căn: ${person.spiritualAptitudeRevealed ? aptitudeName(person.spiritualAptitude) : "chưa kiểm tra"}${person.cultivation ? ` · ${cultivationName(person)} · nhiệm vụ ${person.cultivation.duty}` : ""}.`);
    return { state: current, quit: false };
  }

  if (verb === "activity") {
    const activityType = ({ escort: "escort_caravan", investigate: "investigate", hire: "hire_outsider" } as const)[args[0] ?? ""];
    if (!activityType) { console.log("Dùng activity escort|investigate|hire <người-id> <đầu-tư> [đích/chuyên-môn]."); return { state: current, quit: false }; }
    const specialty = activityType === "hire_outsider" ? args[3] as OutsiderSpecialty | undefined : undefined;
    if (specialty && !["merchant", "detective", "guide", "martial_trainer"].includes(specialty)) { console.log("Chuyên môn người ngoài không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "START_ACTIVITY", activityType: activityType as ActivityType, participantIds: [characterId(args[1] ?? "")], investment: Number(args[2]), ...(activityType === "hire_outsider" ? { specialty: specialty ?? "merchant" } : { target: args[3] }) });
  } else if (verb === "assign-activity") {
    result = execute(current, { type: "ASSIGN_ACTIVITY", activityId: activityId(args[0] ?? ""), participantIds: args.slice(1).map(characterId) });
  } else if (verb === "cancel-activity") {
    result = execute(current, { type: "CANCEL_ACTIVITY", activityId: activityId(args[0] ?? "") });
  } else if (verb === "choose-event") {
    result = execute(current, { type: "RESOLVE_EVENT", eventId: args[0] ?? "", choiceId: args[1] ?? "" });
  } else if (verb === "assign") {
    const occupation = args[1];
    if (occupation !== "farmer" && occupation !== "teacher" && occupation !== "trader" && occupation !== "scholar" && occupation !== "physician" && occupation !== "trainer" && occupation !== "artisan") { console.log("Chức danh không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_OCCUPATION", characterId: characterId(args[0] ?? ""), occupation });
  } else if (verb === "assign-all") {
    const occupation = args[0];
    if (occupation !== "farmer" && occupation !== "trader") { console.log("assign-all chỉ nhận farmer hoặc trader."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_ALL_OCCUPATIONS", occupation });
  } else if (verb === "unassign") {
    result = execute(current, { type: "SET_OCCUPATION", characterId: characterId(args[0] ?? ""), occupation: undefined });
  } else if (verb === "steward") {
    if (args[0] !== "on" && args[0] !== "off") { console.log("Dùng steward on hoặc steward off."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_STEWARD_AUTOMATION", enabled: args[0] === "on" });
  } else if (verb === "governance") {
    const mode = ({ manual: "manual", assisted: "assisted", full: "full_autonomy" } as const)[args[0] ?? ""];
    if (!mode) { console.log("Dùng governance manual, governance assisted hoặc governance full."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_GOVERNANCE_MODE", mode });
  } else if (verb === "strategy") {
    const strategy = args[0];
    if (strategy !== "survival" && strategy !== "prosperity" && strategy !== "education" && strategy !== "martial") { console.log("Dùng strategy survival, prosperity, education hoặc martial."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_FAMILY_STRATEGY", strategy });
  } else if (verb === "build") {
    const projectId = args[0];
    if (!["farmland", "caravan", "academy", "training_ground", "martial_hall", "housing", "clinic"].includes(projectId)) { console.log("Công trình không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "BUILD_FAMILY_PROJECT", projectId: projectId as "farmland" | "caravan" | "academy" | "training_ground" | "martial_hall" | "housing" | "clinic" });
  } else if (verb === "research") {
    const researchId = args[0];
    if (researchId !== "agriculture" && researchId !== "wellness" && researchId !== "martial") { console.log("Dùng research agriculture, research wellness hoặc research martial."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_RESEARCH_FOCUS", researchId });
  } else if (verb === "asset") {
    const assetId = args[0];
    if (assetId !== "wooden_training_array" && assetId !== "medicine_chamber" && assetId !== "martial_library") { console.log("Tài sản không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "BUY_FAMILY_ASSET", assetId });
  } else if (verb === "supply") {
    const supplyId = args[0];
    if (!["medicine", "books", "training_gear", "farm_tools", "body_tonics"].includes(supplyId)) { console.log("Vật tư không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "BUY_SUPPORT_SUPPLY", supplyId: supplyId as "medicine" | "books" | "training_gear" | "farm_tools" | "body_tonics" });
  } else if (verb === "hire") {
    result = execute(current, { type: "HIRE_SERVANT", price: Number(args[0]) });
  } else if (verb === "hire-martial") {
    const rank = args[0] as MartialRank;
    if (!["body_tempering", "bone_strengthening", "strongman", "hero", "national_champion", "grandmaster", "great_grandmaster", "martial_saint"].includes(rank)) { console.log("Cảnh giới võ khách không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "HIRE_MARTIAL_RETAINER", rank });
  } else if (verb === "accept-servant" || verb === "reject-servant") {
    result = execute(current, { type: "DECIDE_SERVANT_CITIZENSHIP", characterId: characterId(args[0] ?? ""), accept: verb === "accept-servant" });
  } else if (verb === "practice") {
    result = execute(current, { type: "PRACTICE_MARTIAL_ART", characterId: characterId(args[0] ?? ""), martialArtId: args[1] ?? "", days: Number(args[2]) });
  } else if (verb === "breakthrough") {
    result = execute(current, { type: "START_MARTIAL_BREAKTHROUGH", characterId: characterId(args[0] ?? "") });
  } else if (verb === "search-martial") {
    result = execute(current, { type: "SEARCH_MARTIAL_ART", characterId: characterId(args[0] ?? "") });
  } else if (verb === "investigate") {
    const approach = args[2] as InvestigationApproach;
    if (!["inquire", "purchase", "track", "decode"].includes(approach)) { console.log("Cách điều tra phải là inquire, purchase, track hoặc decode."); return { state: current, quit: false }; }
    result = execute(current, { type: "START_IMMORTAL_INVESTIGATION", intelId: (args[0] ?? "") as IntelId, investigatorId: characterId(args[1] ?? ""), approach, investment: Number(args[3]) });
  } else if (verb === "contact-immortal") {
    const approach = args[2];
    if (approach !== "respectful" && approach !== "gift" && approach !== "service") { console.log("Cách tiếp xúc phải là respectful, gift hoặc service."); return { state: current, quit: false }; }
    result = execute(current, { type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId: (args[0] ?? "") as IntelId, representativeId: characterId(args[1] ?? ""), approach });
  } else if (verb === "test-root") {
    result = execute(current, { type: "TEST_SPIRITUAL_APTITUDE", characterId: characterId(args[0] ?? "") });
  } else if (verb === "cultivate") {
    const affiliation = args[1];
    if (affiliation !== "clan" && affiliation !== "sect") { console.log("Dùng cultivate <id> clan hoặc cultivate <id> sect."); return { state: current, quit: false }; }
    result = execute(current, { type: "START_CULTIVATION", characterId: characterId(args[0] ?? ""), affiliation });
  } else if (verb === "cultivation-duty") {
    const duty = args[1] as CultivationDuty;
    if (!["cultivate", "guard", "teach", "spirit_farming", "sect_service", "conceal"].includes(duty)) { console.log("Nhiệm vụ tu sĩ không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "SET_CULTIVATION_DUTY", characterId: characterId(args[0] ?? ""), duty });
  } else if (verb === "cultivation-breakthrough") {
    result = execute(current, { type: "START_CULTIVATION_BREAKTHROUGH", characterId: characterId(args[0] ?? "") });
  } else if (verb === "ritual") {
    const ritualId = args[0] as ImmortalRitualId;
    if (!["veil_heaven", "bless_harvest", "dao_communion"].includes(ritualId)) { console.log("Nghi thức không hợp lệ: veil_heaven, bless_harvest hoặc dao_communion."); return { state: current, quit: false }; }
    result = execute(current, { type: "PERFORM_IMMORTAL_RITUAL", ritualId, officiantId: characterId(args[1] ?? "") });
  } else if (verb === "build-spirit-field") {
    result = execute(current, { type: "BUILD_SPIRIT_FIELD" });
  } else if (verb === "teach") {
    result = execute(current, { type: "START_TEACHING", teacherId: characterId(args[0] ?? ""), studentId: characterId(args[1] ?? "") });
  } else if (verb === "stop-teach") {
    result = execute(current, { type: "STOP_TEACHING", studentId: characterId(args[0] ?? "") });
  } else if (verb === "sell") {
    result = execute(current, { type: "SELL_FOOD", characterId: characterId(args[0] ?? ""), amount: Number(args[1]) });
  } else if (verb === "advance") {
    const value = args[0] ?? "";
    result = value === "1m" ? execute(current, { type: "ADVANCE_TIME", months: 1 }) : value === "1y" ? execute(current, { type: "ADVANCE_TIME", months: 12 }) : value.endsWith("d") ? execute(current, { type: "ADVANCE_DAYS", days: Number(value.slice(0, -1)) }) : execute(current, { type: "ADVANCE_TIME", months: Number(value) });
  } else if (!result) { console.log("Lệnh không hợp lệ. Gõ help để xem các lệnh."); return { state: current, quit: false }; }

  if (!result.success) console.log(`Không thực hiện: ${result.errors.map(error => error.message).join(" ")}`);
  else if (verb === "advance" && result.reports.length) {
    latestReports = result.reports;
    printGameReports(result.reports);
    printStatus(result.state);
  }
  else {
    const farm = result.emittedEvents.filter(event => event.type === "FARM_HARVESTED"); const sales = result.emittedEvents.filter(event => event.type === "FOOD_SOLD");
    const summary: string[] = [];
    if (farm.length) summary.push(`${farm.length} farmer làm ra ${farm.reduce((n, e) => n + Number(e.payload.food), 0)} khẩu phần.`);
    if (sales.length) summary.push(`${sales.length} lượt trade, thu ${sales.reduce((n, e) => n + Number(e.payload.revenue), 0).toFixed(2)} tiền.`);
    const details = result.emittedEvents.filter(event => event.type !== "MONTH_ADVANCED" && event.type !== "FARM_HARVESTED" && event.type !== "FOOD_SOLD" && event.type !== "SERVANT_WAGE_PAID").map(event => describeEvent(result.state, event)).filter((item): item is string => Boolean(item));
    details.unshift(...summary);
    console.log(details.length ? details.join("\n") : "Đã thực hiện.");
  }
  return { state: result.state, quit: false };
}

async function runInteractive(seed: string): Promise<void> {
  let state = createGame(seed, setupFromArgs());
  const readline = createInterface({ input, output });
  console.log(`Phạm Gia Ký interactive · seed ${seed}`);
  printHelp(); printStatus(state);
  try {
    output.write("\npham-gia> ");
    for await (const answer of readline) {
      const next = await runCommand(state, answer);
      state = next.state;
      if (next.quit) break;
      if (state.gameOver) break;
      output.write("\npham-gia> ");
    }
  } finally { readline.close(); }
  if (state.gameOver) console.log("Phạm gia đã tuyệt tự.");
}

function runBatch(seed: string): void {
  const years = Number(argument("--years", "100"));
  if (!Number.isInteger(years) || years < 1 || years > 1000) throw new Error("--years must be an integer from 1 to 1000.");
  let state = createGame(seed, setupFromArgs());
  const initialCharacters = Object.keys(state.characters).length;
  let remainingMonths = years * 12;
  while (remainingMonths > 0 && !state.gameOver) {
    const months = Math.min(remainingMonths, 1200);
    const result = execute(state, { type: "ADVANCE_TIME", months });
    if (!result.success) throw new Error(result.errors.map(error => error.message).join("; "));
    state = result.state; remainingMonths -= months;
  }
  const births = state.history.filter(item => item.category === "birth").length;
  const leaders = state.history.filter(item => item.category === "succession").length;
  console.log(`Phạm gia ${state.gameOver ? "tồn tại" : "đã vận hành"} ${state.clock.year - 1} năm.`);
  console.log(`Sinh ra ${births} thành viên mới (khởi đầu ${initialCharacters} người).`);
  console.log(`Có ${leaders} đời tộc trưởng.`);
  if (state.gameOver) console.log(`Gia tộc tuyệt tự vào năm ${state.clock.year}.`);
  else console.log(`Hiện còn ${people(state).length} thành viên còn sống.`);
  console.log("\nBiên niên sử quan trọng:");
  for (const entry of state.history.filter(item => item.importance >= 4).slice(-12)) console.log(`Năm ${Math.floor(entry.month / 12) + 1}: ${entry.description}`);
}

const seed = argument("--seed", "normal-001");
if (process.argv.includes("--interactive")) await runInteractive(seed);
else runBatch(seed);
