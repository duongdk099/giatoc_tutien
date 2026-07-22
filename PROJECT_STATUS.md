# Phạm Gia Ký — Project Status & Technical Reference

> Cập nhật: 22/07/2026  
> Trạng thái: **Foundation / First simulation milestone complete**  
> Mục đích tài liệu: nguồn tham chiếu chung cho người làm game và Codex. Tài liệu này phân biệt rõ giữa **đã code**, **được thiết kế trong `plan.md`**, và **chưa làm**.

---

## 1. Dự án là gì?

**Phạm Gia Ký** là game quản lý gia tộc xuyên thế hệ trong bối cảnh tu tiên. Người chơi không điều khiển một nhân vật; họ quản lý Phạm gia qua nhiều đời: bảo toàn huyết mạch, phân công người, tích lũy tài nguyên và dần tiếp cận giới tu hành.

Fantasy trung tâm:

> Sau nhiều thế hệ tích lũy, Phạm gia cuối cùng cũng bước vào tiên lộ.

Định hướng gameplay trong thiết kế:

- Tycoon / management simulation.
- Các lựa chọn có hậu quả dài hạn.
- Lịch sử gia tộc tự phát sinh từ simulation.
- Không có realtime combat, open world, multiplayer, hoặc NPC LLM trong MVP.

Tài liệu thiết kế đầy đủ: [`plan.md`](./plan.md).

---

## 2. Trạng thái thực tế hiện tại

### Đã hoàn thành

Đây là một **TypeScript simulation core chạy bằng Node.js**, có một CLI batch để chạy mô phỏng tự động.

- Tạo một game mới với 12 thành viên Phạm gia.
- Seeded random number generator: cùng seed và cùng command sẽ cho cùng kết quả.
- Thời gian chạy theo tháng.
- Tính tuổi theo tháng.
- Hôn nhân ngẫu nhiên cho người trưởng thành chưa có phối ngẫu.
- Sinh con ngẫu nhiên cho cặp vợ chồng.
- Chết do tuổi già / xác suất tử vong.
- Kế vị khi tộc trưởng qua đời.
- Điều kiện gia tộc tuyệt tự khi không còn người trưởng thành đủ điều kiện lãnh đạo.
- Quan hệ spouse và parent/child được duy trì hai chiều.
- Biên niên sử: sinh, chết, hôn nhân, kế vị, tuyệt tự.
- Save/load JSON ở cấp simulation core.
- Invariant validation cho quan hệ gia tộc.
- CLI batch nhận `--seed` và `--years`.
- Unit test: determinism, save/load round-trip, command invalid.
- Typecheck TypeScript.

### Chưa hoàn thành

Các nội dung sau **có trong plan nhưng chưa được code**:

- CLI tương tác/repl.
- Thai kỳ theo nhiều tháng; hiện sinh con là một roll trực tiếp hàng tháng.
- Bệnh tật, thương tích, hồi phục, thuốc men.
- Kinh tế: tiền, thức ăn, chi phí, thu nhập, phá sản, thị trường.
- Nghề nghiệp và activities: farming, teaching, escort, trading, investigation, hire outsider.
- Event system, lựa chọn sự kiện, effect system, pending event queue.
- Intel/rumor, độ tin cậy tin tức, chuỗi gặp tiên nhân.
- Traits/modifier/requirement engine có nội dung gameplay thực.
- Martial system.
- Factions, locations, properties.
- Web UI React/Vite/Zustand.
- Desktop app Tauri.
- Autosave storage, migration framework, content validator, save inspector.
- Soak/balance tests quy mô lớn.

### Kết luận chính xác

Project hiện là **máy mô phỏng gia tộc ở milestone đầu tiên**, không phải game hoàn chỉnh và cũng chưa phải terminal game tương tác. Nó có thể chạy một seed trong nhiều năm để kiểm tra các nền tảng quan hệ, thế hệ, cái chết và kế vị.

---

## 3. Công nghệ và cách chạy

### Runtime hiện tại

- Runtime: Node.js.
- Ngôn ngữ: TypeScript.
- Test runner: Vitest.
- TypeScript runner cho CLI source: `tsx`.
- Package manager đang được dùng thực tế: **npm**.

`pnpm-workspace.yaml` đã tồn tại vì plan định hướng pnpm monorepo, nhưng môi trường lúc scaffold chưa có `pnpm`, nên dependency hiện được cài và lock bằng npm (`package-lock.json`).

