import { BookHeart, HeartHandshake, Landmark, ShieldAlert, UserRoundCheck } from "lucide-react";
import { useState } from "react";
import type { CharacterId, DoctrineId, LegacyObjectiveId } from "../../../../packages/domain-common/src/index.js";
import { MARTIAL_RANK_NAMES, nameOf } from "../../../../packages/game-read-model/src/index.js";
import { calculateLegacyScore, DOCTRINES, LEGACY_OBJECTIVES, RUN_ORIGINS } from "../../../../packages/simulation-core/src/index.js";
import { Button, Card, Empty, Field, Hint, Metric, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

const objectiveIds = Object.keys(LEGACY_OBJECTIVES) as LegacyObjectiveId[];
const doctrineIds = Object.keys(DOCTRINES) as DoctrineId[];

export default function LegacyScreen() {
  const { state, run, status } = useGameSession();
  if (!state) return null;
  const family = state.families[state.playerFamilyId]; const busy = status === "running" || status === "cancelling";
  const legacy = calculateLegacyScore(state); const rival = family.rivalClan; const director = family.eventDirector;
  const requests = Object.values(state.characters).filter(person => person.status === "alive" && person.personalRequest?.status === "pending");
  const citizenship = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant" && person.servantEmployment?.citizenshipRequestStatus === "pending");
  const teachers = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member" && person.attributes.intelligence >= 40 && person.attributes.health >= 40 && !person.currentActivityId && !person.cultivation);
  const students = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member" && !person.currentActivityId && !person.cultivation && person.identity.birthMonth > state.clock.totalMonths - 20 * 12);
  return <div className="screen">
    <ScreenHeader eyebrow="Bản sắc run & gia phong" title="Truyền thừa" description="Mục tiêu, doctrine, đối thủ và lời hứa với từng người cùng tạo nên một run có lịch sử riêng." />
    <div className="metric-grid">
      <Metric label="Legacy score" value={format(legacy.score, 0)} sub={legacy.completed ? "Mục tiêu đã hoàn thành" : "Đang tích lũy"} tone="gold" />
      <Metric label="Khởi nguyên" value={RUN_ORIGINS[family.origin ?? "balanced"].name} sub="Không thể đổi giữa run" />
      <Metric label="Áp lực rival" value={format(rival?.pressure ?? 0, 0)} sub={rival?.name ?? "Chưa có đối thủ"} tone={(rival?.pressure ?? 0) >= 20 ? "danger" : ""} />
      <Metric label="Tâm nguyện chờ" value={requests.length} sub="Cần phản hồi trước hạn" />
    </div>
    <div className="dashboard-grid">
      <Card title="Mục tiêu truyền thừa" eyebrow="LEGACY OBJECTIVE" actions={<Landmark />}>
        <p>{LEGACY_OBJECTIVES[family.objective ?? "survive_century"].description}</p>
        <div className="legacy-choice-list">{objectiveIds.map(id => <button className={family.objective === id ? "active" : ""} disabled={busy || family.objective === id} key={id} onClick={() => void run({ type: "SET_LEGACY_OBJECTIVE", objective: id })}><span><b>{LEGACY_OBJECTIVES[id].name}</b><small>{LEGACY_OBJECTIVES[id].description}</small></span>{family.objective === id && <strong>Đang chọn</strong>}</button>)}</div>
        <Hint tone={legacy.completed ? "success" : "warning"}>{legacy.lines.join(" ")}</Hint>
      </Card>
      <Card title="Gia phong (Doctrine)" eyebrow="TỐI ĐA HAI" actions={<BookHeart />}>
        <div className="legacy-choice-list">{doctrineIds.map(id => {
          const active = family.doctrines?.includes(id) ?? false;
          return <button className={active ? "active" : ""} disabled={busy || (!active && (family.doctrines?.length ?? 0) >= 2)} key={id} onClick={() => void run(active ? { type: "DROP_DOCTRINE", doctrine: id } : { type: "ADOPT_DOCTRINE", doctrine: id })}><span><b>{DOCTRINES[id].name}</b><small>{DOCTRINES[id].description}</small></span><strong>{active ? "Bỏ" : "Chọn"}</strong></button>;
        })}</div>
      </Card>
    </div>
    <Card title="Rival & nhịp biến cố" eyebrow="KÝ ỨC PERSIST" actions={<ShieldAlert />}>
      {!rival ? <Empty title="Chưa có rival">Run này chưa khởi tạo quan hệ đối địch.</Empty> : <div className="benefit-strip"><span><ShieldAlert /><small>Đối thủ</small><b>{rival.name}</b></span><span><small>Quan hệ</small><b>{format(rival.relation ?? 0)}</b></span><span><small>Thắng tỷ võ</small><b>{rival.victories ?? 0}</b></span><span><small>Nhún nhường</small><b>{rival.concessions ?? 0}</b></span><span><small>Oán</small><b>{rival.grudges ?? 0}</b></span></div>}
      {director && <p className="muted">Nhịp hiện tại: nguy cơ {director.threatClock} · cơ hội {director.opportunityClock} · đà tâm nguyện {director.requestMomentum ?? 0}. Các clock này chỉ tạo content qua tháng, không phải lựa chọn trực tiếp.</p>}
    </Card>
    <div className="dashboard-grid">
      <Card title="Tâm nguyện nhân vật" eyebrow="PHẢN HỒI CÓ HẬU QUẢ" actions={<HeartHandshake />}>
        {!requests.length ? <Empty title="Không có tâm nguyện đang chờ">Event director sẽ sinh tâm nguyện theo chí hướng, stress và doctrine khi thời gian trôi.</Empty> : <div className="request-list">{requests.map(person => {
          const request = person.personalRequest!;
          return <article key={request.id}><header><span><b>{nameOf(person)}</b><small>{request.title} · còn {Math.max(0, request.expiresAtMonth - state.clock.totalMonths)} tháng</small></span><strong>{MARTIAL_RANK_NAMES[person.martialRank]}</strong></header><p>{request.description}</p><small>Loyalty {format(person.attributes.loyalty, 0)} · Stress {format(person.stress ?? 0, 0)}</small><div className="button-row"><Button disabled={busy} onClick={() => void run({ type: "RESPOND_CHARACTER_REQUEST", characterId: person.id, support: true })}>Ủng hộ</Button><Button variant="danger" disabled={busy} onClick={() => void run({ type: "RESPOND_CHARACTER_REQUEST", characterId: person.id, support: false })}>Bác bỏ</Button></div></article>;
        })}</div>}
      </Card>
      <TeachingAndCitizenship teachers={teachers} students={students} citizenship={citizenship} busy={busy} onRun={run} />
    </div>
  </div>;
}

function TeachingAndCitizenship({ teachers, students, citizenship, busy, onRun }: { teachers: Array<{ id: CharacterId; identity: { firstName: string; familyName: string }; skills: { literacy: number; martialArts: number } }>; students: Array<{ id: CharacterId; identity: { firstName: string; familyName: string }; workLearning: unknown }>; citizenship: Array<{ id: CharacterId; identity: { firstName: string; familyName: string } }>; busy: boolean; onRun: ReturnType<typeof useGameSession>["run"] }) {
  const [teacherId, setTeacherId] = useState<CharacterId | "">(teachers[0]?.id ?? "");
  const [studentId, setStudentId] = useState<CharacterId | "">(students[0]?.id ?? "");
  const { state } = useGameSession();
  const teaching = state ? state.teachingAssignments : [];
  return <Card title="Gia học & nhập tộc" eyebrow="COMMAND CLI CÒN LẠI" actions={<UserRoundCheck />}>
    <Field label="Gia sư"><select value={teacherId} onChange={event => setTeacherId(event.target.value as CharacterId)}><option value="">Chọn gia sư</option>{teachers.map(person => <option key={person.id} value={person.id}>{person.identity.familyName} {person.identity.firstName}</option>)}</select></Field>
    <Field label="Học trò"><select value={studentId} onChange={event => setStudentId(event.target.value as CharacterId)}><option value="">Chọn học trò</option>{students.map(person => <option key={person.id} value={person.id}>{person.identity.familyName} {person.identity.firstName}</option>)}</select></Field>
    <Button disabled={busy || !teacherId || !studentId} onClick={() => void onRun({ type: "START_TEACHING", teacherId: teacherId as CharacterId, studentId: studentId as CharacterId })}>Bắt đầu dạy</Button>
    {teaching.length > 0 && <div className="request-list">{teaching.map(item => <div key={item.studentId}><b>{state ? nameOf(state.characters[item.studentId]) : item.studentId}</b><small> đang học với {state ? nameOf(state.characters[item.teacherId]) : item.teacherId}</small><Button variant="ghost" disabled={busy} onClick={() => void onRun({ type: "STOP_TEACHING", studentId: item.studentId })}>Dừng dạy</Button></div>)}</div>}
    <hr />
    {!citizenship.length ? <small className="muted">Không có người hầu nào đang xin nhập tộc.</small> : <div className="request-list">{citizenship.map(person => <div key={person.id}><b>{person.identity.familyName} {person.identity.firstName}</b><div className="button-row"><Button disabled={busy} onClick={() => void onRun({ type: "DECIDE_SERVANT_CITIZENSHIP", characterId: person.id, accept: true })}>Nhận vào tộc</Button><Button variant="danger" disabled={busy} onClick={() => void onRun({ type: "DECIDE_SERVANT_CITIZENSHIP", characterId: person.id, accept: false })}>Từ chối</Button></div></div>)}</div>}
  </Card>;
}
