# Phạm Gia Ký — Project Status & Technical Reference

> Cập nhật: 29/07/2026
> Trạng thái: **v0.16.0 / endless aspirations + polity/era CLI + Web vertical slice**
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
- Thụ thai ngẫu nhiên tạo `PregnancyState`; thai kỳ kéo dài chín tháng thật trước khi sinh, có dự sinh, chăm sóc thai và rủi ro hậu sản.
- Chết do tuổi già hoặc gánh nặng thương bệnh; event/history ghi nguyên nhân.
- Kế vị khi tộc trưởng qua đời.
- Điều kiện gia tộc tuyệt tự khi không còn người trưởng thành đủ điều kiện lãnh đạo.
- Quan hệ spouse và parent/child được duy trì hai chiều.
- Biên niên sử: sinh, chết, hôn nhân, kế vị, tuyệt tự.
- Save/load JSON ở cấp simulation core.
- Invariant validation cho quan hệ gia tộc.
- CLI batch nhận `--seed` và `--years`.
- CLI interactive qua `--interactive`, gồm quản lý nghề, quản gia, người hầu, cống hiến, dạy học, trade, save/load, võ học, thực hành, bế quan, tìm bí kíp và advance theo ngày/tháng.
- Run setup có `origin`, `objective` và `doctrine`; CLI `origin` và Web màn Truyền thừa cùng giải thích mục tiêu, score/progress, doctrine, rival và nhịp event; `status` theo dõi legacy score.
- Nhân vật có `personality`, `ambition`, `stress` và `personalRequest`; event director sinh tâm nguyện có hạn theo doctrine. Một tâm nguyện được ủng hộ có thể mở bước tiếp theo, còn bị bác nhiều lần để lại resentment.
- Web UI đã có parity command với CLI: tạo run với origin/objective/doctrine, đổi objective/doctrine trong run, phản hồi tâm nguyện, xem rival memory, chọn lập trường chính trị, thực hành võ theo ngày, bắt đầu/dừng dạy học, quyết đơn nhập tộc người hầu và gán hàng loạt nông vụ/thương vụ. Các command economy/activity/event, health, martial, immortal, perspective và persistence đã có control Web từ trước.
- Locale UI đã mở rộng sâu hơn: Economy và lớp điều khiển 3D cơ bản (trạng thái loading/fallback, event queue, HUD) đã dùng catalog vi/en/fr; phần text sinh ra từ mô hình 3D nội bộ vẫn cần quét tiếp.
- Rival clan có memory persist (pressure, relation, thắng, nhún nhường, oán). Quyết định trả/khất nợ, tỷ võ/giảng hòa/nhẫn nhịn và cứu/giữ thuốc qua dịch đều cập nhật state lâu dài thay vì chỉ cộng trừ tài nguyên tức thời.
- Doctrine đã có hiệu ứng CLI-first: Sinh tồn giảm nhịp nguy cơ và hậu quả từ chối; Trọng thương tăng cơ hội và lợi thương đạo; Sĩ tộc/Võ vi tôn/Nhân y định hướng tâm nguyện, phần thưởng và biến cố tương ứng.
- Không còn ending khi hoàn thành legacy objective: objective nay là aspiration có thể đổi, khi hoàn thành chỉ ghi mốc lịch sử/mở trạng thái hoàn thành rồi run tiếp tục. Chỉ tuyệt tự mới đóng run.
- World có polity vertical slice: Đại Lương có hoàng đế, triều đại, era (Thịnh trị/Võ trị/Tham chính/Tranh ngôi/Loạn thế/Trung hưng), ổn định, thuế, thương lộ, chính sách võ–tiên và trạng thái chiến sự. Mỗi 72 tháng triều cục có thể đổi, làm thay danger/prosperity vùng, market, thuế và pending decree; CLI `polity`/`stance` và Web Bản đồ Thiên hạ cùng cho xem triều cục, chọn Thuận triều/Trọng thương/Lập võ công/Tự chủ.
- Unit test: determinism, save/load round-trip, command invalid.
- Typecheck TypeScript.
- Kho dùng một tài nguyên macro `food`; một đơn vị là khẩu phần hoàn chỉnh cho một phàm nhân trong một tháng. Nhu cầu cá nhân tăng gấp đôi qua mỗi cảnh giới (`1, 2, 4, 8...`), và toàn bộ dự trữ, cứu trợ, trade, phân công farmer, quỹ an toàn cùng tuyển người hầu đều dùng tổng khẩu phần quy đổi. `spiritFood` là kho riêng của tiên đạo, có nguồn từ tiếp xúc tiên nhân, linh điền và phụng sự tông môn, đồng thời bị tu sĩ tiêu hao theo cảnh giới/nhiệm vụ.
- Tiên duyên first-playable đã có: rumor xuất hiện từ thương nghiệp, học thuật, giang hồ hoặc đức vận; mỗi tin có sự thật ẩn, độ tin, chi tiết, freshness và hạn cơ hội. Người chơi cử một nhân vật điều tra theo bốn cách, đầu tư 0–100 tiền, có thể phát hiện lừa đảo hoặc nâng thành cơ hội đã xác thực.
- Tiếp xúc cơ hội đã xác thực dùng đại diện và cách ứng xử `respectful/gift/service`. Kết quả phụ thuộc bản chất cơ hội: linh dược chỉ cho linh thực; cổ tích chỉ mở phép thử linh căn; tán tu trao pháp môn tại gia; sứ giả tông môn trao bảo chứng tông môn, Favor và linh thực. Một tán tu hoặc cổ tích đến sau không được ghi đè bảo chứng tông môn đã có; thất bại chỉ làm suy yếu manh mối.
- Linh căn được sinh deterministic theo seed/character, ẩn tới khi dùng 1 linh thực kiểm tra. Huyết mạch tu sĩ chỉ thêm một xác suất nhỏ có trần. Tỉ lệ gốc là Cao 0,3%, Trung 0,8%, Thấp 2,4%, Mỏng 6,5%; các loại khác nhau ở chi phí khai linh, tốc độ, ổn định, rủi ro và trần cảnh giới. Mỏng dừng ở Dẫn Khí, Thấp ở Luyện Khí tầng 4, Trung ở tầng 7, chỉ Cao mới Trúc Cơ được.
- Người đủ tư chất từ 12 tuổi có thể khai linh tại gia hoặc vào tông môn khi có bảo chứng. Tán tu có thể dẫn người Mỏng đầu tiên khai linh tại gia; các người Mỏng sau cần tông môn. Tu luyện chạy từ Khai linh → Dẫn Khí → Luyện Khí tầng 1–9 → Trúc Cơ. Phá cảnh có chi phí/thời gian/rủi ro theo linh căn; thất bại mất tiến độ và chịu đạo thương dài. Trúc Cơ cần 300 linh thực cùng Linh điền cấp 3 hoặc favor tông môn đủ mạnh.
- Tu sĩ chỉ giữ một nhiệm vụ `cultivate/guard/teach/spirit_farming/sect_service/conceal`. Tu sĩ tại gia mới trấn thủ/chăm linh điền; đệ tử tông môn tu nhanh và tạo favor/trợ cấp nhưng không được tính là guardian cư trú. Người làm `teach` tạo capacity hữu hạn để khai linh thêm hậu bối.
- Nhiệm vụ tu sĩ đã nối vào kinh tế: `guard`/`teach` nhận phí theo sức mạnh nhưng chịu trần thị trường địa phương; `sect_service` trả tiền, 1 linh thực và favor mỗi tháng, đổi lại tiến độ tu luyện thấp hơn, visibility tăng và có rủi ro nhỏ chịu đạo thương khi làm nhiệm vụ.
- Linh điền cấp 1–5 tiêu tiền, công đức và Favor, tạo linh thực theo cấp, linh căn và tu vi của người chăm điền. Cấp 1 cần một tu sĩ hoặc 10 Favor; cấp 2–5 lần lượt cần tu sĩ, Dẫn Khí, Luyện Khí và Luyện Khí tầng 4, cùng ngưỡng Favor 10/20/35/55 (phí Favor 0/5/10/15/20). Thiếu linh thực dừng tiến độ, giảm stability và gây đạo thương sau nhiều tháng. Phát triển công khai tăng visibility; áp lực giới tu hành chỉ lấy phần linh thực vượt dự trữ tu luyện được bảo vệ, trong khi guardian đủ mạnh đẩy lui và nhận prestige.
- Tiên duyên dùng RNG stream riêng có trong save, nên lựa chọn điều tra/phá cảnh không làm xê dịch chuỗi roll sinh, tử, hôn nhân hoặc võ đạo.
- Bản đồ thiên hạ gồm Nam Sơn, Thanh Hà, Bắc Lĩnh, Đông Nguyên và Vân Mộng; tám võ gia mở dần theo thương lộ/thông tin, còn Thanh Vân môn và Huyền Thủy cung giữ bí mật cho tới khi có điều kiện nhìn thấy linh khí. Luận võ, tỷ võ, hộ tống, luận đạo, cảnh cáo và cứu viện tạo quan hệ cùng phần thưởng/rủi ro riêng và lưu trong world encounters.
- Kho nhắm tới mức dự trữ 12 tháng; nếu xuống dưới 6 tháng thì tự mua chợ hướng về mức 12 tháng khi ngân quỹ cho phép.
- Làm ruộng tạo trực tiếp khẩu phần `food`; hạt giống thường và ba kho hoa quả/thịt/gạo đã được loại bỏ.
- Trade tay chỉ bán được lượng trên ngưỡng báo động sáu tháng; trade tự động giữ 12 tháng, hoặc 24 tháng dưới đường lối Võ bị.
- Chức danh `teacher` cần Trí tuệ và Sức khỏe từ 40 trở lên. Dạy văn tăng Trí tuệ, dạy võ tăng Võ thuật; cả hai có tốc độ gốc +1/tháng, ôn/thi ba tháng ở mỗi mốc chục và trần theo chỉ số tương ứng của thầy +10. Farm tăng Sức khỏe, trade tăng Trí tuệ với tốc độ gốc +1 mỗi 4 tháng; mốc chục qua lao động chờ thêm 2 tháng thực tế, không cần ôn thi.
- Tộc trưởng đầu tiên là con gia chủ Phạm Văn Hưng. Khi kế vị, người trưởng thành còn sống có Trí tuệ cao nhất là tộc trưởng; võ giả có Võ thuật cao nhất là đồng tộc trưởng khi điểm Võ thuật này bằng điểm Trí tuệ đỉnh.
- Trade nhận bonus vô hạn theo Trí tuệ: từ 10 trở lên, mỗi điểm thêm 0,5% doanh thu. Farm nhận bonus theo Sức khỏe với hệ số ×2, ×3 khi trên 50, ×4 khi trên 100.
- Một khẩu phần hoàn chỉnh có giá cơ bản 3 tiền; giá cứu trợ chợ là 3,6 tiền, bảo toàn giá trị của ba thành phần thực phẩm cũ.
- Clock có ngày cho hoạt động võ học. Normal bắt đầu thấp với võ học Dễ `Phạm Gia Cơ Sở Quyền`; thực hành theo ngày mở Vỡ lòng / Hiểu biết / Thành thạo / Chuyên gia ở 10 / 100 / 1.000 / 10.000 điểm cơ bản, nhân theo độ khó.
- Mỗi nhân vật có điểm cống hiến; trẻ có 120 điểm trợ cấp học, người lớn có 20. Farm, trade, dạy học và thực hành võ học tạo/di chuyển điểm theo luật thiết kế.
- Võ đạo đã có bế quan đột phá theo ngưỡng Luyện Thân → Võ Thánh; quản gia tự cho người thường luyện quyền gia truyền khi kho đạt 24 tháng và tự xếp đột phá khi đủ điều kiện. Có lệnh tìm võ học mới: mất 30 ngày và 10 tiền.
- Quản gia tự lo giáo dục khi kho không khẩn: chọn teacher có Trí/Sức ≥ 40, xếp trẻ dưới 16 tuổi còn điểm cống hiến vào học, tối đa 5 học trò/thầy; dưới ngưỡng lương thực 6 tháng thì tạm dừng lớp.
- Hệ quản trị có ba mode: **Thủ công**, **Hỗ trợ** và **Toàn quyền**. Ở Hỗ trợ, người chơi đặt đường lối còn quản gia chọn người trưởng thành thông minh nhất không phải tộc trưởng làm quản gia (đồng hạng Trí tuệ có đồng quản gia), rồi lo farm/trade, giáo dục trẻ, luyện võ và đột phá. Quản gia chỉ xếp đủ farmer để duy trì/khôi phục mục tiêu food rồi giải phóng phần lao động còn lại. Ở Toàn quyền, tộc trưởng giữ chiến lược tối thiểu 36 tháng trong 60 năm đầu và 60 tháng sau đó, trừ khẩn cấp sinh tồn; quản gia thực thi mọi quyết định hợp lệ, kể cả đổi nghề tộc trưởng, nhận người hầu, lập kế hoạch nhân lực, tuyển người theo chuyên môn, tìm võ học và vận hành toàn bộ tiên duyên. Nhân khẩu tự trị tăng theo mốc 20, +5 mỗi 20 năm, trần 45; công trình tự xây bị chặn theo dân số và võ lực. Bot giữ quỹ sinh tồn khi điều tra/tặng lễ, tự chọn đại diện/cách tiếp xúc, thử linh căn, khai linh hợp lệ, xây linh điền theo cảnh giới/Favor, chia duty, giữ dự trữ linh thực, phá cảnh và phản ứng với visibility. Lệnh tay của người chơi luôn có hiệu lực tức thời.
- Có bốn đường lối: Sinh tồn, Thương nghiệp, Giáo dục, Võ bị. Toàn quyền tự chọn theo thứ tự an toàn kho → trẻ cần học → tích tiền → võ đạo; Hỗ trợ/Thủ công nhận đường lối do người chơi đặt. Đường lối tăng 10% hiệu suất mảng tương ứng; Trí tuệ tộc trưởng tăng thêm 5% mỗi 20 điểm. `decisionLog` lưu 50 quyết sách lớn tự động gần nhất và CLI hiển thị bằng `decisions`.
- Cống hiến đã có vòng đời: 70% công lao mới vào cá nhân, 30% vào công đức gia tộc; khi chết, cống hiến công lao được chia nửa cho người thừa kế và nửa cho quỹ chung. Trợ cấp học trẻ em không được thừa kế; quỹ chung tiếp tục trả học phí khi trẻ cạn điểm.
- Ngân quỹ dùng để xây sáu công trình cơ sở cấp 1–5: ruộng đất, thương đội, học đường, võ trường, nhà ở và dược phòng, cộng Võ đường tối đa cấp 3. Chúng tăng farm, trade, sức chứa lớp, tốc độ thực hành võ, giới hạn nhân khẩu, giảm tử vong và mở kinh tế võ học. CLI có `projects` và `build`; Toàn quyền lập danh mục đầu tư theo chu kỳ, bỏ qua mục đã max, thiếu điều kiện, chạm trần Housing hoặc vượt quy mô dân số/võ lực để thử mục kế tiếp. Học đường/Dược phòng bám quy mô dân số tới cấp 5; tiền dư lớn mở hai lượt xây/quý trong các trần tự chủ và luôn giữ quỹ an toàn.
- Bổ sung kinh tế vận hành: cứu trợ thực phẩm mua chợ giá 3,6 tiền/khẩu phần thay cho bổ sung miễn phí; quỹ an toàn Toàn quyền phụ thuộc dân số, sáu tháng tiền ăn và lương người hầu. Có bốn vật tư tháng: dược thang, sách vở, dụng cụ luyện võ, nông cụ; CLI mua bằng `supply`, Toàn quyền tự mua theo đường lối nếu vẫn an toàn.
- Toàn quyền có ngân sách phúc lợi năm, tiêu 10–30% tiền dư sau quỹ an toàn. Cống hiến cá nhân là điều kiện nhận bồi bổ; võ giả cảnh giới cao tiêu nhiều cống hiến nhưng nhận phần tôi thể lớn hơn, tăng Sức khỏe/Võ thuật và chuyển một phần chi tiêu thành Prestige.
- Tuyển người hầu giá 1–10; giá nay phản ánh kinh nghiệm của người trưởng thành thay vì dải 1–10 không tạo bonus sản xuất. Toàn quyền tính nhu cầu farmer/teacher/trader/phát triển võ bị, chọn chuyên môn và mức giá theo đường lối, giữ quỹ sáu tháng food cùng một năm lương, giới hạn tỷ lệ người hầu/sức chứa và cooldown sáu tháng. Lương là 1 tiền/tháng, nợ hai tháng thì tự rời; sau 30 năm họ có thể xin nhập tộc.
- Võ đường biến Võ sư thành nguồn thu từ dạy võ/hộ viện/bảo tiêu. Doanh thu tăng theo cảnh giới nhưng tổng bị chặn bởi nhu cầu dựa trên reputation, Caravan, chi tộc và cấp Võ đường, tránh xếp vô hạn Võ sư để in tiền.
- `hire-martial <rank>` ký võ khách theo phí và lương riêng từng cảnh. Trần là một cảnh dưới tộc nhân còn sống mạnh nhất (Cường Cốt → thuê Luyện Thân, Tráng Sĩ → thuê Cường Cốt...); võ khách thuê không tự nâng trần. Full Autonomy Võ bị/Thương nghiệp tự chiêu mộ theo cooldown 24 tháng, sức chứa Võ đường và quỹ đủ hai năm lương.
- Phúc lợi Toàn quyền giữ giá điểm cống hiến tăng gấp đôi theo cảnh giới (`100 → 200 → 400...`). Người nhiều điểm được dùng nhiều suất trong cùng kỳ nếu cả điểm cá nhân và ngân sách sau quỹ sinh tồn còn đủ; hệ thống cấp theo vòng để không một người vét ngân sách, còn hiệu quả Sức giảm dần theo căn bậc hai và Võ tối đa +1 mỗi kỳ.
- Gia tộc có ba truyền thừa vĩnh viễn cấp 0–20: Nông học nhận EXP từ food thực tế, Thương đạo từ doanh thu đã bán, Gia học từ student-month thực sự được chi trả. EXP tới cấp kế tăng theo `120 × (level + 1)^1.5`; chức danh không tạo kết quả thì không farm được EXP. Các cấp tăng hiệu suất tuyến tính và milestone cấp 5/10/15 giảm chi phí đúng ngành, tăng sức chứa lớp, rút ôn thi hoặc nâng trần học theo thầy.
- Hậu bối 6–19 tuổi được catch-up khi Trí/Sức/Võ còn dưới 65% chuẩn cha mẹ hoặc trung bình ba tiền bối mạnh nhất: tốc độ `2x + 5%/cấp Gia học + 10%/cấp Học đường`, tự dừng khi bắt kịp. Tuổi 16 nhận nền tảng nhỏ tối đa 1–3 điểm và định hướng farm/trade/education/martial theo governance, không phát sinh thao tác tay.
- Gia tộc lưu cảnh giới võ đạo cao nhất từng đạt trong `lineage`; hậu bối luyện võ nhanh hơn 25% khi còn dưới cảnh giới ấy. Bonus không cho cảnh giới miễn phí, không giảm food và tắt khi đã phục hồi thành tựu cũ.
- Save schema v5 thay `spouseId` đơn bằng `spouseIds` và `marriages` có lịch sử/đánh dấu gia thất; v1–v4 tự migrate. Luyện Thân có tối đa 2 phối ngẫu, Cường Cốt 2, Tráng Sĩ 3, Hào Kiệt+ 4; xác suất phối ngẫu thêm giảm `30% → 10% → 3%`. Nữ mở hôn phối thêm khi thực lực cao hơn chồng; Cường Cốt ghép được Luyện Thân. Người ngoài giữ họ gốc, con vẫn thuộc Phạm gia.
- Housing là công trình không giới hạn: `60 + 10×min(cấp,5) + 15×max(cấp-5,0)` chỗ; cấp 1–5 tạo 1 gia thất/cấp, cấp 6+ tạo 2/cấp. Mỗi hôn phối thêm cần một gia thất; hôn phối mới buộc còn 12 tháng food sau khi thêm người và quỹ sáu tháng. Con có phụ huynh Cường Cốt+ nhận Sức `+2` mỗi tier trên Luyện Thân (trần +10) và Martial Talent `+1`/tier (trần +5).
- Người chơi vẫn có thể tự xây Housing không giới hạn. Toàn quyền chỉ tự xây tới mốc thận trọng tăng theo Nông học/Thương đạo; sinh nở tự dừng khi hết chỗ hoặc food còn dưới 12 tháng, giữ advance dài hạn không bị runaway.
- Võ uy của người tộc nhân mạnh nhất dùng diminishing return: Luyện Thân/Cường Cốt/Tráng Sĩ/Hào Kiệt cho Farm `+15/+30/+40/+45%`, tử vong tự nhiên `-10/-20/-30/-40%`; tầng cao chỉ thêm 5% Farm và tử vong chặn ở -50%. Luyện võ từ Võ uy chỉ áp cho người dưới Hào Kiệt, nên phá cảnh cao dựa vào công pháp/Cầu đạo thay vì snowball quần thể.
- Dẫn võ truyền mạch thay Lực sĩ hộ tộc: Cường Cốt+ kèm tối đa 3 tộc nhân đúng hai cảnh giới dưới mình để đẩy họ lên cảnh kế tiếp; Võ sư kèm 5. Có 1/3/6 cường giả đang dẫn võ thì người được kèm luyện Sức/Võ `+20/+35/+50%`, yêu cầu phá cảnh `-5/-7,5/-10%`; không tự cấp cảnh giới, không buff farm/chết/Housing.
- Gia vận an định là buff hậu bối tự động: 12/24 tháng food, chỗ ở dư an toàn và không nợ lương cho người dưới 20 tuổi học/làm/luyện nhanh hơn 20%/40%; mỗi cấp Lực sĩ dưỡng mạch thêm 5%. Mốc 16 tuổi dùng Gia học cấp 5/10 cho nền tảng hướng nghiệp bị chặn trần `+2/+5`, cộng tối đa 3 võ điểm từ võ mạch; không tự tặng cảnh giới.
- Teacher từ Luyện Thân/Cường Cốt/Tráng Sĩ dạy cả Trí lẫn Võ ở tốc độ `2×/4×/8×` (trần 8×); ôn mốc thi cũng rút theo cảnh giới. Tộc nhân trưởng thành có từ 300 điểm cống hiến được vừa làm vừa học một lớp ở 60%, từ 1.000 điểm đạt 100%; mỗi tháng đóng 1 điểm cá nhân và không được đứng lớp cùng lúc.
- Huyết mạch võ giả khởi từ cha/mẹ Luyện Thân+: con nhận nền sinh `Sức +5/Talent +1`, tự luyện từ 10 tuổi và tuổi 16 được đẩy tới ngưỡng Luyện Thân; Cường Cốt là `+12/+3`, Tráng Sĩ+ `+20/+5` cùng mốc luyện sớm/nhanh hơn. Đây là nền và ngưỡng, không tự cấp cảnh giới.
- Toàn quyền Võ tái đầu tư 2%/4%/6% ngân quỹ dư vào Võ khố cấp 1–3 (mốc dư 300/1.000/3.000): luyện thân `×1,5/×2/×3`, luyện võ `×1,5/×2/×2,5`, bế quan nhanh hơn, tìm võ 22/14/7 ngày; cấp cao có nhiều suất tìm và tỷ lệ bí kíp hiếm tốt hơn. Mỗi bí kíp tìm được còn thuộc một nhánh Võ khố, tối đa 3 cuốn/nhánh: Luyện thể +12% luyện Sức/cuốn, Chiến kỹ +12% luyện Võ/cuốn, Phá cảnh giảm 8% yêu cầu/cuốn, Truyền thừa giúp hậu bối luyện võ +10%/cuốn. Khi kẹt cảnh cao, bot ưu tiên tìm Phá cảnh.
- Phase A+B: Tộc học viện chi 3% tiền dư/tháng ở Toàn quyền vào Nông chính/Dưỡng sinh/Võ học; Võ đường 3 cấp (sau Võ trường cấp 2) cùng Mộc nhân trận, Dược thất, Tàng thư võ học tạo nhánh đầu tư võ học dài hạn.
- Report advance ghi EXP/cấp truyền thừa của gia tộc và quy công cho từng farmer, trader, teacher. Kinh nghiệm không mất khi cá nhân chết/rời đi; người hầu cũng để lại tri thức vận hành qua kết quả lao động thật.
- CLI đã có save/load file trong `saves/` và báo cáo chi tiết cho harvest, sale, lương/nợ lương, rời đi, xin/nhập tộc, quản gia đổi nghề và võ đạo. `members` nay ghép bảng sống với cây Unicode rút gọn; `members tree`, `members tree living`, `members dead` hỗ trợ cây đầy đủ, lọc nhánh sống và tra người đã mất. Renderer ghép vợ chồng, dựng lại hôn phối đã mất từ hồ sơ cha mẹ của con, tránh lặp nhân vật và loại người hầu chưa nhập tộc.
- Terminal UX phase 1 hoàn thành: dashboard có cảnh báo, `tasks`, màn `economy`/`work`/`contribution`/`martial-arts`, alias lệnh ngắn và báo cáo advance được gộp theo farm/trade thay vì spam từng nhân vật.
- Phase F: Võ hội 180 ngày tự tham dự mỗi 5 năm khi có Hào Kiệt và tiền dư, tạo danh vọng/địch luyện cho tối đa 3 võ giả. Chi tộc tự lập theo dân số lớn và ngân quỹ; mỗi chi tộc tốn 12% dư + công đức, vĩnh viễn thêm 30 housing và 8% farm (tối đa 5).
- Phase G: Hành tẩu giang hồ 90 ngày là hoạt động vui và an toàn: Trừ phỉ/Hộ tống/Tranh bá tự chọn theo morality/đường lối, đổi tiền và võ lực lấy tiền, danh vọng và địch luyện. Đại yến tế tổ mỗi 5 năm chi 5% tiền dư, tăng prestige/reputation và phúc khí hôn phối/hậu bối 24 tháng.
- Save schema hiện là v16/game v0.16.0; save v1–v15 tự dựng lại truyền thừa võ đạo, trạng thái thành niên, sổ hôn phối, Tộc học viện, tài sản võ học, truyền thừa nghề, hoạt động lớn, state tiên duyên, hợp đồng/lương nhân sự, baseline annual analytics, world/perspective, polity cùng health/economy/activity/event runtime tại thời điểm migrate.
- Quản gia Full Governance: đội Võ bị có nhiệm vụ `cultivator` riêng, không bị giả làm farmer/trader; trader bị giới hạn quota sau food, học viện, y tế và nghề chuyên môn. Đầu tư Academy/Clinic, hạ tầng kinh tế và võ đạo đều theo trần quy mô hiện tại, thay vì cố hoàn thiện công trình khi gia tộc còn nhỏ.
- Web UI v2 đã hoàn thành bằng React + Vite: routed app shell, responsive sidebar/bottom navigation, Action Center, onboarding checklist, character sheet focus-trap, nhân khẩu virtualized, genealogy SVG + accessible list, kinh tế/hợp đồng, võ đạo, tiên đạo, bản đồ Thiên hạ Three.js/2D, tiểu cảnh Nhân sinh Three.js, công trình/nghiên cứu, timeline/báo cáo/analytics và route `/play` thử nghiệm Phaser. Three.js đã thành lớp living game presentation cho Tổng quan/Võ đạo/Tiên đạo/Thiên hạ/Nhân sinh: humanoid rig và animation graph dùng chung, lịch trình nghề nghiệp ở đại bản doanh, animation/VFX phản ứng DomainEvent qua Visual Event Queue, lôi đài đối luyện, phù đảo tu hành, thương lộ có đội di chuyển, object picking có camera focus/action tray nối thẳng vào GameCommand, HUD, orbit/zoom/reset/toàn màn hình, sương, linh khí, ánh sáng động, reduced-motion và fallback khi WebGL không có. Simulation chạy trong Web Worker; advance dài được chia lô, có tiến độ và hủy, không khóa luồng giao diện. Production build dùng layout Sites `dist/client` + `dist/server` và kèm metadata triển khai.
- Playable estate slice bằng Phaser 4.2.1 đã có trong route `/play`: game-first fullscreen canvas phủ toàn viewport, HUD tối giản, hotbar công cụ, avatar người chơi, WASD/phím mũi tên, click-to-move tới điểm hợp lệ, collision cơ bản quanh công trình/nội thất, camera follow, form nhà riêng cho tộc đường/dược phòng/học viện/võ trường/khu dân cư, nội thất riêng cho từng công trình, menu hành động theo ngữ cảnh, sổ tộc nhân mở bằng `R`, nhập thân tạm vào NPC, NPC tộc nhân đi theo schedule nghề/cultivation duty từ read-model snapshot, badge hoạt động, cử chỉ `Q`, vòng tương tác `E/Space`, `Enter/Esc` cho confirm/cancel, phím `1–5` chọn công cụ, fullscreen toggle, inspect công trình/NPC và một số action gửi GameCommand thật (đổi đường lối, nâng công trình, xây Linh điền, tiến một tháng). Character sheet miễn phí `Character_Walk.png`/`Character_Idle.png` được nạp theo lưới 5×4: idle frame dùng khi đứng, animation được tách theo 4 hướng khi đi, không tint toàn thân để tránh làm biến dạng màu da/tóc/trang phục. Đây là bước kiểm chứng hướng game client Stardew/Kairosoft-like, chưa thay thế UI quản lý hiện tại.
- UI hiển thị payoff hiện tại của từng tu sĩ theo cảnh giới và duty, gồm sức mạnh bảo hộ, thọ nguyên cộng thêm, nhu cầu linh thực, suất dạy và thu nhập. Tiên đạo có lộ trình năm bước, nút tiếp xúc cơ hội đã xác thực, hai lựa chọn khai linh với chi phí/lý do khóa riêng và thông tin phá cảnh chính xác. Màn Tiên đạo nay tách rõ Phàm giới (lương, dân số, cơ nghiệp) và Tiên vực (linh thực, Favor, hiển lộ), kèm ba nghi thức có quote, payoff, trade-off, chủ lễ và cooldown: che thiên cơ, linh vũ cứu mùa, đạo đàn cộng minh. Full Autonomy cũng tự chọn nghi thức theo dự trữ và tình trạng kho lương; event/history/3D VFX ghi lại kết quả. Công trình hiển thị quỹ an toàn, vốn dư, lượt xây, ưu tiên kế tiếp, hiệu quả cấp hiện tại/cấp sau và lý do Toàn quyền bỏ qua. Autosave trình duyệt dùng save schema v16; người chơi có thể import/export JSON, migrate save v1–v15 và tạo run mới bằng seed.
- Kiểm tra integration: test suite bao phủ scene builder đại bản doanh/võ trường/tiên cảnh/world/life không cần renderer, living-rig/event-VFX stress theo từng thập kỷ tới năm 151, WebGL fallback/2D switch, read-model/UI Nhân sinh và UI Tiên-phàm nghi thức, enter/leave/cancel perspective, personal event blocking/choice, du hành, tĩnh tu, bảo vệ người điều khiển khỏi Toàn quyền, migration save cũ, world map, độ hiếm tiên gia, encounter võ/tiên dài hạn, điều tra/xác thực intel, từng loại cơ duyên, trần linh căn, kinh tế Võ sư/tiên vụ, ba nghi thức với cooldown/cost/payoff, Full Autonomy tự cử hành nghi thức, determinism và hồi quy nén event.
- Full governance có chế độ phục hồi nhân khẩu sau năm đầu nếu còn dưới 15 người: chuyển Sinh tồn, tích/mua kho 18 tháng, tăng nhẹ hôn phối và sinh sản, ngừng chi võ bị/nghiên cứu; test hồi quy bảo đảm không bán kho về ngưỡng cũ hoặc đốt tiền trong lúc khẩn cấp.
- Bộ số liệu soak cũ trước cân bằng Full Governance không còn là mốc hiện hành: Toàn quyền nay chủ đích giữ dân số nhỏ và bền vững (mốc 20 → tối đa 45), nên không dùng các run dân số hàng trăm để đánh giá bản build này.
- Run kiểm chứng Toàn quyền 100 năm `normal-001`: 40 người sống (dưới trần 45), 5.512,1 tiền, kho lương 23,6 tháng, 48 linh thực, Linh điền cấp 1 và một tu sĩ Dẫn Khí còn sống. Tiên lộ đã mở qua sứ giả Thanh Vân môn; tiến độ này xác nhận đường tiên bắt đầu được nhưng không tự phình thành Linh điền cấp 5 hay dân số vô hạn trong một thế kỷ.
- Hồi quy Full Governance xác nhận trần dân số không vượt 45, công trình và bán food tự động bị giới hạn theo quy mô, đồng thời `advance 1200` cho đúng state/cache như mười lần `advance 120` trên cùng seed.
- Advance dài clone state đúng một lần ở biên command rồi mutate working copy nội bộ; benchmark cùng seed 1.200 tháng giảm từ 38.272 ms xuống 3.943 ms (nhanh 9,7×). Full test suite giảm từ khoảng 77,6 giây xuống 7,5 giây. Một timeline vẫn tuần tự để giữ determinism; worker pool chỉ phù hợp cho nhiều seed/nhánh độc lập hoặc để tách simulation khỏi UI tương lai.
- Nén event dài hạn không còn dùng `splice(...compacted)`, tránh giới hạn số đối số của V8 làm crash `Maximum call stack size exceeded` ở gia tộc hàng trăm người. Ca hồi quy 400 Võ sư tạo 278.113 event trong một lệnh advance hoàn tất không RangeError. CLI Housing đã cộng đúng `+30` sức chứa mỗi chi tộc; kết hôn trong cùng tháng dừng ngay khi chạm trần.
- Full governance tái phân công/quyết sách khi cần hoặc khi có biến cố; hiệu ứng dẫn võ và gia tộc được cache theo tháng, còn event farm/lương/học lặp được nén trước report. Cache được xóa ở đầu và cuối từng tháng, nên ranh giới command không còn làm advance dài và advance chia lô khác kết quả.
- `CommandResult.reports` trả tổng kết gia tộc và từng nhân vật theo delta/milestone/hoạt động/phúc lợi. CLI in report này sau `advance`; `reports`/`r` xem lại báo cáo gần nhất thay vì lặp event thô.
- Health runtime đã chạy theo tháng: bệnh, tai nạn/lao thương, severity, thời gian hồi phục, giảm hiệu suất, điều trị bằng kho thuốc với Dược sư/Dược phòng, event khỏi bệnh và biến chứng hậu sản. `supply medicine` bổ sung năm đơn vị thuốc thực cùng buff tháng.
- Kinh tế v0.14 có giá food theo mùa và cú sốc thị trường có biên, spread mua/bán, sổ thu–chi tháng, maintenance công trình/chi tộc, thu nhập ngoài trade và trạng thái phá sản/phục hồi làm giảm reputation/influence.
- Activity framework chung đã có ba resolver đầu: `escort_caravan`, `investigate`, `hire_outsider`; mỗi instance lưu người tham gia, đầu tư, tiến độ, hạn hoàn thành, trạng thái và context. Người bận không tiếp tục farm/trade; escort có thu nhập, reputation, intel và injury risk; outsider có specialty/reliability. Command hỗ trợ start, phân công lại và hủy có hoàn phí theo tiến độ.
- Event runtime chung đã có effect engine typed, occurrence/cooldown, pending queue và `RESOLVE_EVENT`. Hai content đầu (`food_relief`, `travelling_healer`) chạy ngoài tuyến tiên duyên; tuyến tiên duyên tiếp tục giữ command/resolver typed riêng. CLI có `activities/events`, `activity`, `assign-activity`, `cancel-activity`, `choose-event`; Web Economy có market/sell-food, activity planner đủ input, chọn 1-3 người, preview cost/risk, reassign/cancel activity đang chạy và nút chọn event.
- Save schema v16/game v0.16.0 migrate v1–v15, tự dựng economy/activity/event/polity runtime, xóa legacy-victory terminal state và giữ tương thích state cũ. Character sheet hiển thị thai kỳ, thương bệnh và activity hiện tại; Action Center cảnh báo pending event/phá sản.

