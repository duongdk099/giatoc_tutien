import { BookOpen, Compass, Crown, Dumbbell, Search, Shield, Sparkles, Swords } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import type { CharacterId } from "../../../../packages/domain-common/src/index.js";
import { MARTIAL_RANK_ORDER, nameOf, selectFamilySummary } from "../../../../packages/game-read-model/src/index.js";
import { martialRankLabel } from "../../../../packages/i18n/src/index.js";
import { MartialArenaScene } from "../components/ThreeScene.js";
import { Button, Card, Empty, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";

export default function MartialScreen() {
  const { state, run, status, events } = useGameSession();
  const { locale, t } = useLocale();
  if (!state) return null;
  const summary = selectFamilySummary(state); const family = summary.family; const busy = status === "running" || status === "cancelling";
  const fighters = [...summary.living].filter(person => person.martialRank !== "ordinary").sort((a, b) => MARTIAL_RANK_ORDER.indexOf(b.martialRank) - MARTIAL_RANK_ORDER.indexOf(a.martialRank) || b.skills.martialArts - a.skills.martialArts);
  const [practiceId, setPracticeId] = useState<CharacterId | "">(""); const [practiceArt, setPracticeArt] = useState(""); const [practiceDays, setPracticeDays] = useState(30);
  const currentTier = summary.pillar ? MARTIAL_RANK_ORDER.indexOf(summary.pillar.martialRank) : 0; const historicTier = MARTIAL_RANK_ORDER.indexOf(family.lineage.highestMartialRank);
  const active = fighters.filter(person => person.martialRetreat || person.martialSearch || person.martialJourney);
  return <div className="screen">
    <ScreenHeader eyebrow={t("martialScreen.eyebrow")} title={t("martialScreen.title")} description={t("martialScreen.description")} actions={<Link className="button button--secondary" to="/management/projects"><Shield />{t("martialScreen.openProjects")}</Link>} />
    <MartialArenaScene fighters={fighters.length} currentTier={currentTier} hallLevel={family.projects.martial_hall}
      trainingGroundLevel={family.projects.training_ground} activeActivities={active.length} reputation={family.reputation}
      month={state.clock.month} day={state.clock.day} recentEvents={events} primaryFighterId={summary.pillar?.id} busy={busy} onCommand={command => void run(command)} />
    <div className="metric-grid">
      <Metric label={t("martialScreen.currentPeak")} value={summary.pillar ? martialRankLabel(locale, summary.pillar.martialRank) : "—"} sub={summary.pillar ? nameOf(summary.pillar) : t("martialScreen.noFighter")} />
      <Metric label={t("martialScreen.historicalPeak")} value={martialRankLabel(locale, family.lineage.highestMartialRank)} sub={t("martialScreen.permanentLegacy")} tone="gold" />
      <Metric label={t("martialScreen.hall")} value={t("martialScreen.level", { level: family.projects.martial_hall, max: 3 })} sub={t("martialScreen.hallSub")} />
      <Metric label={t("martialScreen.manuals")} value={Object.keys(state.martialArts).length} sub={t("martialScreen.manualsSub")} />
    </div>
    <Card title={t("martialScreen.ladder")} eyebrow={t("martialScreen.legacyProgress").toUpperCase()}>
      <div className="rank-ladder">{MARTIAL_RANK_ORDER.map((rank, index) => <div className={`${index <= currentTier ? "current" : ""} ${index <= historicTier ? "heritage" : ""}`} key={rank}><i>{index <= currentTier ? "✓" : index + 1}</i><span>{martialRankLabel(locale, rank)}</span></div>)}</div>
      <Progress value={currentTier} max={MARTIAL_RANK_ORDER.length - 1} tone="gold" label={t("martialScreen.progressLabel")} />
      <small className="legend"><span className="legend__current" /> {t("martialScreen.currentLegend")} <span className="legend__heritage" /> {t("martialScreen.heritageLegend")}</small>
    </Card>
    <div className="dashboard-grid">
      <Card title={t("martialScreen.leadingFighters")} eyebrow={`${fighters.length} ${t("member.martial").toLocaleLowerCase()}`} actions={<Link className="text-link" to="/clan/members?kind=martial">{t("martialScreen.all")}</Link>}>
        {!fighters.length ? <Empty title={t("martialScreen.noFighter")}>{t("martialScreen.emptyFighters")}</Empty> : <div className="rank-list">{fighters.slice(0, 12).map((person, index) => <Link to={`/clan/members/${person.id}`} key={person.id}><i>{index + 1}</i><span><b>{nameOf(person)}</b><small>{t("martialScreen.stats", { martial: format(person.skills.martialArts, 0), health: format(person.attributes.health, 0) })}</small></span><strong>{martialRankLabel(locale, person.martialRank)}</strong></Link>)}</div>}
      </Card>
    <Card title={t("martialScreen.library")} eyebrow={t("martialScreen.manuals").toUpperCase()}>
        <div className="manual-list">{Object.values(state.martialArts).map(art => <article key={art.id}><span className="manual-icon"><BookOpen /></span><div><b>{art.name}</b><small>{art.difficulty} · {art.heritage ?? t("martialScreen.manualFallback")}</small><p>{art.description}</p></div></article>)}</div>
      </Card>
    </div>
    <Card title={t("martialScreen.practice")} eyebrow={t("martialScreen.practiceEyebrow").toUpperCase()}>
      <div className="new-game-form"><label>{t("martialScreen.practitioner")}<select value={practiceId} onChange={event => setPracticeId(event.target.value as CharacterId)}><option value="">{t("martialScreen.pickPerson")}</option>{summary.living.filter(person => !person.currentActivityId && !person.martialRetreat && !person.martialJourney && person.status === "alive").map(person => <option value={person.id} key={person.id}>{nameOf(person)} · {t("stat.martial")} {format(person.skills.martialArts, 0)}</option>)}</select></label><label>{t("martialScreen.manual")}<select value={practiceArt} onChange={event => setPracticeArt(event.target.value)}><option value="">{t("martialScreen.pickManual")}</option>{Object.values(state.martialArts).map(art => <option value={art.id} key={art.id}>{art.name} · {art.difficulty}</option>)}</select></label><label>{t("martialScreen.days")}<input type="number" min={1} max={365} value={practiceDays} onChange={event => setPracticeDays(Math.max(1, Math.min(365, Number(event.target.value) || 1)))} /></label><Button disabled={busy || !practiceId || !practiceArt} onClick={() => practiceId && practiceArt && void run({ type: "PRACTICE_MARTIAL_ART", characterId: practiceId, martialArtId: practiceArt, days: practiceDays })}>{t("martialScreen.practiceButton")}</Button></div>
    </Card>
    <Card title={t("martialScreen.active")} eyebrow={t("martialScreen.activeEyebrow").toUpperCase()} actions={<Compass />}>
      {!active.length ? <Empty title={t("martialScreen.emptyActiveTitle")}>{t("martialScreen.emptyActive")}</Empty> : <div className="activity-grid">{active.slice(0, 12).map(person => <Link to={`/clan/members/${person.id}`} key={person.id}><span className="activity-icon">{person.martialRetreat ? <Dumbbell /> : person.martialSearch ? <Search /> : <Sparkles />}</span><b>{nameOf(person)}</b><small>{person.martialRetreat ? t("martialScreen.retreatStatus", { rank: martialRankLabel(locale, person.martialRetreat.targetRank), days: person.martialRetreat.remainingDays }) : person.martialSearch ? t("martialScreen.searchStatus", { days: person.martialSearch.remainingDays }) : t("martialScreen.journeyStatus", { days: person.martialJourney!.remainingDays })}</small></Link>)}</div>}
    </Card>
    <Card title={t("martialScreen.economic")} eyebrow={t("martialScreen.economicEyebrow").toUpperCase()}>
      <div className="benefit-strip"><span><Crown /><small>{t("martialScreen.pillar")}</small><b>{summary.pillar ? nameOf(summary.pillar) : "—"}</b></span><span><Swords /><small>{t("martialScreen.trainers")}</small><b>{summary.living.filter(person => person.occupation === "trainer").length}</b></span><span><Shield /><small>{t("martialScreen.guardians")}</small><b>{summary.guardian.guardianPower}</b></span><span><Sparkles /><small>{t("martialScreen.reputation")}</small><b>{format(family.reputation)}</b></span></div>
      <p>{t("martialScreen.economicNote")}</p>
      <Button variant="ghost" disabled={busy} onClick={() => summary.pillar && void run({ type: "SEARCH_MARTIAL_ART", characterId: summary.pillar.id })}>{t("martialScreen.searchForPillar")}</Button>
    </Card>
  </div>;
}
