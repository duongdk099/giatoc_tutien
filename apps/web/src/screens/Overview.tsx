import { AlertTriangle, ArrowRight, Bot, CircleDollarSign, Home, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { FamilyStrategy, GovernanceMode } from "../../../../packages/domain-common/src/index.js";
import { cultivationName, martialTier, nameOf, selectDashboardModel } from "../../../../packages/game-read-model/src/index.js";
import { Onboarding } from "../components/Onboarding.js";
import { EstateScene } from "../components/ThreeScene.js";
import { Card, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";
import { martialRankLabel } from "../../../../packages/i18n/src/index.js";

export default function OverviewScreen() {
  const { state, run, status, reports, events, lastAdvance } = useGameSession();
  const { locale, t } = useLocale();
  const governanceName: Record<GovernanceMode, string> = { manual: t("app.manual"), assisted: t("app.assisted"), full_autonomy: t("app.fullAutonomy") };
  const strategyName: Record<FamilyStrategy, string> = { survival: t("strategy.survival"), prosperity: t("strategy.prosperity"), education: t("strategy.education"), martial: t("strategy.martial") };
  if (!state) return null;
  const model = selectDashboardModel(state); const { family, guardian } = model;
  const busy = status === "running" || status === "cancelling";
  return <div className="screen">
    <ScreenHeader eyebrow={t("overview.eyebrow")} title={family.name} description={t("overview.description", { year: state.clock.year, month: state.clock.month, leader: nameOf(state.characters[family.leaderId]) })} />
    <Onboarding />
    <EstateScene population={model.population} cultivators={model.cultivators.length} martialTier={model.pillar ? martialTier(model.pillar) : 0}
      housingLevel={family.projects.housing} farmlandLevel={family.projects.farmland} caravanLevel={family.projects.caravan}
      academyLevel={family.projects.academy} trainingGroundLevel={family.projects.training_ground} spiritFieldLevel={family.immortalPath.spiritFieldLevel}
      strategy={family.activeStrategy} month={state.clock.month} day={state.clock.day} foodMonths={model.foodMonths} recentEvents={events}
      residents={model.living.map(person => ({ id: person.id, name: nameOf(person), occupation: person.occupation, martial: person.martialRank !== "ordinary", cultivationDuty: person.cultivation?.duty, unhealthy: person.healthConditions.length > 0 }))}
      busy={busy} onCommand={command => void run(command)} />
    <div className="metric-grid">
      <Metric label={t("overview.population")} value={`${model.population}/${model.capacity}`} sub={t("overview.hired", { count: model.servants.length })} trend={model.trends.population} />
      <Metric label={t("app.treasury")} value={format(family.treasury, 0)} sub={t("overview.wages", { amount: format(model.wages) })} trend={model.trends.treasury} tone="gold" />
      <Metric label={t("overview.foodStore")} value={`${format(model.foodMonths)} ${t("app.month")}`} sub={t("overview.rations", { food: format(family.food), demand: format(model.foodDemand) })} trend={model.trends.foodMonths} tone={model.foodMonths < 6 ? "danger" : ""} />
      <Metric label={t("app.spiritFood")} value={format(family.spiritFood)} sub={t("overview.spiritFieldLevel", { level: family.immortalPath.spiritFieldLevel })} trend={model.trends.spiritFood} tone="spirit" />
    </div>
    <div className="dashboard-grid">
      <Card title={t("overview.recommended")} eyebrow={t("overview.tracked", { count: model.actionCenter.length })} tone="action-center">
        <div className="action-list">{model.actionCenter.map(item => <Link className={`action-item action-item--${item.severity}`} to={item.characterId ? `/clan/members/${item.characterId}` : item.route} key={item.id}>
          {item.severity === "critical" ? <AlertTriangle /> : item.severity === "opportunity" ? <Sparkles /> : <ArrowRight />}
          <span><b>{item.title}</b><small>{item.description}</small></span><ArrowRight />
        </Link>)}</div>
      </Card>
      <Card title={t("overview.lifeline")} eyebrow={t("overview.resourcesDefense")}>
        <div className="resource-block"><span><Home /> {t("overview.capacity")}</span><b>{model.population}/{model.capacity}</b></div>
        <Progress value={model.population} max={model.capacity} label={t("overview.familyCapacity")} />
        <div className="resource-block"><span><CircleDollarSign /> {t("overview.foodReserve")}</span><b>{format(model.foodMonths)} {t("app.month")}</b></div>
        <Progress value={model.foodMonths} max={24} tone={model.foodMonths < 6 ? "danger" : ""} label={t("overview.foodReserve")} />
        <div className="resource-block"><span><ShieldCheck /> {t("overview.immortalPressure")}</span><b>{format(guardian.guardianPower)}/{guardian.threatPower}</b></div>
        <Progress value={guardian.guardianPower} max={Math.max(1, guardian.threatPower)} tone={guardian.deficit ? "danger" : "spirit"} label={t("overview.guardianCapacity")} />
        {guardian.deficit ? <Hint tone="danger">{t("overview.guardianDeficit", { deficit: guardian.deficit, money: guardian.estimatedMoneyLoss, spirit: guardian.estimatedSpiritLoss })}</Hint> : <Hint tone="success">{t("overview.guardianReady")}</Hint>}
      </Card>
    </div>
    <div className="three-grid">
      <Card title={t("overview.martialPillar")} eyebrow={t("overview.strongest")}>
        {model.pillar ? <Link className="person-feature" to={`/clan/members/${model.pillar.id}`}><span className="avatar martial"><ShieldCheck /></span><span><b>{nameOf(model.pillar)}</b><small>{martialRankLabel(locale, model.pillar.martialRank)} · {t("overview.martialPower", { power: format(model.pillar.skills.martialArts) })}</small></span></Link> : <p>{t("overview.noFighter")}</p>}
      </Card>
      <Card title={t("overview.immortalPeak")} eyebrow={t("overview.cultivator")}>
        {model.strongestCultivator ? <Link className="person-feature" to={`/clan/members/${model.strongestCultivator.id}`}><span className="avatar spirit"><Sparkles /></span><span><b>{nameOf(model.strongestCultivator)}</b><small>{cultivationName(model.strongestCultivator)}</small></span></Link> : <Hint>{t("overview.noCultivator")}</Hint>}
      </Card>
      <Card title={t("overview.governance")} eyebrow={t("overview.authorityStrategy")} tone="governance" actions={<Bot />}>
        <div id="governance" className="form-grid">
          <label><span>{t("overview.mode")}</span><select value={family.governanceMode} onChange={event => void run({ type: "SET_GOVERNANCE_MODE", mode: event.target.value as GovernanceMode })}>
            {Object.entries(governanceName).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
          </select></label>
          {family.governanceMode !== "full_autonomy" && <label><span>{t("overview.strategy")}</span><select value={family.activeStrategy} onChange={event => void run({ type: "SET_FAMILY_STRATEGY", strategy: event.target.value as FamilyStrategy })}>
            {Object.entries(strategyName).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
          </select></label>}
        </div>
        {family.governanceMode === "full_autonomy" && <div className="detail-list">
          <span><small>{t("overview.strategy")}</small><b>{strategyName[family.activeStrategy]}</b></span>
          <span><small>{t("overview.strategyLock")}</small><b>{model.autonomy.strategyLockedMonths ? `${model.autonomy.strategyLockedMonths} ${t("app.month")}` : t("overview.changeAvailable")}</b></span>
          <span><small>{t("overview.martialFocus")}</small><b>{nameOf(model.autonomy.martialFocus)}</b></span>
          <span><small>{t("overview.immortalFocus")}</small><b>{nameOf(model.autonomy.cultivationFocus)}</b></span>
        </div>}
      </Card>
    </div>
    <div className="dashboard-grid">
      <Card title={t("overview.recentDecisions")} eyebrow={t("overview.stewardExplanation")}>
        {!family.decisionLog.length ? <Hint>{t("overview.noDecisions")}</Hint> : <div className="timeline">{family.decisionLog.slice(-5).reverse().map((decision, index) => <div className="timeline__item" key={`${decision.month}-${index}`}>
          <i /><span><small>{t("app.month")} {decision.month} · {decision.decidedBy === "leader" ? t("overview.leader") : t("overview.steward")}</small><b>{decision.action}</b><p>{decision.reason}</p></span>
        </div>)}</div>}
      </Card>
      <Card title={reports[0]?.title ?? t("overview.latestReport")} eyebrow={t("overview.afterAdvance")}>
        {reports[0] ? <ul className="report-list">{reports[0].lines.slice(0, 12).map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ul> : lastAdvance ? <Hint>{t("overview.noDetailedReport")}</Hint> : <Hint>{t("overview.advanceForReport")}</Hint>}
        <Link className="text-link" to="/chronicle/reports">{t("overview.openAllReports")} <ArrowRight /></Link>
      </Card>
    </div>
    <Card title={t("overview.longTerm")} eyebrow={t("overview.currentAchievements")}>
      <div className="milestone-row"><span><Users /><small>{t("app.population")}</small><b>{model.population}</b></span><span><ShieldCheck /><small>{t("overview.martialPeak")}</small><b>{t("overview.rank")} {model.pillar ? martialTier(model.pillar) : 0}</b></span><span><Sparkles /><small>{t("overview.cultivator")}</small><b>{model.cultivators.length}</b></span><span><Bot /><small>{t("overview.decisions")}</small><b>{family.decisionLog.length}</b></span></div>
    </Card>
  </div>;
}
