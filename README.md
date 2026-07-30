# Phạm Gia Ký

MVP simulation core for a generational cultivation-family management game.

## Current milestone

Version 0.16 turns legacy objectives into non-terminal aspirations and adds the first polity layer: the Đại Lương dynasty has a ruler, era, stability, taxes, trade/martial policy and war state that evolve over time. CLI exposes `polity` and `stance` so a family can react as loyalists, merchants, martial households or independents. Saves migrate to schema v16; runs continue indefinitely unless the family becomes extinct.

## Implemented household rules

- The household keeps one macro `food` reserve. One unit is a complete monthly ration for an ordinary living person; every martial rank doubles that person's demand (`1, 2, 4, 8...`). The future immortal-path economy already reserves a separate `spiritFood` balance.
- The target reserve is one year of weighted food demand. When it falls below six months, the family buys back toward the one-year target if funds permit.
- A farmer produces complete food rations. Automatic traders sell only above the normal twelve-month reserve (twenty-four under a martial policy), while a manual sale may go down to the six-month alarm reserve.
- Newborn attributes start randomly from 1 to 10.
- Birth now follows a persisted nine-month `PregnancyState`; prenatal care lowers complication risk and save migration keeps old runs valid.
- Illness and injury have severity and recovery time. Physicians/clinics consume stored medicine to treat conditions; untreated burden lowers work output and raises mortality.
- Food has a bounded seasonal market price and a buy/sell spread. Monthly ledgers track income, maintenance and outside income; insolvency can declare and later clear bankruptcy.
- General activities reserve up to three participants. Escort creates risky non-trade income, investigation creates information, and outsider hiring recruits a delayed specialist; each can be reassigned or cancelled.
- Non-immortal content can queue typed choices through the shared effect engine. Food-relief and travelling-healer events are the first definitions; immortal opportunity commands remain typed separately.
- A teacher needs at least 40 Intelligence and 40 Health. Teaching always covers literature and martial training together, raising Intelligence and Martial Arts respectively. Teaching progresses at a base rate of one point per month and requires three months of exam preparation at each ten-point boundary. Farm raises Health and trade raises Intelligence at a base rate of one point per four months; work crossings take two additional months of practical experience instead of exam preparation.
- A student's maximum for each taught attribute is that attribute of the teacher plus 10.
- The first clan leader is the founder's son. Later succession prioritizes the living adult with the highest Intelligence; the martial champion becomes co-leader only when their Martial Arts score equals that Intelligence peak.
- Trading revenue is multiplied by `1 + max(0, Intelligence - 10) × 0.005` (so Intelligence 20 earns 5% more). Fruit farming applies the same Health bonus at ×2 efficiency, ×3 above Health 50, and ×4 above Health 100.
- Every trader automatically sells surplus food. A complete ration has a base value of three money, preserving the value of the former three-part food basket, before the Intelligence bonus.
- Normal starts with the low-level Phạm Gia Cơ Sở Quyền martial art. Practice is measured in days: 10 / 100 / 1,000 / 10,000 base practice points advance an art through Novice / Knowledgeable / Proficient / Expert, with difficulty multipliers ×1 / ×2 / ×4 / ×8.
- Characters have contribution points: children begin with 120 education points, adults with 20. Farm earns one point per month, trade earns points from revenue, teaching transfers one point from student to teacher each month, and martial practice earns one point per day.
- Productive work also builds permanent family expertise: Nông học from real food output, Thương đạo from completed sales, and Gia học from paid student-months. Expertise survives generations, has a rising XP curve and caps at level 20; idle job titles earn nothing.
- Descendants aged 6–19 catch up at `2x + 5% per Gia học level + 10% per academy level` while below 65% of their parents/top-three earlier generations. At sixteen they automatically receive a small, strategy-aligned foundation and occupation. Martial practice is 25% faster only until the practitioner recovers the family's highest-ever martial rank; surpassing the ancestors remains normal speed.
- Under full autonomy, annual welfare keeps the original contribution prices doubling by martial tier (`100, 200, 400...`). A member may redeem repeated claims while both personal points and the protected family welfare budget allow; claims are distributed round-robin and give diminishing health gains, with at most one martial gain per annual grant.
- Martial families can establish branches: Body Tempering raises marriage frequency and permits a second spouse; Bone Strengthening can marry Body Tempering partners; Strongman and above add further, increasingly rare spouse slots. Extra spouses require a housing suite, and every marriage must leave twelve months of weighted food plus a safe treasury. Children with a Bone Strengthening-or-higher parent receive a bounded health/martial-talent foundation, never a free realm.
- `housing` is unbounded while other projects cap at five: capacity is `60 + 10×min(level,5) + 15×max(level-5,0)`; after level five it represents branch compounds and adds two family suites per level.
- Players may build Housing without a cap. Full autonomy builds only up to a conservative cap that rises with Agriculture and Commerce expertise; births pause when the family has no free housing or less than twelve months of food, preventing unattended population runaway.
- The strongest living clan member projects **Võ uy** with diminishing returns: Body Tempering / Bone Strengthening / Strongman / Hero grant farm +15% / +30% / +40% / +45% and natural death -10% / -20% / -30% / -40%; higher tiers add only +5% farm each and death reduction caps at -50%. Practice aura applies only below Hero, so elite breakthroughs rely on manuals and journeys rather than clan-wide snowball.
- **Dẫn võ truyền mạch** replaces population-count buffs: a Bone Strengthening-or-higher mentor guides up to three clan members exactly two realms below them toward their next realm (five if the mentor is a Trainer). One / three / six active mentors grant guided pupils +20% / +35% / +50% body-and-martial training and -5% / -7.5% / -10% breakthrough requirements. No realm is granted for free.
- **Gia vận an định** activates automatically when food lasts twelve months, housing has healthy slack, and servants are paid: descendants below 20 learn, work, and practice 20% faster; twenty-four months of food raises this to 40%. Each Lực sĩ level adds a further 5% youth growth. At sixteen, Education level 5/10 grants a bounded +2/+5 foundation in the chosen path, while the martial lineage adds up to three martial points without granting a realm.
- A Body Tempering / Bone Strengthening / Strongman-or-higher teacher teaches both subjects at 2× / 4× / 8×, capped at 8×. Clan adults with 300 contribution points may keep one job while studying at 60%; 1,000 points gives full speed. They pay one personal contribution point per month, may keep only one class, and cannot teach while studying.
- Martial bloodlines start with Body Tempering parents: their children receive Health +5 and Talent +1 at birth, train naturally from age ten, and reach the Body Tempering threshold at sixteen. Bone Strengthening and Strongman-or-higher parents raise this to `+12/+3` and `+20/+5`, with earlier/faster upbringing; they provide thresholds and training, never a free realm.
- Under full martial autonomy, surplus treasury becomes a self-funding **Võ khố**. At surplus 300 / 1,000 / 3,000 it reinvests 2% / 4% / 6% of the surplus each month for body training ×1.5/×2/×3, practice ×1.5/×2/×2.5, faster retreats, and 22/14/7-day martial-art searches with progressively better odds and more concurrent scouts.
- **Tộc học viện** invests 3% of surplus treasury each month under Full Autonomy into a chosen branch: Nông chính improves food, Dưỡng sinh improves youth growth and survival, and Võ học improves martial institutions. Its three tracks persist in saves.
- Four specialist occupations turn spare adult capacity into permanent traditions: Scholar accelerates research, Physician improves survival and youth health, Trainer strengthens martial institutions, and Artisan makes infrastructure cheaper. Full Autonomy fills food needs first, then assigns bounded specialist quotas.
- Trainers now monetize martial power through a Martial Hall: instruction, household protection and escort commissions create monthly money, but total revenue is capped by local demand from reputation, caravans, branch estates and hall level. Jianghu expeditions remain the higher-risk burst-income route.
- Once the strongest living **clan member** reaches Bone Strengthening, `hire-martial body_tempering` can recruit a Body Tempering retainer. The same one-realm-below rule repeats upward. Signing fees, rank-scaled monthly wages, weighted food and housing all apply; hired outsiders never raise their own recruitment ceiling.
- Martial descendants keep a small bloodline blessing; a separate capped probability can grant a **foundation** one realm below their strongest parent. It raises their childhood targets but never grants a martial rank for free.
- At Hero (Hào Kiệt) and above, wealthy Full Martial autonomy can spend 12% / 16% / 20% of surplus on a single **Cầu đạo ngoại vực** journey. Intelligence, Luck, institutions and spend determine whether pilgrimage, expedition or rivalry yields insight, better training, or a bounded breakthrough-requirement discount.
- Wealthy martial clans also enter a 180-day **Võ hội** every five years for prestige and bounded martial insight. Large autonomous clans establish up to five **chi tộc**: each costs 12% of surplus and contribution, then permanently adds 30 housing and 8% farm output.
- Full autonomy also runs low-risk 90-day **Hành tẩu giang hồ**: high morality suppresses bandits, prosperity escorts trade, otherwise the clan contends for local influence. A five-year **Đại yến tế tổ** spends surplus on prestige, marriage opportunity and two years of youth blessing.
- After year ten, trade, scholarship, jianghu activity or exceptional virtue can expose seeded immortal rumors. Each rumor has hidden truth, reliability, freshness and an expiration window. Investigation uses a chosen member, approach, time and up to 100 money; scams can be disproved while real leads progress into verified opportunities.
- The result of an immortal opportunity is qualitative: a spirit herb gives spirit food only; an ancient trace permits spiritual-root tests but no initiation; a wandering cultivator offers an at-home method; a sect envoy grants sect sponsorship, favor and starter spirit food. A weaker later encounter never replaces an existing sect sponsor.
- Aptitude is deterministic per seed and character, remains hidden until tested, and cultivator parents add only a small capped lineage chance. High / Medium / Low / Faint roots differ in initiation cost, training pace, stability, breakthrough risk and a hard realm ceiling: Faint stops at Qi Sensing, Low at Qi Refining layer 4, Medium at layer 7, and only High can attempt Foundation Establishment.
- Confirmed candidates can remain resident clan cultivators or enter a sect when a sect sponsor exists. A wandering cultivator may guide the first Faint-root candidate at home; later Faint-root initiation needs sect support. Cultivation runs through Awakening, Qi Sensing, Qi Refining layers 1–9 and Foundation Establishment. Breakthroughs consume spirit food, take real time and may cause long dao injuries; Foundation Establishment requires a level-three spirit field or strong sect support.
- Every cultivator has one duty: cultivate, guard, teach, tend the spirit field, serve a sect or conceal the clan. Duties are mutually exclusive. Guarding and teaching can earn market-limited fees, while sect service pays money, spirit food and favor but progresses more slowly, raises visibility and carries a small mission-injury risk. Resident teaching capacity limits additional initiates, sect disciples cannot act as resident guardians, and cultivators are excluded from ordinary steward work assignments.
- Spirit fields cost ordinary treasury, clan contribution and Favor but produce scarce spirit food. A field keeper's spiritual-root quality and achieved cultivation affect yield. They progress from level 1 to 5 through real cultivation gates: level 1 needs a cultivator or 10 Favor; levels 2–5 respectively need a cultivator, Qi Sensing, Qi Refining, and Qi Refining layer 4, plus 10 / 20 / 35 / 55 Favor. Cultivators consume more at higher realms; shortages halt progress, reduce stability and eventually cause dao injury. Public growth raises immortal visibility, which creates pressure and resource loss unless an assigned resident guardian can deter it.
- The immortal path now has a separate intervention loop instead of being “martial duties with spirit food”: a stable resident cultivator can perform one clan-wide rite every three months. **Tàng Thiên Mạc** spends spirit food and Favor to hide the family, **Linh Vũ Ban Phúc** spends the same scarce reserve to rescue mortal harvests while revealing the path, and **Đạo Đàn Cộng Minh** accelerates every resident cultivator while raising visibility. Each rite has a quote, explicit block reason, ordinary-world payoff, history/event record and distinct Three.js VFX. Full Autonomy invokes them only when reserves, visibility and mortal food make the trade worthwhile.
- Immortal rolls use a dedicated saved RNG stream, so investigating or breaking through does not perturb unrelated birth, death, marriage or martial rolls.
- The world map contains five regions and ten neighboring powers: eight martial clans become known through roads, caravans and reputation, while two immortal clans remain almost impossible to detect until the family has its own cultivator. A discovered power can exchange techniques, challenge the clan, form a convoy alliance, warn against trespass or request an immortal rescue; these encounters alter relations, prestige, treasury, skills and spiritual resources and are recorded in the chronicle.
- Character perspective is optional: enter any living clan member aged twelve or older from their profile, then advance by days while working, training, cultivating, socializing, investigating, resting or travelling. Full Autonomy continues to run the clan but does not reassign, marry, recruit for expeditions, test aptitude, initiate cultivation or change cultivation duty for the controlled person.