### Chưa hoàn thành

Các nội dung sau **có trong plan hoặc là ý tưởng mở rộng, nhưng chưa được code**:

- Thai kỳ nâng cao: song thai, sảy thai/khó sinh có lựa chọn, dưỡng thai chủ động, di truyền bệnh và chính sách dân số theo từng gia thất.
- Health nâng cao: dịch bệnh lan theo household/location, bệnh mạn tính và tàn tật, phác đồ/độ hiếm dược liệu, triage khi thiếu thuốc, nghề y có diagnosis thay vì tự trị tuyệt đối.
- Kinh tế nâng cao: thị trường riêng từng vùng/faction, hợp đồng kỳ hạn, vay–nợ–thế chấp, tài sản thanh lý khi phá sản, mùa vụ và caravan arbitrage.
- Activity content tiếp: săn dược, ngoại giao, khảo sát mỏ/linh mạch, cứu viện, sabotage; thêm travel time/location, capacity theo tổ đội và chuỗi trust của outsider.
- Event content cần mở từ 2 lên ít nhất 20 definition, thêm requirement/weight/modifier data-driven, event cascade debugger, expiry/priority và lựa chọn do AI quản gia xử lý theo policy.
- Tiên đạo mở rộng sau Trúc Cơ: Kim Đan trở lên, nhiều tông môn/faction/location, luyện đan-phù-trận chi tiết, chiến đấu tu sĩ và thị trường linh vật động.
- Traits/modifier/requirement engine có nội dung gameplay thực.
- Faction/location nâng cao: di chuyển, tài sản riêng, kinh tế thế lực, chiến tranh và event choice; world map quan hệ/discovery/encounter tự động đã có.
- UI chrome đã có locale tiếng Việt/English/français: đổi tại Cài đặt, lưu vào trình duyệt, đổi `document.lang` và render lại ngay; test UI bao phủ chuỗi Việt → Anh → Pháp. Content mô phỏng do core sinh (event/history/story) vẫn cần data localization đầy đủ ở phase sau.
- 3D scene internals còn nhiều label/dòng mô tả lấy trực tiếp từ builder data; cần tiếp tục thay bằng key i18n để English/French đạt parity thật với Vietnamese.
- Phaser `/play` đã dùng tileset/nhà/props/character sheet miễn phí cho cảnh MVP, nhưng vẫn chưa có tilemap authoring hoàn chỉnh, pathfinding nâng cao, collision theo tile authoring, nhập thân tộc nhân persist sang `/life`, hội thoại, sound/music, day-night transition và seasonal art đầy đủ.
- Combat tu sĩ, faction/location và nội dung sau Trúc Cơ.
- Desktop app Tauri.
- Migration framework độc lập, content validator và save inspector chuyên dụng; autosave trình duyệt v1 đã có.
- Soak/balance tests quy mô lớn.
- Replayability sâu hơn: nhiều aspiration/milestone theo origin thay vì ending, nhiều rival/faction đồng thời, personal-request chain nhiều nhánh có rời tộc/hôn phối/hoạt động thật, và event director data-driven policy để cùng seed vẫn ra run khác nhau rõ rệt hơn.
- UI content còn thiếu không phải command parity: thêm visualization/lịch sử cho personal-request chain đã đóng, timeline riêng của rival/faction và hint cân bằng theo origin trong onboarding.
- Kinh tế theo vùng/faction và quan hệ thế lực persist lâu hơn để tạo nhánh chơi lại rõ rệt giữa cùng một family seed.
- Chính trị mở rộng: nhiều quốc gia/phiên quốc cùng biên giới, quan chức–khoa cử–đất phong, quân dịch và quân công, tranh ngôi có phe phái thật, thay triều/dựng nước; cần bản đồ biên giới, diplomacy và lịch sử chính trị giàu hơn thay vì chỉ một polity quản hạt.

