# Phạm Gia Ký — Project Status & Technical Reference

> Cập nhật: 24/07/2026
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
- Kho dùng một tài nguyên macro `food`; một đơn vị là khẩu phần hoàn chỉnh cho một phàm nhân trong một tháng. Nhu cầu cá nhân tăng gấp đôi qua mỗi cảnh giới (`1, 2, 4, 8...`), và toàn bộ dự trữ, cứu trợ, trade, phân công farmer, quỹ an toàn cùng tuyển người hầu đều dùng tổng khẩu phần quy đổi. `spiritFood` đã có trong state ở mức 0 để dành cho vertical slice tiên lộ, chưa có nguồn sản xuất.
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
- Hệ quản trị có ba mode: **Thủ công**, **Hỗ trợ** và **Toàn quyền**. Ở Hỗ trợ, người chơi đặt đường lối còn quản gia chọn người trưởng thành thông minh nhất không phải tộc trưởng làm quản gia (đồng hạng Trí tuệ có đồng quản gia), rồi lo farm/trade, giáo dục trẻ, luyện võ và đột phá. Quản gia chỉ xếp đủ farmer để duy trì/khôi phục mục tiêu food rồi giải phóng phần lao động còn lại. Ở Toàn quyền, tộc trưởng tự đánh giá và đổi đường lối mỗi ba tháng còn quản gia thực thi mọi quyết định hợp lệ, kể cả đổi nghề tộc trưởng, nhận người hầu, lập kế hoạch nhân lực, tuyển người theo chuyên môn và cử người tìm võ học. Lệnh tay của người chơi luôn có hiệu lực tức thời.
- Có bốn đường lối: Sinh tồn, Thương nghiệp, Giáo dục, Võ bị. Toàn quyền tự chọn theo thứ tự an toàn kho → trẻ cần học → tích tiền → võ đạo; Hỗ trợ/Thủ công nhận đường lối do người chơi đặt. Đường lối tăng 10% hiệu suất mảng tương ứng; Trí tuệ tộc trưởng tăng thêm 5% mỗi 20 điểm. `decisionLog` lưu 50 quyết sách lớn tự động gần nhất và CLI hiển thị bằng `decisions`.
- Cống hiến đã có vòng đời: 70% công lao mới vào cá nhân, 30% vào công đức gia tộc; khi chết, cống hiến công lao được chia nửa cho người thừa kế và nửa cho quỹ chung. Trợ cấp học trẻ em không được thừa kế; quỹ chung tiếp tục trả học phí khi trẻ cạn điểm.
- Ngân quỹ dùng để xây sáu công trình cấp 1–5: ruộng đất, thương đội, học đường, võ trường, nhà ở và dược phòng. Chúng lần lượt tăng farm, trade, sức chứa lớp, tốc độ thực hành võ, giới hạn nhân khẩu và giảm tử vong. CLI có `projects` và `build`; Toàn quyền tự đầu tư theo đường lối mỗi ba tháng khi vẫn còn quỹ dự phòng.
- Bổ sung kinh tế vận hành: cứu trợ thực phẩm mua chợ giá 3,6 tiền/khẩu phần thay cho bổ sung miễn phí; quỹ an toàn Toàn quyền phụ thuộc dân số, sáu tháng tiền ăn và lương người hầu. Có bốn vật tư tháng: dược thang, sách vở, dụng cụ luyện võ, nông cụ; CLI mua bằng `supply`, Toàn quyền tự mua theo đường lối nếu vẫn an toàn.
- Toàn quyền có ngân sách phúc lợi năm, tiêu 10–30% tiền dư sau quỹ an toàn. Cống hiến cá nhân là điều kiện nhận bồi bổ; võ giả cảnh giới cao tiêu nhiều cống hiến nhưng nhận phần tôi thể lớn hơn, tăng Sức khỏe/Võ thuật và chuyển một phần chi tiêu thành Prestige.
- Tuyển người hầu giá 1–10; giá nay phản ánh kinh nghiệm của người trưởng thành thay vì dải 1–10 không tạo bonus sản xuất. Toàn quyền tính nhu cầu farmer/teacher/trader/phát triển võ bị, chọn chuyên môn và mức giá theo đường lối, giữ quỹ sáu tháng food cùng một năm lương, giới hạn tỷ lệ người hầu/sức chứa và cooldown sáu tháng. Lương là 1 tiền/tháng, nợ hai tháng thì tự rời; sau 30 năm họ có thể xin nhập tộc.
- Phúc lợi Toàn quyền giữ giá điểm cống hiến tăng gấp đôi theo cảnh giới (`100 → 200 → 400...`). Người nhiều điểm được dùng nhiều suất trong cùng kỳ nếu cả điểm cá nhân và ngân sách sau quỹ sinh tồn còn đủ; hệ thống cấp theo vòng để không một người vét ngân sách, còn hiệu quả Sức giảm dần theo căn bậc hai và Võ tối đa +1 mỗi kỳ.
- Gia tộc có ba truyền thừa vĩnh viễn cấp 0–20: Nông học nhận EXP từ food thực tế, Thương đạo từ doanh thu đã bán, Gia học từ student-month thực sự được chi trả. EXP tới cấp kế tăng theo `120 × (level + 1)^1.5`; chức danh không tạo kết quả thì không farm được EXP. Các cấp tăng hiệu suất tuyến tính và milestone cấp 5/10/15 giảm chi phí đúng ngành, tăng sức chứa lớp, rút ôn thi hoặc nâng trần học theo thầy.
- Hậu bối 6–19 tuổi được catch-up khi Trí/Sức/Võ còn dưới 65% chuẩn cha mẹ hoặc trung bình ba tiền bối mạnh nhất: tốc độ `2x + 5%/cấp Gia học + 10%/cấp Học đường`, tự dừng khi bắt kịp. Tuổi 16 nhận nền tảng nhỏ tối đa 1–3 điểm và định hướng farm/trade/education/martial theo governance, không phát sinh thao tác tay.
- Gia tộc lưu cảnh giới võ đạo cao nhất từng đạt trong `lineage`; hậu bối luyện võ nhanh hơn 25% khi còn dưới cảnh giới ấy. Bonus không cho cảnh giới miễn phí, không giảm food và tắt khi đã phục hồi thành tựu cũ.
- Save schema v5 thay `spouseId` đơn bằng `spouseIds` và `marriages` có lịch sử/đánh dấu gia thất; v1–v4 tự migrate. Luyện Thân có tối đa 2 phối ngẫu, Cường Cốt 2, Tráng Sĩ 3, Hào Kiệt+ 4; xác suất phối ngẫu thêm giảm `30% → 10% → 3%`. Nữ mở hôn phối thêm khi thực lực cao hơn chồng; Cường Cốt ghép được Luyện Thân. Người ngoài giữ họ gốc, con vẫn thuộc Phạm gia.
- Housing là công trình không giới hạn: `60 + 10×min(cấp,5) + 15×max(cấp-5,0)` chỗ; cấp 1–5 tạo 1 gia thất/cấp, cấp 6+ tạo 2/cấp. Mỗi hôn phối thêm cần một gia thất; hôn phối mới buộc còn 12 tháng food sau khi thêm người và quỹ sáu tháng. Con có phụ huynh Cường Cốt+ nhận Sức `+2` mỗi tier trên Luyện Thân (trần +10) và Martial Talent `+1`/tier (trần +5).
- Người chơi vẫn có thể tự xây Housing không giới hạn. Toàn quyền chỉ tự xây tới mốc thận trọng tăng theo Nông học/Thương đạo; sinh nở tự dừng khi hết chỗ hoặc food còn dưới 12 tháng, giữ advance dài hạn không bị runaway.
- Võ uy của người tộc nhân mạnh nhất nay tăng farm/luyện võ `+25%` mỗi tier và giảm chết tự nhiên `-25%` mỗi tier (trần `-75%`). Curve chết nền sau tuổi 55 đã được hạ để người thường không rơi hàng loạt quá sớm; food chống đói, còn Võ uy và cảnh giới mới là lớp kéo dài tuổi thọ.
- Lực sĩ hộ tộc là hiệu ứng quần thể dẫn xuất từ người sống Luyện Thân+: mỗi 5 người tăng một cấp, tối đa 5. Mỗi cấp cho farm toàn tộc `+12%`, tử vong tự nhiên `-9%` và giá Housing `-12%`; Luyện Thân cá nhân có farm multiplier 1,35 để khẩu phần x2 không trở thành bất lợi lao động. CLI status và advance report hiện quân số/cấp/bonus này.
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
- Save schema hiện là v10/game v0.10.0; save v1–v9 tự dựng lại truyền thừa võ đạo, trạng thái thành niên, sổ hôn phối, Tộc học viện, tài sản võ học, truyền thừa nghề, Võ hội, chi tộc và hoạt động giang hồ/tế tổ.
- Quản gia Full Governance: đội Võ bị có nhiệm vụ `cultivator` riêng, không bị giả làm farmer/trader; trader bị giới hạn quota sau food, học viện, y tế và nghề chuyên môn. Từ 80 dân, sau khi housing an toàn, bot tự ưu tiên Academy/Clinic đến cấp phù hợp quy mô.
- Kiểm tra integration: có 56 unit test, gồm determinism 100 năm, input immutability và báo cáo advance, migration save v1–v9→v10, đa hôn phối, housing mở rộng, huyết mạch/căn cơ võ giả, Lực sĩ hộ tộc, Gia vận/hậu bối, Teacher võ giả và người lớn vừa làm vừa học, Võ khố, Tộc học viện, nghề chuyên môn/truyền thừa nghề, Cầu đạo ngoại vực, Võ hội, chi tộc, Hành tẩu giang hồ, Đại yến tế tổ, Võ đường/tài sản, catch-up hậu bối, võ mạch, cây gia phả CLI, food macro, phúc lợi và governance.
- Full governance có chế độ phục hồi nhân khẩu sau năm đầu nếu còn dưới 15 người: chuyển Sinh tồn, tích/mua kho 18 tháng, tăng nhẹ hôn phối và sinh sản, ngừng chi võ bị/nghiên cứu; test hồi quy bảo đảm không bán kho về ngưỡng cũ hoặc đốt tiền trong lúc khẩn cấp.
- Soak Lực sĩ/Võ uy/Toàn quyền: 50 năm trên `corps-a/b/c` cho 40–52 người sống, 14–18 Luyện Thân+ (Lực sĩ cấp 2–3), 23,3–24 tháng food, 1.135–5.352 tiền và Housing cấp 2–3; advance mất 1,9–2,5 giây/seed. Kho giữ quanh mục tiêu thay vì vô hạn, dân số tăng nhanh hơn nhưng chưa vượt sức chứa hoặc làm food runaway.
- Soak Gia vận 50 năm trên `legacy-a/b/c`: 34–47 người sống, 9–16 hậu bối dưới 20, 15–16 Luyện Thân+ (Lực sĩ cấp 3), 22,5–24 tháng food, 1.073–1.604 tiền và Housing cấp 2–3; 1,6–2,5 giây/seed. Tăng trưởng thế hệ sau đã rõ nhưng không vượt chỗ ở hay làm thiếu food.
- Soak Teacher 50 năm (`teacher-boom`): 32 người sống, 9 hậu bối, 1 Teacher Luyện Thân, food đúng 24 tháng, 1.456 tiền, Housing cấp 3 và advance mất 1,4 giây; bonus giảng dạy không làm food/housing runaway.
- Soak Huyết mạch/Võ khố: 50 năm `blood-treasury` giữ 33 người sống, 16 Luyện Thân+, đỉnh Cường Cốt, 24 tháng food và 1.659 tiền trong 462 ms. 150 năm cùng seed đã có 18 Tráng Sĩ; không còn kẹt Cường Cốt qua nhiều thế kỷ.
- Soak Phase A+B: 150 năm `phase-ab-soak` ở Toàn quyền Võ hoàn tất không game-over: 203 người sống, 7.782 food, 10.550,79 tiền; Võ học hoàn thành cấp 5, Võ trường 5/Võ đường 3 và đã sắm Mộc nhân trận + Tàng thư võ học. Thời gian 21.009 ms, 7.970 event giữ lại.
- Soak nghề/căn cơ: 150 năm `vocation-foundation-soak` Toàn quyền Võ hoàn tất không game-over: 210 người sống, 7.936 food, 8.153,61 tiền; truyền thừa Võ sư cấp 5, Võ học cấp 5 và 3 Huấn luyện viên đang hoạt động. Thời gian 10.684 ms.
- Soak Toàn quyền 50 năm trên ba seed: 25–33 lượt thành niên, nhóm hậu bối 16–25 tuổi đạt trung bình Trí 41,5–47,3, Sức 17,4–18,5, Võ 12–19,1; kho còn 23,5–24 tháng, ngân quỹ 1.063–2.310 và tuyển 2–5 người hầu. Soak 100 năm vẫn giữ 23 tháng food, 2.474 tiền và võ mạch Cường Cốt; chưa có snowball kinh tế hay chết đói.
- Advance dài clone state đúng một lần ở biên command rồi mutate working copy nội bộ; benchmark cùng seed 1.200 tháng giảm từ 38.272 ms xuống 3.943 ms (nhanh 9,7×). Full test suite giảm từ khoảng 77,6 giây xuống 7,5 giây. Một timeline vẫn tuần tự để giữ determinism; worker pool chỉ phù hợp cho nhiều seed/nhánh độc lập hoặc để tách simulation khỏi UI tương lai.
- Full governance được tối ưu cho gia tộc lớn: tái phân công/quyết sách theo quý hoặc khi có biến cố, kế hoạch võ bị và các hiệu ứng Võ uy/Lực sĩ được cache theo tháng, còn event farm/lương/học lặp được nén trước report. Benchmark `corps-a` 100 năm hiện hoàn tất 5,117 ms với 177 người sống, 208 report và 3.539 event giữ lại; advance không còn chậm lòi khi vượt mốc 100 năm.
- `CommandResult.reports` trả tổng kết gia tộc và từng nhân vật theo delta/milestone/hoạt động/phúc lợi. CLI in report này sau `advance`; `reports`/`r` xem lại báo cáo gần nhất thay vì lặp event thô.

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

- Đã có: kho food macro, tiêu thụ thực phẩm, mua cứu trợ, farming, teaching và trade phần dư.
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