## Tiên duyên và tu luyện

Trong CLI, dùng:

```text
immortal
investigate <tin-id> <người-id> <inquire|purchase|track|decode> <0-100>
contact-immortal <tin-id> <đại-diện-id> <respectful|gift|service>
test-root <người-id>
cultivate <người-id> <clan|sect>
cultivation-duty <người-id> <cultivate|guard|teach|spirit_farming|sect_service|conceal>
cultivation-breakthrough <người-id>
ritual <veil_heaven|bless_harvest|dao_communion> <chủ-lễ-id>
build-spirit-field
```

`immortal` hiển thị tin đang có, hạn cơ hội, kết quả thử linh căn, người tu luyện, tiến độ, đạo thương, Favor, visibility và cấp linh điền. Ở Toàn quyền, quản gia tự chạy toàn bộ tuyến: giữ tối đa hai cuộc điều tra, chọn cách tiếp xúc, thử linh căn, chọn khai linh tại gia/tông môn hợp lệ, xây/nâng linh điền theo cảnh giới và Favor, điều phối nhiệm vụ theo ngưỡng dự trữ có hysteresis, giữ Favor cần cho cấp linh điền kế tiếp, giữ linh thực phá cảnh và chuyển cả nhánh sang che giấu khi visibility tăng. Khi đủ điều kiện, bot còn cân nhắc ba nghi thức theo thứ tự cứu kho lương → che thiên cơ → cộng minh thường niên, luôn bảo vệ dự trữ tu luyện. Cơ duyên hồi phục vẫn xuất hiện thưa hơn sau khi nhập đạo; áp lực tiên đạo chỉ lấy phần linh thực vượt dự trữ tu luyện được bảo vệ. Khi một cổ tích hoặc linh dược chưa mở pháp môn, bot tiếp tục tìm cơ duyên thay vì coi tiên lộ đã hoàn tất. Mọi lựa chọn đều ghi lý do trong `decisions`; lệnh tay vẫn có hiệu lực tức thời.

