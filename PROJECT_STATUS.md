# Phạm Gia Ký — Project Status & Technical Reference

> Cập nhật: 23/07/2026
> Trạng thái: **MVP simulation core / Ready for immortal-path vertical slice**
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

Đây là một **TypeScript simulation core chạy bằng Node.js**, có CLI batch và CLI interactive để chơi một run quản lý gia tộc/võ đạo.

- Tạo một game mới với 12 thành viên Phạm gia.
- Seeded random number generator: cùng seed và cùng command sẽ cho cùng kết quả.
- Thời gian chạy theo tháng và ngày; kinh tế xử lý theo chu kỳ tháng, võ học theo ngày.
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
- CLI interactive qua `--interactive`, gồm quản lý nghề, quản gia, người hầu, cống hiến, dạy học, trade, save/load, võ học, thực hành, bế quan, tìm bí kíp và advance theo ngày/tháng.
- Unit test: determinism, save/load round-trip, command invalid.
- Typecheck TypeScript.
- Kho chung gồm hoa quả, thịt, gạo và hạt giống; mỗi người sống dùng 1 đơn vị mỗi loại mỗi tháng.
- Kho nhắm tới mức dự trữ 12 tháng; nếu một loại xuống dưới 6 tháng thì tự bổ sung về mức 12 tháng.
- Làm ruộng: mỗi nông dân tạo hoa quả, thịt và gạo. Một hạt hoa quả sau một tháng cho hoa quả và 3 hạt giống mới; thịt/gạo chưa cần đầu vào trong prototype.
- Trade thực phẩm chỉ bán được lượng trên ngưỡng báo động sáu tháng và cần người mang chức danh `trader`.
- Chức danh `teacher` cần Trí tuệ và Sức khỏe từ 40 trở lên. Dạy văn tăng Trí tuệ, dạy võ tăng Võ thuật; cả hai có tốc độ gốc +1/tháng, ôn/thi ba tháng ở mỗi mốc chục và trần theo chỉ số tương ứng của thầy +10. Farm tăng Sức khỏe, trade tăng Trí tuệ với tốc độ gốc +1 mỗi 4 tháng; mốc chục qua lao động chờ thêm 2 tháng thực tế, không cần ôn thi.
- Tộc trưởng đầu tiên là con gia chủ Phạm Văn Hưng. Khi kế vị, người trưởng thành còn sống có Trí tuệ cao nhất là tộc trưởng; võ giả có Võ thuật cao nhất là đồng tộc trưởng khi điểm Võ thuật này bằng điểm Trí tuệ đỉnh.
- Trade nhận bonus vô hạn theo Trí tuệ: từ 10 trở lên, mỗi điểm thêm 0,5% doanh thu. Farm hoa quả nhận bonus theo Sức khỏe với hệ số ×2, ×3 khi trên 50, ×4 khi trên 100.
- Trader tự bán hoa quả, thịt và gạo đến ngưỡng báo động 6 tháng rồi dừng; giá cơ bản là 1 tiền/đơn vị trước bonus Trí tuệ.
- Clock có ngày cho hoạt động võ học. Normal bắt đầu thấp với võ học Dễ `Phạm Gia Cơ Sở Quyền`; thực hành theo ngày mở Vỡ lòng / Hiểu biết / Thành thạo / Chuyên gia ở 10 / 100 / 1.000 / 10.000 điểm cơ bản, nhân theo độ khó.
- Mỗi nhân vật có điểm cống hiến; trẻ có 120 điểm trợ cấp học, người lớn có 20. Farm, trade, dạy học và thực hành võ học tạo/di chuyển điểm theo luật thiết kế.
- Võ đạo đã có bế quan đột phá theo ngưỡng Luyện Thân → Võ Thánh; quản gia tự cho người thường luyện quyền gia truyền khi kho đạt 24 tháng và tự xếp đột phá khi đủ điều kiện. Có lệnh tìm võ học mới: mất 30 ngày và 10 tiền.
- Quản gia tự lo giáo dục khi kho không khẩn: chọn teacher có Trí/Sức ≥ 40, xếp trẻ dưới 16 tuổi còn điểm cống hiến vào học, tối đa 5 học trò/thầy; dưới ngưỡng lương thực 6 tháng thì tạm dừng lớp.
- Hệ quản trị có ba mode: **Thủ công**, **Hỗ trợ** và **Toàn quyền**. Ở Hỗ trợ, người chơi đặt đường lối còn quản gia chọn người trưởng thành thông minh nhất không phải tộc trưởng làm quản gia (đồng hạng Trí tuệ có đồng quản gia), rồi lo farm/trade, giáo dục trẻ, luyện võ và đột phá. Ở Toàn quyền, tộc trưởng tự đánh giá và đổi đường lối mỗi ba tháng còn quản gia thực thi mọi quyết định hợp lệ, kể cả đổi nghề tộc trưởng, nhận người hầu, thuê người hầu khi thiếu nhân lực và cử người tìm võ học. Lệnh tay của người chơi luôn có hiệu lực tức thời.
- Có bốn đường lối: Sinh tồn, Thương nghiệp, Giáo dục, Võ bị. Toàn quyền tự chọn theo thứ tự an toàn kho → trẻ cần học → tích tiền → võ đạo; Hỗ trợ/Thủ công nhận đường lối do người chơi đặt. Đường lối tăng 10% hiệu suất mảng tương ứng; Trí tuệ tộc trưởng tăng thêm 5% mỗi 20 điểm. `decisionLog` lưu 50 quyết sách lớn tự động gần nhất và CLI hiển thị bằng `decisions`.
- Cống hiến đã có vòng đời: 70% công lao mới vào cá nhân, 30% vào công đức gia tộc; khi chết, cống hiến công lao được chia nửa cho người thừa kế và nửa cho quỹ chung. Trợ cấp học trẻ em không được thừa kế; quỹ chung tiếp tục trả học phí khi trẻ cạn điểm.
- Ngân quỹ dùng để xây sáu công trình cấp 1–5: ruộng đất, thương đội, học đường, võ trường, nhà ở và dược phòng. Chúng lần lượt tăng farm, trade, sức chứa lớp, tốc độ thực hành võ, giới hạn nhân khẩu và giảm tử vong. CLI có `projects` và `build`; Toàn quyền tự đầu tư theo đường lối mỗi ba tháng khi vẫn còn quỹ dự phòng.
- Bổ sung kinh tế vận hành: cứu trợ thực phẩm mua chợ giá 1.2/đơn vị thay cho bổ sung miễn phí; quỹ an toàn Toàn quyền phụ thuộc dân số, sáu tháng tiền ăn và lương người hầu. Có bốn vật tư tháng: dược thang, sách vở, dụng cụ luyện võ, nông cụ; CLI mua bằng `supply`, Toàn quyền tự mua theo đường lối nếu vẫn an toàn.
- Toàn quyền có ngân sách phúc lợi năm, tiêu 10–30% tiền dư sau quỹ an toàn. Cống hiến cá nhân là điều kiện nhận bồi bổ; võ giả cảnh giới cao tiêu nhiều cống hiến nhưng nhận phần tôi thể lớn hơn, tăng Sức khỏe/Võ thuật và chuyển một phần chi tiêu thành Prestige.
- Tuyển người hầu giá 1–10; giá quyết định dải random Trí/Sức ban đầu, lương 1 tiền/tháng, nợ hai tháng thì tự rời. Người hầu học/làm việc như người nhà và được gửi đơn nhập tộc sau 30 năm; người chơi quyết định, hoặc quản gia tự nhận nếu đơn chờ một tháng.
- CLI đã có save/load file trong `saves/` và báo cáo chi tiết cho harvest, sale, lương/nợ lương, rời đi, xin/nhập tộc, quản gia đổi nghề và võ đạo.
- Terminal UX phase 1 hoàn thành: dashboard có cảnh báo, `tasks`, màn `economy`/`work`/`contribution`/`martial-arts`, alias lệnh ngắn và báo cáo advance được gộp theo farm/trade thay vì spam từng nhân vật.
- Kiểm tra integration: có 16 unit test (bao gồm test quản gia tự xếp trẻ đi học và mode Toàn quyền); batch soak 100 năm đã chạy thành công với `normal-001` (23 người sống) và `normal-002` (21 người sống), không vi phạm invariant.

