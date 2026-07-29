import { AlertTriangle, BriefcaseBusiness, Coins, Hammer, HeartPulse, Search, Shield, Stethoscope, UsersRound } from "lucide-react";
import { useState } from "react";
import type { ActivityInstance, ActivityInstanceId, ActivityType, CharacterId, CharacterState, EffectDefinition, MartialRank, OutsiderSpecialty, ResourceId } from "../../../../packages/domain-common/src/index.js";
import { MARTIAL_RANK_NAMES, MARTIAL_RANK_ORDER, OCCUPATION_NAMES, nameOf, selectFamilySummary, selectOccupationCounts } from "../../../../packages/game-read-model/src/index.js";
import { Button, Card, Empty, Field, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

const activityLabels: Record<ActivityType, string> = { escort_caravan: "Hộ tống thương đội", investigate: "Điều tra", hire_outsider: "Thuê người ngoài" };
const activityDescriptions: Record<ActivityType, string> = {
  escort_caravan: "Ba tháng. Cần ít nhất một người có Võ 20. Sinh thu nhập ngoài trade, danh tiếng và có rủi ro thương tích.",
  investigate: "Hai tháng. Cần ít nhất một người có Điều tra 10. Tạo information, thất bại vẫn có ít manh mối.",
  hire_outsider: "Một tháng. Tìm nhân sự ngoài theo chuyên môn, cần đủ tiền và chỗ ở khi hoàn tất.",
};
const activityMinimumCost: Record<ActivityType, number> = { escort_caravan: 10, investigate: 5, hire_outsider: 20 };
const activityDuration: Record<ActivityType, number> = { escort_caravan: 3, investigate: 2, hire_outsider: 1 };
const specialtyLabels: Record<OutsiderSpecialty, string> = { merchant: "Thương nhân", detective: "Thám tử", guide: "Dẫn đường", martial_trainer: "Võ sư" };
const resourceLabels: Record<ResourceId, string> = { treasury: "tiền", food: "lương", medicine: "thuốc", influence: "ảnh hưởng", information: "tin tức", reputation: "danh tiếng", prestige: "uy vọng", contribution: "công đức" };

export default function EconomyScreen() {
  const { state, run, status } = useGameSession();
  const [servantPrice, setServantPrice] = useState(5);
  const [retainerRank, setRetainerRank] = useState<MartialRank>("body_tempering");
  const [step, setStep] = useState<"servant" | "retainer">();
  const [activityType, setActivityType] = useState<ActivityType>("escort_caravan");
  const [activityParticipants, setActivityParticipants] = useState<string[]>([]);
  const [activityAssignments, setActivityAssignments] = useState<Record<string, string[]>>({});
  const [activityInvestment, setActivityInvestment] = useState(20);
  const [activityTarget, setActivityTarget] = useState("Thanh Hà");
  const [activitySpecialty, setActivitySpecialty] = useState<OutsiderSpecialty>("merchant");
  const [sellTraderId, setSellTraderId] = useState("");
  const [sellAmount, setSellAmount] = useState(10);
  if (!state) return null;

  const family = state.families[state.playerFamilyId];
  const summary = selectFamilySummary(state);
  const counts = selectOccupationCounts(state);
  const busy = status === "running" || status === "cancelling";
  const maxOccupation = Math.max(1, ...Object.values(counts));
  const activeActivities = Object.values(state.activities).filter(activity => activity.status === "active");
  const pendingEvents = state.events.pendingEvents;
  const available = Object.values(state.characters)
    .filter(person => person.status === "alive" && !person.currentActivityId && !person.martialJourney && !person.martialRetreat && !person.cultivation?.breakthrough)
    .sort((a, b) => activityScore(b, activityType) - activityScore(a, activityType));
  const selectedParticipants = activityParticipants.filter(id => available.some(person => String(person.id) === id)).map(id => state.characters[id as CharacterId]).filter(Boolean);
  const activityCost = Math.max(activityMinimumCost[activityType], clampNumber(activityInvestment, 0, 500));
  const activityBlockReason = validateActivity(activityType, selectedParticipants, activityCost, family.treasury);
  const activityPreview = previewActivity(activityType, selectedParticipants, activityCost);
  const traders = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "trader" && !person.currentActivityId);
  const selectedTrader = state.characters[(sellTraderId || traders[0]?.id) as CharacterId];
  const sellSurplus = Math.max(0, Math.floor(family.food - summary.foodDemand * 6));
  const saleAmount = Math.max(1, Math.floor(sellAmount || 1));
  const saleRevenue = selectedTrader ? previewFoodSale(family.economy?.market.foodPrice ?? 3.6, family.expertise.commerce.level, selectedTrader, saleAmount) : 0;
  const pregnant = Object.values(state.characters).filter(person => person.status === "alive" && person.pregnancy);
  const unhealthy = Object.values(state.characters).filter(person => person.status === "alive" && person.healthConditions.length > 0);

  const toggleNewParticipant = (id: string) => setActivityParticipants(current => {
    if (current.includes(id)) return current.filter(item => item !== id);
    return current.length >= 3 ? current : [...current, id];
  });
  const toggleAssignment = (activity: ActivityInstance, id: string) => setActivityAssignments(current => {
    const existing = current[activity.id] ?? activity.participantIds.map(String);
    const next = existing.includes(id) ? existing.filter(item => item !== id) : existing.length >= 3 ? existing : [...existing, id];
    return { ...current, [activity.id]: next };
  });
  const startActivity = () => {
    const participants = selectedParticipants.map(person => person.id);
    const target = activityTarget.trim();
    void run({
      type: "START_ACTIVITY",
      activityType,
      participantIds: participants,
      investment: activityCost,
      ...(activityType === "hire_outsider" ? { specialty: activitySpecialty } : target ? { target } : {}),
    });
  };

  return <div className="screen">
    <ScreenHeader eyebrow="Thu chi & nhân lực" title="Kinh tế" description="Giữ kho lương an toàn, tạo dòng tiền và biến nhân lực nhàn rỗi thành truyền thống lâu dài." />
    <div className="metric-grid">
      <Metric label="Ngân quỹ" value={format(family.treasury, 0)} sub={`Phá sản ${family.economy?.bankruptcyCount ?? 0} lần`} tone={family.economy?.bankrupt ? "danger" : "gold"} />
      <Metric label="Lương thực" value={`${format(summary.foodMonths)} tháng`} sub={`${format(family.food)} khẩu phần · dư bán ${format(sellSurplus, 0)}`} tone={summary.foodMonths < 6 ? "danger" : ""} />
      <Metric label="Dược liệu" value={format(family.medicine, 0)} sub={`${unhealthy.length} thương bệnh · ${pregnant.length} thai kỳ`} />
      <Metric label="Thu ngoài trade" value={format(family.economy?.outsideIncome ?? 0)} sub="Settlement tháng gần nhất" />
      <Metric label="Giá lương thực" value={format(family.economy?.market.foodPrice ?? 3.6)} sub={`Biến động ${format((family.economy?.market.volatility ?? 0) * 100)}%`} />
      <Metric label="Thu / chi tháng" value={`${format(family.economy?.monthlyIncome ?? 0)} / ${format(family.economy?.monthlyExpenses ?? 0)}`} sub={family.economy?.bankrupt ? "ĐANG PHÁ SẢN" : "Sổ cái tháng gần nhất"} tone={family.economy?.bankrupt ? "danger" : ""} />
    </div>

    {family.economy?.bankrupt && <Card title="Gia tộc đang phá sản" eyebrow="CẢNH BÁO" tone="danger">
      <div className="bankruptcy-panel"><AlertTriangle /><span><b>Cần khôi phục ngân quỹ và kho lương.</b><small>Core sẽ tự gỡ trạng thái phá sản khi ngân quỹ đạt lại nửa quỹ an toàn và kho lương có ít nhất sáu tháng.</small></span></div>
    </Card>}

    <div className="dashboard-grid">
      <Card title="Thị trường lương thực" eyebrow="GIÁ & THANH KHOẢN">
        <div className="resource-block"><span><HeartPulse /> Dự trữ hiện tại</span><b>{format(summary.foodMonths)} tháng</b></div>
        <Progress value={summary.foodMonths} max={24} tone={summary.foodMonths < 6 ? "danger" : ""} label="Kho lương theo tháng" />
        <div className="detail-list">
          <span><small>Nhu cầu/tháng</small><b>{format(summary.foodDemand)} khẩu phần</b></span>
          <span><small>Giá chợ hiện tại</small><b>{format(family.economy?.market.foodPrice ?? 3.6)} tiền</b></span>
          <span><small>Dư trên mốc sáu tháng</small><b>{format(sellSurplus, 0)} khẩu phần</b></span>
        </div>
        <div className="market-form">
          <Field label="Thương nhân bán hàng" error={!traders.length ? "Cần một trader còn sống và không bận activity." : undefined}>
            <select value={selectedTrader?.id ?? ""} onChange={event => setSellTraderId(event.target.value)} disabled={!traders.length}>{traders.map(person => <option key={person.id} value={person.id}>{nameOf(person)} · Trí {format(person.attributes.intelligence, 0)} · Commerce {format(person.skills.commerce, 0)}</option>)}</select>
          </Field>
          <Field label="Lượng bán" hint={`Tối đa an toàn ${format(sellSurplus, 0)} khẩu phần`}>
            <input type="number" min={1} max={Math.max(1, sellSurplus)} value={sellAmount} onChange={event => setSellAmount(clampNumber(Number(event.target.value), 1, Math.max(1, sellSurplus)))} />
          </Field>
          <Button disabled={busy || !selectedTrader || saleAmount > sellSurplus} onClick={() => selectedTrader && void run({ type: "SELL_FOOD", characterId: selectedTrader.id, amount: saleAmount })}>Bán lương thực<small>Ước thu {format(saleRevenue)} tiền</small></Button>
        </div>
      </Card>

      <Card title="Sức khỏe & thai kỳ" eyebrow="Y TẾ GIA TỘC">
        <div className="benefit-strip">
          <span><Stethoscope /><small>Thương bệnh</small><b>{unhealthy.length}</b></span>
          <span><HeartPulse /><small>Dược liệu</small><b>{format(family.medicine, 0)}</b></span>
          <span><UsersRound /><small>Thai kỳ</small><b>{pregnant.length}</b></span>
          <span><Hammer /><small>Dược thất</small><b>{family.projects.clinic}/5</b></span>
        </div>
        <div className="detail-list">
          {unhealthy.slice(0, 4).map(person => <span key={person.id}><small>{nameOf(person)}</small><b>{person.healthConditions.map(condition => `${condition.name ?? condition.id} ${condition.severity}`).join(", ")}</b></span>)}
          {pregnant.slice(0, 4).map(person => <span key={person.id}><small>{nameOf(person)}</small><b>Thai tháng {state.clock.totalMonths - person.pregnancy!.conceivedAtMonth + 1}/9</b></span>)}
          {!unhealthy.length && !pregnant.length && <span><small>Tình trạng</small><b>Ổn định</b></span>}
        </div>
        <Hint>Dược thang mua ở màn Công trình. Core tự dùng thuốc khi có thương bệnh phù hợp, clinic/physician làm tăng hồi phục.</Hint>
      </Card>
    </div>

    <Card title="Lập activity mới" eyebrow="PHÂN CÔNG CÓ RỦI RO">
      <div className="activity-planner">
        <div className="activity-type-grid">{(["escort_caravan", "investigate", "hire_outsider"] as ActivityType[]).map(type => <button key={type} className={activityType === type ? "active" : ""} onClick={() => { setActivityType(type); setActivityInvestment(activityMinimumCost[type]); }}>
          {type === "escort_caravan" ? <Shield /> : type === "investigate" ? <Search /> : <UsersRound />}
          <span><b>{activityLabels[type]}</b><small>{activityDescriptions[type]}</small></span>
        </button>)}</div>
        <div className="activity-config">
          <Field label="Investment" hint={`Core sẽ thu tối thiểu ${activityMinimumCost[activityType]} tiền, tối đa 500.`}>
            <input type="number" min={0} max={500} value={activityInvestment} onChange={event => setActivityInvestment(clampNumber(Number(event.target.value), 0, 500))} />
          </Field>
          {activityType === "hire_outsider" ? <Field label="Chuyên môn cần tìm">
            <select value={activitySpecialty} onChange={event => setActivitySpecialty(event.target.value as OutsiderSpecialty)}>{(Object.keys(specialtyLabels) as OutsiderSpecialty[]).map(id => <option key={id} value={id}>{specialtyLabels[id]}</option>)}</select>
          </Field> : <Field label={activityType === "escort_caravan" ? "Tuyến hộ tống" : "Mục tiêu điều tra"} hint="Ghi nhãn vào activity context/history.">
            <input value={activityTarget} onChange={event => setActivityTarget(event.target.value)} />
          </Field>}
          <div className="activity-summary"><span><small>Thời lượng</small><b>{activityDuration[activityType]} tháng</b></span><span><small>Chi phí thực thu</small><b>{format(activityCost, 0)} tiền</b></span><span><small>Ước tính</small><b>{activityPreview}</b></span></div>
        </div>
      </div>
      <ParticipantPicker people={available} selected={activityParticipants} onToggle={toggleNewParticipant} activityType={activityType} />
      {activityBlockReason ? <Hint tone="warning">{activityBlockReason}</Hint> : <Hint tone="success">Activity hợp lệ với {selectedParticipants.length} người tham gia.</Hint>}
      <Button disabled={busy || Boolean(activityBlockReason)} onClick={startActivity}>Bắt đầu {activityLabels[activityType]}</Button>
    </Card>

    <Card title="Activity đang chạy" eyebrow="QUẢN LÝ & HỦY PHÂN CÔNG">
      {!activeActivities.length ? <Empty title="Không có activity đang chạy">Tạo activity mới ở khung bên trên rồi advance theo tháng để xử lý tiến độ.</Empty> : <div className="active-activity-list">{activeActivities.map(activity => {
        const assignment = activityAssignments[activity.id] ?? activity.participantIds.map(String);
        const assignedPeople = assignment.map(id => state.characters[id as CharacterId]).filter(Boolean);
        const assignBlockReason = validateActivity(activity.type, assignedPeople, activity.investment, family.treasury, true);
        return <article className="active-activity-card" key={activity.id}>
          <header><span><b>{activityLabels[activity.type]}</b><small>{String(activity.context.target ?? specialtyLabels[activity.context.specialty as OutsiderSpecialty] ?? "Không ghi mục tiêu")} · {format(activity.investment, 0)} tiền</small></span><strong>{format(activity.progress * 100, 0)}%</strong></header>
          <Progress value={activity.progress} max={1} label={`${activity.id} progress`} />
          <div className="activity-summary"><span><small>Bắt đầu</small><b>Tháng {activity.startedAtMonth}</b></span><span><small>Dự kiến xong</small><b>Tháng {activity.expectedCompletionMonth}</b></span><span><small>Đang tham gia</small><b>{activity.participantIds.map(id => nameOf(state.characters[id])).join(", ")}</b></span></div>
          <ParticipantPicker people={Object.values(state.characters).filter(person => person.status === "alive" && (!person.currentActivityId || person.currentActivityId === activity.id))} selected={assignment} onToggle={id => toggleAssignment(activity, id)} activityType={activity.type} />
          {assignBlockReason && <small className="blocked-reason">{assignBlockReason}</small>}
          <div className="button-row"><Button variant="secondary" disabled={busy || Boolean(assignBlockReason)} onClick={() => void run({ type: "ASSIGN_ACTIVITY", activityId: activity.id as ActivityInstanceId, participantIds: assignment.map(id => id as CharacterId) })}>Lưu phân công</Button><Button variant="danger" disabled={busy} onClick={() => void run({ type: "CANCEL_ACTIVITY", activityId: activity.id as ActivityInstanceId })}>Hủy<small>Hoàn khoảng {format(cancelRefund(activity), 0)}</small></Button></div>
        </article>;
      })}</div>}
    </Card>

    <Card title="Biến cố đang chờ" eyebrow="PENDING EVENT QUEUE">
      {!pendingEvents.length ? <Empty title="Không có biến cố chờ xử lý">Event queue dùng chung sẽ hiện ở đây khi có content cần quyết định.</Empty> : <div className="pending-event-list">{pendingEvents.map(pending => <article className="pending-event-card" key={pending.id}>
        <header><span><b>{pending.title}</b><small>{pending.definitionId} · tạo tháng {pending.createdAtMonth}</small></span></header>
        <p>{pending.description}</p>
        <div className="event-choice-grid">{pending.choices.map(choice => <Button key={choice.id} variant="secondary" disabled={busy} onClick={() => void run({ type: "RESOLVE_EVENT", eventId: pending.id, choiceId: choice.id })}><span>{choice.label}<small>{choice.description} {summarizeEffects(choice.effects)}</small></span></Button>)}</div>
      </article>)}</div>}
    </Card>

    <Card title="Phân bổ lao động" eyebrow="NGƯỜI PHÀM">
      <div className="occupation-bars">{Object.entries(counts).map(([id, count]) => <div key={id}><span><b>{id === "unassigned" ? "Nội vụ" : OCCUPATION_NAMES[id as keyof typeof OCCUPATION_NAMES]}</b><small>{count}</small></span><Progress value={count} max={maxOccupation} tone={id === "unassigned" ? "warning" : ""} label={`${id} ${count}`} /></div>)}</div>
      <Hint>Tu sĩ dùng duty tiên đạo riêng, không chiếm nghề phàm tục.</Hint>
      <div className="button-row"><Button variant="ghost" disabled={busy} onClick={() => void run({ type: "SET_ALL_OCCUPATIONS", occupation: "farmer" })}>Gán toàn bộ làm nông</Button><Button variant="ghost" disabled={busy} onClick={() => void run({ type: "SET_ALL_OCCUPATIONS", occupation: "trader" })}>Gán toàn bộ thương vụ</Button></div>
    </Card>

    <Card title="Nhân sự thuê" eyebrow="HỢP ĐỒNG">
      <div className="contract-grid">
        <div className="contract-card"><span className="contract-icon"><UsersRound /></span><div><h3>Người hầu</h3><p>Thêm một nhân sự phục vụ gia trạch. Cần chừa tiền ký, food và housing.</p></div><Field label="Giá tuyển" hint="Từ 1 đến 10 tiền"><input type="number" min={1} max={10} value={servantPrice} onChange={event => setServantPrice(clampNumber(Number(event.target.value), 1, 10))} /></Field><Button disabled={busy} onClick={() => setStep("servant")}>Xem chi phí & tuyển</Button></div>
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

function ParticipantPicker({ people, selected, onToggle, activityType }: { people: CharacterState[]; selected: string[]; onToggle: (id: string) => void; activityType: ActivityType }) {
  return <div className="participant-picker" role="group" aria-label="Chọn người tham gia">
    {people.map(person => <label key={person.id} className={selected.includes(String(person.id)) ? "selected" : ""}>
      <input type="checkbox" checked={selected.includes(String(person.id))} disabled={!selected.includes(String(person.id)) && selected.length >= 3} onChange={() => onToggle(String(person.id))} />
      <span><b>{nameOf(person)}</b><small>{participantMeta(person, activityType)}</small></span>
    </label>)}
    {!people.length && <Empty title="Không có người rảnh">Nhân vật đang nhập thân, bế quan, cầu đạo hoặc đã tham gia activity khác sẽ không xuất hiện ở đây.</Empty>}
  </div>;
}

function participantMeta(person: CharacterState, type: ActivityType) {
  const healthBurden = person.healthConditions.reduce((sum, condition) => sum + condition.severity, 0);
  const main = type === "escort_caravan" ? `Võ ${format(person.skills.martialArts, 0)} · Sức ${format(person.attributes.health, 0)}` : type === "investigate" ? `Điều tra ${format(person.skills.investigation, 0)} · Trí ${format(person.attributes.intelligence, 0)}` : `Trí ${format(person.attributes.intelligence, 0)} · Xã giao ${format(person.attributes.social, 0)}`;
  return healthBurden ? `${main} · thương bệnh ${format(healthBurden, 0)}` : main;
}

function activityScore(person: CharacterState, type: ActivityType) {
  if (type === "escort_caravan") return person.skills.martialArts * 2 + person.attributes.health;
  if (type === "investigate") return person.skills.investigation * 2 + person.attributes.intelligence;
  return person.attributes.intelligence + person.attributes.social + person.skills.commerce;
}

function validateActivity(type: ActivityType, participants: CharacterState[], cost: number, treasury: number, reassignment = false) {
  if (!participants.length) return "Chọn ít nhất một người tham gia.";
  if (participants.length > 3) return "Một activity chỉ nhận tối đa ba người.";
  if (type === "escort_caravan" && participants.every(person => person.skills.martialArts < 20)) return "Hộ tống cần ít nhất một người có Võ 20.";
  if (type === "investigate" && participants.every(person => person.skills.investigation < 10)) return "Điều tra cần ít nhất một người có Investigation 10.";
  if (!reassignment && treasury < cost) return `Ngân quỹ không đủ, cần ${format(cost, 0)} tiền.`;
  return "";
}

function previewActivity(type: ActivityType, participants: CharacterState[], cost: number) {
  if (!participants.length) return "Chưa chọn người";
  if (type === "escort_caravan") {
    const power = participants.reduce((sum, person) => sum + person.skills.martialArts + person.attributes.health * .25, 0);
    const chance = Math.min(.95, .55 + power / 500 + cost / 500);
    return `thành công ~${format(chance * 100, 0)}%`;
  }
  if (type === "investigate") {
    const skill = participants.reduce((sum, person) => sum + person.skills.investigation + person.attributes.intelligence * .25, 0);
    const chance = Math.min(.95, .4 + skill / 250 + cost / 300);
    return `thành công ~${format(chance * 100, 0)}%`;
  }
  return `độ tin cậy tăng theo giá ${format(cost, 0)}`;
}

function previewFoodSale(marketPrice: number, commerceLevel: number, trader: CharacterState, amount: number) {
  const attributeBonus = Math.max(-.35, Math.min(.75, (trader.attributes.intelligence - 50) / 100));
  return amount * marketPrice * (3 / 3.6) * (1 + attributeBonus) * (1 + commerceLevel * .01);
}

function summarizeEffects(effects: EffectDefinition[]) {
  if (!effects.length) return "";
  const text = effects.map(effect => {
    if (effect.type === "CHANGE_RESOURCE") return `${effect.amount > 0 ? "+" : ""}${format(effect.amount)} ${resourceLabels[effect.resource]}`;
    if (effect.type === "CHANGE_REPUTATION") return `${effect.amount > 0 ? "+" : ""}${format(effect.amount)} danh tiếng`;
    if (effect.type === "HEAL_CHARACTER") return `hồi phục ${format(effect.amount, 0)}`;
    if (effect.type === "INJURE_CHARACTER") return `thương tích ${format(effect.severity, 0)}`;
    if (effect.type === "CHANGE_CHARACTER_ATTRIBUTE") return `${effect.amount > 0 ? "+" : ""}${format(effect.amount)} ${effect.attribute}`;
    return "đổi flag";
  }).join(", ");
  return `Hiệu ứng: ${text}.`;
}

function cancelRefund(activity: ActivityInstance) {
  return activity.investment * Math.max(0, .5 - activity.progress * .5);
}

function clampNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}