`world/map` là màn hình bản đồ thiên hạ. Mặc định bản đồ dùng Three.js để dựng địa hình low-poly, vùng đất, võ gia, tiên gia, tín hiệu encounter, sương và linh khí với ánh sáng động; kéo để xoay, cuộn để zoom và chọn marker để xem vùng. Nút **Bản đồ 2D** luôn còn sẵn, đồng thời tự trở thành fallback khi WebGL không khả dụng. Các đội hình tối đa ba võ giả hoặc ba tu sĩ được chọn tự động ở mỗi kỳ advance; những cuộc gặp gần đây được giữ lại để đọc lại trong màn hình và biên niên.

Three.js hiện là lớp game presentation xuyên các màn chính, không còn chỉ là một map minh họa; mọi cảnh hỗ trợ kéo xoay, zoom, chọn vật thể và toàn màn hình:

- Tổng quan dựng đại bản doanh sống: tối đa 18 tộc nhân hiển thị bằng humanoid rig có khớp tay/chân/đầu, đi theo chu kỳ nhà → nơi làm việc → thực hiện nghề → trở về. Nông phu cuốc ruộng, thương nhân gánh hàng, giảng sư đọc sách, y sư chẩn trị, võ sư luyện quyền, thợ thủ công chế tác, tu sĩ vận khí/trấn thủ và người bị thương nghỉ dưỡng. Click Tộc đường để đổi đường lối, click công trình để nâng cấp trực tiếp.
- Võ đạo dùng cùng animation graph cho đối luyện và phản ứng khán giả; luận võ/phá cảnh từ domain event làm nhịp đấu, đám đông và combat sparks thay đổi. Click võ giả để phá cảnh/tìm bí kíp, click lôi đài hoặc mộc nhân để đầu tư võ đường và nghiên cứu.
- Tiên đạo dùng rig cho tu sĩ vận công, ăn mừng hoặc suy yếu khi phá cảnh; trận nhãn và formation VFX phản ứng với thành công, thất bại, ngoại áp và ba nghi thức (màn che xanh, linh vũ rơi, đạo quang cộng minh). Click trận nhãn, chủ lễ hoặc linh thạch để mở linh điền, cử hành nghi thức, đổi nhiệm vụ trấn thủ/linh điền hoặc bế quan phá cảnh.
- Bản đồ có đường giao thương và các đội di chuyển giữa vùng. Các công trình, nhân vật, trận nhãn và marker quan trọng có thể click để nhận tên/chức năng trong HUD.

