import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  CharacterId, CharacterState, CultivationDuty, FamilyAssetId, FamilyProjectId, FamilyResearchId,
  FamilyStrategy, GameCommand, GameError, GameReport, GameState, GovernanceMode, InvestigationApproach,
  MartialRank, Occupation, SupportSupplyId,
} from "../../../packages/domain-common/src/index.js";
import {
  ageOf, cultivationName, cultivationPower, DUTY_NAMES, MARTIAL_RANK_NAMES, MARTIAL_RANK_ORDER,
  nameOf, OCCUPATION_NAMES, PROJECT_NAMES, selectCharacterBenefits, selectFamilySummary, selectOccupationCounts,
} from "../../../packages/game-read-model/src/index.js";
import { GameClient } from "./gameClient.js";

type TabId = "overview" | "members" | "economy" | "martial" | "immortal" | "projects" | "chronicle";
const SAVE_KEY = "pham-gia-ky-autosave-v12";
const tabs: Array<{ id: TabId; label: string; icon: string }> = [
  { id: "overview", label: "Tổng quan", icon: "TQ" },
  { id: "members", label: "Nhân khẩu", icon: "NK" },
  { id: "economy", label: "Kinh tế", icon: "KT" },
  { id: "martial", label: "Võ đạo", icon: "VĐ" },
  { id: "immortal", label: "Tiên đạo", icon: "TĐ" },
  { id: "projects", label: "Công trình", icon: "CT" },
  { id: "chronicle", label: "Quyết sách", icon: "QS" },
];

function format(value: number, digits = 1): string {
  return Number(value.toFixed(digits)).toLocaleString("vi-VN", { maximumFractionDigits: digits });
}

function pct(value: number, max: number): number { return Math.max(0, Math.min(100, max ? value / max * 100 : 0)); }

function Card({ title, eyebrow, children, tone = "" }: { title: string; eyebrow?: string; children: ReactNode; tone?: string }) {
  return <section className={`card ${tone}`}>
    {eyebrow && <div className="eyebrow">{eyebrow}</div>}
    <h3>{title}</h3>
    {children}
  </section>;
}

function Metric({ label, value, sub, tone = "" }: { label: string; value: ReactNode; sub?: ReactNode; tone?: string }) {
  return <div className={`metric ${tone}`}>
    <span>{label}</span><strong>{value}</strong>{sub && <small>{sub}</small>}
  </div>;
}

function Progress({ value, max, tone = "" }: { value: number; max: number; tone?: string }) {
  return <div className={`progress ${tone}`}><i style={{ width: `${pct(value, max)}%` }} /></div>;
}

function Empty({ children }: { children: ReactNode }) { return <div className="empty">{children}</div>; }

interface ScreenProps {
  state: GameState;
  run: (command: GameCommand) => Promise<void>;
  selectPerson: (id: CharacterId) => void;
  reports: GameReport[];
}

