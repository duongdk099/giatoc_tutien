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

`steward on` bật quản gia tự chọn người trưởng thành để làm farm. Khi tổng lương thực đạt 24 tháng ăn của cả gia tộc, quản gia chuyển họ sang trader. Quản gia có quyền ghi đè mọi phân công nghề của người chơi, trừ tộc trưởng, đồng tộc trưởng và chính quản gia.

Người hầu được tuyển bằng `hire <1-10>`: giá càng cao thì Trí tuệ/Sức khỏe khởi điểm càng cao, lương là 1 tiền/tháng. Nợ hai tháng lương thì họ tự rời đi. Sau 30 năm, người hầu có thể xin vào làm tộc nhân; dùng `requests`, `accept-servant <id>` hoặc `reject-servant <id>` để xử lý. Nếu chờ qua một tháng và quản gia tự động đang bật, quản gia sẽ nhận họ vào tộc.

CLI lưu/đọc một run bằng `save <tên-file>` và `load <tên-file>`; file được đặt trong thư mục `saves/`.

The simulation core is framework-free and can later be used by web, desktop, or CLI applications.
