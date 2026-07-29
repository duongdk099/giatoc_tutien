# PHẠM GIA KÝ

## Technical Game Design & Implementation Plan — Version 0.1

---

# 1. Tầm nhìn sản phẩm

## 1.1. Ý tưởng cốt lõi

Người chơi không điều khiển một nhân vật tu tiên cụ thể.

Người chơi quản lý **một gia tộc xuyên qua nhiều thế hệ**, từ một gia đình võ học bình thường, từng bước:

* kiếm sống;
* tích lũy tài sản;
* xây dựng danh tiếng;
* mở rộng quan hệ;
* đào tạo con cháu;
* bảo toàn huyết mạch;
* thu thập tin tức về giới tu hành;
* tìm cơ hội tiếp xúc tiên nhân;
* cuối cùng bước chân vào con đường tu luyện.

Game tập trung vào:

* tycoon;
* simulation;
* quản lý gia tộc;
* xác suất;
* sự kiện;
* lựa chọn dài hạn;
* lịch sử phát sinh từ hệ thống.

Game không tập trung vào:

* combat realtime;
* điều khiển nhân vật trực tiếp;
* animation phức tạp;
* open world;
* multiplayer;
* AI hội thoại;
* cốt truyện tuyến tính dài.

---

## 1.2. Fantasy cốt lõi của người chơi

Fantasy chính không phải:

> Ta là thiên tài tu tiên mạnh nhất.

Mà là:

> Sau nhiều đời tích lũy, Phạm gia cuối cùng cũng bước vào tiên lộ.

Người chơi phải cảm nhận được:

* sự nghèo khó ở đời đầu;
* thành quả của việc tích lũy lâu dài;
* niềm vui khi gia tộc xuất hiện một nhân tài;
* cảm giác mất mát khi thành viên quan trọng qua đời;
* sự hồi hộp khi theo đuổi một tin đồn;
* sự sung sướng khi một lựa chọn từ vài chục năm trước tạo ra kết quả lớn;
* cảm giác gia tộc có lịch sử riêng.

---

# 2. Scope sản phẩm đầu tiên

## 2.1. Mục tiêu của prototype

Prototype đầu tiên phải trả lời ba câu hỏi:

1. Quản lý một gia tộc bằng giao diện số liệu có vui không?
2. Người chơi có quan tâm đến thành viên trong gia tộc không?
3. Hành trình từ gia tộc võ học đến tiếp xúc giới tu hành có đủ hấp dẫn không?

Prototype không cần đẹp.

Prototype cần:

* chạy ổn định;
* save/load được;
* simulation đúng;
* có quyết định;
* có hậu quả;
* tạo được câu chuyện.

---

## 2.2. Scope MVP

MVP có:

* 1 gia tộc người chơi;
* 12–18 thành viên khởi đầu;
* tối đa khoảng 60 thành viên hoạt động;
* 1 huyện;
* 5 địa điểm;
* 5 nghề nghiệp;
* 6 tài nguyên;
* 10–15 traits;
* 30–50 sự kiện;
* 10–20 loại tin đồn;
* 3 cấp võ học;
* hôn nhân;
* sinh con;
* bệnh tật;
* già và chết;
* kế vị;
* thuê người ngoài;
* chuỗi điều tra tiên nhân;
* 1 kết thúc vertical slice.

Kết thúc vertical slice có thể là một trong các trường hợp:

* một đứa trẻ sinh ra có linh căn;
* một thành viên được tiên nhân nhận làm đệ tử;
* gia tộc được tiên tộc nhỏ công nhận;
* gia tộc tìm thấy cửa vào một thế giới tu hành sơ cấp.

---

# 3. Difficulty design

Difficulty không chỉ thay đổi xác suất hoặc lượng tiền.

Difficulty quyết định **điểm xuất phát của gia tộc**.

## 3.1. Easy — Tiên tộc sa sút

Khởi đầu:

* đã biết về giới tu hành;
* có một công pháp sơ cấp;
* có thành viên mang linh căn;
* có quan hệ với một tiên tộc nhỏ;
* có tài sản đủ sống;
* biết lục nghệ căn bản.

Gameplay chính:

* tu luyện;
* phân bổ tài nguyên;
* phát triển chuyên môn;
* tránh suy tàn.

---

## 3.2. Normal — Gia tộc võ học

Khởi đầu:

* có võ học gia truyền cấp thấp;
* có danh tiếng bình thường trong huyện;
* có vài người biết võ;
* có nhà tổ;
* có ít tài sản;
* chưa có linh căn;
* chỉ biết tiên nhân qua truyền thuyết và tin đồn.

Hoạt động khả dụng:

* bảo tiêu;
* mở võ quán;
* dạy học;
* buôn bán;
* làm ruộng;
* hộ tống thương đoàn;
* điều tra tin đồn;
* thuê người nghe ngóng;
* kết thân với gia tộc khác.

Đây là difficulty dùng để phát triển MVP.

---

## 3.3. Hard — Thương hộ hoặc tiểu địa chủ

Khởi đầu:

* có tiền nhưng không có võ học tốt;
* danh tiếng thấp;
* không có quan hệ với võ lâm;
* thiếu người có năng lực;
* dễ bị thế lực khác chèn ép.

Gameplay chính:

* dùng tiền mua quan hệ;
* thuê bảo tiêu;
* tìm sư phụ;
* xây nền võ học;
* bảo vệ sản nghiệp.

---

## 3.4. Hell — Gia đình người phàm

Khởi đầu:

* nghèo;
* không biết chữ hoặc ít người biết chữ;
* không võ học;
* không danh tiếng;
* không tài sản đáng kể;
* không biết giới tu hành có thật hay không.

Mục tiêu:

* tồn tại;
* có nghề nghiệp ổn định;
* đào tạo đời sau;
* tích lũy vài trăm năm;
* tạo ra cơ hội tiếp xúc tiên giới.

Hell không nằm trong MVP đầu tiên.

---

# 4. Core gameplay loop

## 4.1. Loop theo tháng

Mỗi tháng:

1. Người chơi kiểm tra tình hình.
2. Phân công thành viên.
3. Chọn hoạt động.
4. Đầu tư tài nguyên.
5. Xử lý sự kiện đang chờ.
6. Cho thời gian trôi.
7. Simulation engine xử lý thế giới.
8. Người chơi nhận báo cáo.
9. Trạng thái gia tộc được cập nhật.

Flow:

```text
Observe
→ Assign
→ Invest
→ Advance Time
→ Resolve Simulation
→ Receive Report
→ React
```

---

## 4.2. Các loại quyết định

### Quyết định ngắn hạn

* ai đi bảo tiêu;
* ai ở nhà dưỡng thương;
* có mua lương thực không;
* có nhận hợp đồng rủi ro không;
* có thuê người điều tra không.

### Quyết định trung hạn

* mở võ quán;
* mở lớp học;
* tập trung buôn dược liệu;
* đào tạo một đứa trẻ;
* xây dựng quan hệ với thương hội;
* cho một thành viên học nghề.

### Quyết định dài hạn

* chọn người thừa kế;
* ưu tiên kết hôn với gia tộc nào;
* bảo tồn võ học nào;
* theo đuổi tin đồn tiên nhân nào;
* chuyển hướng từ thương nghiệp sang võ học;
* dùng tiền nuôi một thiên tài hay đầu tư cả gia tộc.

---

# 5. Thời gian trong game

## 5.1. Đơn vị thời gian

Đơn vị simulation nhỏ nhất:

```text
1 tháng
```

Người chơi có thể chọn:

* qua 1 tháng;
* qua 3 tháng;
* qua 1 năm.

Trong giai đoạn đầu, chỉ nên hỗ trợ qua 1 tháng để dễ debug.

---

## 5.2. Thứ tự xử lý một tháng

Mỗi lần advance một tháng:

1. Tăng thời gian thế giới.
2. Cập nhật tuổi nhân vật.
3. Xử lý thai kỳ và sinh con.
4. Xử lý bệnh tật.
5. Xử lý hồi phục.
6. Xử lý hoạt động đang diễn ra.
7. Xử lý thu nhập và chi phí.
8. Xử lý học tập và tăng kỹ năng.
9. Xử lý quan hệ.
10. Xử lý tin đồn.
11. Xử lý sự kiện thế giới.
12. Kiểm tra điều kiện chết.
13. Kiểm tra kế vị.
14. Ghi lịch sử.
15. Autosave.

Thứ tự này phải cố định để seeded RNG có thể tái tạo kết quả.

---

# 6. Kiến trúc tổng thể

## 6.1. Nguyên tắc kiến trúc

Simulation core phải:

* không phụ thuộc React;
* không phụ thuộc Phaser;
* không phụ thuộc database;
* không phụ thuộc file system;
* không phụ thuộc API;
* không chứa code UI;
* deterministic khi dùng cùng seed và command;
* chạy được trong unit test;
* chạy được trong CLI;
* chạy được trong browser;
* chạy được trong desktop app.

Core nhận:

```ts
state + command
```

và trả về:

```ts
newState + events + reports
```

Ví dụ:

```ts
const result = simulation.execute(gameState, {
  type: "ADVANCE_TIME",
  months: 1,
});
```

---

## 6.2. Kiến trúc monorepo