function Overview({ state, run, selectPerson, reports }: ScreenProps) {
  const summary = selectFamilySummary(state); const { family, guardian } = summary;
  const decisions = family.decisionLog.slice(-4).reverse();
  const alerts: Array<{ title: string; body: string; tone: string }> = [];
  if (summary.foodMonths < 6) alerts.push({ title: "Kho lương nguy cấp", body: `Chỉ còn ${format(summary.foodMonths)} tháng lương thực.`, tone: "danger" });
  else if (summary.foodMonths < 12) alerts.push({ title: "Kho lương dưới mục tiêu", body: `Còn ${format(summary.foodMonths)} tháng dự trữ.`, tone: "warn" });
  if (guardian.deficit > 0) alerts.push({ title: "Phòng thủ tiên đạo thiếu hụt", body: `Áp lực ${guardian.threatPower}, guardian ${format(guardian.guardianPower)} — thiếu ${guardian.deficit}.`, tone: "danger" });
  if (summary.population >= summary.capacity) alerts.push({ title: "Nhà ở đã đầy", body: `${summary.population}/${summary.capacity} chỗ đang dùng.`, tone: "warn" });

  return <div className="screen">
    <div className="hero-panel">
      <div>
        <span className="kicker">GIA PHẢ TRƯỜNG TỒN · ĐẠO LỘ VẠN NIÊN</span>
        <h1>{family.name}</h1>
        <p>Năm {state.clock.year}, tháng {state.clock.month}, ngày {state.clock.day} · do {nameOf(state.characters[family.leaderId])} chấp chưởng</p>
      </div>
      <div className="seal">Phạm<span>Gia</span></div>
    </div>
    <div className="metrics-grid">
      <Metric label="Nhân khẩu" value={`${summary.population}/${summary.capacity}`} sub={`${summary.servants.length} nhân sự thuê`} />
      <Metric label="Ngân quỹ" value={format(family.treasury, 2)} sub={`Lương ${format(summary.wages)}/tháng`} tone="gold" />
      <Metric label="Lương thực" value={`${format(summary.foodMonths)} tháng`} sub={`${format(family.food)}/${format(summary.foodDemand)} mỗi tháng`} tone={summary.foodMonths < 6 ? "danger" : ""} />
      <Metric label="Linh thực" value={format(family.spiritFood)} sub={`Linh điền cấp ${family.immortalPath.spiritFieldLevel}/5`} tone="spirit" />
      <Metric label="Đỉnh võ mạch" value={summary.pillar ? MARTIAL_RANK_NAMES[summary.pillar.martialRank] : "—"} sub={summary.pillar ? nameOf(summary.pillar) : "Chưa có"} />
      <Metric label="Đỉnh tiên lộ" value={summary.strongestCultivator ? cultivationName(summary.strongestCultivator) : "Chưa nhập đạo"} sub={`${summary.cultivators.length} tu sĩ`} tone="spirit" />
    </div>
    <div className="two-col">
      <Card title="Mệnh mạch gia tộc" eyebrow="TÌNH HÌNH HIỆN TẠI">
        <div className="resource-row"><span>Kho lương</span><b>{format(summary.foodMonths)} tháng</b></div>
        <Progress value={summary.foodMonths} max={24} tone={summary.foodMonths < 6 ? "danger" : ""} />
        <div className="resource-row"><span>Sức chứa nhà ở</span><b>{summary.population}/{summary.capacity}</b></div>
        <Progress value={summary.population} max={summary.capacity} />
        <div className="resource-row"><span>Visibility tiên đạo</span><b>{format(family.immortalPath.visibility)}/100</b></div>
        <Progress value={family.immortalPath.visibility} max={100} tone="spirit" />
        <div className="guardian-line">
          <div><small>Áp lực</small><strong>{guardian.threatPower}</strong></div>
          <span>−</span>
          <div><small>Trấn thủ</small><strong>{format(guardian.guardianPower)}</strong></div>
          <span>=</span>
          <div className={guardian.deficit ? "bad-text" : "good-text"}><small>Thiếu hụt</small><strong>{guardian.deficit}</strong></div>
        </div>
      </Card>
      <Card title="Việc đáng chú ý" eyebrow="CẢNH BÁO & CƠ HỘI">
        {!alerts.length && <div className="success-banner">Gia tộc đang vận hành ổn định.</div>}
        {alerts.map(item => <div className={`alert ${item.tone}`} key={item.title}><strong>{item.title}</strong><span>{item.body}</span></div>)}
        {family.immortalPath.unlocked && <div className="alert spirit"><strong>{family.immortalPath.contactName ?? "Tiên duyên đã mở"}</strong><span>Favor {format(family.immortalPath.favor)} · Visibility {format(family.immortalPath.visibility)}</span></div>}
      </Card>
    </div>
    <div className="three-col">
      <Card title="Trụ cột" eyebrow="VÕ ĐẠO">
        {summary.pillar ? <button className="person-feature" onClick={() => selectPerson(summary.pillar!.id)}>
          <span className="avatar">Võ</span><span><b>{nameOf(summary.pillar)}</b><small>{MARTIAL_RANK_NAMES[summary.pillar.martialRank]} · Võ {format(summary.pillar.skills.martialArts)}</small></span>
        </button> : <Empty>Chưa có võ giả.</Empty>}
      </Card>
      <Card title="Tiên lộ" eyebrow="TU HÀNH">
        {summary.strongestCultivator ? <button className="person-feature spirit" onClick={() => selectPerson(summary.strongestCultivator!.id)}>
          <span className="avatar">Tiên</span><span><b>{nameOf(summary.strongestCultivator)}</b><small>{cultivationName(summary.strongestCultivator)} · {DUTY_NAMES[summary.strongestCultivator.cultivation!.duty]}</small></span>
        </button> : <Empty>Chưa có người nhập đạo.</Empty>}
      </Card>
      <Card title="Quản trị" eyebrow="ỦY QUYỀN">
        <label>Chế độ
          <select value={family.governanceMode} onChange={event => void run({ type: "SET_GOVERNANCE_MODE", mode: event.target.value as GovernanceMode })}>
            <option value="manual">Thủ công</option><option value="assisted">Hỗ trợ</option><option value="full_autonomy">Toàn quyền</option>
          </select>
        </label>
        {family.governanceMode !== "full_autonomy" && <label>Đường lối
          <select value={family.activeStrategy} onChange={event => void run({ type: "SET_FAMILY_STRATEGY", strategy: event.target.value as FamilyStrategy })}>
            <option value="survival">Sinh tồn</option><option value="prosperity">Thương nghiệp</option><option value="education">Giáo dục</option><option value="martial">Võ bị</option>
          </select>
        </label>}
      </Card>
    </div>
    <Card title="Quyết sách gần đây" eyebrow="TOÀN QUYỀN GIẢI THÍCH">
      {!decisions.length ? <Empty>Chưa có quyết sách tự động.</Empty> : <div className="timeline">
        {decisions.map((decision, index) => <div className="timeline-item" key={`${decision.month}-${decision.day}-${index}`}>
          <i /><div><small>Tháng {decision.month}, ngày {decision.day} · {decision.decidedBy === "leader" ? "Tộc trưởng" : "Quản gia"}</small><b>{decision.action}</b><p>{decision.reason}</p></div>
        </div>)}
      </div>}
    </Card>
    {reports[0] && <Card title={reports[0].title} eyebrow="BÁO CÁO KỲ GẦN NHẤT"><ul className="report-list">{reports[0].lines.map(line => <li key={line}>{line}</li>)}</ul></Card>}
  </div>;
}

