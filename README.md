# Phạm Gia Ký

MVP simulation core for a generational cultivation-family management game.

## Current milestone

This is the MVP for family management and martial progression, ready for the next vertical slice: rumors and the search for the immortal path.

## Implemented household rules

- The shared warehouse keeps fruit, meat, rice, and fruit seeds. Every living person consumes one of each food per month.
- The target reserve is one year of food for the current living population. When any food falls below six months, it is automatically restored to the one-year target.
- A trader may sell food down to, but never below, the six-month alarm reserve.
- A farmer produces fruit, meat, and rice each month. A fruit seed matures in one month into fruit and three replacement seeds; meat and rice do not require seeds in this prototype.
- Newborn attributes start randomly from 1 to 10.
- A teacher needs at least 40 Intelligence and 40 Health. Teaching always covers literature and martial training together, raising Intelligence and Martial Arts respectively. Teaching progresses at a base rate of one point per month and requires three months of exam preparation at each ten-point boundary. Farm raises Health and trade raises Intelligence at a base rate of one point per four months; work crossings take two additional months of practical experience instead of exam preparation.
- A student's maximum for each taught attribute is that attribute of the teacher plus 10.
- The first clan leader is the founder's son. Later succession prioritizes the living adult with the highest Intelligence; the martial champion becomes co-leader only when their Martial Arts score equals that Intelligence peak.
- Trading revenue is multiplied by `1 + max(0, Intelligence - 10) × 0.005` (so Intelligence 20 earns 5% more). Fruit farming applies the same Health bonus at ×2 efficiency, ×3 above Health 50, and ×4 above Health 100.
- Every trader automatically sells food down to, but never below, the six-month alarm reserve. Each unit has a base price of one money before the Intelligence bonus.
- Normal starts with the low-level Phạm Gia Cơ Sở Quyền martial art. Practice is measured in days: 10 / 100 / 1,000 / 10,000 base practice points advance an art through Novice / Knowledgeable / Proficient / Expert, with difficulty multipliers ×1 / ×2 / ×4 / ×8.
- Characters have contribution points: children begin with 120 education points, adults with 20. Farm earns one point per month, trade earns points from revenue, teaching transfers one point from student to teacher each month, and martial practice earns one point per day.

## Run

```bash
npm install
npm test
npm simulation:run --seed normal-001 --years 200
```

Để thử luật chơi trực tiếp trong terminal:

```bash
npm run simulation:run -- --interactive --seed normal-001
```

Gõ `help` trong CLI để xem các lệnh quản lý, save/load, người hầu, quản gia, dạy học, trade, võ học, bế quan, tìm bí kíp và `advance` theo tháng hoặc ngày.

`assign-all farmer` hoặc `assign-all trader` gán toàn bộ thành viên đang sống vào nghề tương ứng.

## Quản trị gia tộc tự động

Có ba mức ủy quyền:

- `governance manual`: người chơi tự quyết; quản gia không tự phân công.
- `governance assisted` (hoặc alias cũ `steward on`): người chơi đặt đường lối, quản gia lo farm/trade, giáo dục trẻ, luyện võ và đột phá; tộc trưởng, đồng tộc trưởng và quản gia không bị đổi nghề tự động.
- `governance full`: tộc trưởng tự đánh giá và đổi đường lối mỗi ba tháng; quản gia được toàn quyền thực thi. Họ có thể đổi phân công cả tộc trưởng, nhận người hầu đủ điều kiện vào tộc, thuê người hầu khi thiếu nhân lực và cử người tìm võ học khi cần. Người chơi vẫn có thể dùng mọi lệnh thao tác cụ thể bất cứ lúc nào; lệnh đó có hiệu lực ngay, nhưng bot có thể sắp xếp lại trong chu kỳ tự động kế tiếp.

Ở Thủ công/Hỗ trợ, đặt đường lối bằng `strategy survival|prosperity|education|martial`. Ở Toàn quyền, lệnh này bị khóa vì tộc trưởng tự quyết theo kho, trẻ cần học, ngân quỹ và nền tảng võ đạo. Đường lối tương ứng tăng 10% hiệu suất farm / trade / dạy học / thực hành võ; năng lực lãnh đạo của tộc trưởng tăng thêm 5% mỗi 20 Trí tuệ. Gõ `decisions` để xem nhật ký các quyết định lớn của tộc trưởng và quản gia, không phải bảng chọn hướng.

Người hầu được tuyển bằng `hire <1-10>`: giá càng cao thì Trí tuệ/Sức khỏe khởi điểm càng cao, lương là 1 tiền/tháng. Nợ hai tháng lương thì họ tự rời đi. Sau 30 năm, người hầu có thể xin vào làm tộc nhân; dùng `requests`, `accept-servant <id>` hoặc `reject-servant <id>` để xử lý. Nếu chờ qua một tháng và quản gia tự động đang bật, quản gia sẽ nhận họ vào tộc.

## Công đức và đầu tư

70% cống hiến kiếm được thuộc về cá nhân, 30% vào công đức gia tộc. Khi qua đời, một nửa phần cống hiến có thể thừa kế chia cho con/phối ngẫu, nửa còn lại nhập công đức gia tộc; trợ cấp học 120 điểm của trẻ không được thừa kế. Công đức gia tộc tự trả học phí khi trẻ hết trợ cấp.

Tiền có thể đầu tư qua `build <công-trình>` (tối đa cấp 5): `farmland` tăng farm, `caravan` tăng trade, `academy` tăng sức chứa lớp, `training_ground` tăng thực hành võ, `housing` tăng giới hạn nhân khẩu, `clinic` giảm nguy cơ chết. Dùng `projects` để xem. Toàn quyền tự đầu tư mỗi ba tháng theo đường lối, nhưng luôn giữ quỹ trả lương và 20 tiền dự phòng.

Thực phẩm không còn tự sinh miễn phí: khi một loại xuống dưới sáu tháng, gia tộc tự mua chợ lên một năm với giá 1.2 tiền/đơn vị nếu ngân quỹ cho phép. Quỹ an toàn của Toàn quyền tăng theo dân số, tiền ăn sáu tháng và lương người hầu. Có thể mua vật tư tháng bằng `supply medicine|books|training_gear|farm_tools`; chúng lần lượt giảm tử vong, tăng học, tăng luyện võ và tăng farm. Toàn quyền tự mua vật tư khớp đường lối nếu vẫn vượt quỹ an toàn.

Toàn quyền còn có ngân sách phúc lợi hằng năm: tiêu 10%, 20% hoặc 30% phần tiền vượt quỹ an toàn tùy mức giàu. Người có đủ cống hiến được nhận bồi bổ; cảnh giới càng cao càng cần nhiều cống hiến nhưng nhận tỷ trọng lớn hơn để tăng Sức khỏe và hỗ trợ Võ thuật. Tiền bị tiêu thực sự, không bao giờ chạm quỹ an toàn.

CLI lưu/đọc một run bằng `save <tên-file>` và `load <tên-file>`; file được đặt trong thư mục `saves/`.

The simulation core is framework-free and can later be used by web, desktop, or CLI applications.