### Kết luận chính xác

Project hiện là **MVP chơi được qua terminal, Web UI v2 và một playable estate slice thử nghiệm**: gia tộc, kinh tế, người hầu, quản gia, giáo dục, võ đạo, vertical slice tiên duyên–tu luyện, world map/faction encounter, góc nhìn nhập thân, genealogy, analytics và route `/play` Phaser đã tạo thành loop nối tiếp tới Trúc Cơ cùng bước đầu cho game client có thể điều khiển. Nó chưa là game hoàn chỉnh; phần tiếp theo là tilemap/sprite art thật cho estate, event choice cá nhân phong phú hơn, quan hệ riêng giữa nhân vật, thế lực có kinh tế/xung đột riêng, kinh tế sau Trúc Cơ và data localization cho content mô phỏng.

---

## 3. Công nghệ và cách chạy

### Runtime hiện tại

- Runtime: Node.js cho core/CLI và trình duyệt cho Web UI.
- Ngôn ngữ: TypeScript.
- Web UI: React 19 + Vite, simulation chạy trong Web Worker; route `/play` dùng Phaser 4.2.1 cho playable estate slice.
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

# Chạy Web UI khi phát triển
npm run web:dev

# Typecheck toàn monorepo và build Web UI production ra `dist/`
npm run build