function Members({ state, run, selectPerson }: ScreenProps) {
  const [query, setQuery] = useState(""); const [kind, setKind] = useState("all"); const [scrollTop, setScrollTop] = useState(0);
  const members = useMemo(() => Object.values(state.characters).filter(person => {
    if (person.status !== "alive") return false;
    if (kind === "clan" && person.householdRole !== "clan_member") return false;
    if (kind === "servant" && person.householdRole !== "servant") return false;
    if (kind === "martial" && person.martialRank === "ordinary") return false;
    if (kind === "cultivator" && !person.cultivation) return false;
    const needle = query.trim().toLowerCase();
    return !needle || `${nameOf(person)} ${person.id}`.toLowerCase().includes(needle);
  }).sort((a, b) => Number(Boolean(b.cultivation)) - Number(Boolean(a.cultivation)) || MARTIAL_RANK_ORDER.indexOf(b.martialRank) - MARTIAL_RANK_ORDER.indexOf(a.martialRank) || ageOf(a, state.clock.totalMonths) - ageOf(b, state.clock.totalMonths)), [state, query, kind]);
  const rowHeight = 58; const start = Math.max(0, Math.floor(scrollTop / rowHeight) - 3); const visible = members.slice(start, start + 18);
  return <div className="screen">
    <header className="screen-title"><div><span className="kicker">SỔ BỘ GIA TỘC</span><h2>Nhân khẩu</h2></div><b>{members.length} người</b></header>
    <div className="toolbar">
      <input placeholder="Tìm tên hoặc ID…" value={query} onChange={event => setQuery(event.target.value)} />
      <select value={kind} onChange={event => setKind(event.target.value)}>
        <option value="all">Tất cả người sống</option><option value="clan">Tộc nhân</option><option value="servant">Nhân sự thuê</option><option value="martial">Võ giả</option><option value="cultivator">Tu sĩ</option>
      </select>
    </div>
    <div className="people-head"><span>Nhân vật</span><span>Tuổi</span><span>Cảnh giới</span><span>Trí / Sức / Võ</span><span>Nhiệm vụ</span><span /></div>
    <div className="virtual-list" onScroll={event => setScrollTop(event.currentTarget.scrollTop)}>
      <div style={{ height: members.length * rowHeight, position: "relative" }}>
        <div style={{ transform: `translateY(${start * rowHeight}px)` }}>
          {visible.map(person => <div className="person-row" key={person.id} style={{ height: rowHeight }}>
            <button className="person-name" onClick={() => selectPerson(person.id)}><span className={`mini-avatar ${person.cultivation ? "spirit" : ""}`}>{person.cultivation ? "T" : person.identity.gender === "male" ? "♂" : "♀"}</span><span><b>{nameOf(person)}</b><small>{person.householdRole === "servant" ? person.servantEmployment?.contractKind === "martial_retainer" ? "Võ khách" : "Người hầu" : String(person.id).slice(0, 18)}</small></span></button>
            <span>{ageOf(person, state.clock.totalMonths)}</span>
            <span><b>{person.cultivation ? cultivationName(person) : MARTIAL_RANK_NAMES[person.martialRank]}</b>{person.cultivation && <small>{person.cultivation.affiliation === "clan" ? "Tại gia" : "Tông môn"}</small>}</span>
            <span>{format(person.attributes.intelligence, 0)} / {format(person.attributes.health, 0)} / {format(person.skills.martialArts, 0)}</span>
            <span>{person.cultivation ? DUTY_NAMES[person.cultivation.duty] : person.occupation ? OCCUPATION_NAMES[person.occupation] : "Nội vụ"}</span>
            <button className="ghost small" onClick={() => selectPerson(person.id)}>Chi tiết</button>
          </div>)}
        </div>
      </div>
    </div>
    <p className="hint">Danh sách được render theo vùng nhìn để vẫn mượt khi gia tộc có hàng trăm người.</p>
  </div>;
}

function Economy({ state, run }: ScreenProps) {
  const summary = selectFamilySummary(state); const counts = selectOccupationCounts(state); const family = summary.family;
  const [price, setPrice] = useState(5); const [retainerRank, setRetainerRank] = useState<MartialRank>("body_tempering");
  return <div className="screen">
    <header className="screen-title"><div><span className="kicker">THU CHI & NHÂN LỰC</span><h2>Kinh tế</h2></div></header>
    <div className="metrics-grid compact">
      <Metric label="Ngân quỹ" value={format(family.treasury, 2)} tone="gold" />
      <Metric label="Lương thực" value={format(family.food)} sub={`${format(summary.foodMonths)} tháng`} />
      <Metric label="Công đức" value={format(family.contributionTreasury)} />
      <Metric label="Tổng lương" value={`${format(summary.wages)}/tháng`} sub={`${summary.retainers.length} võ khách`} />
    </div>
    <div className="two-col">
      <Card title="Phân bổ lao động" eyebrow="NGƯỜI PHÀM">
        <div className="occupation-grid">
          {(["farmer", "trader", "teacher", "scholar", "physician", "trainer", "artisan", "cultivator"] as Occupation[]).map(id => <div key={id}><span>{OCCUPATION_NAMES[id]}</span><b>{counts[id]}</b></div>)}
          <div><span>Nội vụ</span><b>{counts.unassigned}</b></div>
        </div>
        <p className="hint">Tu sĩ dùng nhiệm vụ tiên đạo riêng và không được tính vào nghề phàm tục.</p>
      </Card>
      <Card title="Nhân sự thuê" eyebrow="HỢP ĐỒNG">
        <div className="inline-form"><label>Người hầu · giá<input type="number" min={1} max={10} value={price} onChange={event => setPrice(Number(event.target.value))} /></label><button onClick={() => void run({ type: "HIRE_SERVANT", price })}>Tuyển</button></div>
        <div className="inline-form"><label>Võ khách<select value={retainerRank} onChange={event => setRetainerRank(event.target.value as MartialRank)}>{MARTIAL_RANK_ORDER.slice(1, 9).map(rank => <option value={rank} key={rank}>{MARTIAL_RANK_NAMES[rank]}</option>)}</select></label><button onClick={() => void run({ type: "HIRE_MARTIAL_RETAINER", rank: retainerRank })}>Ký hợp đồng</button></div>
        <div className="mini-stats"><span>{summary.servants.length} người thuê</span><span>{format(summary.wages)} tiền lương/tháng</span></div>
      </Card>
    </div>
    <Card title="Võ đường sinh lợi" eyebrow="KINH TẾ SỨC MẠNH">
      <div className="benefit-strip">
        <div><small>Võ sư</small><b>{counts.trainer}</b></div>
        <div><small>Võ đường</small><b>Cấp {family.projects.martial_hall}/3</b></div>
        <div><small>Danh tiếng</small><b>{format(family.reputation)}</b></div>
        <div><small>Thị trường nền</small><b>{format(30 + family.projects.caravan * 30 + family.branchEstates * 50 + family.reputation * 1.5 + family.projects.martial_hall * 25)} tiền/tháng</b></div>
      </div>
      <p className="hint">Doanh thu huấn luyện, hộ viện và bảo tiêu tăng theo cảnh giới Võ sư, nhưng bị chặn bởi cầu thị trường.</p>
    </Card>
  </div>;
}