```text
pham-gia-ky/
├── apps/
│   ├── web/
│   ├── desktop/
│   └── cli/
│
├── packages/
│   ├── simulation-core/
│   ├── domain-common/
│   ├── character-module/
│   ├── family-module/
│   ├── economy-module/
│   ├── activity-module/
│   ├── event-module/
│   ├── relationship-module/
│   ├── intel-module/
│   ├── martial-module/
│   ├── cultivation-module/
│   ├── world-module/
│   ├── history-module/
│   ├── save-system/
│   ├── content-base/
│   └── ui-components/
│
├── tools/
│   ├── content-validator/
│   ├── save-inspector/
│   └── simulation-runner/
│
├── tests/
│   ├── integration/
│   ├── simulation/
│   └── balancing/
│
└── docs/
```

---

## 6.3. Công nghệ đề xuất

```text
Language: TypeScript
Monorepo: pnpm workspace hoặc Turborepo
Frontend: React + Vite
State UI: Zustand
Validation: Zod
Tests: Vitest
Desktop: Tauri
Save ban đầu: JSON
Save sau này: SQLite hoặc compressed JSON
Random: seeded PRNG
Formatting: ESLint + Prettier
```

Không cần NestJS ở giai đoạn đầu.

Game single-player không cần backend server.

---

# 7. Domain model

## 7.1. Game state tổng

```ts
export interface GameState {
  meta: GameMetaState;
  clock: GameClockState;
  rng: RandomState;

  playerFamilyId: FamilyId;

  families: Record<FamilyId, FamilyState>;
  characters: Record<CharacterId, CharacterState>;
  relationships: RelationshipState;
  economy: EconomyState;
  activities: Record<ActivityInstanceId, ActivityInstance>;
  locations: Record<LocationId, LocationState>;
  factions: Record<FactionId, FactionState>;
  intel: Record<IntelId, IntelState>;
  events: EventRuntimeState;
  history: HistoryState;
  modules: ModuleRuntimeState;
}
```

---

## 7.2. Metadata

```ts
export interface GameMetaState {
  saveId: string;
  saveName: string;

  schemaVersion: number;
  gameVersion: string;

  seed: string;
  difficulty: DifficultyId;

  createdAt: string;
  updatedAt: string;

  enabledModules: string[];
}
```

---

## 7.3. Clock

```ts
export interface GameClockState {
  year: number;
  month: number;
  totalMonths: number;
  eraName?: string;
}
```

---

# 8. Character module

## 8.1. Character state

```ts
export interface CharacterState {
  id: CharacterId;
  familyId: FamilyId;

  identity: CharacterIdentity;
  life: CharacterLifeState;
  attributes: CharacterAttributes;
  skills: CharacterSkills;

  traits: TraitId[];

  parents: CharacterId[];
  children: CharacterId[];
  spouseId?: CharacterId;

  occupationId?: OccupationId;
  currentActivityId?: ActivityInstanceId;

  healthConditions: HealthCondition[];
  status: CharacterStatus;

  flags: Record<string, boolean>;
  metadata: Record<string, unknown>;
}
```

---

## 8.2. Identity

```ts
export interface CharacterIdentity {
  firstName: string;
  middleName?: string;
  familyName: string;

  gender: "male" | "female";
  generation: number;

  birthMonth: number;
  deathMonth?: number;

  portraitId?: string;
}
```

---

## 8.3. Chỉ số cơ bản

```ts
export interface CharacterAttributes {
  health: number;
  intelligence: number;
  martialTalent: number;
  social: number;
  luck: number;
  loyalty: number;
}
```

Khoảng giá trị đề xuất:

```text
0–100
```

Không hiển thị toàn bộ số chính xác cho người chơi.

UI có thể dùng mô tả:

* rất thấp;
* thấp;
* trung bình;
* khá;
* cao;
* xuất chúng.

---

## 8.4. Skills

```ts
export interface CharacterSkills {
  literacy: number;
  martialArts: number;
  commerce: number;
  teaching: number;
  investigation: number;
  medicine: number;
}
```

MVP chỉ cần sáu skill.

---

## 8.5. Traits

```ts
export interface TraitDefinition {
  id: TraitId;
  name: string;
  description: string;

  modifiers: ModifierDefinition[];
  tags: string[];
}
```

Traits MVP:

* diligent;
* lazy;
* brave;
* cautious;
* ambitious;
* loyal;
* greedy;
* studious;
* hotTempered;
* eloquent;
* sickly;
* lucky;
* honest;
* deceptive.

Trait phải ảnh hưởng đến hệ thống.

Ví dụ:

```ts
{
  id: "diligent",
  modifiers: [
    {
      target: "activity.progress",
      operation: "multiply",
      value: 1.1
    }
  ]
}
```

---

# 9. Family module

## 9.1. Family state

```ts
export interface FamilyState {
  id: FamilyId;
  name: string;

  founderId: CharacterId;
  leaderId: CharacterId;

  reputation: number;
  prestige: number;
  morality: number;

  treasury: number;
  food: number;
  medicine: number;
  influence: number;
  information: number;

  properties: PropertyInstance[];
  martialHeritages: MartialHeritageInstance[];

  allies: FamilyId[];
  rivals: FamilyId[];

  policies: FamilyPolicyState;
  flags: Record<string, boolean>;
}
```

---

## 9.2. Family policies

```ts
export interface FamilyPolicyState {
  educationPriority: "low" | "normal" | "high";
  martialPriority: "low" | "normal" | "high";
  marriagePolicy: "free" | "balanced" | "strategic";
  spendingPolicy: "frugal" | "balanced" | "aggressive";
}
```

Không cần triển khai ngay toàn bộ.

Có thể để model trước, implement sau.

---

## 9.3. Kế vị

Khi tộc trưởng chết:

1. Game tìm ứng viên hợp lệ.
2. Tính điểm suitability.
3. Nếu chỉ có một người phù hợp, tự chọn.
4. Nếu có nhiều người, mở decision event.
5. Nếu không có người trưởng thành, chọn nhiếp chính.
6. Nếu không còn thành viên hợp lệ, gia tộc tan rã.

Quy tắc prototype đã chốt:

* tộc trưởng đầu tiên là con trai của gia chủ;
* về sau chọn tự động trong người trưởng thành còn sống, ưu tiên tuyệt đối Trí tuệ cao nhất;
* Võ thuật cao nhất được làm đồng tộc trưởng nếu người đó khác tộc trưởng và điểm Võ thuật đỉnh bằng điểm Trí tuệ đỉnh;
* tộc trưởng Trí tuệ vẫn là người có quyền quyết định cuối.

### Quản gia tự động

Quản gia là người thực thi phân công dưới tộc trưởng. Khi người chơi bật tự động hóa, game chọn người trưởng thành thông minh nhất không giữ vai trò tộc trưởng làm quản gia; nếu hai ứng viên cùng Trí tuệ cao nhất thì có đồng quản gia. Quản gia có quyền ghi đè phân công nghề của người chơi cho mọi người trưởng thành khác; tộc trưởng, đồng tộc trưởng và quản gia không bị phân công lại.

Quản gia tính sản lượng cần thiết để duy trì hoặc khôi phục kho `food` về mục tiêu, chọn những người có năng suất phù hợp làm farmer, rồi giải phóng lao động còn lại cho trade, giáo dục và võ bị. Toàn quyền còn lập kế hoạch tổng nhu cầu farmer/teacher/trader/phát triển; khi nhu cầu vượt nhân lực và ngân quỹ đủ quỹ an toàn, một năm lương cùng khẩu phần, quản gia có thể tuyển từng người hầu theo chuyên môn. Tuyển tự động có cooldown sáu tháng, giới hạn theo nhà ở và tỷ lệ người hầu.

Phúc lợi hằng năm giữ bảng giá điểm cống hiến tăng gấp đôi theo cảnh giới: `100, 200, 400...`. Mỗi tộc nhân có thể nhận nhiều suất nếu điểm cá nhân và ngân sách phúc lợi sau quỹ sinh tồn cùng cho phép. Suất được chia theo vòng; hiệu quả Sức tăng theo căn bậc hai số suất và Võ chỉ tăng tối đa 1 mỗi kỳ để đây là buff nhẹ thay vì đường tắt sức mạnh.

Hậu bối từ 6 đến hết 19 tuổi học nhanh khi còn dưới 65% chuẩn của cha mẹ hoặc trung bình ba tiền bối mạnh nhất. Hệ số catch-up là `2x + 5% × cấp Gia học + 10% × cấp Học đường`, áp dụng đúng thuộc tính và tự tắt khi đạt chuẩn. Tuổi 16 tự nhận định hướng theo đường lối cùng nền tảng nhỏ tối đa 1–3 điểm; không mở popup từng người.

`FamilyState.lineage.highestMartialRank` giữ cảnh giới cao nhất từng xuất hiện kể cả sau khi tiền nhân chết. Người dưới cảnh giới đó nhận 25% tốc độ luyện võ và võ học; bonus tắt khi bắt kịp, không miễn yêu cầu chỉ số, bí kíp, bế quan hay food.

Hôn phối dùng `spouseIds` cùng sổ `marriages` thay cho quan hệ một-một. Luyện Thân mở suất phối ngẫu thứ hai; Cường Cốt được lấy Luyện Thân; Tráng Sĩ có tối đa ba, Hào Kiệt+ tối đa bốn. Suất phụ giảm xác suất còn 30%, 10%, 3%; nữ chỉ mở chồng phụ khi hơn đối phương ít nhất một cảnh giới. Mỗi gia thất phụ cần một housing suite, còn mọi hôn phối phải để lại 12 tháng food quy đổi và quỹ an toàn.

