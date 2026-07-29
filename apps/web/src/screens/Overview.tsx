import { AlertTriangle, ArrowRight, Bot, CircleDollarSign, Home, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { FamilyStrategy, GovernanceMode } from "../../../../packages/domain-common/src/index.js";
import { cultivationName, martialTier, nameOf, selectDashboardModel } from "../../../../packages/game-read-model/src/index.js";
import { Onboarding } from "../components/Onboarding.js";
import { EstateScene } from "../components/ThreeScene.js";
import { Card, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

const governanceName: Record<GovernanceMode, string> = { manual: "Thủ công", assisted: "Hỗ trợ", full_autonomy: "Toàn quyền" };
const strategyName: Record<FamilyStrategy, string> = { survival: "Sinh tồn", prosperity: "Thương nghiệp", education: "Giáo dục", martial: "Võ bị" };

export default function OverviewScreen() {
  const { state, run, status, reports, events, lastAdvance } = useGameSession();
  if (!state) return null;
  const model = selectDashboardModel(state); const { family, guardian } = model;
  const busy = status === "running" || status === "cancelling";
  return <div className="screen">
    <ScreenHeader eyebrow="Tổng quan gia tộc" title={family.name} description={`Năm ${state.clock.year}, tháng ${state.clock.month} · ${nameOf(state.characters[family.leaderId])} chấp chưởng`} />
    <Onboarding />
    <EstateScene population={model.population} cultivators={model.cultivators.length} martialTier={model.pillar ? martialTier(model.pillar) : 0}
      housingLevel={family.projects.housing} farmlandLevel={family.projects.farmland} caravanLevel={family.projects.caravan}
      academyLevel={family.projects.academy} trainingGroundLevel={family.projects.training_ground} spiritFieldLevel={family.immortalPath.spiritFieldLevel}
      strategy={family.activeStrategy} month={state.clock.month} day={state.clock.day} foodMonths={model.foodMonths} recentEvents={events}
      residents={model.living.map(person => ({ id: person.id, name: nameOf(person), occupation: person.occupation, martial: person.martialRank !== "ordinary", cultivationDuty: person.cultivation?.duty, unhealthy: person.healthConditions.length > 0 }))}
      busy={busy} onCommand={command => void run(command)} />
    <div className="metric-grid">
      <Metric label="Nhân khẩu" value={`${model.population}/${model.capacity}`} sub={`${model.servants.length} người thuê`} trend={model.trends.population} />
      <Metric label="Ngân quỹ" value={format(family.treasury, 0)} sub={`Lương ${format(model.wages)}/tháng`} trend={model.trends.treasury} tone="gold" />
      <Metric label="Kho lương" value={`${format(model.foodMonths)} tháng`} sub={`${format(family.food)}/${format(model.foodDemand)} khẩu phần`} trend={model.trends.foodMonths} tone={model.foodMonths < 6 ? "danger" : ""} />
      <Metric label="Linh thực" value={format(family.spiritFood)} sub={`Linh điền cấp ${family.immortalPath.spiritFieldLevel}`} trend={model.trends.spiritFood} tone="spirit" />
    </div>
    <div className="dashboard-grid">
      <Card title="Việc nên làm" eyebrow={`${model.actionCenter.length} mục đang theo dõi`} tone="action-center">
        <div className="action-list">{model.actionCenter.map(item => <Link className={`action-item action-item--${item.severity}`} to={item.characterId ? `/clan/members/${item.characterId}` : item.route} key={item.id}>
          {item.severity === "critical" ? <AlertTriangle /> : item.severity === "opportunity" ? <Sparkles /> : <ArrowRight />}
          <span><b>{item.title}</b><small>{item.description}</small></span><ArrowRight />
        </Link>)}</div>
      </Card>
      <Card title="Mệnh mạch" eyebrow="Tài nguyên và phòng thủ">
        <div className="resource-block"><span><Home /> Sức chứa</span><b>{model.population}/{model.capacity}</b></div>
        <Progress value={model.population} max={model.capacity} label="Sức chứa gia tộc" />
        <div className="resource-block"><span><CircleDollarSign /> Dự trữ lương thực</span><b>{format(model.foodMonths)} tháng</b></div>
        <Progress value={model.foodMonths} max={24} tone={model.foodMonths < 6 ? "danger" : ""} label="Dự trữ lương thực" />
        <div className="resource-block"><span><ShieldCheck /> Áp lực tiên đạo</span><b>{format(guardian.guardianPower)}/{guardian.threatPower}</b></div>
        <Progress value={guardian.guardianPower} max={Math.max(1, guardian.threatPower)} tone={guardian.deficit ? "danger" : "spirit"} label="Khả năng trấn thủ" />
        {guardian.deficit ? <Hint tone="danger">Thiếu {guardian.deficit} sức mạnh; có thể mất {guardian.estimatedMoneyLoss} tiền và {guardian.estimatedSpiritLoss} linh thực.</Hint> : <Hint tone="success">Phòng thủ hiện tại đủ đối phó áp lực dự kiến.</Hint>}
      </Card>
    </div>
    <div className="three-grid">
      <Card title="Trụ cột võ đạo" eyebrow="Người mạnh nhất">
        {model.pillar ? <Link className="person-feature" to={`/clan/members/${model.pillar.id}`}><span className="avatar martial"><ShieldCheck /></span><span><b>{nameOf(model.pillar)}</b><small>{model.pillar.martialRank} · Võ lực {format(model.pillar.skills.martialArts)}</small></span></Link> : <p>Chưa có võ giả.</p>}
      </Card>
      <Card title="Đỉnh tiên lộ" eyebrow="Người tu hành">
        {model.strongestCultivator ? <Link className="person-feature" to={`/clan/members/${model.strongestCultivator.id}`}><span className="avatar spirit"><Sparkles /></span><span><b>{nameOf(model.strongestCultivator)}</b><small>{cultivationName(model.strongestCultivator)}</small></span></Link> : <Hint>Chưa có người nhập đạo. Tiên tung có thể xuất hiện sau năm thứ mười.</Hint>}
      </Card>
      <Card title="Quản trị" eyebrow="Quyền hạn và đường lối" tone="governance" actions={<Bot />}>
        <div id="governance" className="form-grid">
          <label><span>Chế độ</span><select value={family.governanceMode} onChange={event => void run({ type: "SET_GOVERNANCE_MODE", mode: event.target.value as GovernanceMode })}>
            {Object.entries(governanceName).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
          </select></label>
          {family.governanceMode !== "full_autonomy" && <label><span>Đường lối</span><select value={family.activeStrategy} onChange={event => void run({ type: "SET_FAMILY_STRATEGY", strategy: event.target.value as FamilyStrategy })}>
            {Object.entries(strategyName).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
          </select></label>}
        </div>
        {family.governanceMode === "full_autonomy" && <div className="detail-list">
          <span><small>Đường lối</small><b>{strategyName[family.activeStrategy]}</b></span>
          <span><small>Khóa chiến lược</small><b>{model.autonomy.strategyLockedMonths ? `${model.autonomy.strategyLockedMonths} tháng` : "Có thể đổi"}</b></span>
          <span><small>Mũi nhọn võ đạo</small><b>{nameOf(model.autonomy.martialFocus)}</b></span>
          <span><small>Mũi nhọn tiên đạo</small><b>{nameOf(model.autonomy.cultivationFocus)}</b></span>
        </div>}
      </Card>
    </div>
    <div className="dashboard-grid">
      <Card title="Quyết sách gần đây" eyebrow="Giải thích của quản gia">
        {!family.decisionLog.length ? <Hint>Chưa có quyết sách tự động.</Hint> : <div className="timeline">{family.decisionLog.slice(-5).reverse().map((decision, index) => <div className="timeline__item" key={`${decision.month}-${index}`}>
          <i /><span><small>Tháng {decision.month} · {decision.decidedBy === "leader" ? "Tộc trưởng" : "Quản gia"}</small><b>{decision.action}</b><p>{decision.reason}</p></span>
        </div>)}</div>}
      </Card>
      <Card title={reports[0]?.title ?? "Báo cáo kỳ gần nhất"} eyebrow="Thay đổi sau advance">
        {reports[0] ? <ul className="report-list">{reports[0].lines.slice(0, 12).map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ul> : lastAdvance ? <Hint>Advance vừa hoàn tất nhưng không tạo báo cáo chi tiết.</Hint> : <Hint>Advance thời gian để tạo báo cáo đầu tiên.</Hint>}
        <Link className="text-link" to="/chronicle/reports">Mở toàn bộ báo cáo <ArrowRight /></Link>
      </Card>
    </div>
    <Card title="Đường dài" eyebrow="Thành tựu hiện tại">
      <div className="milestone-row"><span><Users /><small>Dân số</small><b>{model.population}</b></span><span><ShieldCheck /><small>Đỉnh võ</small><b>Bậc {model.pillar ? martialTier(model.pillar) : 0}</b></span><span><Sparkles /><small>Tu sĩ</small><b>{model.cultivators.length}</b></span><span><Bot /><small>Quyết sách</small><b>{family.decisionLog.length}</b></span></div>
    </Card>
  </div>;
}
