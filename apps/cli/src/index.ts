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
function nameOf(state: GameState, id: CharacterId): string {
  const person = state.characters[id];
  return person ? `${person.identity.familyName} ${person.identity.firstName}` : String(id);
}
function foodMonths(state: GameState, amount: number): string {
  const population = people(state).length;
  return population === 0 ? "0" : (amount / population).toFixed(1);
}
function printStatus(state: GameState): void {
  const family = state.families[state.playerFamilyId];
  const reserve = people(state).length * 12;
  console.log(`\nNăm ${state.clock.year}, tháng ${state.clock.month}, ngày ${state.clock.day} · ${people(state).length} người sống · ngân quỹ ${family.treasury}`);
  console.log(`Tộc trưởng: ${nameOf(state, family.leaderId)}${family.coLeaderId ? ` · Đồng tộc trưởng: ${nameOf(state, family.coLeaderId)}` : ""}`);
  console.log(`Quản gia tự động: ${family.stewardAutomationEnabled ? "bật" : "tắt"}${family.stewardId ? ` · Quản gia: ${nameOf(state, family.stewardId)}${family.coStewardId ? ` · Đồng quản gia: ${nameOf(state, family.coStewardId)}` : ""}` : ""}`);
  console.log(`Kho chung (mục tiêu mỗi loại: ${reserve}, tức 12 tháng):`);
  console.log(`  hoa quả ${family.warehouse.fruit} (${foodMonths(state, family.warehouse.fruit)} tháng) | thịt ${family.warehouse.meat} (${foodMonths(state, family.warehouse.meat)} tháng) | gạo ${family.warehouse.rice} (${foodMonths(state, family.warehouse.rice)} tháng) | hạt ${family.warehouse.fruitSeeds}`);
  console.log(`Dạy học đang hoạt động: ${state.teachingAssignments.length}.`);
}
function printMembers(state: GameState): void {
  console.log("\nID                 Tên                 Tuổi  Trí  Sức  Võ   Cống hiến  Chức danh  Thân phận");
  for (const person of people(state)) {
    const years = Math.floor((state.clock.totalMonths - person.identity.birthMonth) / 12);
    const role = person.householdRole === "servant" ? `hầu (${person.servantEmployment?.unpaidWageMonths ?? 0}/2 nợ)` : "tộc nhân";
    console.log(`${String(person.id).padEnd(18)} ${`${person.identity.familyName} ${person.identity.firstName}`.padEnd(19)} ${String(years).padStart(3)}  ${String(person.attributes.intelligence).padStart(3)}  ${String(person.attributes.health).padStart(3)}  ${String(person.skills.martialArts).padStart(3)}  ${String(person.contributionPoints).padStart(9)}  ${(person.occupation ?? "-").padEnd(10)} ${role}`);
  }
  console.log("\nGia phả (cha mẹ · phối ngẫu · con cái):");
  for (const person of Object.values(state.characters)) {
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
}
function printHelp(): void {
  console.log(`
Lệnh:
  status                                  Xem thời gian, kho chung và ngân quỹ
  members                                 Liệt kê người sống, chỉ số và chức danh
  member <id>                             Xem chi tiết một người
  assign <id> <farmer|teacher|trader>     Gán chức danh (teacher cần Trí/Sức >= 40)
  assign-all <farmer|trader>              Gán toàn bộ người đang sống vào cùng nghề
  steward <on|off>                        Bật/tắt quản gia tự phân công người rảnh
  unassign <id>                           Bỏ chức danh
  hire <1-10>                             Tuyển người hầu; giá cao có Trí/Sức ban đầu cao hơn
  requests                                Xem đơn xin nhập tộc của người hầu đủ 30 năm
  accept-servant <id>                     Nhận người hầu đang xin vào làm tộc nhân
  reject-servant <id>                     Từ chối đơn xin nhập tộc
  martial-arts                            Xem võ học gia tộc đang có
  practice <id> <võ-học> <ngày>           Thực hành võ học theo ngày
  breakthrough <id>                       Bắt đầu bế quan đột phá võ đạo
  search-martial <id>                     Cử người tìm võ học mới (30 ngày, 10 tiền)
  teach <teacher-id> <student-id>         Bắt đầu dạy văn và võ cùng lúc
  stop-teach <student-id>                 Dừng dạy học trò
  sell <trader-id> <fruit|meat|rice> <n>  Bán n đơn vị thực phẩm trên ngưỡng báo động 6 tháng
  advance <months|ngàyd>                  Cho thời gian trôi, ví dụ advance 2 hoặc advance 10d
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
  const [verb = "", ...args] = line.trim().split(/\s+/);
  if (!verb) return { state: current, quit: false };
  if (verb === "quit" || verb === "exit") return { state: current, quit: true };
  if (verb === "help") { printHelp(); return { state: current, quit: false }; }
  if (verb === "status") { printStatus(current); return { state: current, quit: false }; }
  if (verb === "members") { printMembers(current); return { state: current, quit: false }; }
  if (verb === "history") { printHistory(current); return { state: current, quit: false }; }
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
    result = value.endsWith("d") ? execute(current, { type: "ADVANCE_DAYS", days: Number(value.slice(0, -1)) }) : execute(current, { type: "ADVANCE_TIME", months: Number(value) });
  } else { console.log("Lệnh không hợp lệ. Gõ help để xem các lệnh."); return { state: current, quit: false }; }

  if (!result.success) console.log(`Không thực hiện: ${result.errors.map(error => error.message).join(" ")}`);
  else {
    const details = result.emittedEvents.filter(event => event.type !== "MONTH_ADVANCED").map(event => describeEvent(result.state, event)).filter((item): item is string => Boolean(item));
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