function Martial({ state, run, selectPerson }: ScreenProps) {
  const summary = selectFamilySummary(state); const family = summary.family;
  const fighters = [...summary.living].filter(person => person.martialRank !== "ordinary").sort((a, b) => MARTIAL_RANK_ORDER.indexOf(b.martialRank) - MARTIAL_RANK_ORDER.indexOf(a.martialRank) || b.skills.martialArts - a.skills.martialArts);
  return <div className="screen">
    <header className="screen-title"><div><span className="kicker">VÕ MẠCH TRUYỀN THỪA</span><h2>Võ đạo</h2></div><b>{fighters.length} võ giả</b></header>
    <div className="metrics-grid compact">
      <Metric label="Đỉnh hiện tại" value={summary.pillar ? MARTIAL_RANK_NAMES[summary.pillar.martialRank] : "—"} sub={summary.pillar ? nameOf(summary.pillar) : ""} />
      <Metric label="Đỉnh lịch sử" value={MARTIAL_RANK_NAMES[family.lineage.highestMartialRank]} />
      <Metric label="Võ đường" value={`Cấp ${family.projects.martial_hall}/3`} />
      <Metric label="Bí kíp" value={Object.keys(state.martialArts).length} />
    </div>
    <div className="two-col">
      <Card title="Cường giả dẫn đầu" eyebrow="XẾP HẠNG">
        <div className="rank-list">{fighters.slice(0, 12).map((person, index) => <button key={person.id} onClick={() => selectPerson(person.id)}><i>{index + 1}</i><span><b>{nameOf(person)}</b><small>Võ {format(person.skills.martialArts, 0)} · Sức {format(person.attributes.health, 0)}</small></span><strong>{MARTIAL_RANK_NAMES[person.martialRank]}</strong></button>)}</div>
      </Card>
      <Card title="Tàng thư võ học" eyebrow="BÍ KÍP">
        <div className="art-list">{Object.values(state.martialArts).map(art => <div key={art.id}><span className="art-seal">Võ</span><span><b>{art.name}</b><small>{art.difficulty} · {art.heritage ?? "cơ sở"}</small><p>{art.description}</p></span></div>)}</div>
      </Card>
    </div>
    <Card title="Đang hành động" eyebrow="BẾ QUAN & LỊCH LUYỆN">
      <div className="activity-grid">
        {fighters.filter(person => person.martialRetreat || person.martialSearch || person.martialJourney).slice(0, 12).map(person => <button key={person.id} onClick={() => selectPerson(person.id)}><b>{nameOf(person)}</b><span>{person.martialRetreat ? `Bế quan → ${MARTIAL_RANK_NAMES[person.martialRetreat.targetRank]} · ${person.martialRetreat.remainingDays} ngày` : person.martialSearch ? `Tìm võ học · ${person.martialSearch.remainingDays} ngày` : `Cầu đạo · ${person.martialJourney!.remainingDays} ngày`}</span></button>)}
        {!fighters.some(person => person.martialRetreat || person.martialSearch || person.martialJourney) && <Empty>Không có hoạt động võ đạo dài ngày.</Empty>}
      </div>
    </Card>
  </div>;
}

