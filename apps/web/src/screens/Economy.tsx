import { BriefcaseBusiness, Coins, Hammer, HeartPulse, Shield, UsersRound } from "lucide-react";
import { useState } from "react";
import type { MartialRank } from "../../../../packages/domain-common/src/index.js";
import { MARTIAL_RANK_NAMES, MARTIAL_RANK_ORDER, OCCUPATION_NAMES, selectFamilySummary, selectOccupationCounts } from "../../../../packages/game-read-model/src/index.js";
import { Button, Card, Field, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

export default function EconomyScreen() {
  const { state, run, status } = useGameSession();
  const [servantPrice, setServantPrice] = useState(5);
  const [retainerRank, setRetainerRank] = useState<MartialRank>("body_tempering");
  const [step, setStep] = useState<"servant" | "retainer">();
  if (!state) return null;
  const family = state.families[state.playerFamilyId]; const summary = selectFamilySummary(state); const counts = selectOccupationCounts(state);
  const busy = status === "running" || status === "cancelling";
  const maxOccupation = Math.max(1, ...Object.values(counts));
  return <div className="screen">
    <ScreenHeader eyebrow="Thu chi & nhân lực" title="Kinh tế" description="Giữ kho lương an toàn, tạo dòng tiền và biến nhân lực nhàn rỗi thành truyền thống lâu dài." />
    <div className="metric-grid">
      <Metric label="Ngân quỹ" value={format(family.treasury, 0)} sub={`Quỹ an toàn ước tính`} tone="gold" />
      <Metric label="Lương thực" value={`${format(summary.foodMonths)} tháng`} sub={`${format(family.food)} khẩu phần`} tone={summary.foodMonths < 6 ? "danger" : ""} />
      <Metric label="Công đức" value={format(family.contributionTreasury)} sub="Kho dùng cho welfare/công trình" />
      <Metric label="Lương tháng" value={format(summary.wages)} sub={`${summary.retainers.length} võ khách`} />
    </div>
    <div className="dashboard-grid">
      <Card title="Tình hình kho lương" eyebrow="SỨC BỀN GIA TỘC">
        <div className="resource-block"><span><HeartPulse /> Dự trữ hiện tại</span><b>{format(summary.foodMonths)} tháng</b></div>
        <Progress value={summary.foodMonths} max={24} tone={summary.foodMonths < 6 ? "danger" : ""} label="Kho lương theo tháng" />
        <div className="detail-list">
          <span><small>Nhu cầu/tháng</small><b>{format(summary.foodDemand)} khẩu phần</b></span>
          <span><small>Bán tự động</small><b>{family.governanceMode === "full_autonomy" ? "Đang bật" : "Theo người chơi"}</b></span>
          <span><small>Ngân quỹ</small><b>{format(family.treasury, 0)} tiền</b></span>
        </div>
        {summary.foodMonths < 12 && <Hint tone="warning">Ưu tiên nông vụ hoặc giảm các khoản chi dài ngày trước khi đầu tư mạo hiểm.</Hint>}
      </Card>
      <Card title="Phân bổ lao động" eyebrow="NGƯỜI PHÀM">
        <div className="occupation-bars">{Object.entries(counts).map(([id, count]) => <div key={id}><span><b>{id === "unassigned" ? "Nội vụ" : OCCUPATION_NAMES[id as keyof typeof OCCUPATION_NAMES]}</b><small>{count}</small></span><Progress value={count} max={maxOccupation} tone={id === "unassigned" ? "warning" : ""} label={`${id} ${count}`} /></div>)}</div>
        <Hint>Tu sĩ dùng duty tiên đạo riêng, không chiếm nghề phàm tục.</Hint>
      </Card>
    </div>
    <Card title="Nhân sự thuê" eyebrow="HỢP ĐỒNG">
      <div className="contract-grid">
        <div className="contract-card"><span className="contract-icon"><UsersRound /></span><div><h3>Người hầu</h3><p>Thêm một nhân sự phục vụ gia trạch. Cần chừa tiền ký, food và housing.</p></div><Field label="Giá tuyển" hint="Từ 1 đến 10 tiền"><input type="number" min={1} max={10} value={servantPrice} onChange={event => setServantPrice(Math.max(1, Math.min(10, Number(event.target.value))))} /></Field><Button disabled={busy} onClick={() => setStep("servant")}>Xem chi phí & tuyển</Button></div>
        <div className="contract-card"><span className="contract-icon martial"><Shield /></span><div><h3>Võ khách</h3><p>Thuê người ngoài để tăng trấn thủ; signing fee và lương tỷ lệ cảnh giới.</p></div><Field label="Cảnh giới"><select value={retainerRank} onChange={event => setRetainerRank(event.target.value as MartialRank)}>{MARTIAL_RANK_ORDER.slice(1, 9).map(rank => <option value={rank} key={rank}>{MARTIAL_RANK_NAMES[rank]}</option>)}</select></Field><Button variant="secondary" disabled={busy} onClick={() => setStep("retainer")}>Xem hợp đồng</Button></div>
      </div>
      {step === "servant" && <div className="inline-confirm"><strong>Tuyển người hầu với giá {servantPrice} tiền?</strong><span>Hợp đồng có lương 1 tiền/tháng và thêm một người vào food/housing demand.</span><div><Button variant="ghost" onClick={() => setStep(undefined)}>Hủy</Button><Button disabled={busy} onClick={() => { setStep(undefined); void run({ type: "HIRE_SERVANT", price: servantPrice }); }}>Xác nhận tuyển</Button></div></div>}
      {step === "retainer" && <div className="inline-confirm"><strong>Ký võ khách {MARTIAL_RANK_NAMES[retainerRank]}?</strong><span>Core sẽ kiểm tra trần tuyển, phí ký, lương tháng, food và housing trước khi thực hiện.</span><div><Button variant="ghost" onClick={() => setStep(undefined)}>Hủy</Button><Button disabled={busy} onClick={() => { setStep(undefined); void run({ type: "HIRE_MARTIAL_RETAINER", rank: retainerRank }); }}>Ký hợp đồng</Button></div></div>}
    </Card>
    <Card title="Võ đường sinh lợi" eyebrow="KINH TẾ SỨC MẠNH">
      <div className="benefit-strip"><span><BriefcaseBusiness /><small>Võ sư</small><b>{counts.trainer}</b></span><span><Hammer /><small>Võ đường</small><b>Cấp {family.projects.martial_hall}/3</b></span><span><Coins /><small>Danh tiếng</small><b>{format(family.reputation)}</b></span><span><Coins /><small>Cầu thị trường</small><b>{format(30 + family.projects.caravan * 30 + family.branchEstates * 50 + family.reputation * 1.5 + family.projects.martial_hall * 25)} tiền/tháng</b></span></div>
      <p>Doanh thu huấn luyện, hộ viện và bảo tiêu tăng theo cảnh giới Võ sư, nhưng bị giới hạn bởi cầu thị trường.</p>
    </Card>
  </div>;
}