# Chỉ build Web UI production
npm run web:build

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
│   ├── cli/
│   │   └── src/index.ts              # CLI batch/interactive
│   └── web/
│       └── src/                      # React UI, worker và browser game client
├── packages/
│   ├── domain-common/
│   │   └── src/index.ts              # ID types và state/domain interfaces
│   ├── game-read-model/
│   │   └── src/index.ts              # Selector và payoff dùng chung cho UI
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
{ type: "SELL_FOOD", characterId, amount }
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
3. Hôn nhân → tick thai kỳ/sinh → health/điều trị → tử vong/kế vị.
4. Phân công tự trị, lương/hợp đồng, nghiên cứu và nghề chuyên môn.
5. Cập nhật giá thị trường → food/trade → activity → học tập/phúc lợi.
6. Tiên duyên/tu luyện → world encounter → general pending event.
7. Chốt ledger kinh tế, phá sản/phục hồi, analytics/timestamp và invariant.

Intel tiên duyên vẫn có resolver riêng; effect/pending queue chung hiện phục vụ content ngoài tiên duyên và còn ít definition.

### Hôn nhân và sinh con

- Người trưởng thành chưa có spouse, từ 18–35 tuổi, có thể kết hôn ngẫu nhiên.
- Phối ngẫu mới được tạo là thành viên Phạm gia cho mục đích prototype; đây là một giản lược và cần thiết kế lại khi thêm family/faction bên ngoài.
- Thụ thai là roll theo tháng; sinh chỉ xảy ra khi `PregnancyState` đạt tháng dự sinh thứ chín.
- Hôn nhân/thụ thai dừng theo Housing, gia thất, food reserve và population target của governance.