### Chưa hoàn thành

Các nội dung sau **có trong plan nhưng chưa được code**:

- Thai kỳ theo nhiều tháng; hiện sinh con là một roll trực tiếp hàng tháng.
- Bệnh tật, thương tích, hồi phục, thuốc men.
- Kinh tế mở rộng: giá thị trường, chi phí, thu nhập ngoài trade, phá sản.
- Activities mở rộng: escort, investigation, hire outsider, hủy/phân công UI và rủi ro.
- Event system, lựa chọn sự kiện, effect system, pending event queue.
- Intel/rumor, độ tin cậy tin tức, chuỗi gặp tiên nhân.
- Traits/modifier/requirement engine có nội dung gameplay thực.
- Factions, locations, properties.
- Web UI React/Vite/Zustand.
- Desktop app Tauri.
- Autosave storage, migration framework, content validator, save inspector.
- Soak/balance tests quy mô lớn.

### Kết luận chính xác

Project hiện là **MVP simulation core chơi được qua terminal**: gia tộc, kinh tế cơ bản, người hầu, quản gia, giáo dục và võ đạo đã tạo thành một loop hoàn chỉnh. Nó chưa là game hoàn chỉnh; tuyến tin đồn/tìm tiên là vertical slice tiếp theo.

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

Commands hiện có:

