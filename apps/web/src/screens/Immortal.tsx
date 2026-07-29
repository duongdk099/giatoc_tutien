import { AlertTriangle, CloudRain, Eye, FlaskConical, HandCoins, Leaf, LockKeyhole, MoonStar, Orbit, Search, ShieldCheck, Sparkles, Star, UsersRound, Wheat } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { CharacterId, InvestigationApproach } from "../../../../packages/domain-common/src/index.js";
import { cultivationName, nameOf, selectCultivationCandidates, selectFamilySummary, selectImmortalJourney, selectImmortalRituals } from "../../../../packages/game-read-model/src/index.js";
import { ImmortalSanctumScene } from "../components/ThreeScene.js";
import { Button, Card, Empty, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

const statusNames: Record<string, string> = { rumor: "Tin đồn", lead: "Đang điều tra", verified: "Đã xác thực", false: "Tin giả", expired: "Hết hạn", resolved: "Đã xử lý" };
const approaches: Array<[InvestigationApproach, string]> = [["inquire", "Dò hỏi"], ["purchase", "Mua tin"], ["track", "Lần dấu"], ["decode", "Giải mã"]];

export default function ImmortalScreen() {
  const { state, run, status, events } = useGameSession();
  const [investigators, setInvestigators] = useState<Record<string, CharacterId | undefined>>({});
  const [approachByIntel, setApproachByIntel] = useState<Record<string, InvestigationApproach>>({});
  const [representatives, setRepresentatives] = useState<Record<string, CharacterId | undefined>>({});
  const [contactApproaches, setContactApproaches] = useState<Record<string, "respectful" | "gift" | "service">>({});
  const [intelFilter, setIntelFilter] = useState("all");
  const [ritualOfficiantId, setRitualOfficiantId] = useState<CharacterId | undefined>();
  const summary = state ? selectFamilySummary(state) : undefined;
  const journey = state ? selectImmortalJourney(state) : undefined;
  const candidates = useMemo(() => state ? selectCultivationCandidates(state) : [], [state]);
  const ritualView = useMemo(() => state ? selectImmortalRituals(state, ritualOfficiantId) : undefined, [state, ritualOfficiantId]);
  if (!state || !summary || !journey || !ritualView) return null;
  const family = summary.family; const busy = status === "running" || status === "cancelling";
  const adults = summary.living.filter(person => !person.cultivation && person.identity.birthMonth <= state.clock.totalMonths - 12 * 12);
  const intels = Object.values(state.immortalIntels).filter(intel => intelFilter === "all" || intel.status === intelFilter).slice(-12).reverse();
  return <div className="screen">
    <ScreenHeader eyebrow="Tiên duyên & truyền thừa" title="Tiên đạo" description="Tu sĩ không chỉ là võ giả dùng tài nguyên khác: họ bẻ thiên cơ, can thiệp xuống phàm giới và phải trả giá bằng hiển lộ." actions={family.immortalPath.unlocked && <Button variant="spirit" icon={<Leaf />} disabled={busy} onClick={() => void run({ type: "BUILD_SPIRIT_FIELD" })}>Nâng linh điền</Button>} />
    <ImmortalSanctumScene unlocked={family.immortalPath.unlocked} cultivators={summary.cultivators.length}
      spiritFieldLevel={family.immortalPath.spiritFieldLevel} visibility={family.immortalPath.visibility} favor={family.immortalPath.favor}
      guardianPower={summary.guardian.guardianPower} threatPower={summary.guardian.threatPower} strongestCultivatorId={summary.strongestCultivator?.id}
      ritualOfficiantId={ritualView.selectedOfficiantId}
      busy={busy} onCommand={command => void run(command)} recentEvents={events} month={state.clock.month} day={state.clock.day} />
    <Card title="Con đường nhập đạo" eyebrow="BƯỚC TIẾP THEO" tone="journey-card">
      <div className="journey-steps">{journey.steps.map((step, index) => <div className={`journey-step ${step.status}`} key={step.label}><i>{step.status === "complete" ? "✓" : step.status === "current" ? index + 1 : <LockKeyhole />}</i><span>{step.label}</span></div>)}</div>
      <Hint tone={journey.currentIndex >= 0 ? "info" : "success"}>{journey.nextAction}</Hint>
    </Card>
    {!family.immortalPath.unlocked && !Object.keys(state.immortalIntels).length && <div className="locked-hero"><Sparkles /><h2>Tiên môn chưa mở</h2><p>Thương nghiệp, học thuật, giang hồ hoặc đức vận sẽ dần hé lộ tiên tung sau năm thứ mười.</p></div>}
    <div className="metric-grid">
      <Metric label="Favor" value={format(family.immortalPath.favor)} sub="Tín nhiệm tông môn" tone="spirit" />
      <Metric label="Visibility" value={`${format(family.immortalPath.visibility)}/100`} sub="Càng cao càng dễ gặp áp lực" tone={summary.guardian.deficit ? "danger" : "spirit"} />
      <Metric label="Linh thực" value={format(family.spiritFood)} sub={`Cấp điền ${family.immortalPath.spiritFieldLevel}/5`} />
      <Metric label="Tu sĩ" value={summary.cultivators.length} sub={summary.strongestCultivator ? cultivationName(summary.strongestCultivator) : "Chưa có"} />
    </div>
    <Card title="Tiên phàm lưỡng giới" eyebrow="HAI VÒNG CHƠI · MỘT GIA TỘC" tone="realm-duality-card">
      <div className="realm-duality">
        <section className="realm-side mortal">
          <div><Wheat /><span><small>PHÀM GIỚI</small><b>Sinh kế & quy mô</b></span></div>
          <p>Lương thực nuôi dân, dân tạo tiền và xây cơ nghiệp. Sức mạnh đến từ số đông, nghề nghiệp và võ bị.</p>
          <strong>{format(family.food)} lương · {summary.population} người</strong>
        </section>
        <div className="realm-gate"><Orbit /><span>Nghi thức</span><small>đổi tài nguyên giữa hai giới</small></div>
        <section className="realm-side immortal">
          <div><Sparkles /><span><small>TIÊN VỰC</small><b>Thiên cơ & truyền thừa</b></span></div>
          <p>Linh thực nuôi số ít tu sĩ. Mỗi lần vượt quy luật đều tạo hiển lộ, kéo theo chú ý và ngoại áp.</p>
          <strong>{format(family.spiritFood)} linh thực · {format(family.immortalPath.visibility)} hiển lộ</strong>
        </section>
      </div>
      <div className="ritual-toolbar">
        <label>Chủ lễ
          <select aria-label="Chọn tu sĩ chủ lễ" value={ritualView.selectedOfficiantId ?? ""} onChange={event => setRitualOfficiantId(event.target.value as CharacterId)}>
            {!ritualView.officiants.length && <option value="">Chưa có tu sĩ tại gia</option>}
            {ritualView.officiants.map(person => <option value={person.id} key={person.id}>{nameOf(person)} · {cultivationName(person)} · {format(person.cultivation!.stability)}% ổn định</option>)}
          </select>
        </label>
        <span>Đạo đàn chung hồi sau 3 tháng; chọn sai thời điểm có thể khiến cả nhánh tiên đạo thiếu linh thực.</span>
      </div>
      <div className="ritual-grid">{ritualView.rituals.map(ritual => {
        const RitualIcon = ritual.ritualId === "veil_heaven" ? MoonStar : ritual.ritualId === "bless_harvest" ? CloudRain : Orbit;
        return <article className={`ritual-card ritual-card--${ritual.ritualId}`} key={ritual.ritualId}>
          <div className="ritual-card__head"><span><RitualIcon /></span><div><small>{ritual.domain}</small><h3>{ritual.name}</h3></div></div>
          <p>{ritual.description}</p>
          <strong className="ritual-payoff">{ritual.payoff}</strong>
          <div className="ritual-costs">
            <span>−{ritual.spiritFoodCost} linh thực</span>
            {ritual.favorCost > 0 && <span>−{ritual.favorCost} favor</span>}
            {ritual.visibilityDelta !== 0 && <span className={ritual.visibilityDelta > 0 ? "cost-risk" : "cost-safe"}>{ritual.visibilityDelta > 0 ? "+" : ""}{ritual.visibilityDelta} hiển lộ</span>}
          </div>
          <small className="ritual-tradeoff">{ritual.tradeoff}</small>
          <Button variant="spirit" icon={<RitualIcon />} disabled={!ritual.canPerform || busy || !ritualView.selectedOfficiantId}
            onClick={() => ritualView.selectedOfficiantId && void run({ type: "PERFORM_IMMORTAL_RITUAL", ritualId: ritual.ritualId, officiantId: ritualView.selectedOfficiantId })}>
            Cử hành {ritual.name}
          </Button>
          {ritual.blockReason && <small className="blocked-reason">{ritual.blockReason}</small>}
        </article>;
      })}</div>
    </Card>
    {summary.guardian.threatPower > 0 && <Card title="Áp lực tiên đạo" eyebrow="PHÒNG THỦ">
      <div className="guardian-line"><strong>{summary.guardian.threatPower}</strong><span>Áp lực</span><b>−</b><strong>{format(summary.guardian.guardianPower)}</strong><span>Trấn thủ</span><b>=</b><strong className={summary.guardian.deficit ? "danger-text" : "success-text"}>{summary.guardian.deficit}</strong><span>Thiếu</span></div>
      {summary.guardian.deficit ? <Hint tone="danger"><AlertTriangle /> Có thể mất {summary.guardian.estimatedMoneyLoss} tiền và {summary.guardian.estimatedSpiritLoss} linh thực. <Link to="/clan/members?kind=cultivator">Xem người có thể đổi duty.</Link></Hint> : <Hint tone="success">Guardian hiện tại đủ sức đẩy lui áp lực dự kiến.</Hint>}
    </Card>}
    <div className="dashboard-grid">
      <Card title="Tin tiên" eyebrow="ĐIỀU TRA & TIẾP XÚC" actions={<select aria-label="Lọc trạng thái tin" value={intelFilter} onChange={event => setIntelFilter(event.target.value)}><option value="all">Tất cả</option>{Object.entries(statusNames).map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select>}>
        {!intels.length ? <Empty title="Chưa có tin phù hợp">Advance và phát triển gia tộc để mở thêm cơ duyên.</Empty> : <div className="intel-list">{intels.map(intel => {
          const investigator = investigators[intel.id]; const approach = approachByIntel[intel.id] ?? "inquire"; const representative = representatives[intel.id]; const contact = contactApproaches[intel.id] ?? "respectful";
          return <article className="intel-card" key={intel.id}><div className="intel-card__head"><span className={`status-pill ${intel.status}`}>{statusNames[intel.status] ?? intel.status}</span><small>Còn {Math.max(0, intel.expiresAtMonth - state.clock.totalMonths)} tháng</small></div><h3>{intel.title}</h3><p>{intel.description}</p><div className="intel-meta"><span><Eye /> Tin cậy {format(intel.reliability * 100)}%</span><span><Star /> Chi tiết {intel.detailLevel}/4</span><span><HandCoins /> Đã điều tra {intel.investigationCount} lần</span></div>
            {(intel.status === "rumor" || intel.status === "lead") && <div className="intel-form"><select aria-label={`Người điều tra cho ${intel.title}`} value={investigator ?? ""} onChange={event => setInvestigators(current => ({ ...current, [intel.id]: event.target.value as CharacterId }))}><option value="">Chọn người điều tra</option>{adults.slice(0, 40).map(person => <option value={person.id} key={person.id}>{nameOf(person)}</option>)}</select><select aria-label={`Cách điều tra cho ${intel.title}`} value={approach} onChange={event => setApproachByIntel(current => ({ ...current, [intel.id]: event.target.value as InvestigationApproach }))}>{approaches.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select><Button disabled={!investigator || busy} icon={<Search />} onClick={() => investigator && void run({ type: "START_IMMORTAL_INVESTIGATION", intelId: intel.id, investigatorId: investigator, approach, investment: 30 })}>Điều tra · 30 tiền</Button></div>}
            {intel.status === "verified" && <div className="intel-form"><select aria-label={`Đại diện cho ${intel.title}`} value={representative ?? ""} onChange={event => setRepresentatives(current => ({ ...current, [intel.id]: event.target.value as CharacterId }))}><option value="">Chọn đại diện</option>{adults.slice(0, 50).map(person => <option value={person.id} key={person.id}>{nameOf(person)}</option>)}</select><select aria-label={`Cách tiếp xúc cho ${intel.title}`} value={contact} onChange={event => setContactApproaches(current => ({ ...current, [intel.id]: event.target.value as typeof contact }))}><option value="respectful">Cung kính · miễn phí</option><option value="gift">Tặng lễ · 100 tiền</option><option value="service">Phụng sự · thực lực</option></select><Button variant="spirit" disabled={!representative || busy} onClick={() => representative && void run({ type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId: intel.id, representativeId: representative, approach: contact })}>Tiếp xúc</Button></div>}
          </article>;
        })}</div>}
      </Card>
      <Card title="Người tu hành" eyebrow="NHIỆM VỤ & PAYOFF">
        {!summary.cultivators.length ? <Empty title="Chưa có người nhập đạo">Hoàn thành lộ trình bên trái để tìm người khai linh.</Empty> : <div className="cultivator-list">{summary.cultivators.map(person => <Link className="cultivator-card" to={`/clan/members/${person.id}`} key={person.id}><span className="avatar spirit"><Sparkles /></span><span><b>{nameOf(person)}</b><small>{cultivationName(person)} · {person.cultivation!.affiliation === "clan" ? "Tại gia" : "Tông môn"}</small></span><strong>{format(person.cultivation!.stability)}% ổn định</strong></Link>)}</div>}
        {summary.cultivators.length > 0 && <Hint><ShieldCheck /> Có {summary.cultivators.filter(person => person.cultivation?.duty === "guard").length} tu sĩ đang trấn thủ, tổng {format(summary.guardian.guardianPower)} sức mạnh bảo hộ.</Hint>}
      </Card>
    </div>
    {family.immortalPath.aptitudeTestingUnlocked && <Card title="Linh căn trong tộc" eyebrow="TUYỂN MẦM TIÊN">
      <Hint>Mỗi lần thử tốn 1 linh thực. Chỉ khai linh khi đã thấy rõ chi phí và lý do khóa của cả hai con đường.</Hint>
      <div className="candidate-grid">{candidates.slice(0, 24).map(candidate => <article className="candidate-card" key={candidate.person.id}><Link to={`/clan/members/${candidate.person.id}`}><b>{nameOf(candidate.person)}</b><small>{candidate.person.spiritualAptitudeRevealed ? candidate.aptitudeName : "Chưa thử linh căn"}</small></Link>{!candidate.person.spiritualAptitudeRevealed ? <><Button variant="ghost" disabled={!candidate.canTest || busy} icon={<FlaskConical />} onClick={() => void run({ type: "TEST_SPIRITUAL_APTITUDE", characterId: candidate.person.id })}>Thử căn · 1 linh thực</Button>{candidate.testBlockReason && <small className="blocked-reason">{candidate.testBlockReason}</small>}</> : candidate.person.spiritualAptitude === "none" ? <Hint tone="warning">Không có linh căn để khai linh.</Hint> : <div className="initiation-actions"><Button variant="ghost" disabled={!candidate.clan.canStart || busy} onClick={() => void run({ type: "START_CULTIVATION", characterId: candidate.person.id, affiliation: "clan" })}>Tại gia<small>{candidate.clan.spiritFoodCost} linh thực</small></Button><Button variant="spirit" disabled={!candidate.sect.canStart || busy} onClick={() => void run({ type: "START_CULTIVATION", characterId: candidate.person.id, affiliation: "sect" })}>Tông môn<small>{candidate.sect.spiritFoodCost} linh thực · {candidate.sect.favorCost} favor</small></Button>{!candidate.clan.canStart && !candidate.sect.canStart && <small className="blocked-reason">{candidate.clan.blockReason} {candidate.sect.blockReason}</small>}</div>}</article>)}</div>
    </Card>}
    {family.immortalPath.unlocked && <Card title="Linh điền" eyebrow="NỀN KINH TẾ TIÊN ĐẠO"><div className="benefit-strip"><span><Leaf /><small>Cấp hiện tại</small><b>{family.immortalPath.spiritFieldLevel}/5</b></span><span><FlaskConical /><small>Linh thực</small><b>{format(family.spiritFood)}</b></span><span><Eye /><small>Hiển lộ</small><b>{format(family.immortalPath.visibility)}/100</b></span><span><UsersRound /><small>Người khai thác</small><b>{summary.cultivators.filter(person => person.cultivation?.duty === "spirit_farming").length}</b></span></div></Card>}
  </div>;
}