function Immortal({ state, run, selectPerson }: ScreenProps) {
  const summary = selectFamilySummary(state); const { family, guardian } = summary;
  const [investigator, setInvestigator] = useState<CharacterId | "">(""); const [approach, setApproach] = useState<InvestigationApproach>("inquire");
  const adults = summary.living.filter(person => ageOf(person, state.clock.totalMonths) >= 12);
  return <div className="screen">
    <header className="screen-title"><div><span className="kicker">TIÊN DUYÊN & TRUYỀN THỪA</span><h2>Tiên đạo</h2></div>{family.immortalPath.unlocked && <button onClick={() => void run({ type: "BUILD_SPIRIT_FIELD" })}>Nâng linh điền</button>}</header>
    {!family.immortalPath.unlocked && !Object.keys(state.immortalIntels).length && <div className="locked-hero"><span>Tiên</span><h3>Tiên môn chưa mở</h3><p>Thương nghiệp, học thuật, giang hồ hoặc đức vận sẽ dần hé lộ tiên tung sau năm thứ mười.</p></div>}
    <div className="metrics-grid compact">
      <Metric label="Favor" value={format(family.immortalPath.favor)} tone="spirit" />
      <Metric label="Visibility" value={`${format(family.immortalPath.visibility)}/100`} tone={guardian.deficit ? "danger" : "spirit"} />
      <Metric label="Linh thực" value={format(family.spiritFood)} />
      <Metric label="Linh điền" value={`Cấp ${family.immortalPath.spiritFieldLevel}/5`} />
      <Metric label="Guardian" value={`${format(guardian.guardianPower)}/${guardian.threatPower}`} sub={guardian.deficit ? `Thiếu ${guardian.deficit}` : "Đủ sức trấn thủ"} />
      <Metric label="Tu sĩ" value={summary.cultivators.length} sub={summary.strongestCultivator ? cultivationName(summary.strongestCultivator) : "Chưa có"} />
    </div>
    {guardian.threatPower > 0 && <Card title="Đánh giá áp lực" eyebrow="PHÒNG THỦ TIÊN ĐẠO" tone={guardian.deficit ? "danger-card" : ""}>
      <div className="guardian-line large"><div><small>Áp lực</small><strong>{guardian.threatPower}</strong></div><span>−</span><div><small>Guardian</small><strong>{format(guardian.guardianPower)}</strong></div><span>=</span><div><small>Thiếu hụt</small><strong>{guardian.deficit}</strong></div></div>
      {guardian.deficit > 0 ? <p>Có thể mất tối đa {guardian.estimatedMoneyLoss} tiền và {guardian.estimatedSpiritLoss} linh thực khi áp lực phát tác.</p> : <p>Guardian hiện tại đủ sức đẩy lui áp lực dự kiến.</p>}
    </Card>}
    <div className="two-col">
      <Card title="Người tu hành" eyebrow="NHIỆM VỤ & LỢI ÍCH">
        {!summary.cultivators.length ? <Empty>Chưa có người nhập đạo.</Empty> : <div className="cultivator-list">{summary.cultivators.map(person => {
          const benefit = selectCharacterBenefits(state, person.id)!;
          return <div key={person.id} className="cultivator">
            <button className="cultivator-name" onClick={() => selectPerson(person.id)}><span className="avatar">Tiên</span><span><b>{nameOf(person)}</b><small>{cultivationName(person)} · {person.cultivation!.affiliation === "clan" ? "Tại gia" : "Tông môn"}</small></span></button>
            <div className="cultivation-stats"><span>Sức mạnh <b>{format(benefit.power)}</b></span><span>Linh thực <b>{benefit.spiritDemand}/tháng</b></span><span>Ổn định <b>{format(person.cultivation!.stability)}%</b></span></div>
            <Progress value={person.cultivation!.progress} max={person.cultivation!.realm === "qi_refining" ? 30 + person.cultivation!.layer * 10 : 30} tone="spirit" />
            <div className="inline-form">
              <select value={person.cultivation!.duty} onChange={event => void run({ type: "SET_CULTIVATION_DUTY", characterId: person.id, duty: event.target.value as CultivationDuty })}>{(Object.keys(DUTY_NAMES) as CultivationDuty[]).map(duty => <option key={duty} value={duty}>{DUTY_NAMES[duty]}</option>)}</select>
              <button className="ghost" onClick={() => void run({ type: "START_CULTIVATION_BREAKTHROUGH", characterId: person.id })}>Phá cảnh</button>
            </div>
          </div>;
        })}</div>}
      </Card>
      <Card title="Tin tiên" eyebrow="ĐIỀU TRA & TIẾP XÚC">
        <div className="intel-list">{Object.values(state.immortalIntels).slice(-8).reverse().map(intel => <div key={intel.id}>
          <span className={`status-pill ${intel.status}`}>{intel.status}</span><b>{intel.title}</b><p>{intel.description}</p>
          <small>Tin cậy {format(intel.reliability * 100)}% · chi tiết {intel.detailLevel}/4 · còn {Math.max(0, intel.expiresAtMonth - state.clock.totalMonths)} tháng</small>
          {(intel.status === "rumor" || intel.status === "lead") && <div className="intel-actions">
            <select value={investigator} onChange={event => setInvestigator(event.target.value as CharacterId)}><option value="">Chọn người điều tra</option>{adults.filter(person => !person.cultivation).slice(0, 40).map(person => <option value={person.id} key={person.id}>{nameOf(person)}</option>)}</select>
            <select value={approach} onChange={event => setApproach(event.target.value as InvestigationApproach)}><option value="inquire">Dò hỏi</option><option value="purchase">Mua tin</option><option value="track">Lần dấu</option><option value="decode">Giải mã</option></select>
            <button disabled={!investigator} onClick={() => investigator && void run({ type: "START_IMMORTAL_INVESTIGATION", intelId: intel.id, investigatorId: investigator, approach, investment: 30 })}>Điều tra</button>
          </div>}
          {intel.status === "verified" && <button disabled={!investigator} onClick={() => investigator && void run({ type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId: intel.id, representativeId: investigator, approach: "respectful" })}>Tiếp xúc cung kính</button>}
        </div>)}</div>
        {!Object.keys(state.immortalIntels).length && <Empty>Chưa thu được tin tức tiên đạo.</Empty>}
      </Card>
    </div>
    {family.immortalPath.aptitudeTestingUnlocked && <Card title="Linh căn trong tộc" eyebrow="TUYỂN MẦM TIÊN">
      <div className="candidate-grid">{adults.filter(person => !person.cultivation).sort((a, b) => Number(b.spiritualAptitudeRevealed) - Number(a.spiritualAptitudeRevealed)).slice(0, 18).map(person => <div key={person.id}>
        <button onClick={() => selectPerson(person.id)}><b>{nameOf(person)}</b><small>{person.spiritualAptitudeRevealed ? person.spiritualAptitude : "Chưa thử"}</small></button>
        {!person.spiritualAptitudeRevealed ? <button className="ghost" onClick={() => void run({ type: "TEST_SPIRITUAL_APTITUDE", characterId: person.id })}>Thử căn</button>
          : person.spiritualAptitude !== "none" && <button className="ghost" onClick={() => void run({ type: "START_CULTIVATION", characterId: person.id, affiliation: "sect" })}>Khai linh</button>}
      </div>)}</div>
    </Card>}
  </div>;
}