```ts
{ type: "ADVANCE_TIME", months: number }
{ type: "SET_OCCUPATION", characterId, occupation: "farmer" | "teacher" | "trader" }
{ type: "START_TEACHING", teacherId, studentId }
{ type: "STOP_TEACHING", studentId }
{ type: "SELL_FOOD", characterId, resource: "fruit" | "meat" | "rice", amount }
```

Giới hạn mỗi command là 1–1200 tháng. CLI tự chia một run dài hơn thành các block 1200 tháng.

### CLI hiện tại

CLI parse:

- `--seed`, mặc định `normal-001`.
- `--years`, mặc định `100`, chấp nhận 1–1000.
- `--interactive` để chạy REPL trong bộ nhớ, mặc định seed `normal-001` nếu không truyền `--seed`.

Sau đó CLI tạo game, advance thời gian, và in:

- số năm đã chạy/tồn tại;
- số người sinh ra;
- số đời tộc trưởng;
- số người sống hoặc năm tuyệt tự;
- các history entry quan trọng cuối run.

CLI interactive giữ prompt, đọc lệnh từ stdin và save/load file vào thư mục `saves/`.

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
| Persistence | JSON core + CLI file save/load | Lưu run trong `saves/`. |
| Package manager | npm tạm thời | Môi trường chưa có pnpm lúc setup. |
| CLI | Batch + interactive | Có thể chơi và quản lý một run qua terminal. |

---

## 9. Các vấn đề / giới hạn cần nhớ

1. **Đây là MVP simulation core, không phải game hoàn chỉnh.** Nó chưa có tuyến tin đồn/tìm tiên, combat hay UI đồ họa.
2. **Các quyết định hiện có tập trung vào gia tộc/võ đạo.** Chưa có event choice, faction, location hoặc thị trường động.
3. **Hôn nhân/sinh con là prototype logic.** Chưa có pregnancy, chưa chống mọi trường hợp quan hệ phức tạp, và phối ngẫu được đưa ngay vào player family.
4. **Tên có thể trùng.** Name pool ngắn, nên chronicle có thể có nhiều nhân vật cùng tên.
5. **`dist/` chỉ là build artifact.** Không chỉnh trực tiếp và không commit.
6. **`package-lock.json` và `pnpm-workspace.yaml` cùng tồn tại.** Chọn npm hoặc chuyển hẳn pnpm trước khi mở rộng project.
7. **Save validation chưa dùng Zod.** Hiện validate cấu trúc tối thiểu và invariant; validation schema/migration đầy đủ là Phase 0/1 tiếp theo.
8. **Không có autosave thực tế.** CLI có save/load thủ công nhưng chưa tự lưu định kỳ.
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

- Đã có: kho chung, tiêu thụ thực phẩm, bổ sung tự động, farming hoa quả, teaching và trade phần dư.
- Cần thêm: escort, điều tra, thuê người ngoài, chi phí/giá thị trường, hủy/phân công activity tổng quát, report và injury risk.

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

### Bước F — Terminal UX trước Web UI

- Đã có phase 1: dashboard, task queue, các màn read-only chính, aliases và báo cáo gộp.
- Đã có phase 2: filter thành viên, cây gia phả ASCII, danh sách save, `advance until task/event` và màu ANSI nhẹ cho task queue.
- Võ đạo terminal UX đã rõ hơn: `members` hiện cảnh giới; `martial-arts` hiện tiến độ từng người, bí kíp, chỉ số còn thiếu để lên tầng kế tiếp và thời gian bế quan; `tasks` báo mọi cảnh giới có thể đột phá.
- Cần tiếp: test formatter/parser, màu ANSI cho toàn dashboard và wizard/confirmation cho action phức tạp.

**Kết quả:** terminal đủ mượt để balance gameplay trước khi đầu tư web UI.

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
