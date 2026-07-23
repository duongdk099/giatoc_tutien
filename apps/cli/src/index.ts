import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { characterId, type CharacterId, type GameState } from "../../../packages/domain-common/src/index.js";
import { createGame, execute, loadSave, serializeSave } from "../../../packages/simulation-core/src/index.js";

function argument(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  return index >= 0 ? (process.argv[index + 1] ?? fallback) : fallback;
}

function people(state: GameState) { return Object.values(state.characters).filter(person => person.status === "alive"); }
function number(value: number): string { return Number(value.toFixed(2)).toLocaleString("en-US", { maximumFractionDigits: 2 }); }
const RANKS = [
  ["ordinary", "Người thường", 0, 0], ["body_tempering", "Luyện Thân", 30, 40], ["bone_strengthening", "Cường Cốt", 80, 80], ["strongman", "Tráng Sĩ", 180, 140], ["hero", "Hào Kiệt", 350, 220], ["national_champion", "Quốc Sĩ", 700, 350], ["grandmaster", "Tông Sư", 1400, 550], ["great_grandmaster", "Đại Tông Sư", 2800, 850], ["martial_saint", "Võ Thánh", 5600, 1300],
] as const;
const RANK_ART_REQUIREMENTS: Record<string, readonly ["easy" | "medium" | "hard" | "brutal", "novice" | "knowledgeable" | "proficient" | "expert"]> = { body_tempering: ["easy", "novice"], bone_strengthening: ["easy", "knowledgeable"], strongman: ["easy", "proficient"], hero: ["easy", "expert"], national_champion: ["medium", "expert"], grandmaster: ["hard", "proficient"], great_grandmaster: ["hard", "expert"], martial_saint: ["brutal", "expert"] };
const ART_STAGE_ORDER = ["untrained", "novice", "knowledgeable", "proficient", "expert"];
function rankName(rank: string): string { return RANKS.find(item => item[0] === rank)?.[1] ?? rank; }
function nextRank(person: ReturnType<typeof people>[number]) { const index = RANKS.findIndex(item => item[0] === person.martialRank); return RANKS[index + 1]; }
function nameOf(state: GameState, id: CharacterId): string {
  const person = state.characters[id];
  return person ? `${person.identity.familyName} ${person.identity.firstName}` : String(id);
}
function foodMonths(state: GameState, amount: number): string {
  const population = people(state).length;
  return population === 0 ? "0" : (amount / population).toFixed(1);
}
function governanceName(mode: GameState["families"][GameState["playerFamilyId"]]["governanceMode"]): string {
  return ({ manual: "Thủ công", assisted: "Hỗ trợ", full_autonomy: "Toàn quyền" } as const)[mode] ?? "Thủ công";
}
function strategyName(strategy: GameState["families"][GameState["playerFamilyId"]]["activeStrategy"]): string {
  return ({ survival: "Sinh tồn", prosperity: "Thương nghiệp", education: "Giáo dục", martial: "Võ bị" } as const)[strategy] ?? "Sinh tồn";
}
function printStatus(state: GameState): void {
  const family = state.families[state.playerFamilyId];
  const reserve = people(state).length * 12;
  console.log(`\nNăm ${state.clock.year}, tháng ${state.clock.month}, ngày ${state.clock.day} · ${people(state).length} người sống · ngân quỹ ${number(family.treasury)}`);
  console.log(`Tộc trưởng: ${nameOf(state, family.leaderId)}${family.coLeaderId ? ` · Đồng tộc trưởng: ${nameOf(state, family.coLeaderId)}` : ""}`);
  console.log(`Quản trị: ${governanceName(family.governanceMode)} · Đường lối: ${strategyName(family.activeStrategy)}${family.stewardId ? ` · Quản gia: ${nameOf(state, family.stewardId)}${family.coStewardId ? ` · Đồng quản gia: ${nameOf(state, family.coStewardId)}` : ""}` : ""}`);
  const rankPower = ["ordinary", "body_tempering", "bone_strengthening", "strongman", "hero", "national_champion", "grandmaster", "great_grandmaster", "martial_saint"];
  const pillar = people(state).sort((a, b) => rankPower.indexOf(b.martialRank) - rankPower.indexOf(a.martialRank) || b.skills.martialArts - a.skills.martialArts)[0];
  if (pillar && pillar.martialRank !== "ordinary") { const tier = rankPower.indexOf(pillar.martialRank); console.log(`Võ uy: ${rankName(pillar.martialRank)} — ${nameOf(state, pillar.id)} · Farm +${tier * 5}% · Tử vong tự nhiên -${tier * 5}% · Luyện võ +${tier * 5}%`); }
  console.log(`Kho chung (mục tiêu mỗi loại: ${reserve}, tức 12 tháng):`);
  console.log(`  hoa quả ${family.warehouse.fruit} (${foodMonths(state, family.warehouse.fruit)} tháng) | thịt ${family.warehouse.meat} (${foodMonths(state, family.warehouse.meat)} tháng) | gạo ${family.warehouse.rice} (${foodMonths(state, family.warehouse.rice)} tháng) | hạt ${family.warehouse.fruitSeeds}`);
  console.log(`Dạy học: ${state.teachingAssignments.length} | Việc cần xử lý: ${tasks(state).length}.`);
}
function printMembers(state: GameState, includeDead = false): void {
  console.log("\nID                 Tên                 Tuổi  Trí  Sức  Võ   Cảnh giới       Cống hiến  Chức danh  Thân phận");
  const listed = includeDead ? Object.values(state.characters).filter(person => person.status === "dead") : people(state);
  console.log(includeDead ? "\nNgười đã mất:" : "\nNgười đang sống:");
  for (const person of listed) {
    const years = Math.floor((state.clock.totalMonths - person.identity.birthMonth) / 12);
    const role = person.householdRole === "servant" ? `hầu (${person.servantEmployment?.unpaidWageMonths ?? 0}/2 nợ)` : "tộc nhân";
    console.log(`${String(person.id).padEnd(18)} ${`${person.identity.familyName} ${person.identity.firstName}`.padEnd(19)} ${String(years).padStart(3)}  ${String(person.attributes.intelligence).padStart(3)}  ${String(person.attributes.health).padStart(3)}  ${String(person.skills.martialArts).padStart(3)}  ${rankName(person.martialRank).padEnd(15)} ${number(person.contributionPoints).padStart(9)}  ${(person.occupation ?? "-").padEnd(10)} ${role}`);
  }
  console.log("\nGia phả (cha mẹ · phối ngẫu · con cái):");
  for (const person of listed) {
    const parents = person.parents.length ? person.parents.map(id => nameOf(state, id)).join(", ") : "—";
    const spouse = person.spouseId ? nameOf(state, person.spouseId) : "—";
    const children = person.children.length ? person.children.map(id => nameOf(state, id)).join(", ") : "—";
    console.log(`- ${nameOf(state, person.id)}: cha mẹ: ${parents}; phối ngẫu: ${spouse}; con: ${children}.`);
  }
}
function printHistory(state: GameState): void {
  console.log("\nBiên niên sử gần đây:");
  for (const entry of state.history.slice(-15)) console.log(`- Năm ${Math.floor(entry.month / 12) + 1}: ${entry.description}`);
}
function printMartialArts(state: GameState): void {
  console.log("\nVõ học gia tộc:");
  for (const art of Object.values(state.martialArts)) console.log(`- ${art.id}: ${art.name} (${art.difficulty}) — ${art.description}`);
  console.log("\nTiến độ võ đạo:");
  for (const person of people(state)) {
    const arts = Object.values(person.martialArtProgress).map(progress => `${progress.artId}: ${progress.stage} (${progress.practicePoints})`).join(" | ") || "chưa học";
    const next = nextRank(person);
    const target = next ? `→ ${next[1]}: Võ ${person.skills.martialArts}/${next[2]}, Sức ${person.attributes.health}/${next[3]}` : "đã tới đỉnh võ đạo";
    const retreat = person.martialRetreat ? ` | bế quan ${person.martialRetreat.remainingDays} ngày` : "";
    console.log(`- ${nameOf(state, person.id)} — ${rankName(person.martialRank)}${retreat}\n  ${target}\n  ${arts}`);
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
  for (const [label, amount] of [["hoa quả", family.warehouse.fruit], ["thịt", family.warehouse.meat], ["gạo", family.warehouse.rice]] as const) if (Number(foodMonths(state, amount)) < 6) result.push(`Kho ${label} dưới báo động 6 tháng.`);
  return result;
}
function printTasks(state: GameState): void { const items = tasks(state); console.log("\nViệc cần xử lý:"); if (!items.length) console.log("- Không có việc khẩn."); else for (const item of items) console.log(`- ${item}`); }
function printEconomy(state: GameState): void { const f = state.families[state.playerFamilyId]; console.log(`\nKinh tế\nTiền: ${number(f.treasury)} | Công đức gia tộc: ${number(f.contributionTreasury)}\nKho: quả ${number(f.warehouse.fruit)} | thịt ${number(f.warehouse.meat)} | gạo ${number(f.warehouse.rice)} | hạt ${number(f.warehouse.fruitSeeds)}\nNgười hầu: ${people(state).filter(p => p.householdRole === "servant").length} (lương tối thiểu/tháng: ${people(state).filter(p => p.householdRole === "servant").length})`); }
function printProjects(state: GameState): void { const f = state.families[state.playerFamilyId]; console.log("\nCông trình gia tộc:"); for (const [id, level] of Object.entries(f.projects)) console.log(`- ${id}: cấp ${level}/5`); }
function printWork(state: GameState): void { console.log("\nPhân công:"); for (const key of ["farmer", "trader", "teacher"] as const) console.log(`- ${key}: ${people(state).filter(p => p.occupation === key && !p.martialTrainingArtId).map(p => nameOf(state, p.id)).join(", ") || "—"}`); console.log(`- Luyện võ: ${people(state).filter(p => p.martialTrainingArtId).map(p => nameOf(state, p.id)).join(", ") || "—"}`); }
function printContribution(state: GameState): void { console.log("\nCống hiến:"); for (const person of people(state).sort((a, b) => b.contributionPoints - a.contributionPoints)) console.log(`- ${nameOf(state, person.id)}: ${number(person.contributionPoints)}`); }
function printDecisions(state: GameState): void {
  const decisions = state.families[state.playerFamilyId].decisionLog;
  console.log("\nNhật ký tự trị:");
  if (!decisions.length) console.log("- Chưa có quyết sách tự động.");
  for (const item of decisions.slice(-20)) console.log(`- Tháng ${item.month}, ngày ${item.day} · ${item.decidedBy === "leader" ? "Tộc trưởng" : "Quản gia"}: ${item.action}. ${item.reason}`);
}
function printHelp(): void {
  console.log(`
Lệnh:
  status                                  Xem thời gian, kho chung và ngân quỹ
  members [dead]                          Liệt kê người sống; thêm dead để xem người đã mất
  member <id>                             Xem chi tiết một người
  assign <id> <farmer|teacher|trader>     Gán chức danh (teacher cần Trí/Sức >= 40)
  assign-all <farmer|trader>              Gán toàn bộ người đang sống vào cùng nghề
  governance <manual|assisted|full>       Chọn Thủ công, Hỗ trợ, hoặc Toàn quyền
  strategy <survival|prosperity|education|martial>
                                          Đặt đường lối ở Thủ công/Hỗ trợ (Toàn quyền tự chọn)
  steward <on|off>                        Alias cũ: on = Hỗ trợ, off = Thủ công
  unassign <id>                           Bỏ chức danh
  hire <1-10>                             Tuyển người hầu; giá cao có Trí/Sức ban đầu cao hơn
  requests                                Xem đơn xin nhập tộc của người hầu đủ 30 năm
  accept-servant <id>                     Nhận người hầu đang xin vào làm tộc nhân
  reject-servant <id>                     Từ chối đơn xin nhập tộc
  martial-arts                            Xem võ học gia tộc đang có
  economy | work | contribution | tasks | decisions
                                          Màn kinh tế, phân công, cống hiến, việc cần làm, nhật ký bot
  projects                               Xem công trình gia tộc
  build <farmland|caravan|academy|training_ground|housing|clinic>
                                          Đầu tư nâng một công trình
  supply <medicine|books|training_gear|farm_tools|body_tonics>
                                          Mua vật tư hỗ trợ dùng trong tháng
  practice <id> <võ-học> <ngày>           Thực hành võ học theo ngày
  breakthrough <id>                       Bắt đầu bế quan đột phá võ đạo
  search-martial <id>                     Cử người tìm võ học mới (30 ngày, 10 tiền)
  teach <teacher-id> <student-id>         Bắt đầu dạy văn và võ cùng lúc
  stop-teach <student-id>                 Dừng dạy học trò
  sell <trader-id> <fruit|meat|rice> <n>  Bán n đơn vị thực phẩm trên ngưỡng báo động 6 tháng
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
  if (item.type === "FARM_HARVESTED") return `${name(item.payload.characterId)} thu: ${item.payload.fruit} hoa quả, ${item.payload.meat} thịt, ${item.payload.rice} gạo.`;
  if (item.type === "FOOD_SOLD") return `${name(item.payload.characterId)} bán ${item.payload.amount} ${item.payload.resource}, thu ${item.payload.revenue} tiền.`;
  if (item.type === "SERVANT_HIRED") return `Đã tuyển ${name(item.payload.characterId)} giá ${item.payload.price}, Trí ${item.payload.intelligence}, Sức ${item.payload.health}.`;
  if (item.type === "SERVANT_WAGE_PAID") return `Trả 1 tiền lương cho ${name(item.payload.characterId)}.`;
  if (item.type === "SERVANT_WAGE_UNPAID") return `Chưa trả lương ${name(item.payload.characterId)} (${item.payload.months}/2 tháng nợ).`;
  if (item.type === "SERVANT_LEFT_UNPAID") return `${name(item.payload.characterId)} rời đi vì bị nợ lương 2 tháng.`;
  if (item.type === "SERVANT_CITIZENSHIP_REQUESTED") return `${name(item.payload.characterId)} xin nhập tộc sau 30 năm phục vụ.`;
  if (item.type === "SERVANT_JOINED_CLAN") return `${name(item.payload.characterId)} đã trở thành tộc nhân Phạm gia.`;
  if (item.type === "SERVANT_CITIZENSHIP_REJECTED") return `Đã từ chối đơn nhập tộc của ${name(item.payload.characterId)}.`;
  if (item.type === "STEWARD_ASSIGNED_WORK") return `Quản gia chuyển ${Array.isArray(item.payload.characterIds) ? item.payload.characterIds.length : 0} người sang ${item.payload.occupation}.`;
  if (item.type === "FOOD_AUTO_REPLENISHED") return `Kho ${item.payload.resource} được tự bổ sung ${item.payload.amount}.`;
  if (item.type === "WORK_ATTRIBUTE_INCREASED") return `${name(item.payload.characterId)} tăng ${item.payload.attribute} lên ${item.payload.newValue} nhờ làm việc.`;
  if (item.type === "WORK_BREAKTHROUGH_PROGRESS") return `${name(item.payload.characterId)} tích lũy thực tế để vượt mốc ${item.payload.attribute} (${item.payload.months}/2 tháng).`;
  if (item.type === "TEACHING_ATTRIBUTE_INCREASED") return `${name(item.payload.studentId)} tăng ${item.payload.attribute} lên ${item.payload.newValue} nhờ học.`;
  if (item.type === "EXAM_PREPARATION_PROGRESS") return `${name(item.payload.studentId)} ôn mốc ${item.payload.attribute} (${item.payload.months}/3 tháng).`;
  if (item.type === "MARTIAL_ART_STAGE_ADVANCED") return `${name(item.payload.characterId)} đạt ${item.payload.stage} trong võ học ${item.payload.martialArtId}.`;
  if (item.type === "MARTIAL_ARTS_INCREASED") return `${name(item.payload.characterId)} tăng Võ thuật lên ${item.payload.newValue}.`;
  return undefined;
}
function printRequests(state: GameState): void {
  const requests = Object.values(state.characters).filter(person => person.householdRole === "servant" && person.servantEmployment?.citizenshipRequestStatus === "pending" && person.status === "alive");
  if (!requests.length) { console.log("Không có đơn xin nhập tộc đang chờ."); return; }
  for (const person of requests) console.log(`- ${person.id}: ${nameOf(state, person.id)}. Dùng accept-servant hoặc reject-servant.`);
}
function saveFileName(value: string | undefined): string {
  const name = value?.endsWith(".json") ? value : `${value ?? ""}.json`;
  if (!value || basename(name) !== name) throw new Error("Tên file chỉ được là tên đơn, không chứa thư mục.");
  return name;
}
async function runCommand(current: GameState, line: string): Promise<{ state: GameState; quit: boolean }> {
  let [verb = "", ...args] = line.trim().split(/\s+/);
  verb = ({ s: "status", m: "members", e: "economy", w: "work", v: "martial-arts", c: "contribution", t: "tasks", r: "reports", h: "help" } as Record<string, string>)[verb] ?? verb;
  if (!verb) return { state: current, quit: false };
  if (verb === "quit" || verb === "exit") return { state: current, quit: true };
  if (verb === "help") { printHelp(); return { state: current, quit: false }; }
  if (verb === "status") { printStatus(current); return { state: current, quit: false }; }
  if (verb === "members") { printMembers(current, args[0] === "dead"); return { state: current, quit: false }; }
  if (verb === "history") { printHistory(current); return { state: current, quit: false }; }
  if (verb === "reports") { printHistory(current); return { state: current, quit: false }; }
  if (verb === "tasks") { printTasks(current); return { state: current, quit: false }; }
  if (verb === "economy") { printEconomy(current); return { state: current, quit: false }; }
  if (verb === "projects") { printProjects(current); return { state: current, quit: false }; }
  if (verb === "work") { printWork(current); return { state: current, quit: false }; }
  if (verb === "contribution") { printContribution(current); return { state: current, quit: false }; }
  if (verb === "decisions") { printDecisions(current); return { state: current, quit: false }; }
  if (verb === "martial-arts") { printMartialArts(current); return { state: current, quit: false }; }
  if (verb === "requests") { printRequests(current); return { state: current, quit: false }; }
  if (verb === "save") {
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
    else console.log(`${nameOf(current, person.id)} (${person.id})\nTrí tuệ ${person.attributes.intelligence}, Sức khỏe ${person.attributes.health}, chức danh ${person.occupation ?? "chưa có"}.`);
    return { state: current, quit: false };
  }

  let result;
  if (verb === "assign") {
    const occupation = args[1];
    if (occupation !== "farmer" && occupation !== "teacher" && occupation !== "trader") { console.log("Chức danh phải là farmer, teacher hoặc trader."); return { state: current, quit: false }; }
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
    if (!["farmland", "caravan", "academy", "training_ground", "housing", "clinic"].includes(projectId)) { console.log("Công trình không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "BUILD_FAMILY_PROJECT", projectId: projectId as "farmland" | "caravan" | "academy" | "training_ground" | "housing" | "clinic" });
  } else if (verb === "supply") {
    const supplyId = args[0];
    if (!["medicine", "books", "training_gear", "farm_tools", "body_tonics"].includes(supplyId)) { console.log("Vật tư không hợp lệ."); return { state: current, quit: false }; }
    result = execute(current, { type: "BUY_SUPPORT_SUPPLY", supplyId: supplyId as "medicine" | "books" | "training_gear" | "farm_tools" | "body_tonics" });
  } else if (verb === "hire") {
    result = execute(current, { type: "HIRE_SERVANT", price: Number(args[0]) });
  } else if (verb === "accept-servant" || verb === "reject-servant") {
    result = execute(current, { type: "DECIDE_SERVANT_CITIZENSHIP", characterId: characterId(args[0] ?? ""), accept: verb === "accept-servant" });
  } else if (verb === "practice") {
    result = execute(current, { type: "PRACTICE_MARTIAL_ART", characterId: characterId(args[0] ?? ""), martialArtId: args[1] ?? "", days: Number(args[2]) });
  } else if (verb === "breakthrough") {
    result = execute(current, { type: "START_MARTIAL_BREAKTHROUGH", characterId: characterId(args[0] ?? "") });
  } else if (verb === "search-martial") {
    result = execute(current, { type: "SEARCH_MARTIAL_ART", characterId: characterId(args[0] ?? "") });
  } else if (verb === "teach") {
    result = execute(current, { type: "START_TEACHING", teacherId: characterId(args[0] ?? ""), studentId: characterId(args[1] ?? "") });
  } else if (verb === "stop-teach") {
    result = execute(current, { type: "STOP_TEACHING", studentId: characterId(args[0] ?? "") });
  } else if (verb === "sell") {
    const resource = args[1]; const amount = Number(args[2]);
    if (resource !== "fruit" && resource !== "meat" && resource !== "rice") { console.log("Loại thực phẩm phải là fruit, meat hoặc rice."); return { state: current, quit: false }; }
    result = execute(current, { type: "SELL_FOOD", characterId: characterId(args[0] ?? ""), resource, amount });
  } else if (verb === "advance") {
    const value = args[0] ?? "";
    result = value === "1m" ? execute(current, { type: "ADVANCE_TIME", months: 1 }) : value === "1y" ? execute(current, { type: "ADVANCE_TIME", months: 12 }) : value.endsWith("d") ? execute(current, { type: "ADVANCE_DAYS", days: Number(value.slice(0, -1)) }) : execute(current, { type: "ADVANCE_TIME", months: Number(value) });
  } else { console.log("Lệnh không hợp lệ. Gõ help để xem các lệnh."); return { state: current, quit: false }; }

  if (!result.success) console.log(`Không thực hiện: ${result.errors.map(error => error.message).join(" ")}`);
  else {
    const farm = result.emittedEvents.filter(event => event.type === "FARM_HARVESTED"); const sales = result.emittedEvents.filter(event => event.type === "FOOD_SOLD");
    const summary: string[] = [];
    if (farm.length) summary.push(`${farm.length} farmer thu ${farm.reduce((n, e) => n + Number(e.payload.fruit), 0)} quả, ${farm.reduce((n, e) => n + Number(e.payload.meat), 0)} thịt, ${farm.reduce((n, e) => n + Number(e.payload.rice), 0)} gạo.`);
    if (sales.length) summary.push(`${sales.length} lượt trade, thu ${sales.reduce((n, e) => n + Number(e.payload.revenue), 0).toFixed(2)} tiền.`);
    const details = result.emittedEvents.filter(event => event.type !== "MONTH_ADVANCED" && event.type !== "FARM_HARVESTED" && event.type !== "FOOD_SOLD" && event.type !== "SERVANT_WAGE_PAID").map(event => describeEvent(result.state, event)).filter((item): item is string => Boolean(item));
    details.unshift(...summary);
    console.log(details.length ? details.join("\n") : "Đã thực hiện.");
    if (verb === "advance") printStatus(result.state);
  }
  return { state: result.state, quit: false };
}

async function runInteractive(seed: string): Promise<void> {
  let state = createGame(seed);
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
  let state = createGame(seed);
  const initialCharacters = Object.keys(state.characters).length;
  let remainingMonths = years * 12;
  while (remainingMonths > 0 && !state.gameOver) {
    const result = execute(state, { type: "ADVANCE_TIME", months: Math.min(remainingMonths, 1200) });
    if (!result.success) throw new Error(result.errors.map(error => error.message).join("; "));
    state = result.state; remainingMonths -= 1200;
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