function Projects({ state, run }: ScreenProps) {
  const family = state.families[state.playerFamilyId];
  const supplies: Array<[SupportSupplyId, string]> = [["medicine", "Dược thang"], ["books", "Sách vở"], ["training_gear", "Dụng cụ luyện võ"], ["farm_tools", "Nông cụ"], ["body_tonics", "Thuốc tôi thể"]];
  const assets: Array<[FamilyAssetId, string]> = [["wooden_training_array", "Mộc nhân trận"], ["medicine_chamber", "Dược thất"], ["martial_library", "Tàng thư võ học"]];
  return <div className="screen">
    <header className="screen-title"><div><span className="kicker">CƠ NGHIỆP TRƯỜNG TỒN</span><h2>Công trình</h2></div></header>
    <div className="project-grid">{(Object.keys(PROJECT_NAMES) as FamilyProjectId[]).map(id => <Card key={id} title={PROJECT_NAMES[id]} eyebrow={id === "martial_hall" ? "VÕ HỌC" : id === "housing" ? "GIA TRẠCH" : "CƠ NGHIỆP"}>
      <div className="project-level">Cấp <strong>{family.projects[id]}</strong><span>/{id === "housing" ? "∞" : id === "martial_hall" ? 3 : 5}</span></div>
      <p>{id === "farmland" ? "Tăng sản lượng nông vụ." : id === "caravan" ? "Mở rộng thương mại và cầu võ vụ." : id === "academy" ? "Tăng sức chứa và hiệu suất giáo dục." : id === "training_ground" ? "Tăng tốc thực hành võ học." : id === "martial_hall" ? "Mở nghề Võ sư, tài sản và kinh tế sức mạnh." : id === "housing" ? "Mở sức chứa nhân khẩu và gia thất." : "Giảm tử vong và hỗ trợ dưỡng sinh."}</p>
      <button onClick={() => void run({ type: "BUILD_FAMILY_PROJECT", projectId: id })}>Nâng cấp</button>
    </Card>)}</div>
    <div className="two-col">
      <Card title="Tộc học viện" eyebrow="NGHIÊN CỨU">
        {(["agriculture", "wellness", "martial"] as FamilyResearchId[]).map(id => <button className={`research-row ${family.research.active === id ? "active" : ""}`} key={id} onClick={() => void run({ type: "SET_RESEARCH_FOCUS", researchId: id })}><span><b>{id === "agriculture" ? "Nông chính" : id === "wellness" ? "Dưỡng sinh" : "Võ học"}</b><small>Tổng XP {format(family.research.tracks[id].totalXp)}</small></span><strong>Cấp {family.research.tracks[id].level}/5</strong></button>)}
      </Card>
      <Card title="Vật tư và tài sản" eyebrow="HỖ TRỢ">
        <div className="button-grid">{supplies.map(([id, label]) => <button key={id} onClick={() => void run({ type: "BUY_SUPPORT_SUPPLY", supplyId: id })}>{label}<small>{(family.activeSupplies[id] ?? -1) >= state.clock.totalMonths ? "Đang dùng" : "Mua 1 tháng"}</small></button>)}</div>
        <hr />
        <div className="button-grid">{assets.map(([id, label]) => <button key={id} disabled={family.assets[id]} onClick={() => void run({ type: "BUY_FAMILY_ASSET", assetId: id })}>{label}<small>{family.assets[id] ? "Đã sở hữu" : "Mua một lần"}</small></button>)}</div>
      </Card>
    </div>
  </div>;
}

function Chronicle({ state, reports }: ScreenProps) {
  const family = state.families[state.playerFamilyId]; const [mode, setMode] = useState<"decisions" | "history" | "reports">("decisions");
  return <div className="screen">
    <header className="screen-title"><div><span className="kicker">GHI CHÉP VẠN ĐẠI</span><h2>Quyết sách & biên niên</h2></div></header>
    <div className="segmented"><button className={mode === "decisions" ? "active" : ""} onClick={() => setMode("decisions")}>Quyết sách</button><button className={mode === "history" ? "active" : ""} onClick={() => setMode("history")}>Biên niên</button><button className={mode === "reports" ? "active" : ""} onClick={() => setMode("reports")}>Báo cáo</button></div>
    {mode === "decisions" && <Card title="Nhật ký Toàn quyền" eyebrow="50 QUYẾT SÁCH GẦN NHẤT"><div className="timeline">{family.decisionLog.slice().reverse().map((decision, index) => <div className="timeline-item" key={`${decision.month}-${index}`}><i /><div><small>Tháng {decision.month}, ngày {decision.day} · {decision.decidedBy}</small><b>{decision.action}</b><p>{decision.reason}</p></div></div>)}</div>{!family.decisionLog.length && <Empty>Chưa có quyết sách.</Empty>}</Card>}
    {mode === "history" && <Card title="Biên niên Phạm gia" eyebrow="ĐẠI SỰ"><div className="timeline history">{state.history.slice(-150).reverse().map(item => <div className="timeline-item" key={item.id}><i /><div><small>Tháng {item.month} · {item.category}</small><b>{item.title}</b><p>{item.description}</p></div></div>)}</div></Card>}
    {mode === "reports" && <div>{reports.length ? reports.map(report => <Card key={report.title} title={report.title} eyebrow="TỔNG KẾT"><ul className="report-list">{report.lines.map(line => <li key={line}>{line}</li>)}</ul></Card>) : <Empty>Chưa có báo cáo advance trong phiên này.</Empty>}</div>}
  </div>;
}

