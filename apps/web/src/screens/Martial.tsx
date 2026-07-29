import { BookOpen, Compass, Crown, Dumbbell, Search, Shield, Sparkles, Swords } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import type { CharacterId } from "../../../../packages/domain-common/src/index.js";
import { MARTIAL_RANK_NAMES, MARTIAL_RANK_ORDER, nameOf, selectFamilySummary } from "../../../../packages/game-read-model/src/index.js";
import { MartialArenaScene } from "../components/ThreeScene.js";
import { Button, Card, Empty, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

export default function MartialScreen() {
  const { state, run, status, events } = useGameSession();
  if (!state) return null;
  const summary = selectFamilySummary(state); const family = summary.family; const busy = status === "running" || status === "cancelling";
  const fighters = [...summary.living].filter(person => person.martialRank !== "ordinary").sort((a, b) => MARTIAL_RANK_ORDER.indexOf(b.martialRank) - MARTIAL_RANK_ORDER.indexOf(a.martialRank) || b.skills.martialArts - a.skills.martialArts);
  const [practiceId, setPracticeId] = useState<CharacterId | "">(""); const [practiceArt, setPracticeArt] = useState(""); const [practiceDays, setPracticeDays] = useState(30);
  const currentTier = summary.pillar ? MARTIAL_RANK_ORDER.indexOf(summary.pillar.martialRank) : 0; const historicTier = MARTIAL_RANK_ORDER.indexOf(family.lineage.highestMartialRank);
  const active = fighters.filter(person => person.martialRetreat || person.martialSearch || person.martialJourney);
  return <div className="screen">
    <ScreenHeader eyebrow="Võ mạch truyền thừa" title="Võ đạo" description="Nuôi một trụ cột đủ mạnh, truyền kỹ nghệ cho hậu bối và biến võ lực thành cơ nghiệp." actions={<Link className="button button--secondary" to="/management/projects"><Shield />Mở công trình võ học</Link>} />
    <MartialArenaScene fighters={fighters.length} currentTier={currentTier} hallLevel={family.projects.martial_hall}
      trainingGroundLevel={family.projects.training_ground} activeActivities={active.length} reputation={family.reputation}
      month={state.clock.month} day={state.clock.day} recentEvents={events} primaryFighterId={summary.pillar?.id} busy={busy} onCommand={command => void run(command)} />
    <div className="metric-grid">
      <Metric label="Đỉnh hiện tại" value={summary.pillar ? MARTIAL_RANK_NAMES[summary.pillar.martialRank] : "—"} sub={summary.pillar ? nameOf(summary.pillar) : "Chưa có võ giả"} />
      <Metric label="Đỉnh lịch sử" value={MARTIAL_RANK_NAMES[family.lineage.highestMartialRank]} sub="Truyền thừa vĩnh viễn" tone="gold" />
      <Metric label="Võ đường" value={`Cấp ${family.projects.martial_hall}/3`} sub="Nguồn thu và danh tiếng" />
      <Metric label="Bí kíp" value={Object.keys(state.martialArts).length} sub="Đang lưu trong gia phả" />
    </div>
    <Card title="Ladder võ đạo" eyebrow="TIẾN TRÌNH TRUYỀN THỪA">
      <div className="rank-ladder">{MARTIAL_RANK_ORDER.map((rank, index) => <div className={`${index <= currentTier ? "current" : ""} ${index <= historicTier ? "heritage" : ""}`} key={rank}><i>{index <= currentTier ? "✓" : index + 1}</i><span>{MARTIAL_RANK_NAMES[rank]}</span></div>)}</div>
      <Progress value={currentTier} max={MARTIAL_RANK_ORDER.length - 1} tone="gold" label="Tiến trình võ đạo hiện tại" />
      <small className="legend"><span className="legend__current" /> Đỉnh hiện tại <span className="legend__heritage" /> Đã từng đạt trong huyết mạch</small>
    </Card>
    <div className="dashboard-grid">
      <Card title="Cường giả dẫn đầu" eyebrow={`${fighters.length} võ giả`} actions={<Link className="text-link" to="/clan/members?kind=martial">Xem toàn bộ</Link>}>
        {!fighters.length ? <Empty title="Chưa có võ giả">Thử phân công luyện võ hoặc xây Võ trường.</Empty> : <div className="rank-list">{fighters.slice(0, 12).map((person, index) => <Link to={`/clan/members/${person.id}`} key={person.id}><i>{index + 1}</i><span><b>{nameOf(person)}</b><small>Võ {format(person.skills.martialArts, 0)} · Sức {format(person.attributes.health, 0)}</small></span><strong>{MARTIAL_RANK_NAMES[person.martialRank]}</strong></Link>)}</div>}
      </Card>
    <Card title="Tàng thư võ học" eyebrow="BÍ KÍP">
        <div className="manual-list">{Object.values(state.martialArts).map(art => <article key={art.id}><span className="manual-icon"><BookOpen /></span><div><b>{art.name}</b><small>{art.difficulty} · {art.heritage ?? "Cơ sở"}</small><p>{art.description}</p></div></article>)}</div>
      </Card>
    </div>
    <Card title="Thực hành võ học" eyebrow="LUYỆN THEO NGÀY · CLI PARITY">
      <div className="new-game-form"><label>Người luyện<select value={practiceId} onChange={event => setPracticeId(event.target.value as CharacterId)}><option value="">Chọn người</option>{summary.living.filter(person => !person.currentActivityId && !person.martialRetreat && !person.martialJourney && person.status === "alive").map(person => <option value={person.id} key={person.id}>{nameOf(person)} · Võ {format(person.skills.martialArts, 0)}</option>)}</select></label><label>Bí kíp<select value={practiceArt} onChange={event => setPracticeArt(event.target.value)}><option value="">Chọn võ học</option>{Object.values(state.martialArts).map(art => <option value={art.id} key={art.id}>{art.name} · {art.difficulty}</option>)}</select></label><label>Số ngày<input type="number" min={1} max={365} value={practiceDays} onChange={event => setPracticeDays(Math.max(1, Math.min(365, Number(event.target.value) || 1)))} /></label><Button disabled={busy || !practiceId || !practiceArt} onClick={() => practiceId && practiceArt && void run({ type: "PRACTICE_MARTIAL_ART", characterId: practiceId, martialArtId: practiceArt, days: practiceDays })}>Thực hành</Button></div>
    </Card>
    <Card title="Đang hành động" eyebrow="BẾ QUAN & LỊCH LUYỆN" actions={<Compass />}>
      {!active.length ? <Empty title="Không có hoạt động dài ngày">Chọn nhân vật để bắt đầu phá cảnh, tìm võ học hoặc Cầu đạo.</Empty> : <div className="activity-grid">{active.slice(0, 12).map(person => <Link to={`/clan/members/${person.id}`} key={person.id}><span className="activity-icon">{person.martialRetreat ? <Dumbbell /> : person.martialSearch ? <Search /> : <Sparkles />}</span><b>{nameOf(person)}</b><small>{person.martialRetreat ? `Bế quan → ${MARTIAL_RANK_NAMES[person.martialRetreat.targetRank]} · ${person.martialRetreat.remainingDays} ngày` : person.martialSearch ? `Tìm võ học · ${person.martialSearch.remainingDays} ngày` : `Cầu đạo · ${person.martialJourney!.remainingDays} ngày`}</small></Link>)}</div>}
    </Card>
    <Card title="Võ lực có thể khai thác" eyebrow="CƠ HỘI KINH TẾ">
      <div className="benefit-strip"><span><Crown /><small>Trụ cột</small><b>{summary.pillar ? nameOf(summary.pillar) : "—"}</b></span><span><Swords /><small>Võ sư</small><b>{summary.living.filter(person => person.occupation === "trainer").length}</b></span><span><Shield /><small>Trấn thủ</small><b>{summary.guardian.guardianPower}</b></span><span><Sparkles /><small>Danh tiếng</small><b>{format(family.reputation)}</b></span></div>
      <p>Võ đường, hộ viện và bảo tiêu có doanh thu bị giới hạn bởi cầu thị trường; đừng hy sinh quỹ lương thực chỉ để tăng cảnh giới.</p>
      <Button variant="ghost" disabled={busy} onClick={() => summary.pillar && void run({ type: "SEARCH_MARTIAL_ART", characterId: summary.pillar.id })}>Tìm võ học cho trụ cột</Button>
    </Card>
  </div>;
}