Housing không cap: sức chứa `60 + 10×min(level,5) + 15×max(level-5,0)`, chi phí `100 × level^1.25`. Cấp 1–5 cấp một gia thất/cấp, cấp 6+ cấp hai; các cấp sau tượng trưng chi viện/phủ đệ. Con có phụ huynh từ Cường Cốt nhận nền Sức/Talent bị chặn trần, không thừa kế cảnh giới.

Người chơi có thể xây Housing vô hạn, nhưng Toàn quyền chỉ tự xây đến mốc bảo thủ tăng dần theo Nông học và Thương đạo. Sinh nở dừng khi đã đầy chỗ hoặc kho food không còn 12 tháng, để nhiều hôn phối không biến advance dài hạn thành runaway population.

Võ uy của tộc nhân mạnh nhất cộng 25% farm/luyện võ mỗi tier và giảm 25% tử vong tự nhiên mỗi tier, chặn ở 75% giảm chết. Curve tử vong nền sau 55 tuổi được nới để tộc thường vẫn có thời gian dựng cơ nghiệp; food chỉ giải quyết đói, không thay cho tuổi thọ võ giả.

Người sống từ Luyện Thân trở lên tạo Lực sĩ hộ tộc: mỗi 5 người là một cấp, tối đa cấp 5. Mỗi cấp cộng 12% farm cho toàn tộc, giảm 9% tử vong tự nhiên và giảm 12% giá Housing. Luyện Thân làm farmer có multiplier 1,35 để ít nhất bù khẩu phần x2; hiệu ứng quần thể mới là phần thưởng cho việc xây số đông võ giả nền tảng.

Gia vận an định tự bật khi có 12 tháng food, nhà ở còn dư an toàn và không nợ lương: người dưới 20 tuổi học/làm/luyện nhanh hơn 20%; 24 tháng food là 40%. Mỗi cấp Lực sĩ dưỡng mạch cộng thêm 5%. Lúc 16 tuổi, Gia học cấp 5/10 nới nền tảng đúng hướng thêm 2/5 điểm và võ mạch thêm tối đa 3 Võ; các điểm vẫn bị chặn bởi benchmark, không tự cấp cảnh giới.

Teacher võ giả từ Luyện Thân/Cường Cốt/Tráng Sĩ dạy cả Trí/Võ nhanh `2×/4×/8×`, chặn 8×. Tộc nhân trưởng thành có 300 cống hiến được vừa làm vừa học một lớp ở 60%, 1.000 điểm là 100%; mỗi tháng tự trả 1 điểm, không thể đứng lớp trong lúc theo học.

Huyết mạch bắt đầu từ phụ huynh Luyện Thân: con sinh ra có Sức +5/Talent +1, tự luyện thể từ 10 tuổi và tới 16 được đẩy tới ngưỡng Luyện Thân. Cường Cốt là +12/+3, Tráng Sĩ+ +20/+5 với nhịp luyện sớm/nhanh hơn; chỉ cho nền và điều kiện đột phá, không cho cảnh giới miễn phí.

Toàn quyền theo Võ tự biến tiền dư thành Võ khố: mốc 300/1.000/3.000 dư ngân quỹ cho cấp 1–3, tái đầu tư 2%/4%/6% phần dư mỗi tháng để buff luyện thân/luyện võ/bế quan và tìm võ. Cấp 3 có ba suất tìm 7 ngày, tỷ lệ Hard/Brutal cao hơn; ngân quỹ tụt thì cấp tự hạ.

Nghề chuyên môn tạo truyền thừa nhiều đời: Học giả → Gia học, Dược sư → Dưỡng sinh, Huấn luyện viên → Võ sư, Thợ thủ công → Công nghệ. Full governance luôn bảo đảm food trước rồi mới phân quota nghề. Con võ giả nhận huyết mạch nhỏ chắc chắn; căn cơ một cảnh giới thấp hơn chỉ là roll xác suất, nâng nền chỉ số lúc trưởng thành chứ không cấp cảnh giới miễn phí.

Hào Kiệt trở lên mở Cầu đạo ngoại vực ở Toàn quyền Võ. Bot chỉ cử một người mỗi lần, dùng tiền dư (12%/16%/20% theo cảnh giới) để chọn cầu học, lịch luyện hoặc địch luyện dựa vào điểm yếu Võ/Sức. Trí, Luck, Võ đường/Tàng thư/Võ sư và mức chi tăng chất lượng kết quả; phần thưởng tăng tiến độ, tốc độ luyện hoặc giảm một phần ngưỡng đột phá, không tự cấp cảnh giới.

Võ hội là địch luyện tập thể 180 ngày, tối đa ba võ giả, tự chạy mỗi năm thứ năm khi có Hào Kiệt và dư ngân quỹ; kết quả tăng danh vọng, Võ/Sức và võ đạo lĩnh ngộ có giới hạn. Chi tộc mở khi dân số đạt mốc lớn: Full governance chi 12% tiền dư cùng công đức để dựng tối đa năm chi, mỗi chi thêm 30 sức chứa và 8% hiệu suất nông nghiệp vĩnh viễn.

Hành tẩu giang hồ là chuyến 90 ngày, không giết oan nhân vật: morality cao thì Trừ phỉ, đường Thương nghiệp thì Hộ tống, còn lại Tranh bá. Hoạt động chi 6% tiền dư, đổi thành chiến lợi phẩm/danh vọng/Võ; thất bại chỉ thu ít hơn. Đại yến tế tổ chi 5% tiền dư mỗi năm thứ năm, tăng uy tín và buff hôn phối/hậu bối 24 tháng.

### Người hầu và chi phí nhân sự

Người chơi tuyển người hầu với giá từ 1 đến 10 tiền. Giá phản ánh kinh nghiệm của một lao động trưởng thành: dải Trí tuệ/Sức khỏe cơ bản là `5 + N × 3` đến `10 + N × 3`; tuyển tự động cộng chuyên môn farm/trade/education/martial theo đường lối. Tuổi ngẫu nhiên 16–40. Mỗi người hầu nhận lương 1 tiền/tháng và dùng khẩu phần như mọi người khác. Nếu gia tộc không trả được lương hai tháng liên tiếp, họ tự rời đi.

Người hầu được học và làm việc như tộc nhân. Sau 360 tháng phục vụ, họ gửi đơn xin nhập tộc. Người chơi có thể nhận hoặc từ chối; nếu đơn chờ qua tháng tiếp theo trong khi quản gia tự động bật, quản gia sẽ chấp thuận. Người được nhận đổi họ thành Phạm và trở thành tộc nhân đầy đủ.

---

# 10. Economy module

## 10.1. Tài nguyên MVP

```ts
export interface EconomyState {
  prices: Record<ResourceId, number>;
  marketTrend: Record<ResourceId, number>;
}
```

Tài nguyên gia tộc:

* money;
* food;
* medicine;
* reputation;
* influence;
* information.

Không cần mô phỏng thị trường phức tạp ngay.

---

## 10.2. Thu nhập và chi phí

Mỗi tháng:

```text
income
- food consumption
- salary
- property maintenance
- medical expenses
- activity investment
= net change
```

---

## 10.3. Chi phí sinh hoạt

```ts
monthlyFoodConsumption =
  adultCount * adultFoodCost +
  childCount * childFoodCost +
  injuredCount * recoveryFoodCost;
```

Không cần quá thực tế.

Mục tiêu là tạo áp lực chiến lược.

### Quy tắc lương thực đã chốt cho prototype

Kho dùng một tài nguyên macro `food`; một đơn vị đại diện trọn khẩu phần gạo, thịt, rau quả và đồ dự trữ cho một phàm nhân trong một tháng. Mỗi cảnh giới võ đạo tăng gấp đôi nhu cầu cá nhân: `1, 2, 4, 8...`. Mức dự trữ đích là `tổng nhu cầu tháng × 12`; dưới `tổng nhu cầu tháng × 6`, hệ thống mua chợ hướng về mức đích nếu còn tiền. Không theo dõi hạt giống thường hoặc từng thành phần bữa ăn.

Mỗi farmer tạo trực tiếp `food`. Trader tay được bán xuống ngưỡng báo động 6 tháng; trader tự động giữ mức vận hành 12 tháng, hoặc 24 tháng dưới đường lối Võ bị. Một khẩu phần có giá cơ bản 3 tiền, tương đương tổng giá trị ba thành phần cũ; cứu trợ ngoài chợ giá 3,6 tiền.

State dành sẵn `spiritFood`, khởi đầu bằng 0 và chưa có nguồn tạo trong MVP phàm tục. Khi vertical slice tiên lộ mở linh chủng/linh điền, năng lực nông vụ dư có thể được phân bổ tự động giữa `food` và `spiritFood`; food duy trì sinh tồn còn spirit food là tài nguyên khan hiếm cho tu luyện, hồi phục và đột phá. Linh chủng là unlock/modifier định danh, không trở lại thành kho hạt phải thao tác hằng tháng.

### Bonus chỉ số cho sản xuất

Trade dùng giá cơ bản 1 tiền/đơn vị. Với Trí tuệ `I`, doanh thu nhân với `1 + max(0, I - 10) × 0.005`; ví dụ Trí tuệ 10 bán đúng giá, Trí tuệ 20 lãi thêm 5%. Bonus này không có trần.

Trader tự động chỉ bán `food` vượt dự trữ vận hành để tránh vòng lặp bán xuống 6 tháng rồi tháng sau mua cứu trợ về 12 tháng. Người chơi vẫn có quyền bán tay xuống ngưỡng báo động 6 tháng.