function CharacterDrawer({ state, id, close, run }: { state: GameState; id: CharacterId; close: () => void; run: (command: GameCommand) => Promise<void> }) {
  const person = state.characters[id]; if (!person) return null;
  const family = state.families[state.playerFamilyId]; const benefits = selectCharacterBenefits(state, id);
  const [occupation, setOccupation] = useState<Occupation>(person.occupation ?? "farmer");
  const firstArt = Object.keys(state.martialArts)[0] ?? "";
  return <div className="drawer-backdrop" onMouseDown={event => event.target === event.currentTarget && close()}>
    <aside className="drawer">
      <button className="drawer-close" onClick={close}>×</button>
      <div className={`profile-head ${person.cultivation ? "spirit" : ""}`}><span className="avatar large">{person.cultivation ? "Tiên" : "Võ"}</span><div><small>{person.householdRole === "servant" ? "NHÂN SỰ THUÊ" : `ĐỜI THỨ ${person.identity.generation}`}</small><h2>{nameOf(person)}</h2><p>{ageOf(person, state.clock.totalMonths)} tuổi · {person.identity.gender === "male" ? "Nam" : "Nữ"}</p></div></div>
      <div className="drawer-metrics"><Metric label="Trí" value={format(person.attributes.intelligence, 0)} /><Metric label="Sức" value={format(person.attributes.health, 0)} /><Metric label="Võ" value={format(person.skills.martialArts, 0)} /></div>
      <Card title="Cảnh giới" eyebrow="NĂNG LỰC">
        <div className="detail-pair"><span>Võ đạo</span><b>{MARTIAL_RANK_NAMES[person.martialRank]}</b></div>
        <div className="detail-pair"><span>Tiên đạo</span><b>{person.cultivation ? cultivationName(person) : "Chưa nhập đạo"}</b></div>
        <div className="detail-pair"><span>Cống hiến</span><b>{format(person.contributionPoints)}</b></div>
        {person.servantEmployment && <><div className="detail-pair"><span>Hợp đồng</span><b>{person.servantEmployment.contractKind === "martial_retainer" ? "Võ khách" : "Người hầu"}</b></div><div className="detail-pair"><span>Lương</span><b>{person.servantEmployment.monthlyWage ?? 1}/tháng</b></div></>}
      </Card>
      {benefits && <Card title="Lợi ích cho gia tộc" eyebrow="PAYOFF HIỆN TẠI"><ul className="benefit-list">{benefits.lines.map(line => <li key={line}>{line}</li>)}</ul></Card>}
      {person.cultivation ? <Card title="Điều phối tiên đạo" eyebrow={`${person.cultivation.affiliation === "clan" ? "TẠI GIA" : "TÔNG MÔN"} · ỔN ĐỊNH ${format(person.cultivation.stability)}%`}>
        <label>Nhiệm vụ<select value={person.cultivation.duty} onChange={event => void run({ type: "SET_CULTIVATION_DUTY", characterId: id, duty: event.target.value as CultivationDuty })}>{(Object.keys(DUTY_NAMES) as CultivationDuty[]).map(duty => <option value={duty} key={duty}>{DUTY_NAMES[duty]}</option>)}</select></label>
        <button onClick={() => void run({ type: "START_CULTIVATION_BREAKTHROUGH", characterId: id })}>Bắt đầu phá cảnh</button>
      </Card> : <Card title="Thao tác" eyebrow="PHÂN CÔNG & TU LUYỆN">
        <label>Nghề<select value={occupation} onChange={event => setOccupation(event.target.value as Occupation)}>{(["farmer", "trader", "teacher", "scholar", "physician", "trainer", "artisan"] as Occupation[]).map(item => <option key={item} value={item}>{OCCUPATION_NAMES[item]}</option>)}</select></label>
        <div className="drawer-actions"><button onClick={() => void run({ type: "SET_OCCUPATION", characterId: id, occupation })}>Gán nghề</button><button className="ghost" onClick={() => void run({ type: "START_MARTIAL_BREAKTHROUGH", characterId: id })}>Phá cảnh võ đạo</button><button className="ghost" onClick={() => void run({ type: "SEARCH_MARTIAL_ART", characterId: id })}>Tìm võ học</button>{firstArt && <button className="ghost" onClick={() => void run({ type: "PRACTICE_MARTIAL_ART", characterId: id, martialArtId: firstArt, days: 30 })}>Luyện 30 ngày</button>}</div>
        {family.immortalPath.aptitudeTestingUnlocked && <button className="spirit-button" onClick={() => void run({ type: "TEST_SPIRITUAL_APTITUDE", characterId: id })}>Thử linh căn</button>}
      </Card>}
      <Card title="Gia đình" eyebrow="HUYẾT MẠCH">
        <div className="detail-pair"><span>Cha mẹ</span><b>{person.parents.map(parentId => nameOf(state.characters[parentId])).join(", ") || "—"}</b></div>
        <div className="detail-pair"><span>Phối ngẫu</span><b>{person.spouseIds.map(spouseId => nameOf(state.characters[spouseId])).join(", ") || "—"}</b></div>
        <div className="detail-pair"><span>Con cái</span><b>{person.children.length}</b></div>
      </Card>
    </aside>
  </div>;
}