## Playable estate thử nghiệm

Route `/play` là lát cắt Phaser 4 cho hướng game client thật. Màn đã có avatar người chơi, WASD/phím mũi tên, click-to-move tới điểm hợp lệ, collision cơ bản quanh công trình, camera follow, NPC tộc nhân sinh hoạt theo occupation/cultivation duty từ snapshot simulation, badge hoạt động, vòng tương tác `E/Space`, `Enter/Esc` cho confirm/cancel, phím `1–5` chọn công cụ, `Q` mở cử chỉ, `R` mở sổ tộc nhân và fullscreen toggle. Canvas Phaser phủ toàn bộ viewport; HUD chỉ giữ ngày, tài nguyên và các nút hệ thống, hotbar nằm dưới cùng, còn hành động chỉ bung thành menu ngữ cảnh sau khi người chơi đứng gần hoặc click mục tiêu. Tộc đường/dược phòng/học viện/võ trường/khu dân cư đều có hình khối và nội thất riêng; chọn NPC trong sân hoặc sổ tộc nhân có thể nhập thân tạm để điều khiển tộc nhân đó.

Mục tiêu của route này là kiểm chứng hướng Stardew/Kairosoft-like: simulation core vẫn là nguồn sự thật, còn Phaser là lớp "game body" để người chơi đứng trong sân Phạm gia, quan sát đời sống gia tộc, vào nhà và tương tác với công trình/người trong một màn hình chơi đúng nghĩa. Asset miễn phí hiện đã nối vào cảnh gồm tileset, nhà, cây, props, character walk/idle sheet; character sheet 5×4 được cắt đúng theo hướng, NPC đứng bằng idle frame và chỉ dùng walk animation khi di chuyển. Tilemap authoring, pathfinding nâng cao, âm thanh, hội thoại và routine theo ngày/giờ vẫn là các bước sau.