Farm dùng Sức khỏe `H`; bonus được nhân hiệu suất: ×2 khi `H ≤ 50`, ×3 khi `50 < H ≤ 100`, và ×4 khi `H > 100`. Sản lượng được làm tròn về khẩu phần nguyên gần nhất, tối thiểu 3.

### Truyền thừa nghề nghiệp gia tộc

Gia tộc tích lũy ba track vĩnh viễn cấp 0–20: `agriculture` (Nông học), `commerce` (Thương đạo), `education` (Gia học). Mỗi track giữ `xp` tới cấp kế, `level` và `totalXp` để báo cáo xuyên các lần lên cấp. Ngưỡng kế tiếp là `round(120 × (level + 1)^1.5)`; EXP không decay và không bị tiêu.

Chỉ kết quả thật tạo EXP: harvest food cho Nông học theo `1 + log2(yield / 3)`; giao dịch hoàn tất cho Thương đạo theo `min(10, 1 + log2(revenue / 3))`; mỗi student-month đã trả bằng cống hiến cho Gia học 1 EXP. Người hầu đóng góp như tộc nhân vì tri thức vận hành được gia tộc giữ lại; occupation rảnh không tạo EXP.

- Nông học: +1,5% sản lượng/cấp; cấp 5 giảm 10% giá farmland/farm tools, cấp 10 giảm thêm 5% giá food cứu trợ.
- Thương đạo: +1% doanh thu và -0,25% giá food cứu trợ/cấp; cấp 5 giảm 10% giá caravan, cấp 10 giảm 10% mọi support supply.
- Gia học: +1,5% tốc độ học/cấp; mỗi 5 cấp thêm một chỗ/lớp, cấp 5 giảm 10% academy/books, cấp 10 rút ôn thi từ 3 xuống 2 tháng, cấp 15 tăng trần theo thầy thêm 5 điểm.

Các bonus tăng tuyến tính rồi mới tham gia công thức sản xuất/dạy học để tránh lãi kép trực tiếp. Report advance hiển thị EXP/cấp của từng track và EXP mà mỗi nhân vật đóng góp.

---

## 10.4. Market fluctuation

Mỗi tài nguyên có:

```ts
export interface MarketResourceState {
  basePrice: number;
  currentPrice: number;
  volatility: number;
  trend: number;
}
```

Biến động có thể đến từ:

* mùa vụ;
* thiên tai;
* chiến tranh;
* thương đoàn;
* sự kiện;
* thiếu hụt.

---

# 11. Activity module

## 11.1. Activity definition

```ts
export interface ActivityDefinition {
  id: ActivityId;
  name: string;
  description: string;

  durationMonths: number;

  participantRules: ParticipantRule[];
  requirements: RequirementDefinition[];

  costs: ResourceChange[];
  rewards: RewardDefinition[];

  riskProfile: RiskProfile;
  tags: string[];
}
```

---

## 11.2. Activity instance

```ts
export interface ActivityInstance {
  id: ActivityInstanceId;
  definitionId: ActivityId;

  familyId: FamilyId;
  participantIds: CharacterId[];

  startedAtMonth: number;
  expectedCompletionMonth: number;

  progress: number;
  status: "active" | "completed" | "failed" | "cancelled";

  context: Record<string, unknown>;
}
```

---

## 11.3. Activity resolver interface

```ts
export interface ActivityResolver {
  canStart(
    state: GameState,
    command: StartActivityCommand
  ): ValidationResult;

  start(
    state: GameState,
    command: StartActivityCommand,
    runtime: SimulationRuntime
  ): DomainEvent[];

  tick(
    state: GameState,
    activity: ActivityInstance,
    runtime: SimulationRuntime
  ): DomainEvent[];

  complete(
    state: GameState,
    activity: ActivityInstance,
    runtime: SimulationRuntime
  ): DomainEvent[];
}
```

---

## 11.4. Các activity MVP

### Farming

* an toàn;
* thu nhập thấp;
* tạo food;
* phụ thuộc mùa.

### Teaching

* người dạy phải mang chức danh `teacher`;
* điều kiện nhận chức: Trí tuệ ≥ 40 và Sức khỏe ≥ 40;
* luôn dạy cả văn và võ, tương ứng tăng Trí tuệ và Võ thuật của học trò;
* tốc độ gốc mỗi hướng là +1/tháng khi còn dưới trần;
* trước khi vượt một mốc chục (9→10, 19→20, ...) phải ôn thi 3 tháng; ôn đủ thì đậu;
* trần Trí tuệ/Võ thuật của học trò bằng chỉ số tương ứng của thầy +10;
* Trí tuệ tăng tốc độ học văn và võ: mỗi điểm trên 10 thêm 0,5%; Sức khỏe chỉ hỗ trợ học võ, mỗi điểm trên 10 thêm 0,25%.

### Tiến bộ qua công việc

Farm tăng Sức khỏe, trade tăng Trí tuệ, với tốc độ gốc +1 mỗi 4 tháng làm việc liên tục. Khi chuẩn bị qua một mốc chục bằng lao động, nhân vật làm thêm 2 tháng thực tế rồi tăng, không cần ôn hay thi. Tiến bộ qua công việc không bị trần của thầy nhưng chậm hơn dạy học.

### Escort

* cần martialArts;
* nguy cơ bị thương;
* thu nhập khá;
* tăng reputation;
* có thể mở intel.

### Trading

* người bán cần chức danh `trader`;
* chỉ được bán thực phẩm trên ngưỡng báo động 6 tháng;
* không được bán lượng tối thiểu của gia tộc;
* giá thị trường và faction relation là phần mở rộng sau prototype.

### Investigate Rumor

* cần investigation;
* dùng money hoặc information;
* có thể nâng cấp intel;
* có thể thất bại;
* có thể bị lừa.

### Hire Outsider

Đây là command tạo activity đặc biệt:

* thuê lữ khách;
* thuê thương nhân;
* thuê thám tử;
* thuê võ sư;
* thuê người dẫn đường.

Outsider có:

* giá;
* reliability;
* skill;
* loyalty;
* nguy cơ lừa đảo.

---

# 12. Intel module

## 12.1. Intel state

```ts
export interface IntelState {
  id: IntelId;

  familyId: FamilyId;
  subjectType: IntelSubjectType;
  subjectId?: string;

  title: string;
  description: string;

  reliability: number;
  detailLevel: number;
  freshness: number;

  sourceIds: string[];
  locationId?: LocationId;
  factionId?: FactionId;

  tags: string[];
  status: "rumor" | "lead" | "verified" | "expired" | "false";
}
```

---

## 12.2. Intel progression

```text
Rumor
→ Lead
→ Credible Lead
→ Verified Information
→ Actionable Opportunity
```

Ví dụ:

```text
Có người thấy ánh sáng trên núi
→ Người hái thuốc kể về một đạo sĩ
→ Tìm thấy dấu vết phù chú
→ Xác nhận có người tu hành
→ Có cơ hội xin gặp
```

---

## 12.3. Không hiển thị % thật

Engine giữ:

```ts
reliability: 0.63
```

UI hiển thị:

```text
Có vài dấu hiệu đáng tin
```

Mapping:

```text
0–0.2: Vô căn cứ
0.2–0.4: Mơ hồ
0.4–0.6: Có dấu hiệu
0.6–0.8: Khá đáng tin
0.8–0.95: Rất đáng tin
0.95–1: Gần như chắc chắn
```

---

# 13. Martial module

## 13.1. Võ học MVP

Không cần combat system.

Võ học chỉ ảnh hưởng đến:

* khả năng làm bảo tiêu;
* nguy cơ bị thương;
* reputation;
* đào tạo;
* khả năng sống sót;
* tiếp xúc võ lâm.

---

## 13.2. Martial heritage

```ts
export interface MartialHeritageDefinition {
  id: MartialHeritageId;
  name: string;

  level: number;
  rarity: number;

  trainingRequirements: RequirementDefinition[];
  modifiers: ModifierDefinition[];

  inheritanceChance: number;
  tags: string[];
}
```

MVP có ba cấp:

* võ học thô sơ;
* võ học gia truyền;
* võ học tinh diệu.

---

# 14. Event system

## 14.1. Event definition

```ts
export interface EventDefinition {
  id: EventDefinitionId;
  title: string;
  descriptionTemplate: string;

  trigger: EventTriggerDefinition;
  conditions: RequirementDefinition[];

  weight: number;
  cooldownMonths?: number;
  maxOccurrences?: number;

  choices?: EventChoiceDefinition[];
  automaticEffects?: EffectDefinition[];

  tags: string[];
}
```

---

## 14.2. Event trigger

```ts
export type EventTriggerDefinition =
  | { type: "MONTHLY_RANDOM" }
  | { type: "DOMAIN_EVENT"; eventType: DomainEvent["type"] }
  | { type: "STATE_CONDITION" }
  | { type: "ACTIVITY_COMPLETED"; activityId: ActivityId };
```

---

## 14.3. Event choices

```ts
export interface EventChoiceDefinition {
  id: string;
  label: string;
  description?: string;

  requirements: RequirementDefinition[];
  effects: EffectDefinition[];

  hiddenEffects?: EffectDefinition[];
}
```

---

## 14.4. Effect definitions