### Tử vong và kế vị

- Xác suất tử vong tăng theo tuổi, cảnh giới và tổng severity thương bệnh; death event ghi `cause` và `healthBurden`.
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

- 173 unit/integration test cho determinism, save/load/migration, command validation, kinh tế, quản trị Toàn quyền, võ đạo, tiên đạo, pregnancy/health/economy/activity/event runtime, world/perspective simulation, năm nhóm Three.js scene builder, century living-rig stress và read-model UI.
- Có hồi quy cho nhập/thoát/hủy nhập thân, personal event blocking/choice, du hành, tĩnh tu, bảo vệ nhân vật khỏi automation, world-map migration, độ hiếm tiên gia, encounter võ/tiên dài hạn, guardian deficit, trần linh căn, điều kiện Linh điền và việc chia nhỏ `advance` không được đổi kết quả mô phỏng.
- Có soak/benchmark dài hạn và hồi quy nén hàng trăm nghìn event.

### Đã xác minh gần nhất

```text
npm run typecheck  → pass
npm test           → 153/153 test pass
npm run web:build  → pass
Sites smoke        → pass
custom living-3D audit, 3 seed × 15 thập kỷ × 4 scene + đủ 7 action diorama → 201 scene pass, tối đa 167 object/scene
persistent living-rig stress, 1 seed × 15 thập kỷ × estate/martial/immortal × 5 animation phase → 45 scene / 225 animation sample pass, dưới 500 object/scene
custom 8-seed audit, advance 120 tháng/lần tới năm 151 → pass (7/8 seed sống tới mốc; audit03 tuyệt tự năm 109)
```