## Nhập thân và Nhân sinh

Từ hồ sơ một tộc nhân còn sống từ 12 tuổi, chọn **Nhập thân nhân vật này** để mở route `/life`. Thời gian chuyển sang đơn vị ngày; người chơi có thể làm việc, luyện võ, tĩnh tu, giao tế, điều tra, tĩnh dưỡng hoặc du hành giữa năm vùng. Hành động có thể hủy trước khi hoàn thành mà không nhận thưởng.

Biến cố cá nhân sẽ dừng advance và chờ lựa chọn: luận võ, tranh chấp trong tộc, mối hàng, sơn tặc, linh khí và ẩn y. Kết quả được ghi vào nhật ký nhân sinh; discovery thế lực cũng nối vào world encounters và biên niên. Khi nhập thân, Toàn quyền vẫn quản lý phần còn lại của gia tộc nhưng không ghi đè nghề/nhiệm vụ hoặc tự cử nhân vật đang điều khiển đi hoạt động khác. Save cũ tự tạo perspective state bằng RNG stream riêng.

Màn `/life` có thêm tiểu cảnh Three.js theo vùng: địa hình, nhà, đường, ao, chợ, cây cối, NPC di chuyển, nhân vật và hào quang hành động. Nhân vật nhập thân và NPC dùng chung humanoid animation graph; click nhà, ao, chợ hoặc NPC để mở action tray rồi ra lệnh work, martial_training, cultivate, socialize, investigate, travel hoặc rest. Command thật được gửi vào simulation, Visual Event Queue thông báo event đang được trình diễn và animation đổi theo kết quả. Ánh sáng, sương và hạt khí chuyển động theo thiên lịch, tôn trọng `prefers-reduced-motion` và có fallback văn bản khi WebGL bị tắt.