```ts
export type EffectDefinition =
  | {
      type: "CHANGE_RESOURCE";
      resource: ResourceId;
      amount: number;
    }
  | {
      type: "CHANGE_REPUTATION";
      amount: number;
    }
  | {
      type: "ADD_TRAIT";
      characterSelector: CharacterSelector;
      traitId: TraitId;
    }
  | {
      type: "INJURE_CHARACTER";
      characterSelector: CharacterSelector;
      severity: number;
    }
  | {
      type: "CREATE_INTEL";
      intelTemplateId: string;
    }
  | {
      type: "START_ACTIVITY";
      activityId: ActivityId;
    }
  | {
      type: "SET_FLAG";
      scope: "game" | "family" | "character";
      key: string;
      value: boolean;
    };
```

---

## 14.5. Event runtime

```ts
export interface EventRuntimeState {
  pendingEvents: PendingEvent[];
  occurrenceCounts: Record<EventDefinitionId, number>;
  cooldownUntil: Record<EventDefinitionId, number>;
}
```

---

# 15. Requirement engine

Để content không bị hardcode, cần một requirement engine chung.

```ts
export type RequirementDefinition =
  | {
      type: "RESOURCE_MIN";
      resource: ResourceId;
      value: number;
    }
  | {
      type: "FAMILY_REPUTATION_MIN";
      value: number;
    }
  | {
      type: "CHARACTER_ATTRIBUTE_MIN";
      attribute: keyof CharacterAttributes;
      value: number;
    }
  | {
      type: "HAS_TRAIT";
      traitId: TraitId;
    }
  | {
      type: "HAS_FLAG";
      scope: "game" | "family" | "character";
      key: string;
    }
  | {
      type: "INTEL_STATUS";
      intelId: IntelId;
      status: IntelState["status"];
    };
```

Resolver:

```ts
export interface RequirementResolver {
  check(
    requirement: RequirementDefinition,
    context: RequirementContext
  ): boolean;
}
```

---

# 16. Modifier system

Modifier system dùng chung cho traits, buildings, martial arts và difficulty.

```ts
export interface ModifierDefinition {
  target: ModifierTarget;
  operation: "add" | "multiply" | "override";
  value: number;
  conditions?: RequirementDefinition[];
}
```

Ví dụ:

```ts
{
  target: "activity.escort.successChance",
  operation: "multiply",
  value: 1.15
}
```

---

# 17. RNG và xác suất

## 17.1. Seeded RNG

Tất cả random phải đi qua một service duy nhất.

```ts
export interface RandomSource {
  next(): number;
  int(min: number, max: number): number;
  chance(probability: number): boolean;
  pick<T>(items: T[]): T;
  weightedPick<T>(items: WeightedItem<T>[]): T;
}
```

Không dùng trực tiếp:

```ts
Math.random()
```

---

## 17.2. Random state

Save phải lưu RNG state.

```ts
export interface RandomState {
  seed: string;
  cursor: number;
  internalState: number[];
}
```

Nhờ đó:

* save/load không thay đổi kết quả;
* test có thể tái hiện bug;
* cùng seed và command tạo cùng kết quả.

---

## 17.3. Probability calculation

Ví dụ xác suất điều tra:

```text
base chance
+ investigation skill
+ social skill
+ luck
+ quality of source
+ money invested
+ local relationship
- rumor difficulty
- age of intel
- hostile faction
```

Code:

```ts
function calculateInvestigationChance(
  context: InvestigationContext
): number {
  let chance = context.baseChance;

  chance += context.investigationSkill * 0.003;
  chance += context.socialSkill * 0.0015;
  chance += context.luck * 0.001;
  chance += context.sourceQuality * 0.15;
  chance += context.investmentBonus;

  chance -= context.rumorDifficulty * 0.2;
  chance -= context.intelAgePenalty;
  chance -= context.hostilityPenalty;

  return clamp(chance, 0.01, 0.99);
}
```

---

## 17.4. Không pity system ở MVP

Ở bản đầu, xác suất phải thật.

Nếu ghi 90%, vẫn có thể fail.

Nếu ghi 5%, vẫn có thể thành công.

Sau này có thể thêm bad-luck protection cho một số hệ thống, nhưng không nên dùng ngay.

---

# 18. Domain events

## 18.1. Domain event structure

```ts
export interface BaseDomainEvent {
  id: string;
  type: string;
  occurredAtMonth: number;
  sourceModule: string;
  payload: unknown;
}
```

---

## 18.2. Các event quan trọng

```ts
export type DomainEvent =
  | CharacterBornEvent
  | CharacterDiedEvent
  | CharacterMarriedEvent
  | ActivityStartedEvent
  | ActivityCompletedEvent
  | ActivityFailedEvent
  | ResourceChangedEvent
  | ReputationChangedEvent
  | IntelDiscoveredEvent
  | IntelUpdatedEvent
  | FamilyLeaderChangedEvent
  | PropertyBuiltEvent
  | MonthAdvancedEvent;
```

---

## 18.3. Module subscription

```ts
export interface GameModule {
  id: string;
  version: string;

  initialize(state: GameState): GameState;

  onCommand?(
    command: GameCommand,
    context: ModuleContext
  ): DomainEvent[];

  onEvent?(
    event: DomainEvent,
    context: ModuleContext
  ): DomainEvent[];

  onMonthlyTick?(
    context: ModuleContext
  ): DomainEvent[];
}
```

Ví dụ cultivation module sau này nghe:

```text
CHARACTER_BORN
```

Sau đó kiểm tra linh căn.

Character module không cần biết linh căn tồn tại.

---

# 19. Command system

## 19.1. Command types

```ts
export type GameCommand =
  | {
      type: "ADVANCE_TIME";
      months: number;
    }
  | {
      type: "START_ACTIVITY";
      activityId: ActivityId;
      participantIds: CharacterId[];
      options?: Record<string, unknown>;
    }
  | {
      type: "CANCEL_ACTIVITY";
      activityInstanceId: ActivityInstanceId;
    }
  | {
      type: "CHOOSE_EVENT_OPTION";
      pendingEventId: string;
      optionId: string;
    }
  | {
      type: "APPOINT_LEADER";
      characterId: CharacterId;
    }
  | {
      type: "HIRE_OUTSIDER";
      serviceId: string;
    };
```

---

## 19.2. Command result

```ts
export interface CommandResult {
  success: boolean;
  state: GameState;

  emittedEvents: DomainEvent[];
  reports: GameReport[];

  errors: GameError[];
}
```

---

# 20. Simulation engine

## 20.1. Engine interface

```ts
export interface SimulationEngine {
  execute(
    state: GameState,
    command: GameCommand
  ): CommandResult;
}
```

---

## 20.2. Advance month algorithm

```ts
function advanceOneMonth(
  state: GameState,
  runtime: SimulationRuntime
): SimulationStepResult {
  const events: DomainEvent[] = [];

  events.push(createMonthAdvancedEvent(state));

  events.push(...processAging(state, runtime));
  events.push(...processPregnancies(state, runtime));
  events.push(...processHealth(state, runtime));
  events.push(...processActivities(state, runtime));
  events.push(...processEconomy(state, runtime));
  events.push(...processEducation(state, runtime));
  events.push(...processRelationships(state, runtime));
  events.push(...processIntel(state, runtime));
  events.push(...processRandomEvents(state, runtime));
  events.push(...processDeaths(state, runtime));
  events.push(...processSuccession(state, runtime));

  const nextState = applyEvents(state, events);

  return {
    state: nextState,
    events,
    reports: buildMonthlyReports(events, nextState),
  };
}
```

### Quy tắc hiệu năng và báo cáo đã chốt cho prototype

`execute(ADVANCE_TIME)` clone input đúng một lần để giữ command immutable, sau đó mutate working state cô lập trong toàn bộ khoảng advance. Không clone lại toàn bộ state mỗi ngày. Invariant được kiểm tra ở biên command; RNG và timeline vẫn chạy tuần tự để giữ determinism.

Một timeline không chia theo nhân vật hoặc giai đoạn cho nhiều thread vì ngày sau phụ thuộc state/RNG ngày trước. Web client tương lai chạy nguyên simulation trong một worker để UI không bị block; soak nhiều seed hoặc preview nhiều nhánh độc lập mới dùng worker pool theo `hardwareConcurrency`, luôn chừa ít nhất một core cho UI/hệ điều hành.

Mỗi advance tạo hai lớp report: tổng kết gia tộc (dân số, food, tiền, công đức, nhân sự, công trình, đường lối) và tổng kết từng người (đạt/mất, delta Trí–Sức–Võ–cống hiến, sản xuất, trade, lương, phúc lợi). CLI hiện report tổng hợp thay cho event spam và cho phép xem lại bằng `reports`.

CLI `members` hiển thị bảng người sống và cây gia phả Unicode rút gọn. `members tree` bung toàn bộ, `members tree living` ẩn nhánh không còn hậu duệ sống, `members dead` giữ bảng người mất. Cây ghép hôn phối một dòng, gom con chung, tái dựng quan hệ vợ chồng lịch sử từ danh sách cha mẹ của con, dùng `visited` chống lặp và không đưa người hầu vào trước khi nhập tộc.

---

## 20.3. Event cascade protection

Một event có thể sinh event mới.

Ví dụ:

```text
Character died
→ leader died
→ succession event
→ new leader appointed
→ reputation changed
```

Cần giới hạn cascade:

```ts
const MAX_EVENT_CASCADE_DEPTH = 1000;
```

Nếu vượt:

* throw simulation error;
* log toàn bộ event chain;
* không ghi save hỏng.