**Quy ước hiện tại:** dùng npm. Không trộn lệnh `npm install` và `pnpm install` trong cùng một thời điểm. Nếu quyết định chuyển sang pnpm, cần cài pnpm, tạo lockfile pnpm, và bỏ `package-lock.json` theo một thay đổi có chủ đích.

### Lệnh hữu ích

```bash
# Cài dependency (hiện dùng npm)
npm install

# Typecheck toàn bộ project
npm run typecheck

# Chạy test
npm test

# Chạy simulation batch
npm run simulation:run -- --seed normal-001 --years 200
```

### Ví dụ output hiện tại

```text
Phạm gia tồn tại 157 năm.
Sinh ra 46 thành viên mới (khởi đầu 12 người).
Có 6 đời tộc trưởng.
Gia tộc tuyệt tự vào năm 158.
```

Kết quả cụ thể thay đổi theo seed.

---

## 4. Cấu trúc source hiện tại

```text
.
├── apps/
│   └── cli/
│       └── src/index.ts              # CLI batch hiện tại
├── packages/
│   ├── domain-common/
│   │   └── src/index.ts              # ID types và state/domain interfaces
│   └── simulation-core/
│       └── src/
│           ├── index.ts              # Game generator, RNG, simulation engine
│           └── index.test.ts         # Unit tests
├── plan.md                           # Game design/implementation plan gốc
├── PROJECT_STATUS.md                 # Tài liệu trạng thái này
├── package.json                      # Scripts và dev dependencies
├── package-lock.json                 # npm dependency lockfile
├── pnpm-workspace.yaml               # Workspace declaration, dùng khi chuyển pnpm
├── tsconfig.json                     # TypeScript project references
└── tsconfig.base.json                # Compiler defaults
```

### Về thư mục `dist/`

`dist/` là output JavaScript, source map và declaration do `tsc -b` tạo khi build/typecheck. Nó không phải source, không cần đọc hay chỉnh tay, và đã bị ignore bởi `.gitignore`.

Source cần chỉnh nằm trong `apps/*/src` và `packages/*/src`.

---

## 5. Kiến trúc hiện tại

### Mục tiêu kiến trúc

Simulation core phải không phụ thuộc vào UI, browser, database hoặc filesystem. Nó nhận game state + command, rồi trả về state mới + events + reports.

```text
GameState + GameCommand
        │
        ▼
simulation-core.execute(...)
        │
        ▼
CommandResult
  ├── state mới
  ├── domain events
  ├── reports
  └── errors
```

Điều này cho phép cùng một core dùng bởi CLI interactive, web UI, desktop app hoặc tests sau này.

### Package `domain-common`

Nơi định nghĩa data model và contract dùng chung:

- Branded ID: `CharacterId`, `FamilyId`, `ActivityInstanceId`.
- `GameState`, `GameMetaState`, `GameClockState`, `RandomState`.
- `CharacterState`, `FamilyState`, `HistoryEntry`.
- `GameCommand`, `DomainEvent`, `CommandResult`, `SaveGame`.

Nhiều field được tạo trước theo hướng plan (ví dụ attributes, skills, treasury, medicine), nhưng chưa phải field nào cũng có gameplay resolver dùng đến.

### Package `simulation-core`

API hiện dùng:

```ts
createGame(seed?: string): GameState
execute(state: GameState, command: GameCommand): CommandResult
serializeSave(state: GameState): string
loadSave(json: string): GameState
assertInvariants(state: GameState): void
```

Command hiện có duy nhất:

```ts
{ type: "ADVANCE_TIME", months: number }
```

Giới hạn mỗi command là 1–1200 tháng. CLI tự chia một run dài hơn thành các block 1200 tháng.

### CLI hiện tại

CLI parse:

- `--seed`, mặc định `normal-001`.
- `--years`, mặc định `100`, chấp nhận 1–1000.

Sau đó CLI tạo game, advance thời gian, và in:

- số năm đã chạy/tồn tại;
- số người sinh ra;
- số đời tộc trưởng;
- số người sống hoặc năm tuyệt tự;
- các history entry quan trọng cuối run.

CLI **không giữ prompt**, không đọc lệnh từ stdin và không save file vào disk. Save/load mới chỉ là hàm core để UI/CLI tương lai gọi.

---

## 6. Game state và simulation hiện có

### Game mới

Game mới tạo Phạm gia tại năm 1, tháng 1 với 12 người. Cấu trúc khởi đầu có:

- Tộc trưởng Phạm Đức Thành và vợ.
- Con trưởng, con dâu, con thứ, con gái.
- Em trai tộc trưởng và vợ.
- Một số trẻ thuộc thế hệ thứ ba.

