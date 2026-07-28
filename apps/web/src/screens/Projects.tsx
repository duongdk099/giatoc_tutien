import { BookOpen, Building2, Coins, Hammer, HeartPulse, Shield, Sprout } from "lucide-react";
import type { FamilyAssetId, FamilyProjectId, FamilyResearchId, SupportSupplyId } from "../../../../packages/domain-common/src/index.js";
import { PROJECT_NAMES, selectProjectDevelopment } from "../../../../packages/game-read-model/src/index.js";
import { Button, Card, Hint, Metric, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

const projectIcon: Record<FamilyProjectId, typeof Building2> = { farmland: Sprout, caravan: Coins, academy: BookOpen, training_ground: Shield, martial_hall: Shield, housing: Building2, clinic: HeartPulse };
const researchNames: Record<FamilyResearchId, string> = { agriculture: "Nông chính", wellness: "Dưỡng sinh", martial: "Võ học" };
const supplies: Array<[SupportSupplyId, string]> = [["medicine", "Dược thang"], ["books", "Sách vở"], ["training_gear", "Dụng cụ luyện võ"], ["farm_tools", "Nông cụ"], ["body_tonics", "Thuốc tôi thể"]];
const assets: Array<[FamilyAssetId, string]> = [["wooden_training_array", "Mộc nhân trận"], ["medicine_chamber", "Dược thất"], ["martial_library", "Tàng thư võ học"]];

export default function ProjectsScreen() {
  const { state, run, status } = useGameSession();
  if (!state) return null;
  const family = state.families[state.playerFamilyId]; const development = selectProjectDevelopment(state); const busy = status === "running" || status === "cancelling";
  return <div className="screen">
    <ScreenHeader eyebrow="Cơ nghiệp trường tồn" title="Công trình" description="So sánh hiệu quả hiện tại với cấp kế tiếp trước khi bỏ vốn." />
    <Card title="Kế hoạch đầu tư" eyebrow="NGÂN SÁCH PHÁT TRIỂN" tone="investment-card">
      <div className="development-strip"><Metric label="Ngân quỹ" value={format(family.treasury, 0)} /><Metric label="Quỹ an toàn" value={format(development.reserve, 0)} /><Metric label="Vốn khả dụng" value={format(development.surplus, 0)} tone="gold" /><Metric label="Suất xây/quý" value={development.slots} /></div>
      {development.next ? <div className="next-investment"><strong>Ưu tiên kế tiếp: {PROJECT_NAMES[development.next.projectId]}</strong><span>{development.next.reason}</span><small>{format(development.next.cost, 0)} tiền · {development.next.contributionCost} công đức</small></div> : <Hint>Chưa có công trình tự động hợp lệ; xem lý do ở từng thẻ.</Hint>}
    </Card>
    <div className="project-grid">{development.projects.map(project => {
      const Icon = projectIcon[project.projectId];
      return <Card title={project.name} eyebrow={project.projectId === "housing" ? "GIA TRẠCH" : project.projectId === "martial_hall" ? "VÕ HỌC" : "CƠ NGHIỆP"} key={project.projectId}>
        <div className="project-heading"><Icon /><span>Cấp <b>{project.currentLevel}</b><small>/{project.maxLevel ?? "∞"}</small></span></div>
        <p>{project.currentEffect}</p>
        {project.nextEffect && <div className="next-effect"><small>CẤP KẾ</small><span>{project.nextEffect}</span></div>}
        <div className="project-cost"><span><Coins />{format(project.cost, 0)} tiền</span><span><Hammer />{project.contributionCost} công đức</span></div>
        {project.manualBlockReason && <Hint tone="warning">{project.manualBlockReason}</Hint>}
        {project.autonomyReason && <small className="autonomy-reason">Toàn quyền: {project.autonomyBlockReason ?? project.autonomyReason}</small>}
        <Button disabled={!project.canBuild || busy} onClick={() => void run({ type: "BUILD_FAMILY_PROJECT", projectId: project.projectId })}>{project.canBuild ? "Nâng cấp" : "Chưa thể nâng cấp"}</Button>
      </Card>;
    })}</div>
    <div className="dashboard-grid">
      <Card title="Tộc học viện" eyebrow="NGHIÊN CỨU">
        <div className="research-list">{(["agriculture", "wellness", "martial"] as FamilyResearchId[]).map(id => <button className={family.research.active === id ? "active" : ""} disabled={family.research.tracks[id].level >= 5 || busy} key={id} onClick={() => void run({ type: "SET_RESEARCH_FOCUS", researchId: id })}><span><b>{researchNames[id]}</b><small>{family.research.tracks[id].level >= 5 ? "Đã hoàn thành" : `Tổng XP ${format(family.research.tracks[id].totalXp)}`}</small></span><strong>Cấp {family.research.tracks[id].level}/5</strong></button>)}</div>
      </Card>
      <Card title="Vật tư và tài sản" eyebrow="HỖ TRỢ">
        <div className="button-grid">{supplies.map(([id, label]) => <Button variant="ghost" disabled={busy} key={id} onClick={() => void run({ type: "BUY_SUPPORT_SUPPLY", supplyId: id })}>{label}<small>{(family.activeSupplies[id] ?? -1) >= state.clock.totalMonths ? "Đang dùng" : "Mua 1 tháng"}</small></Button>)}</div>
        <hr />
        <div className="button-grid">{assets.map(([id, label]) => <Button variant="ghost" disabled={Boolean(family.assets[id]) || busy} key={id} onClick={() => void run({ type: "BUY_FAMILY_ASSET", assetId: id })}>{label}<small>{family.assets[id] ? "Đã sở hữu" : "Mua một lần"}</small></Button>)}</div>
      </Card>
    </div>
  </div>;
}