## Run

```bash
npm install
npm test
npm run simulation:run -- --seed normal-001 --years 200
```

Web UI v2:

```bash
npm run web:dev
npm run web:build
```

Web UI chạy simulation trong Web Worker để advance dài không khóa giao diện. UI v2 có route thật cho tổng quan, gia tộc, quản trị, **Truyền thừa**, võ đạo, tiên đạo, biên niên, gia phả, cài đặt và route `/play` thử nghiệm Phaser; dashboard có Action Center, Economy có market/activity/event workflow đầy đủ theo command core, còn Truyền thừa cho phép đổi objective/doctrine, xử lý personal request, xem rival memory, dạy học và quyết đơn nhập tộc. Bản đồ Thiên hạ hiển thị triều đình quản hạt, quân chủ, thời đại, ổn định, thuế và cho chọn trực tiếp bốn lập trường chính trị. Cài đặt cho chọn tiếng Việt, English hoặc français; lựa chọn được lưu trong trình duyệt và áp dụng lại ngay cho UI chrome, Economy, và một phần lớp điều khiển Three.js. Tạo run mới trong Cài đặt chọn được seed, origin, objective, doctrine và governance. UI cũng có thực hành võ theo ngày, gán hàng loạt nông/thương, member list virtualized, character sheet accessible, progress/cancel, autosave/import/export JSON, annual analytics, genealogy SVG, Three.js fallback và playable estate Phaser slice. Giao diện responsive từ 360px, dùng bottom navigation trên mobile và checklist onboarding theo ngữ cảnh.

Để thử luật chơi trực tiếp trong terminal:

```bash
npm run simulation:run -- --interactive --seed normal-001
```

Gõ `help` trong CLI để xem các lệnh quản lý, save/load, người hầu, quản gia, dạy học, trade, võ học, bế quan, tìm bí kíp và `advance` theo tháng hoặc ngày. `members` in bảng người sống kèm cây gia phả rút gọn; `members tree`, `members tree living` và `members dead` mở các góc nhìn chuyên biệt.

Run mới có thể chọn bằng `origin`, `objective` và `doctrine`; dùng `origin` để xem tiến độ mục tiêu, tác dụng doctrine, rival memory và nhịp event. `requests personal`, `request-yes <id>` và `request-no <id>` xử lý chí hướng riêng của nhân vật; việc ủng hộ/bác bỏ có hậu quả loyalty, stress và phần thưởng theo doctrine. `status` hiển thị legacy score.

