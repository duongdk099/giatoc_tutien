import { createGame, execute } from "../../../packages/simulation-core/src/index.js";

function argument(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  return index >= 0 ? (process.argv[index + 1] ?? fallback) : fallback;
}

const seed = argument("--seed", "normal-001");
const years = Number(argument("--years", "100"));
if (!Number.isInteger(years) || years < 1 || years > 1000) throw new Error("--years must be an integer from 1 to 1000.");

let state = createGame(seed);
const initialCharacters = Object.keys(state.characters).length;
let remainingMonths = years * 12;
while (remainingMonths > 0 && !state.gameOver) {
  const result = execute(state, { type: "ADVANCE_TIME", months: Math.min(remainingMonths, 1200) });
  if (!result.success) throw new Error(result.errors.map(error => error.message).join("; "));
  state = result.state;
  remainingMonths -= 1200;
}
const births = state.history.filter(item => item.category === "birth").length;
const leaders = state.history.filter(item => item.category === "succession").length;

console.log(`Phạm gia ${state.gameOver ? "tồn tại" : "đã vận hành"} ${state.clock.year - 1} năm.`);
console.log(`Sinh ra ${births} thành viên mới (khởi đầu ${initialCharacters} người).`);
console.log(`Có ${leaders} đời tộc trưởng.`);
if (state.gameOver) console.log(`Gia tộc tuyệt tự vào năm ${state.clock.year}.`);
else console.log(`Hiện còn ${Object.values(state.characters).filter(person => person.status === "alive").length} thành viên còn sống.`);
console.log("\nBiên niên sử quan trọng:");
for (const entry of state.history.filter(item => item.importance >= 4).slice(-12)) console.log(`Năm ${Math.floor(entry.month / 12) + 1}: ${entry.description}`);