Tên, attributes, skills và trait được random nhẹ bằng seed; quan hệ gia đình khởi đầu được set cố định để dễ debug.

### RNG

RNG dùng state nội bộ lưu trong `GameState.rng`:

- `seed`.
- `cursor`.
- `internalState`.

Không dùng `Math.random()` trong core. Mỗi lần roll cập nhật state RNG, nên save/load giữ được chuỗi random tiếp theo.

### Thứ tự xử lý tháng hiện tại

Mỗi tháng hiện xử lý theo thứ tự:

1. Tăng `totalMonths`, tính year/month.
2. Sinh `MONTH_ADVANCED` event.
3. Tìm các người trưởng thành độc thân, có xác suất hôn nhân và tạo phối ngẫu mới nếu phù hợp.
4. Tìm các phụ nữ trưởng thành đã kết hôn, có xác suất sinh con.
5. Roll tử vong cho mỗi nhân vật sống.
6. Nếu tộc trưởng chết, chọn người kế vị hoặc kết thúc gia tộc.
7. Cập nhật timestamp metadata.
8. Chạy invariant validation.

Đây **không phải** toàn bộ thứ tự trong design plan; health, activity, economy, intel, event system chưa tồn tại nên chưa có bước tương ứng.

### Hôn nhân và sinh con

- Người trưởng thành chưa có spouse, từ 18–35 tuổi, có thể kết hôn ngẫu nhiên.
- Phối ngẫu mới được tạo là thành viên Phạm gia cho mục đích prototype; đây là một giản lược và cần thiết kế lại khi thêm family/faction bên ngoài.
- Sinh con là roll trực tiếp theo tháng, chưa có `PregnancyState` hay thời gian mang thai.
- Có giới hạn thô là không tạo hôn nhân mới nếu tổng character đạt 60 người.

### Tử vong và kế vị

- Xác suất tử vong tăng theo tuổi; không có combat, bệnh hoặc tai nạn thực sự.
- Khi spouse chết, spouse relation còn lại bị gỡ để đảm bảo relation hai chiều.
- Kế vị hiện tự động: chọn người sống, trưởng thành theo ưu tiên generation, loyalty + intelligence, rồi tuổi.
- Đây là resolver tạm thời. Nó chưa có decision event khi có nhiều ứng viên và chưa xét toàn bộ tiêu chí của plan.

### History

`HistoryEntry` được ghi cho:

- birth;
- marriage;
- death;
- succession;
- extinction.

Mỗi entry có tháng, title, description, character liên quan và importance 1–5. CLI chỉ in một phần entry importance cao cuối run.

---

## 7. Invariant và test hiện tại

### Invariant đang kiểm tra

- Mỗi character phải thuộc family tồn tại.
- Spouse relation phải hai chiều.
- Parent/child relation phải hai chiều.
- Khi game chưa kết thúc, family leader phải còn sống.

### Test đang có

1. **Determinism:** hai game cùng seed, chạy cùng command 1.200 tháng, phải ra state bằng nhau.
2. **Save/load:** serialize state rồi load phải khôi phục state chính xác.
3. **Command validation:** không cho advance 0 tháng.

### Đã xác minh gần nhất

```text
npm run typecheck  → pass
npm test           → 3/3 test pass
npm run simulation:run -- --seed normal-001 --years 200 → pass
```

Run `normal-001` gần nhất tuyệt tự sau 157 năm simulation (năm 158), với 46 thành viên được sinh thêm và 6 đời tộc trưởng.

---

## 8. Những quyết định thiết kế đã chốt tạm thời

| Chủ đề | Quyết định hiện tại | Lý do |
| --- | --- | --- |
| Simulation unit | 1 tháng | Phù hợp plan, dễ tái tạo và debug. |
| RNG | Seeded stateful RNG | Determinism và save/load đáng tin. |
| Core | Thuần TypeScript | Không phụ thuộc UI/runtime bên ngoài. |
| UI | Chưa làm | Ưu tiên kiểm chứng simulation trước. |
| Persistence | JSON string trong core | Đủ cho prototype; chưa có file adapter. |
| Package manager | npm tạm thời | Môi trường chưa có pnpm lúc setup. |
| CLI | Batch | Chỉ để smoke test simulation, chưa là UX game. |

---

## 9. Các vấn đề / giới hạn cần nhớ

