import { BookHeart, HeartHandshake, Landmark, ShieldAlert, UserRoundCheck } from "lucide-react";
import { useState } from "react";
import type { CharacterId, DoctrineId, LegacyObjectiveId } from "../../../../packages/domain-common/src/index.js";
import { MARTIAL_RANK_NAMES, nameOf } from "../../../../packages/game-read-model/src/index.js";
import { calculateLegacyScore, DOCTRINES, LEGACY_OBJECTIVES, RUN_ORIGINS } from "../../../../packages/simulation-core/src/index.js";
import { Button, Card, Empty, Field, Hint, Metric, ScreenHeader, format } from "../components/ui.js";
import { useLocale } from "../i18n.js";
import { useGameSession } from "../session/GameSession.js";

const objectiveIds = Object.keys(LEGACY_OBJECTIVES) as LegacyObjectiveId[];
const doctrineIds = Object.keys(DOCTRINES) as DoctrineId[];

export default function LegacyScreen() {
  const { state, run, status } = useGameSession();
  const { t } = useLocale();
  if (!state) return null;
  const family = state.families[state.playerFamilyId]; const busy = status === "running" || status === "cancelling";
  const legacy = calculateLegacyScore(state); const rival = family.rivalClan; const director = family.eventDirector;
  const requests = Object.values(state.characters).filter(person => person.status === "alive" && person.personalRequest?.status === "pending");
  const citizenship = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "servant" && person.servantEmployment?.citizenshipRequestStatus === "pending");
  const teachers = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member" && person.attributes.intelligence >= 40 && person.attributes.health >= 40 && !person.currentActivityId && !person.cultivation);
  const students = Object.values(state.characters).filter(person => person.status === "alive" && person.householdRole === "clan_member" && !person.currentActivityId && !person.cultivation && person.identity.birthMonth > state.clock.totalMonths - 20 * 12);
  return <div className="screen">
    <ScreenHeader eyebrow={t("legacy.eyebrow")} title={t("legacy.title")} description={t("legacy.description")} />
    <div className="metric-grid">
      <Metric label={t("legacy.score")} value={format(legacy.score, 0)} sub={legacy.completed ? t("legacy.completed") : t("legacy.accumulating")} tone="gold" />
      <Metric label={t("legacy.origin")} value={RUN_ORIGINS[family.origin ?? "balanced"].name} sub={t("legacy.originLocked")} />
      <Metric label={t("legacy.rivalPressure")} value={format(rival?.pressure ?? 0, 0)} sub={rival?.name ?? t("legacy.noRival")} tone={(rival?.pressure ?? 0) >= 20 ? "danger" : ""} />
      <Metric label={t("legacy.pendingRequests")} value={requests.length} sub={t("legacy.responseDeadline")} />
    </div>
    <div className="dashboard-grid">
      <Card title={t("legacy.objectiveTitle")} eyebrow={t("legacy.objectiveEyebrow").toUpperCase()} actions={<Landmark />}>
        <p>{LEGACY_OBJECTIVES[family.objective ?? "survive_century"].description}</p>
        <div className="legacy-choice-list">{objectiveIds.map(id => <button className={family.objective === id ? "active" : ""} disabled={busy || family.objective === id} key={id} onClick={() => void run({ type: "SET_LEGACY_OBJECTIVE", objective: id })}><span><b>{LEGACY_OBJECTIVES[id].name}</b><small>{LEGACY_OBJECTIVES[id].description}</small></span>{family.objective === id && <strong>{t("legacy.selected")}</strong>}</button>)}</div>
        <Hint tone={legacy.completed ? "success" : "warning"}>{legacy.lines.join(" ")}</Hint>
      </Card>
      <Card title={t("legacy.doctrineTitle")} eyebrow={t("legacy.doctrineEyebrow").toUpperCase()} actions={<BookHeart />}>
        <div className="legacy-choice-list">{doctrineIds.map(id => {
          const active = family.doctrines?.includes(id) ?? false;
          return <button className={active ? "active" : ""} disabled={busy || (!active && (family.doctrines?.length ?? 0) >= 2)} key={id} onClick={() => void run(active ? { type: "DROP_DOCTRINE", doctrine: id } : { type: "ADOPT_DOCTRINE", doctrine: id })}><span><b>{DOCTRINES[id].name}</b><small>{DOCTRINES[id].description}</small></span><strong>{active ? t("legacy.deselect") : t("legacy.select")}</strong></button>;
        })}</div>
      </Card>
    </div>
    <Card title={t("legacy.rivalTitle")} eyebrow={t("legacy.rivalEyebrow").toUpperCase()} actions={<ShieldAlert />}>
      {!rival ? <Empty title={t("legacy.noRivalTitle")}>{t("legacy.noRivalDescription")}</Empty> : <div className="benefit-strip"><span><ShieldAlert /><small>{t("legacy.noRival")}</small><b>{rival.name}</b></span><span><small>{t("legacy.rivalRelation")}</small><b>{format(rival.relation ?? 0)}</b></span><span><small>{t("legacy.rivalVictories")}</small><b>{rival.victories ?? 0}</b></span><span><small>{t("legacy.rivalConcessions")}</small><b>{rival.concessions ?? 0}</b></span><span><small>{t("legacy.rivalGrudges")}</small><b>{rival.grudges ?? 0}</b></span></div>}
      {director && <p className="muted">{t("legacy.eventRhythm")}: nguy cơ {director.threatClock} · cơ hội {director.opportunityClock} · đà tâm nguyện {director.requestMomentum ?? 0}. Các clock này chỉ tạo content qua tháng, không phải lựa chọn trực tiếp.</p>}
    </Card>
    <div className="dashboard-grid">
      <Card title={t("legacy.requestsTitle")} eyebrow={t("legacy.requestsEyebrow").toUpperCase()} actions={<HeartHandshake />}>
        {!requests.length ? <Empty title={t("legacy.noRequestsTitle")}>{t("legacy.noRequestsDescription")}</Empty> : <div className="request-list">{requests.map(person => {
          const request = person.personalRequest!;
          return <article key={request.id}><header><span><b>{nameOf(person)}</b><small>{request.title} · còn {Math.max(0, request.expiresAtMonth - state.clock.totalMonths)} tháng</small></span><strong>{MARTIAL_RANK_NAMES[person.martialRank]}</strong></header><p>{request.description}</p><small>{t("legacy.loyalty")} {format(person.attributes.loyalty, 0)} · {t("legacy.stress")} {format(person.stress ?? 0, 0)}</small><div className="button-row"><Button disabled={busy} onClick={() => void run({ type: "RESPOND_CHARACTER_REQUEST", characterId: person.id, support: true })}>{t("legacy.support")}</Button><Button variant="danger" disabled={busy} onClick={() => void run({ type: "RESPOND_CHARACTER_REQUEST", characterId: person.id, support: false })}>{t("legacy.reject")}</Button></div></article>;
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
  const { t } = useLocale();
  const teaching = state ? state.teachingAssignments : [];
  return <Card title={t("legacy.teachingTitle")} eyebrow={t("legacy.teachingEyebrow").toUpperCase()} actions={<UserRoundCheck />}>
    <Field label={t("legacy.tutor")}><select value={teacherId} onChange={event => setTeacherId(event.target.value as CharacterId)}><option value="">{t("legacy.tutor")}</option>{teachers.map(person => <option key={person.id} value={person.id}>{person.identity.familyName} {person.identity.firstName}</option>)}</select></Field>
    <Field label={t("legacy.student")}><select value={studentId} onChange={event => setStudentId(event.target.value as CharacterId)}><option value="">{t("legacy.student")}</option>{students.map(person => <option key={person.id} value={person.id}>{person.identity.familyName} {person.identity.firstName}</option>)}</select></Field>
    <Button disabled={busy || !teacherId || !studentId} onClick={() => void onRun({ type: "START_TEACHING", teacherId: teacherId as CharacterId, studentId: studentId as CharacterId })}>{t("legacy.startTeaching")}</Button>
    {teaching.length > 0 && <div className="request-list">{teaching.map(item => <div key={item.studentId}><b>{state ? nameOf(state.characters[item.studentId]) : item.studentId}</b><small> đang học với {state ? nameOf(state.characters[item.teacherId]) : item.teacherId}</small><Button variant="ghost" disabled={busy} onClick={() => void onRun({ type: "STOP_TEACHING", studentId: item.studentId })}>{t("legacy.stopTeaching")}</Button></div>)}</div>}
    <hr />
    {!citizenship.length ? <small className="muted">{t("legacy.serveApply")}</small> : <div className="request-list">{citizenship.map(person => <div key={person.id}><b>{person.identity.familyName} {person.identity.firstName}</b><div className="button-row"><Button disabled={busy} onClick={() => void onRun({ type: "DECIDE_SERVANT_CITIZENSHIP", characterId: person.id, accept: true })}>{t("legacy.acceptClan")}</Button><Button variant="danger" disabled={busy} onClick={() => void onRun({ type: "DECIDE_SERVANT_CITIZENSHIP", characterId: person.id, accept: false })}>{t("legacy.decline")}</Button></div></div>)}</div>}
  </Card>;
}