`advance` trả một tổng kết gia tộc rồi gom thay đổi theo từng người: mốc đạt/mất, chỉ số và cống hiến, sản xuất/trade, lương và phúc lợi. Gõ `reports` (hoặc `r`) để xem lại báo cáo advance gần nhất.

Gõ `expertise` để xem cấp, EXP tới cấp kế và tổng EXP của Nông học, Thương đạo và Gia học.

`assign-all farmer` hoặc `assign-all trader` gán toàn bộ thành viên đang sống vào nghề tương ứng.

## Quản trị gia tộc tự động

Có ba mức ủy quyền:

- `governance manual`: người chơi tự quyết; quản gia không tự phân công.
- `governance assisted` (hoặc alias cũ `steward on`): người chơi đặt đường lối, quản gia lo farm/trade, giáo dục trẻ, luyện võ và đột phá; tộc trưởng, đồng tộc trưởng và quản gia không bị đổi nghề tự động.
- `governance full`: tộc trưởng tự đánh giá định kỳ, nhưng giữ một đường lối ít nhất ba năm trong 60 năm đầu và năm năm sau đó (trừ khẩn cấp sinh tồn); quản gia được toàn quyền thực thi. Họ có thể đổi phân công cả tộc trưởng, nhận người hầu đủ điều kiện vào tộc, lập kế hoạch lao động rồi thuê người hầu phù hợp khi thiếu năng lực farm/trade/giáo dục/võ bị, và cử người tìm võ học khi cần. Nhân khẩu được nhắm theo các mốc bền vững, tăng từ 20 lên tối đa 45 thay vì mở rộng vô hạn; công trình tự xây cũng bị chặn theo quy mô dân số và võ lực. Người chơi vẫn có thể dùng mọi lệnh thao tác cụ thể bất cứ lúc nào; lệnh đó có hiệu lực ngay, nhưng bot có thể sắp xếp lại trong chu kỳ tự động kế tiếp.

Ở Thủ công/Hỗ trợ, đặt đường lối bằng `strategy survival|prosperity|education|martial`. Ở Toàn quyền, lệnh này bị khóa vì tộc trưởng tự quyết theo kho, trẻ cần học, ngân quỹ và nền tảng võ đạo. Đường lối tương ứng tăng 10% hiệu suất farm / trade / dạy học / thực hành võ; năng lực lãnh đạo của tộc trưởng tăng thêm 5% mỗi 20 Trí tuệ. Gõ `decisions` để xem nhật ký các quyết định lớn của tộc trưởng và quản gia, không phải bảng chọn hướng.

Người hầu được tuyển bằng `hire <1-10>`: giá càng cao thì người trưởng thành được tuyển càng có kinh nghiệm và chỉ số tốt, lương là 1 tiền/tháng. Nợ hai tháng lương thì họ tự rời đi. Toàn quyền thuê tối đa từng người sau mỗi sáu tháng, tuân theo sức chứa nhà ở, tỷ lệ người hầu và quỹ đủ cho giá tuyển, khẩu phần cùng một năm lương. Sau 30 năm, người hầu có thể xin vào làm tộc nhân; dùng `requests`, `accept-servant <id>` hoặc `reject-servant <id>` để xử lý. Nếu chờ qua một tháng và quản gia tự động đang bật, quản gia sẽ nhận họ vào tộc.

Võ khách dùng `hire-martial <rank>`. Trần thuê dựa trên tộc nhân còn sống mạnh nhất và luôn thấp hơn ít nhất một cảnh: Cường Cốt thuê tối đa Luyện Thân, Tráng Sĩ thuê tối đa Cường Cốt, rồi lặp tương tự. Phí ký/lương tăng mạnh theo cảnh giới; lệnh chỉ thành công nếu sau khi thuê vẫn đủ sáu tháng tiền ăn và một năm lương. Toàn quyền Võ bị/Thương nghiệp tự thuê chậm hơn (cooldown 24 tháng), giữ hai năm lương và bị giới hạn theo cấp Võ đường.