1. **Không nên gọi đây là MVP hoàn chỉnh.** Hiện chỉ hoàn thành foundation + family simulation thô.
2. **Không có quyết định có ý nghĩa cho người chơi.** Ngoài advance time, chưa có command gameplay khác.
3. **Hôn nhân/sinh con là prototype logic.** Chưa có pregnancy, chưa chống mọi trường hợp quan hệ phức tạp, và phối ngẫu được đưa ngay vào player family.
4. **Tên có thể trùng.** Name pool ngắn, nên chronicle có thể có nhiều nhân vật cùng tên.
5. **`dist/` chỉ là build artifact.** Không chỉnh trực tiếp và không commit.
6. **`package-lock.json` và `pnpm-workspace.yaml` cùng tồn tại.** Chọn npm hoặc chuyển hẳn pnpm trước khi mở rộng project.
7. **Save validation chưa dùng Zod.** Hiện validate cấu trúc tối thiểu và invariant; validation schema/migration đầy đủ là Phase 0/1 tiếp theo.
8. **Không có autosave thực tế.** `serializeSave` không tự ghi file.
9. **Không có health system.** Type `HealthCondition` tồn tại nhưng resolver chưa làm.

---

## 10. Roadmap đề xuất từ trạng thái hiện tại

Thứ tự này giữ sát `plan.md` nhưng điều chỉnh để nhanh chóng có “game chơi qua terminal”.

### Bước A — Hoàn thiện family simulation

- Thêm pregnancy state và birth sau 9 tháng.
- Thêm bệnh, injury, hồi phục và nguyên nhân chết.
- Hoàn thiện marriage rules; tránh quan hệ không hợp lệ.
- Làm succession candidate/scoring rõ ràng.
- Thêm soak test 100–200 năm và invariant mở rộng.
- Hoàn thiện save schema validation/migration.

**Kết quả:** simulation gia tộc đáng tin và có thể debug qua seed.

### Bước B — CLI interactive tối thiểu

- Thêm REPL đọc stdin.
- Lệnh: `help`, `status`, `members`, `member <id>`, `history`, `advance <months>`, `save <file>`, `load <file>`, `quit`.
- Hiển thị table/readable terminal output.
- Kết nối save/load JSON vào filesystem adapter của CLI.

**Kết quả:** người dùng có thể thực sự quan sát và điều khiển timeline qua terminal, dù chưa có kinh tế.

### Bước C — Economy + activities

- Monthly food consumption/income/cost.
- Farming, teaching, escort, trading trước.
- Command bắt đầu/hủy activity và assignment.
- Activity progress, completion, report, injury risk.

**Kết quả:** game bắt đầu có lựa chọn tài nguyên và nhân sự.

### Bước D — Events và intel

- Pending event queue + choice command.
- 20 event đầu tiên.
- Rumor/investigate progression.
- Chuỗi tiếp cận tiên nhân kết thúc vertical slice.

**Kết quả:** terminal game có mục tiêu, rủi ro và câu chuyện phát sinh.

### Bước E — Web UI

- Tạo `apps/web` bằng React + Vite.
- UI gọi đúng simulation core hiện có.
- Dashboard, member view, activities, events, history và save/load.

**Kết quả:** game chơi được không cần terminal.

---

## 11. Định nghĩa “game terminal chơi được”

Project được coi là terminal game playable khi người chơi có thể làm một run chỉ bằng terminal mà không biết API nội bộ.

Tối thiểu cần:

```text
> status
> members
> activities
> start farming gia-bao
> advance 1
> events
> choose northern-merchant accept
> history
> save run-01.json
```

Nó cần có ít nhất:

- trạng thái dễ đọc;
- decisions thực tế (phân công/chi tiền/chọn event);
- feedback sau mỗi tháng;
- save/load file;
- mục tiêu progress (tin đồn → điều tra → tiếp xúc tiên nhân);
- game-over và run summary.

Seed vẫn tồn tại trong terminal game: nó giúp run tái tạo được, debug được, và save/load không đổi kết quả. Seed không thay thế gameplay tương tác.

---

## 12. Cách cập nhật tài liệu này

Mỗi thay đổi có ý nghĩa nên cập nhật:

1. Mục “Đã hoàn thành” và “Chưa hoàn thành”.
2. Cấu trúc source nếu thêm package/app mới.
3. Command/API mới.
4. Test/invariant mới và kết quả verify.
5. Quyết định thiết kế thay đổi.
6. Mục roadmap: đánh dấu bước hoàn thành và cập nhật bước kế tiếp.

Không ghi một tính năng là hoàn thành chỉ vì interface/type đã có. Chỉ đánh dấu hoàn thành khi behavior đã được implement và verify.