export function App() {
  const clientRef = useRef<GameClient | null>(null);
  if (!clientRef.current) clientRef.current = new GameClient();
  const client = clientRef.current;
  const [state, setState] = useState<GameState | null>(null); const [tab, setTab] = useState<TabId>("overview");
  const [reports, setReports] = useState<GameReport[]>([]); const [selected, setSelected] = useState<CharacterId>();
  const [busy, setBusy] = useState(false); const [progress, setProgress] = useState<{ completed: number; total: number }>();
  const [error, setError] = useState(""); const [seed, setSeed] = useState("normal-001"); const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    client.onProgress = (completed, total) => setProgress({ completed, total });
    const saved = localStorage.getItem(SAVE_KEY);
    (saved ? client.load(saved) : client.create(seed)).then(result => { setState(result.state); localStorage.setItem(SAVE_KEY, result.save); }).catch((errors: GameError[]) => {
      localStorage.removeItem(SAVE_KEY); setError(errors.map(item => item.message).join(" "));
      return client.create(seed).then(result => setState(result.state));
    });
    return () => client.dispose();
  }, []);

  async function run(command: GameCommand): Promise<void> {
    if (busy) return; setBusy(true); setError(""); setProgress(undefined);
    try {
      const result = await client.command(command); setState(result.state); setReports(result.reports); localStorage.setItem(SAVE_KEY, result.save);
    } catch (errors) {
      const list = errors as GameError[]; setError(list.map(item => item.message).join(" "));
    } finally { setBusy(false); setProgress(undefined); }
  }

  async function newGame(): Promise<void> {
    if (state && !window.confirm("Tạo game mới? Save tự động hiện tại sẽ bị thay thế.")) return;
    setBusy(true); setError("");
    try { const result = await client.create(seed); setState(result.state); setReports([]); localStorage.setItem(SAVE_KEY, result.save); }
    catch (errors) { setError((errors as GameError[]).map(item => item.message).join(" ")); }
    finally { setBusy(false); }
  }

  function exportSave(): void {
    const json = localStorage.getItem(SAVE_KEY); if (!json || !state) return;
    const blob = new Blob([json], { type: "application/json" }); const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = `pham-gia-ky-${state.meta.seed}-y${state.clock.year}.json`; link.click(); URL.revokeObjectURL(url);
  }

  async function importSave(file: File): Promise<void> {
    setBusy(true); setError("");
    try { const result = await client.load(await file.text()); setState(result.state); setReports([]); localStorage.setItem(SAVE_KEY, result.save); }
    catch (errors) { setError((errors as GameError[]).map(item => item.message).join(" ")); }
    finally { setBusy(false); if (importRef.current) importRef.current.value = ""; }
  }

  if (!state) return <div className="boot"><span className="seal">Phạm</span><h1>Đang khai mở gia phả…</h1></div>;
  const summary = selectFamilySummary(state); const family = summary.family;
  const screenProps: ScreenProps = { state, run, selectPerson: setSelected, reports };
  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">P</span><div><b>PHẠM GIA KÝ</b><small>Gia tộc tu tiên ký</small></div></div>
      <nav>{tabs.map(item => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><i>{item.icon}</i><span>{item.label}</span>{item.id === "immortal" && family.immortalPath.visibility >= 65 && <em />}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="mode-chip"><small>QUẢN TRỊ</small><b>{family.governanceMode === "full_autonomy" ? "Toàn quyền" : family.governanceMode === "assisted" ? "Hỗ trợ" : "Thủ công"}</b><span>{family.activeStrategy === "survival" ? "Sinh tồn" : family.activeStrategy === "prosperity" ? "Thương nghiệp" : family.activeStrategy === "education" ? "Giáo dục" : "Võ bị"}</span></div>
        <button className="save-button" onClick={exportSave}>⇩ Xuất save</button>
        <button className="save-button" onClick={() => importRef.current?.click()}>⇧ Nạp save</button>
        <input ref={importRef} hidden type="file" accept=".json,application/json" onChange={event => event.target.files?.[0] && void importSave(event.target.files[0])} />
        <div className="new-game">
          <input value={seed} onChange={event => setSeed(event.target.value)} aria-label="Seed game mới" />
          <button onClick={() => void newGame()}>Tạo game mới</button>
        </div>
      </div>
    </aside>
    <main>
      <header className="topbar">
        <div className="date-block"><small>THIÊN LỊCH</small><b>Năm {state.clock.year}</b><span>Tháng {state.clock.month} · Ngày {state.clock.day}</span></div>
        <div className="top-resources"><span><i>Dân</i><b>{summary.population}</b><small>/{summary.capacity}</small></span><span><i>Lương</i><b>{format(summary.foodMonths)}</b><small>tháng</small></span><span><i>Quỹ</i><b>{format(family.treasury, 0)}</b><small>tiền</small></span><span className="spirit"><i>Linh</i><b>{format(family.spiritFood)}</b><small>linh thực</small></span></div>
        <div className="advance">
          <button disabled={busy || Boolean(state.gameOver)} onClick={() => void run({ type: "ADVANCE_TIME", months: 1 })}>+1 tháng</button>
          <button disabled={busy || Boolean(state.gameOver)} onClick={() => void run({ type: "ADVANCE_TIME", months: 12 })}>+1 năm</button>
          <button className="ghost" disabled={busy || Boolean(state.gameOver)} onClick={() => void run({ type: "ADVANCE_TIME", months: 120 })}>+10 năm</button>
        </div>
      </header>
      {busy && <div className="busy-bar"><i style={{ width: progress ? `${pct(progress.completed, progress.total)}%` : "24%" }} /><span>{progress ? `Đang mô phỏng ${progress.completed}/${progress.total} tháng` : "Đang xử lý quyết sách…"}</span>{progress && <button onClick={() => client.cancel()}>Hủy</button>}</div>}
      {error && <div className="toast error"><span>{error}</span><button onClick={() => setError("")}>×</button></div>}
      {state.gameOver && <div className="toast error"><span>Gia tộc đã tuyệt tự vào tháng {state.gameOver.month}.</span></div>}
      <div className="content">
        {tab === "overview" && <Overview {...screenProps} />}
        {tab === "members" && <Members {...screenProps} />}
        {tab === "economy" && <Economy {...screenProps} />}
        {tab === "martial" && <Martial {...screenProps} />}
        {tab === "immortal" && <Immortal {...screenProps} />}
        {tab === "projects" && <Projects {...screenProps} />}
        {tab === "chronicle" && <Chronicle {...screenProps} />}
      </div>
    </main>
    {selected && <CharacterDrawer state={state} id={selected} close={() => setSelected(undefined)} run={run} />}
  </div>;
}