## Công đức và đầu tư

70% cống hiến kiếm được thuộc về cá nhân, 30% vào công đức gia tộc. Khi qua đời, một nửa phần cống hiến có thể thừa kế chia cho con/phối ngẫu, nửa còn lại nhập công đức gia tộc; trợ cấp học 120 điểm của trẻ không được thừa kế. Công đức gia tộc tự trả học phí khi trẻ hết trợ cấp.

Tiền có thể đầu tư qua `build <công-trình>`: `farmland`, `caravan`, `academy`, `training_ground`, `housing`, `clinic` (tối đa cấp 5, riêng Housing không có trần thủ công) và `martial_hall`/Võ đường (tối đa cấp 3; cần Võ trường cấp 2 và một tộc nhân Luyện Thân). Võ đường mở đường cho `asset`: Mộc nhân trận, Dược thất và Tàng thư võ học. Dùng `projects` và `research` để xem. Toàn quyền lập danh mục đầu tư theo chu kỳ, bỏ qua công trình đã max, thiếu điều kiện, chạm trần Housing hoặc vượt quy mô dân số/võ lực rồi thử ưu tiên kế tiếp; khi vốn dư lớn có thể xây hai công trình trong quý nhưng luôn giữ sáu tháng tiền ăn, lương người hầu và 20 tiền dự phòng. Học đường/Dược phòng tự bám quy mô dân số tới cấp 5; tiền dư cuối game được dùng để hoàn thiện mọi công trình hữu hạn trong trần tự chủ và nghiên cứu tự chuyển sang nhánh chưa hoàn thành.

Nông học tăng 1,5% sản lượng/cấp; Thương đạo tăng 1% doanh thu/cấp và giảm 0,25% giá cứu trợ/cấp; Gia học tăng 1,5% tốc độ học/cấp. Cấp 5 giảm giá 10% cho công trình và vật tư đúng ngành, đồng thời Gia học tăng sức chứa lớp; Thương đạo cấp 10 giảm thêm 10% giá mọi vật tư, Gia học cấp 10 rút ôn thi từ ba xuống hai tháng, Nông học cấp 10 giảm thêm 5% giá cứu trợ, và Gia học cấp 15 tăng trần học theo thầy thêm 5 điểm.

Thực phẩm không còn tự sinh miễn phí: khi kho xuống dưới sáu tháng, gia tộc tự mua chợ lên một năm theo giá food động nếu ngân quỹ cho phép. Quỹ an toàn của Toàn quyền tăng theo dân số, tiền ăn sáu tháng và lương người hầu. Có thể mua vật tư tháng bằng `supply medicine|books|training_gear|farm_tools`; dược thang vừa bật buff tháng vừa thêm thuốc điều trị vào kho, các vật tư còn lại tăng học, luyện võ và farm. Toàn quyền tự mua vật tư khớp đường lối nếu vẫn vượt quỹ an toàn.

Toàn quyền còn có ngân sách phúc lợi hằng năm: tiêu 10%, 20% hoặc 30% phần tiền vượt quỹ an toàn tùy mức giàu. Người có đủ cống hiến được nhận bồi bổ; cảnh giới càng cao càng cần nhiều cống hiến nhưng nhận tỷ trọng lớn hơn để tăng Sức khỏe và hỗ trợ Võ thuật. Tiền bị tiêu thực sự, không bao giờ chạm quỹ an toàn.

CLI lưu/đọc một run bằng `save <tên-file>` và `load <tên-file>`; file được đặt trong thư mục `saves/`.

The simulation core is framework-free and can later be used by web, desktop, or CLI applications.

Long advances clone the command input once and mutate an isolated working state, instead of cloning the whole family tree every simulated day. Independent seeds can later be distributed across a worker pool; a single deterministic timeline remains sequential.