Run Full Governance `normal-001` gần nhất tới năm 151 có 43 người sống, 5 tu sĩ, 225 linh thực, visibility 40,1 và đủ 8 võ gia/2 tiên gia đã lộ diện; không game-over, runaway dân số hay runaway tiên đạo.

---

## 8. Những quyết định thiết kế đã chốt tạm thời

| Chủ đề | Quyết định hiện tại | Lý do |
| --- | --- | --- |
| Simulation unit | 1 tháng | Phù hợp plan, dễ tái tạo và debug. |
| RNG | Seeded stateful RNG | Determinism và save/load đáng tin. |
| Core | Thuần TypeScript | Không phụ thuộc UI/runtime bên ngoài. |
| UI | React + Vite desktop-first + Phaser estate slice | Core chạy trong Web Worker; UI/Phaser chỉ đọc selector snapshot và gửi command typed. |
| Persistence | JSON core + CLI file save/load + browser autosave | CLI lưu trong `saves/`; Web UI dùng localStorage và import/export JSON. |
| Package manager | npm tạm thời | Môi trường chưa có pnpm lúc setup. |
| CLI | Batch + interactive | Có thể chơi và quản lý một run qua terminal. |

---

## 9. Các vấn đề / giới hạn cần nhớ

1. **Đây là MVP có Web UI v2 và playable estate slice, không phải game hoàn chỉnh.** Nó đã có tuyến tiên duyên first-playable và route `/play` để điều khiển avatar trong sân gia tộc, nhưng chưa có asset pipeline, hội thoại, combat tu sĩ hay thế giới/faction tu hành đầy đủ.
2. **World map hiện là lớp discovery/encounter tự động.** Đã có faction, location và relation nhưng chưa có event choice, di chuyển, chiến tranh lãnh thổ hoặc thị trường động giữa các thế lực.
3. **Hôn nhân/sinh con vẫn là prototype logic.** Đã có thai kỳ chín tháng nhưng chưa có song thai, sảy thai, quyết định khó sinh hoặc chống mọi trường hợp quan hệ phức tạp; phối ngẫu vẫn được đưa ngay vào player family.
4. **Tên có thể trùng.** Name pool ngắn, nên chronicle có thể có nhiều nhân vật cùng tên.
5. **`dist/` chỉ là build artifact.** Không chỉnh trực tiếp và không commit.
6. **`package-lock.json` và `pnpm-workspace.yaml` cùng tồn tại.** Chọn npm hoặc chuyển hẳn pnpm trước khi mở rộng project.
7. **Save validation chưa dùng Zod.** Hiện validate cấu trúc tối thiểu và invariant; validation schema/migration đầy đủ là Phase 0/1 tiếp theo.
8. **Autosave mới chỉ có trên Web UI.** CLI vẫn dùng save/load thủ công.
9. **Health mới ở mức hệ thống nền.** Đã có phát sinh–điều trị–hồi phục và tác động hiệu suất/tử vong, chưa có epidemic, diagnosis, bệnh mạn hoặc injury anatomy.