---

# 21. History system

## 21.1. History entry

```ts
export interface HistoryEntry {
  id: string;
  month: number;

  category:
    | "birth"
    | "death"
    | "marriage"
    | "economy"
    | "activity"
    | "reputation"
    | "intel"
    | "succession"
    | "major_event";

  title: string;
  description: string;

  characterIds?: CharacterId[];
  familyIds?: FamilyId[];
  locationIds?: LocationId[];

  importance: 1 | 2 | 3 | 4 | 5;
}
```

---

## 21.2. History levels

### Low importance

* kiếm được tiền;
* hoàn thành vụ mùa;
* hồi phục thương tích.

### Medium importance

* kết hôn;
* mở võ quán;
* nhận hợp đồng lớn.

### High importance

* sinh thiên tài;
* tộc trưởng qua đời;
* phát hiện manh mối tiên nhân;
* phá sản;
* gia tộc được tiên nhân chú ý.

---

## 21.3. Family chronicle

Cuối run, game có thể sinh bản tổng kết:

```text
Năm 1: Phạm gia lập nghiệp tại huyện Nam Sơn.
Năm 23: Phạm Văn Hùng mở tiêu cục đầu tiên.
Năm 61: Gia tộc lần đầu kết giao với Trần thương hội.
Năm 104: Phạm Minh An phát hiện dấu vết của người tu hành.
Năm 147: Phạm Ngọc Hà sinh ra với linh căn.
```

Không cần LLM.

Chỉ cần template.

---

# 22. Save system

## 22.1. Save format

```ts
export interface SaveGame {
  schemaVersion: number;
  gameVersion: string;

  checksum?: string;

  state: GameState;
}
```

---

## 22.2. Save rules

* autosave trước khi advance time;
* autosave sau khi resolve xong;
* giữ ít nhất 3 autosave gần nhất;
* manual save;
* không cho save trong lúc event cascade chưa xong;
* validate save trước khi load.

---

## 22.3. Save migration

```ts
export interface SaveMigration {
  fromVersion: number;
  toVersion: number;
  migrate(save: unknown): unknown;
}
```

Ví dụ:

```ts
const migrations = [
  migrateV1ToV2,
  migrateV2ToV3,
  migrateV3ToV4,
];
```

Không sửa trực tiếp save cũ bằng code ad hoc.

---

## 22.4. Save validation

Dùng Zod:

```ts
const SaveGameSchema = z.object({
  schemaVersion: z.number(),
  gameVersion: z.string(),
  state: GameStateSchema,
});
```

Khi load lỗi:

* không crash app;
* hiển thị lý do;
* giữ file save cũ;
* tạo backup.

---

# 23. Content data

## 23.1. Content package

```text
packages/content-base/
├── activities/
├── events/
├── traits/
├── occupations/
├── martial-arts/
├── intel/
├── names/
├── locations/
└── difficulties/
```

---

## 23.2. JSON hay TypeScript

Dùng TypeScript config trong giai đoạn đầu.

Lý do:

* type-safe;
* refactor dễ;
* IDE autocomplete;
* ít cần validator phức tạp.

Ví dụ:

```ts
export const escortActivity: ActivityDefinition = {
  id: "escort_caravan",
  name: "Hộ tống thương đoàn",
  description: "Hộ tống hàng hóa qua các tuyến đường nguy hiểm.",
  durationMonths: 2,
  participantRules: [
    {
      minimum: 1,
      maximum: 4,
      requiredSkill: "martialArts",
    },
  ],
  requirements: [
    {
      type: "FAMILY_REPUTATION_MIN",
      value: 10,
    },
  ],
  costs: [],
  rewards: [],
  riskProfile: {
    injuryChance: 0.15,
    deathChance: 0.01,
  },
  tags: ["martial", "trade", "travel"],
};
```

---

## 23.3. Content validator

Tool riêng để kiểm tra:

* ID trùng;
* reference không tồn tại;
* activity thiếu resolver;
* event choice không có effect;
* requirement không hợp lệ;
* modifier target sai;
* probability ngoài 0–1.

---

# 24. UI plan

## 24.1. Màn hình chính

Header:

* tên gia tộc;
* năm/tháng;
* tiền;
* lương thực;
* danh tiếng;
* thông tin;
* nút qua tháng.

Main area:

* khu gia tộc;
* hoạt động đang diễn ra;
* thành viên quan trọng;
* tin tức;
* sự kiện cần xử lý.

Navigation:

* Tổng quan;
* Thành viên;
* Gia phả;
* Công việc;
* Tài sản;
* Quan hệ;
* Tin tức;
* Lịch sử.

---

## 24.2. Family overview

Hiển thị:

* số thành viên;
* số trẻ em;
* số người lao động;
* số người biết võ;
* thu nhập tháng;
* chi phí tháng;
* danh tiếng;
* tộc trưởng;
* tài sản;
* cảnh báo.

---

## 24.3. Character screen

Mỗi character card:

* tên;
* tuổi;
* thế hệ;
* quan hệ;
* nghề;
* activity hiện tại;
* sức khỏe;
* skill nổi bật;
* traits;
* tiểu sử ngắn.

---

## 24.4. Activity assignment screen

Flow:

1. Chọn activity.
2. Xem requirement.
3. Chọn thành viên.
4. Xem nhận định rủi ro.
5. Chọn đầu tư.
6. Confirm.

Không hiển thị chính xác:

```text
Success: 78.4%
```

Hiển thị:

```text
Khả năng thành công: Khá cao
Rủi ro thương tích: Trung bình
Lợi nhuận kỳ vọng: Khá
```

---

## 24.5. Event screen

Event modal:

* tiêu đề;
* mô tả;
* nhân vật liên quan;
* các lựa chọn;
* requirement;
* hậu quả nhìn thấy;
* một số hậu quả ẩn.

Ví dụ:

```text
Một thương nhân phương Bắc muốn thuê Phạm gia hộ tống.

[Nhận hợp đồng]
Thu nhập tốt, nhưng tuyến đường nguy hiểm.

[Đòi thêm tiền]
Cần giao tiếp khá.

[Từ chối]
Không có rủi ro.
```

---

# 25. First playable content

## 25.1. Thành viên khởi đầu Normal

Ví dụ:

* tộc trưởng 52 tuổi;
* vợ tộc trưởng 49 tuổi;
* con trưởng 28 tuổi;
* con dâu 25 tuổi;
* con thứ 23 tuổi;
* con gái 20 tuổi;
* hai em trai tộc trưởng;
* vài người phối ngẫu;
* 3–5 trẻ nhỏ.

Mỗi run random nhẹ:

* tên;
* attributes;
* traits;
* tuổi;
* số con;
* nghề.

Không random cấu trúc quá mạnh trong prototype.

---

## 25.2. Địa điểm MVP

* Phạm gia trang;
* huyện thành;
* chợ Nam Sơn;
* rừng Hắc Mộc;
* núi Thanh Vân.

---

## 25.3. Factions MVP

* huyện nha;
* thương hội;
* tám võ gia: Trần gia, Lưu thị Tiêu cục, Đỗ gia, Vũ môn, Tạ gia, Hồ gia, Bạch Viên sơn trang và Mộc gia;
* hai thế lực tu hành ẩn: Thanh Vân môn và Huyền Thủy cung.

Mỗi faction MVP có:

* khu vực hoạt động;
* sở trường, power, secrecy và traits;
* trạng thái đã phát hiện;
* relation với Phạm gia;
* thời điểm phát hiện và lần tương tác gần nhất.

Võ gia mở dần qua thương lộ, information, reputation và công trình caravan. Tiên gia có xác suất xuất hiện cực thấp trước khi Phạm gia có người tu tiên; sau khi có tu sĩ, tu vi và immortal legacy tăng khả năng nhìn thấy những thế lực ẩn.

World simulation dùng RNG stream riêng có trong save để không làm lệch chuỗi sinh–tử–hôn nhân–võ đạo. Encounter được lưu tối đa 100 bản ghi và đồng thời ghi vào biên niên:

* võ đạo: luận võ, tỷ võ, hộ tống/liên minh;
* tiên đạo: luận đạo, cảnh cáo biên giới linh mạch, cứu viện.

Mỗi đội encounter tự chọn tối đa ba thành viên phù hợp. Kết quả có thể thay đổi relation, prestige, reputation, treasury, kỹ năng võ, contribution, Favor, visibility, tiến độ tu luyện và linh thực.

Đây vẫn là lớp world MVP: chưa có di chuyển từng ngày, chiến tranh chiếm đất, kinh tế faction độc lập hoặc event choice tương tác.

---

## 25.4. Bản đồ thiên hạ MVP

Năm vùng đang được mô phỏng:

| Vùng | Vai trò |
|---|---|
| Nam Sơn | quê nhà Phạm gia, độ nguy hiểm thấp |
| Thanh Hà | thương lộ và thủy vận phồn thịnh |
| Bắc Lĩnh | núi cao, khoáng mạch và võ phái mạnh |
| Đông Nguyên | đồng bằng do các thế gia lâu đời chi phối |
| Vân Mộng | vùng biệt lập, nguy hiểm cao và thường có tiên tung |

Web UI có route `/world/map`, hiển thị vùng đất, thế lực đã biết, số thế lực còn ẩn, quan hệ/sức mạnh và 12 encounter gần nhất. Save cũ chưa có world state được dựng map deterministic từ seed khi load.

---

