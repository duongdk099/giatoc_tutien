import { Activity, BookOpen, BriefcaseBusiness, Compass, Dumbbell, Footprints, HeartPulse, MapPinned, MessageCircleMore, Search, Sparkles, UserRound } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import type { PersonalActionType } from "../../../../packages/domain-common/src/index.js";
import { cultivationName, MARTIAL_RANK_NAMES, PERSONAL_ACTION_NAMES, selectPersonalLife } from "../../../../packages/game-read-model/src/index.js";
import { Button, Card, Empty, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { ThreeLifeDiorama } from "../components/ThreeScene.js";
import { martialRankLabel } from "../../../../packages/i18n/src/index.js";
import { useLocale } from "../i18n.js";
import { useGameSession } from "../session/GameSession.js";

const actionIcons: Record<PersonalActionType, typeof Activity> = {
  work: BriefcaseBusiness, martial_training: Dumbbell, cultivate: Sparkles, socialize: MessageCircleMore,
  investigate: Search, travel: Footprints, rest: HeartPulse,
};

export default function PersonalLifeScreen() {
  const { state, run, status, events } = useGameSession();
  const { t, locale } = useLocale();
  const navigate = useNavigate();
  if (!state) return null;
  const life = selectPersonalLife(state);
  if (!life) return <Navigate to="/clan/members" replace />;
  const busy = status === "running" || status === "cancelling";
  const action = life.action;
  const leave = async () => {
    const result = await run({ type: "LEAVE_CHARACTER" });
    if (result?.state.perspective.mode === "family") navigate("/overview");
  };
  return <div className="screen personal-life">
    <ScreenHeader eyebrow={t("personallife.eyebrow")} title={life.person.identity.familyName + " " + life.person.identity.firstName}
      description={t("personallife.description", { day: state.clock.totalDays + 1, region: life.region.name })}
      actions={<Button variant="ghost" disabled={!life.canLeave || busy} onClick={() => void leave()}><UserRound />{t("personallife.returnClan")}</Button>} />
    <div className="metric-grid">
      <Metric label={t("personallife.location")} value={life.region.name} sub={`Nguy hiểm ${life.region.danger}/5`} tone="gold" />
      <Metric label={t("personallife.martialPath")} value={martialRankLabel(locale, life.person.martialRank)} sub={`Võ ${format(life.person.skills.martialArts, 0)}`} />
      <Metric label={t("personallife.immortalPath")} value={cultivationName(life.person)} sub={life.person.cultivation ? `Ổn định ${format(life.person.cultivation.stability, 0)}` : "Chưa nhập đạo"} tone={life.person.cultivation ? "spirit" : ""} />
      <Metric label={t("personallife.contribution")} value={format(life.person.contributionPoints)} sub="Điểm cá nhân hiện có" />
    </div>

    <Card title={t("personallife.personalScene")} eyebrow={`${life.region.name.toUpperCase()} · ${t("personallife.viewpoint").toUpperCase()}`}>
      <ThreeLifeDiorama region={life.region} person={life.person} action={action} month={state.clock.month} day={state.clock.day}
        recentEvents={events} busy={busy} onAction={selectedAction => void run({ type: "START_PERSONAL_ACTION", action: selectedAction })} />
      <Hint>Ánh sáng đổi theo thiên lịch; linh khí và màu hào quang phản ánh đạo lộ hoặc hành động hiện tại.</Hint>
    </Card>

    {life.pendingEvent && <Card title={life.pendingEvent.title} eyebrow={t("personallife.nowEvent").toUpperCase()} tone="danger">
      <div className="personal-event">
        <BookOpen />
        <p>{life.pendingEvent.description}</p>
        <div className="personal-event__choices">{life.pendingEvent.choices.map(choice =>
          <Button key={choice.id} variant={choice.id === "accept" || choice.id === "fight" || choice.id === "follow" || choice.id === "mediate" || choice.id === "invest" ? "primary" : "ghost"}
            disabled={busy} onClick={() => void run({ type: "RESPOND_PERSONAL_EVENT", choiceId: choice.id })}>
            <span><b>{choice.label}</b><small>{choice.description}</small></span>
          </Button>)}</div>
      </div>
    </Card>}

    {action && <Card title={PERSONAL_ACTION_NAMES[action.type]} eyebrow={t("personallife.currentAction").toUpperCase()} actions={<div className="button-row"><span className="status-pill verified">{action.remainingDays} ngày còn lại</span><Button variant="ghost" disabled={busy} onClick={() => void run({ type: "CANCEL_PERSONAL_ACTION" })}>{t("personallife.cancel")}</Button></div>}>
      <div className="personal-action-progress">
        {(() => { const Icon = actionIcons[action.type]; return <Icon />; })()}
        <div><b>{action.type === "travel" ? `Đang đi tới ${state.world.regions.find(region => region.id === action.targetRegionId)?.name}` : PERSONAL_ACTION_NAMES[action.type]}</b>
          <small>Đã qua {action.totalDays - action.remainingDays}/{action.totalDays} ngày</small>
          <Progress value={action.totalDays - action.remainingDays} max={action.totalDays} tone={action.type === "cultivate" ? "spirit" : ""} label={t("personallife.progress")} /></div>
      </div>
      <Hint>Tiến thời gian theo ngày ở thanh trên. Mô phỏng sẽ tự dừng nếu một biến cố cần lựa chọn xuất hiện.</Hint>
    </Card>}

    <div className="dashboard-grid">
      <Card title={t("personallife.chooseAction")} eyebrow={t("personallife.personalAction").toUpperCase()}>
        <div className="personal-action-grid">{life.actions.map(item => {
          const Icon = actionIcons[item.type];
          return <button className="personal-action-card" key={item.type} disabled={!item.enabled || busy} onClick={() => void run({ type: "START_PERSONAL_ACTION", action: item.type })}>
            <Icon /><span><b>{item.label}</b><small>{item.days} ngày · {item.description}</small>{item.blockedReason && <em>{item.blockedReason}</em>}</span>
          </button>;
        })}</div>
      </Card>
      <Card title={t("personallife.travelWorld")} eyebrow="BẢN ĐỒ HÀNH TRÌNH">
        <p className="personal-location"><MapPinned /> {t("personallife.whereAmI", { region: life.region.name })}<small>{life.region.description}</small></p>
        <div className="travel-list">{life.travelRegions.map(region => <button key={region.id} disabled={!region.enabled || busy}
          onClick={() => void run({ type: "START_PERSONAL_ACTION", action: "travel", targetRegionId: region.id })}>
            <Compass /><span><b>{region.name}</b><small>{region.days} ngày · Nguy hiểm {region.danger}/5 · Phồn thịnh {region.prosperity}/5</small></span>
          </button>)}</div>
      </Card>
    </div>

    <Card title={t("personallife.journal")} eyebrow={t("personallife.recentEntries").toUpperCase()}>
      {!life.journal.length ? <Empty title={t("personallife.noJournal")}>{t("personallife.startStory")}</Empty> :
        <div className="personal-journal">{life.journal.map(item => <article className={item.outcome} key={item.id}>
          <span><Activity /></span><div><small>Ngày {item.day + 1}</small><b>{item.title}</b><p>{item.description}</p></div>
        </article>)}</div>}
    </Card>
  </div>;
}