---

## 10. Roadmap đề xuất từ trạng thái hiện tại

Thứ tự này giữ sát `plan.md` nhưng điều chỉnh để nhanh chóng có “game chơi qua terminal”.

### Bước A — Hoàn thiện family simulation

- Đã thêm pregnancy state và birth sau 9 tháng.
- Đã thêm bệnh, injury, điều trị, hồi phục và nguyên nhân chết.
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

- Đã có: kho food macro, tiêu thụ thực phẩm, mua cứu trợ, farming, teaching, trade phần dư, giá thị trường, ledger/maintenance/phá sản và ba activity escort–điều tra–thuê outsider với hủy/phân công/rủi ro.
- Cần thêm: thị trường theo vùng, debt/liquidation, activity content/location/capacity và report cân bằng chuyên sâu.

**Kết quả:** game bắt đầu có lựa chọn tài nguyên và nhân sự.

### Bước D — Events và intel

- Đã có pending event queue + effect engine + choice command dùng chung.
- Đã có 2 event nền; cần 18+ event tiếp theo và content definition data-driven.
- Rumor/investigate progression.
- Chuỗi tiếp cận tiên nhân kết thúc vertical slice.

**Kết quả:** terminal game có mục tiêu, rủi ro và câu chuyện phát sinh.

### Bước E — Web UI

- Đã tạo `apps/web` bằng React + Vite.
- Đã tách selector/payoff sang `packages/game-read-model`.
- Đã chạy simulation trong Web Worker và có advance theo lô, tiến độ, hủy.
- Đã có dashboard, nhân khẩu, kinh tế, võ đạo, tiên đạo, công trình, quyết sách/biên niên và save/load.
- Cần tiếp: responsive mobile, cây gia phả trực quan, biểu đồ lịch sử và accessibility audit đầy đủ.

**Kết quả:** hoàn thành UI v2 responsive, game chơi được không cần terminal.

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