## 25.5. Nhập thân nhân vật MVP

Người chơi có thể chuyển từ góc nhìn gia tộc sang một tộc nhân còn sống từ 12 tuổi. Đây là lớp RPG theo lượt trên simulation hiện có, không phải open world thời gian thực:

* góc nhìn gia tộc advance theo tháng/năm;
* góc nhìn nhân vật advance theo ngày;
* Toàn quyền tiếp tục xử lý người khác nhưng không đổi nghề, duty, hôn phối hoặc tự cử nhân vật đang điều khiển vào hoạt động dài;
* người chơi có thể đổi nhân vật hoặc trở lại gia tộc khi không có action/event đang chờ;
* nhân vật chết hoặc rời tộc sẽ tự kết thúc perspective.

Các action MVP:

| Action | Thời lượng | Kết quả chính |
|---|---:|---|
| Làm việc | 7 ngày | tài nguyên, kỹ năng nghề và công đức |
| Luyện võ | 7 ngày | Võ, Sức và kinh nghiệm biến cố |
| Tĩnh tu | 7 ngày | tiêu linh thực, tăng tiến độ tu luyện |
| Giao tế | 5 ngày | Xã giao, reputation và quan hệ |
| Điều tra | 10 ngày | investigation, information và discovery |
| Tĩnh dưỡng | 7 ngày | giảm thương bệnh/đạo thương |
| Du hành | 7–13 ngày | đổi vùng theo danger và mở event địa phương |

Personal event MVP gồm lời khiêu chiến, tranh chấp trong tộc, mối hàng, sơn tặc chặn đường, vệt linh khí và ẩn y. Event có hai choice, chặn advance tới khi được giải quyết và ghi vào journal tối đa 100 mục. Perspective dùng RNG stream riêng trong save; action có thể hủy trước khi hoàn thành nhưng không nhận kết quả.

Web UI có route `/life`, nút nhập thân trong character sheet, trạng thái vị trí/action, điều khiển ngày, event choice, travel list và nhật ký 20 mục gần nhất.

---

## 25.6. Lớp trình bày Three.js

Ba giai đoạn 3D được triển khai như một lớp trình bày độc lập với simulation:

1. `/world/map` mặc định dựng bản đồ low-poly bằng Three.js, cho phép orbit, zoom và chọn vùng; người chơi luôn có thể chuyển lại bản đồ 2D.
2. Scene thế giới biểu diễn võ gia, tiên gia và encounter gần đây bằng marker riêng, đồng thời có địa hình, mặt nước, núi, sương, linh khí và chu kỳ ánh sáng động.
3. `/life` dựng tiểu cảnh vùng của nhân vật gồm nhà, đường, ao, nhân vật, hào quang action và mật độ linh khí thay đổi theo trạng thái tu tiên.

Lớp này đã được mở rộng thành game presentation trên năm màn:

* Tổng quan dựng một đại bản doanh state-driven: housing thành nhà, farmland thành ruộng, Academy/Võ trường/Linh điền thành công trình thật; population tạo NPC, cultivator đổi màu khí, caravan chạy qua bản đồ.
* Võ đạo dựng lôi đài đối luyện, khán giả, mộc nhân và combat sparks; fighter count, reputation, Võ đường và active activity điều chỉnh scene.
* Tiên đạo dựng phù đảo, tụ linh trận, trận nhãn, tu sĩ vận công, linh thạch và ngoại áp đỏ theo guardian deficit.
* Thiên hạ nối năm vùng bằng thương lộ với các đội di chuyển; faction, encounter và vùng đều có thể chọn.
* Nhân sinh có cây, chợ và NPC địa phương; nhân vật đổi animation theo đủ bảy action cá nhân.

Đại bản doanh, võ trường, tiên cảnh và nhập thế dùng chung humanoid rig cùng animation graph cho idle/walk/carry/farm/trade/study/heal/train/craft/cultivate/guard/celebrate/mourn/rest/socialize/investigate/spar. Đại bản doanh gán lịch trình và nơi làm việc theo occupation/cultivation duty; DomainEvent quan trọng tạo Visual Event Queue và đổi construction/celebration/mourning/combat/formation VFX. Object picking làm camera focus và pulse vật thể, HUD nêu tên/chức năng rồi mở action tray nối vào command thật; có nút trả camera về toàn cảnh. Mọi cảnh có thể mở toàn màn hình để chơi/quan sát. Một route chỉ dựng một renderer; lượng NPC/particle/geometry đều có trần để population lớn không biến thành số object vô hạn.

Three.js chỉ nhận world/perspective read-model, không ghi vào `GameState`, không dùng RNG simulation và không ảnh hưởng determinism. Route vẫn lazy-load theo Vite; renderer giới hạn pixel ratio, dọn geometry/material/frame khi unmount, tôn trọng `prefers-reduced-motion`, xử lý context loss và hiện fallback khi WebGL không khả dụng. Scene builder có thể test trong Node mà không cần GPU; UI integration kiểm tra cả fallback và công tắc 2D.

Đây là 3D tương tác theo nhịp simulation: chưa có collision, inventory 3D, chiến đấu real-time hay hệ thống animation model GLTF, nhưng các click trong cảnh đã phát lệnh thật và cập nhật lại state/animation.

## 25.7. Vòng chơi bất đối xứng Tiên/Phàm

Đã triển khai để tiên đạo có quyết định riêng thay vì chỉ là một bộ duty khác màu:

* `PERFORM_IMMORTAL_RITUAL` yêu cầu một tu sĩ tại gia còn sống, ổn định từ 60, linh điền cấp một và dùng chung cooldown 3 tháng.
* `veil_heaven` (Tàng Thiên Mạc) tiêu linh thực + Favor, hạ visibility và làm chủ lễ mệt; phù hợp khi ngoại áp tăng.
* `bless_harvest` (Linh Vũ Ban Phúc) đổi linh thực lấy lương phàm, morality/prestige và visibility; tạo cầu nối trực tiếp giữa kho tiên và sinh kế.
* `dao_communion` (Đạo Đàn Cộng Minh) tiêu linh thực + Favor, tăng progress cho mọi tu sĩ tại gia, hồi ổn định cho người được dẫn và cộng legacy; chủ lễ vẫn chịu hao mòn.
* Read-model trả quote/payoff/trade-off/lý do khóa; UI hiển thị hai cột Phàm giới–Tiên vực và chọn chủ lễ. Scene 3D có màn che, linh vũ, đạo quang và action tray gọi command thật.
* Full Autonomy ưu tiên cứu kho lương, sau đó giữ visibility bằng nghi thức khi đủ dự trữ, cuối cùng cộng minh thường niên; không đốt quỹ phá cảnh.
* Đã thêm regression cho cost, cooldown, stable officiant, ba payoff, event/history, Full Autonomy và animation/VFX.

---

# 26. Chuỗi tiếp xúc tiên nhân

## 26.1. Giai đoạn 1 — Tin đồn

Trigger:

* reputation đủ;
* có người đi buôn;
* có người làm bảo tiêu;
* có information.

Tin:

> Một thương nhân từng thấy người đi trên không gần núi Thanh Vân.

---

## 26.2. Giai đoạn 2 — Điều tra

Người chơi có thể:

* tự phái thành viên;
* thuê lữ khách;
* hỏi thương hội;
* mua thông tin;
* bỏ qua.

Kết quả:

* tin giả;
* không tìm được gì;
* phát hiện thêm manh mối;
* bị lừa;
* gặp người hái thuốc;
* phát hiện vật phẩm kỳ lạ.

---

## 26.3. Giai đoạn 3 — Xác thực

Cần:

* nhiều nguồn tin;
* relationship;
* đúng thời điểm;
* đủ tiền;
* nhân vật phù hợp.

Có thể xác nhận:

* tồn tại một đạo sĩ;
* có người tu hành ghé qua;
* có trận pháp;
* có linh thảo;
* có động phủ cũ.

---

## 26.4. Giai đoạn 4 — Tiếp xúc

Player phải chọn người đại diện.

Tính kết quả dựa trên:

* social;
* reputation;
* morality;
* traits;
* gift;
* prior intel;
* hidden preference của tiên nhân;
* RNG.

---

## 26.5. Giai đoạn 5 — Phần thưởng

Có thể:

* được truyền một phương pháp kiểm tra linh căn;
* nhận một viên thuốc;
* được cho phép gửi trẻ đến thử;
* được tiên nhân ghi nhớ;
* nhận lời hứa mơ hồ;
* thất bại nhưng giữ được quan hệ;
* chọc giận tiên nhân.

MVP kết thúc ở đây.

---

# 27. Testing strategy

## 27.1. Unit tests

Test:

* tính tuổi;
* sinh con;
* death chance;
* resource calculation;
* requirement resolver;
* modifier system;
* probability clamp;
* activity validation;
* save migration;
* seeded RNG.

---

## 27.2. Determinism tests

```ts
it("produces identical results for same seed and commands", () => {
  const stateA = createGame("seed-123");
  const stateB = createGame("seed-123");

  const commands = [
    startEscortCommand,
    advanceOneMonthCommand,
    advanceOneMonthCommand,
  ];

  const resultA = runCommands(stateA, commands);
  const resultB = runCommands(stateB, commands);

  expect(resultA.state).toEqual(resultB.state);
});
```

---

## 27.3. Simulation soak test

Chạy 500–1000 năm tự động.

Kiểm tra:

* không crash;
* không negative resource vô lý;
* không character sống 500 tuổi;
* không orphan reference;
* không spouse với người chết sai logic;
* không duplicate children;
* không event loop vô tận;
* save vẫn load được.

---

## 27.4. Invariant tests

Invariant:

```text
mọi character phải thuộc một family
mọi spouse relation phải hai chiều
mọi parent-child relation phải hai chiều
người chết không được tham gia activity
leader phải còn sống
resource không được NaN
month phải hợp lệ
activity participant không bị trùng
```

---

## 27.5. Balance simulation

Tạo bot rule đơn giản:

* ưu tiên food khi thiếu;
* ưu tiên money khi nghèo;
* ưu tiên reputation khi ổn định;
* điều tra khi có intel;
* thay leader khi cần.

Chạy hàng nghìn seed.

Thu thập:

* thời gian phá sản;
* số năm sống trung bình;
* số thành viên;
* thu nhập;
* tỷ lệ tiếp xúc tiên nhân;
* tỷ lệ game over;
* số event mỗi năm.

---

# 28. Logging và debug tools

## 28.1. Simulation debug log

Mỗi random roll có thể log:

```ts
export interface RandomRollLog {
  system: string;
  label: string;
  probability?: number;
  rolledValue: number;
  result: unknown;
}
```

Chỉ bật trong dev mode.

---

## 28.2. Save inspector

Tool hiển thị:

* family state;
* characters;
* activities;
* active events;
* flags;
* RNG cursor;
* history;
* orphan references.

---

## 28.3. Time travel debug

Dev-only:

* advance 1 month;
* advance 1 year;
* advance 10 years;
* force event;
* force birth;
* force death;
* add resource;
* reveal hidden probability;
* inspect intel truth.

---

# 29. Development roadmap

# Phase 0 — Project foundation

## Tasks

* tạo monorepo;
* setup TypeScript;
* setup Vitest;
* setup ESLint;
* setup package boundaries;
* định ID types;
* định GameState;
* viết seeded RNG;
* viết command interface;
* viết domain event interface;
* viết state reducer;
* viết save/load JSON.

## Definition of done

* tạo new game;
* save ra JSON;
* load lại đúng state;
* cùng seed cho cùng kết quả;
* unit test chạy.

---

# Phase 1 — Character và family simulation

## Tasks

* character model;
* family model;
* aging;
* birth;
* pregnancy;
* health;
* death;
* marriage;
* parent-child relation;
* succession;
* history log.

## Definition of done

* chạy simulation 100 năm;
* có nhiều thế hệ;
* leader thay đổi;
* không hỏng relation;
* family có thể tuyệt tự.

---

# Phase 2 — Economy

## Tasks

* money;
* food;
* medicine;
* monthly consumption;
* basic income;
* property maintenance;
* market prices;
* bankruptcy condition;
* economic reports.

## Definition of done

* gia tộc có thể giàu lên;
* có thể nghèo đi;
* có thể phá sản;
* economy không âm vô hạn;
* player phải có quyết định tài chính.

---

# Phase 3 — Activities

## Tasks

* activity framework;
* farming;
* teaching;
* escort;
* trading;
* investigation;
* hire outsider;
* progress;
* completion;
* failure;
* injury risk;
* activity report.

## Definition of done

* người chơi có thể phân công;
* mỗi activity khác nhau;
* character skill ảnh hưởng kết quả;
* activity tạo thu nhập và rủi ro.

---

# Phase 4 — Event system

## Tasks

* event definitions;
* trigger;
* conditions;
* weighted selection;
* cooldown;
* choices;
* effects;
* pending event queue;
* event UI model.

## Definition of done

* có ít nhất 20 event;
* event không lặp vô lý;
* lựa chọn tạo hậu quả;
* event có thể unlock activity hoặc intel.

---

# Phase 5 — Intel và immortal chain

## Tasks

* intel model;
* rumor progression;
* reliability;
* expiration;
* investigation;
* hidden truth;
* source quality;
* immortal contact chain;
* final vertical slice event.

## Definition of done

* một run có thể đi từ tin đồn đến tiếp xúc tiên nhân;
* có thể thất bại;
* có nhiều đường tiếp cận;
* không có progress bar tuyến tính.

---

# Phase 6 — React UI

## Tasks

* family dashboard;
* character list;
* character detail;
* activity assignment;
* event modal;
* monthly report;
* history;
* save/load screen;
* dev tools.

## Definition of done

* người không mở console vẫn chơi được;
* có thể hoàn thành một run;
* không cần CLI.

---

# Phase 7 — Polish vertical slice

## Tasks

* tutorial;
* sound effects;
* icon set;
* portrait placeholders;
* improved feedback;
* balance;
* autosave;
* game over;
* victory summary;
* family chronicle;
* bug fixing.

## Definition of done

* người mới hiểu cách chơi;
* run kéo dài 2–4 giờ;
* game không crash;
* người chơi nhớ được vài thành viên.

---

# 30. Thứ tự code trong hai tuần đầu

## Ngày 1

* init monorepo;
* tạo package simulation-core;
* tạo package domain-common;
* setup tests;
* setup lint.

## Ngày 2

* định Branded ID types;
* GameState;
* GameMetaState;
* GameClockState;
* RandomState.

## Ngày 3

* seeded RNG;
* random helpers;
* determinism tests.

## Ngày 4

* GameCommand;
* DomainEvent;
* CommandResult;
* SimulationEngine shell.

## Ngày 5

* applyEvents reducer;
* event queue;
* basic ADVANCE_TIME.

## Ngày 6

* CharacterState;
* FamilyState;
* new game generator.

## Ngày 7

* aging;
* birthday;
* history.

## Ngày 8

* health;
* death;
* death events.

## Ngày 9

* family leader;
* succession.

## Ngày 10

* relationship model;
* marriage;
* parent-child relation.

## Ngày 11

* pregnancy;
* birth;
* child generation.

## Ngày 12

* save JSON;
* load JSON;
* Zod validation.

## Ngày 13

* save migration framework;
* autosave abstraction.

## Ngày 14

* soak test 200 năm;
* sửa invariant;
* tạo CLI report.

Sau hai tuần, chưa cần UI đẹp.

Nhưng mày phải có thể chạy:

```bash
pnpm simulation:run --seed normal-001 --years 200
```

Và nhận:

```text
Phạm gia tồn tại 163 năm.
Sinh ra 74 thành viên.
Có 6 đời tộc trưởng.
Gia tộc phá sản vào năm 163.
Nguyên nhân chính: mất mùa và thiếu lao động.
```

---

# 31. Những thứ cần hoãn

Không code trong MVP:

* realtime combat;
* tactical combat;
* pathfinding;
* open world;
* detailed map simulation;
* multiplayer;
* cloud save;
* server API;
* LLM NPC;
* procedural dialogue;
* detailed crafting;
* hàng trăm item;
* nhiều quốc gia;
* chiến tranh quy mô lớn;
* full cultivation system;
* mobile version;
* Steam integration;
* achievements platform;
* mod marketplace.

---

# 32. Nguyên tắc chống overengineering

## Chỉ tạo abstraction khi có ít nhất hai use case

Không tạo generic engine cho thứ chỉ dùng một lần.

## Core có thể thuần TypeScript

Không dùng ECS nếu chưa cần.

## Không microservice

Package module không đồng nghĩa với deploy service.

## Không tối ưu sớm

Tối đa 60–200 character thì TypeScript xử lý nhẹ.

## Không database sớm

JSON save đủ cho prototype.

## Không dynamic plugin loading sớm

Enabled modules chỉ cần registry trong code.

Ví dụ:

```ts
const modules: GameModule[] = [
  characterModule,
  familyModule,
  economyModule,
  activityModule,
  eventModule,
  intelModule,
];
```

Sau này mới thêm plugin loading thật.

---

# 33. Definition of a successful MVP

MVP thành công khi:

* mày tự chơi một run từ 2 giờ trở lên;
* mày quan tâm đến ít nhất một nhân vật;
* mày tiếc khi một thành viên chết;
* mày vui khi gia tộc giàu lên;
* mày phải cân nhắc giữa tiền, người và danh tiếng;
* mày không biết chắc tin đồn nào đúng;
* mày có thể kể lại lịch sử của run;
* game tạo được kết quả khác nhau giữa các seed;
* thêm một activity mới không cần sửa simulation core;
* thêm event mới chủ yếu bằng content config;
* save cũ không vỡ khi update schema.

---

# 34. First coding milestone

Milestone đầu tiên nên cực kỳ nhỏ:

> Tạo một gia tộc 12 người, cho thời gian chạy qua 100 năm, có sinh, già, chết, kế vị và lịch sử.

Chưa cần tiền.

Chưa cần activity.

Chưa cần tiên nhân.

Chưa cần UI.

Output:

```text
Năm 1:
Phạm Đức Thành trở thành tộc trưởng.

Năm 7:
Phạm Văn Hưng kết hôn với Trần Thị Mai.

Năm 9:
Phạm Văn Hưng sinh con trai tên Phạm Minh Sơn.

Năm 26:
Phạm Đức Thành qua đời, hưởng thọ 77 tuổi.

Năm 26:
Phạm Văn Hưng trở thành tộc trưởng đời thứ hai.

Năm 84:
Phạm gia bước sang thế hệ thứ tư.
```

Khi đoạn simulation này chạy ổn, mày đã có phần lõi quan trọng nhất của game.

Mọi thứ còn lại chỉ là các module cắm thêm vào dòng thời gian của gia tộc.
