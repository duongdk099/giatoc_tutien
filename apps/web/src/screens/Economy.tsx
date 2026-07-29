import { AlertTriangle, BriefcaseBusiness, Coins, Hammer, HeartPulse, Search, Shield, Stethoscope, UsersRound } from "lucide-react";
import { useState } from "react";
import type { ActivityInstance, ActivityInstanceId, ActivityType, CharacterId, CharacterState, EffectDefinition, MartialRank, OutsiderSpecialty, ResourceId } from "../../../../packages/domain-common/src/index.js";
import { MARTIAL_RANK_ORDER, nameOf, selectFamilySummary, selectOccupationCounts } from "../../../../packages/game-read-model/src/index.js";
import { Button, Card, Empty, Field, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";
import { activityLabel, eventDefinitionLabel, martialRankLabel, occupationLabel } from "../../../../packages/i18n/src/index.js";

const activityMinimumCost: Record<ActivityType, number> = { escort_caravan: 10, investigate: 5, hire_outsider: 20 };
const activityDuration: Record<ActivityType, number> = { escort_caravan: 3, investigate: 2, hire_outsider: 1 };
const specialtyKeys: Record<OutsiderSpecialty, string> = { merchant: "economy.specialty.merchant", detective: "economy.specialty.detective", guide: "economy.specialty.guide", martial_trainer: "economy.specialty.martialTrainer" };
const resourceKeys: Record<ResourceId, string> = { treasury: "economy.resource.treasury", food: "economy.resource.food", medicine: "economy.resource.medicine", influence: "economy.resource.influence", information: "economy.resource.information", reputation: "economy.resource.reputation", prestige: "economy.resource.prestige", contribution: "economy.resource.contribution" };
type Translator = (key: string, values?: Record<string, string | number>) => string;

export default function EconomyScreen() {
  const { state, run, status } = useGameSession();
  const { locale, t } = useLocale();
  const [servantPrice, setServantPrice] = useState(5);
  const [retainerRank, setRetainerRank] = useState<MartialRank>("body_tempering");
  const [step, setStep] = useState<"servant" | "retainer">();
  const [activityType, setActivityType] = useState<ActivityType>("escort_caravan");
  const [activityParticipants, setActivityParticipants] = useState<string[]>([]);
  const [activityAssignments, setActivityAssignments] = useState<Record<string, string[]>>({});
  const [activityInvestment, setActivityInvestment] = useState(20);
  const [activityTarget, setActivityTarget] = useState(() => t("economy.defaultTarget"));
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
  const activityBlockReason = validateActivity(activityType, selectedParticipants, activityCost, family.treasury, t);
  const activityPreview = previewActivity(activityType, selectedParticipants, activityCost, t);
  const traders = Object.values(state.characters).filter(person => person.status === "alive" && person.occupation === "trader" && !person.currentActivityId);
  const selectedTrader = state.characters[(sellTraderId || traders[0]?.id) as CharacterId];
  const sellSurplus = Math.max(0, Math.floor(family.food - summary.foodDemand * 6));
  const saleAmount = Math.max(1, Math.floor(sellAmount || 1));
  const saleRevenue = selectedTrader ? previewFoodSale(family.economy?.market.foodPrice ?? 3.6, family.expertise.commerce.level, selectedTrader, saleAmount) : 0;
  const pregnant = Object.values(state.characters).filter(person => person.status === "alive" && person.pregnancy);
  const unhealthy = Object.values(state.characters).filter(person => person.status === "alive" && person.healthConditions.length > 0);
  const labelForActivity = (type: ActivityType) => activityLabel(locale, type);
  const labelForSpecialty = (specialty: OutsiderSpecialty) => t(specialtyKeys[specialty]);
  const descriptionForActivity = (type: ActivityType) => t(`economy.activityDesc.${type === "escort_caravan" ? "escortCaravan" : type === "hire_outsider" ? "hireOutsider" : "investigate"}`);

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
    <ScreenHeader eyebrow={t("economy.eyebrow")} title={t("economy.title")} description={t("economy.description")} />
    <div className="metric-grid">
      <Metric label={t("app.treasury")} value={format(family.treasury, 0)} sub={t("economy.bankruptcyCount", { count: family.economy?.bankruptcyCount ?? 0 })} tone={family.economy?.bankrupt ? "danger" : "gold"} />
      <Metric label={t("app.food")} value={t("economy.foodMonthsValue", { months: format(summary.foodMonths) })} sub={t("economy.foodSub", { food: format(family.food), surplus: format(sellSurplus, 0) })} tone={summary.foodMonths < 6 ? "danger" : ""} />
      <Metric label={t("economy.medicine")} value={format(family.medicine, 0)} sub={t("economy.healthPregnancySub", { unhealthy: unhealthy.length, pregnant: pregnant.length })} />
      <Metric label={t("economy.outsideIncome")} value={format(family.economy?.outsideIncome ?? 0)} sub={t("economy.lastSettlement")} />
      <Metric label={t("economy.foodPrice")} value={format(family.economy?.market.foodPrice ?? 3.6)} sub={t("economy.volatility", { percent: format((family.economy?.market.volatility ?? 0) * 100) })} />
      <Metric label={t("economy.cashFlow")} value={`${format(family.economy?.monthlyIncome ?? 0)} / ${format(family.economy?.monthlyExpenses ?? 0)}`} sub={family.economy?.bankrupt ? t("economy.bankruptLedger") : t("economy.latestLedger")} tone={family.economy?.bankrupt ? "danger" : ""} />
    </div>

    {family.economy?.bankrupt && <Card title={t("economy.bankruptTitle")} eyebrow={t("economy.warning")} tone="danger">
      <div className="bankruptcy-panel"><AlertTriangle /><span><b>{t("economy.bankruptNeed")}</b><small>{t("economy.bankruptHelp")}</small></span></div>
    </Card>}

    <div className="dashboard-grid">
      <Card title={t("economy.marketTitle")} eyebrow={t("economy.marketEyebrow")}>
        <div className="resource-block"><span><HeartPulse /> {t("economy.currentReserve")}</span><b>{t("economy.foodMonthsValue", { months: format(summary.foodMonths) })}</b></div>
        <Progress value={summary.foodMonths} max={24} tone={summary.foodMonths < 6 ? "danger" : ""} label={t("economy.foodReserveLabel")} />
        <div className="detail-list">
          <span><small>{t("economy.monthlyDemand")}</small><b>{t("economy.rationUnit", { value: format(summary.foodDemand) })}</b></span>
          <span><small>{t("economy.currentMarketPrice")}</small><b>{t("economy.moneyUnit", { value: format(family.economy?.market.foodPrice ?? 3.6) })}</b></span>
          <span><small>{t("economy.sixMonthSurplus")}</small><b>{t("economy.rationUnit", { value: format(sellSurplus, 0) })}</b></span>
        </div>
        <div className="market-form">
          <Field label={t("economy.sellTrader")} error={!traders.length ? t("economy.needTrader") : undefined}>
            <select value={selectedTrader?.id ?? ""} onChange={event => setSellTraderId(event.target.value)} disabled={!traders.length}>{traders.map(person => <option key={person.id} value={person.id}>{t("economy.traderOption", { name: nameOf(person), intelligence: format(person.attributes.intelligence, 0), commerce: format(person.skills.commerce, 0) })}</option>)}</select>
          </Field>
          <Field label={t("economy.sellAmount")} hint={t("economy.safeMax", { amount: format(sellSurplus, 0) })}>
            <input type="number" min={1} max={Math.max(1, sellSurplus)} value={sellAmount} onChange={event => setSellAmount(clampNumber(Number(event.target.value), 1, Math.max(1, sellSurplus)))} />
          </Field>
          <Button disabled={busy || !selectedTrader || saleAmount > sellSurplus} onClick={() => selectedTrader && void run({ type: "SELL_FOOD", characterId: selectedTrader.id, amount: saleAmount })}>{t("economy.sellFood")}<small>{t("economy.estimatedRevenue", { amount: format(saleRevenue) })}</small></Button>
        </div>
      </Card>

      <Card title={t("economy.healthTitle")} eyebrow={t("economy.healthEyebrow")}>
        <div className="benefit-strip">
          <span><Stethoscope /><small>{t("economy.conditions")}</small><b>{unhealthy.length}</b></span>
          <span><HeartPulse /><small>{t("economy.medicine")}</small><b>{format(family.medicine, 0)}</b></span>
          <span><UsersRound /><small>{t("economy.pregnancy")}</small><b>{pregnant.length}</b></span>
          <span><Hammer /><small>{t("economy.clinic")}</small><b>{family.projects.clinic}/5</b></span>
        </div>
        <div className="detail-list">
          {unhealthy.slice(0, 4).map(person => <span key={person.id}><small>{nameOf(person)}</small><b>{person.healthConditions.map(condition => `${condition.name ?? condition.id} ${condition.severity}`).join(", ")}</b></span>)}
          {pregnant.slice(0, 4).map(person => <span key={person.id}><small>{nameOf(person)}</small><b>{t("economy.pregnancyProgress", { month: state.clock.totalMonths - person.pregnancy!.conceivedAtMonth + 1 })}</b></span>)}
          {!unhealthy.length && !pregnant.length && <span><small>{t("economy.status")}</small><b>{t("economy.stable")}</b></span>}
        </div>
        <Hint>{t("economy.healthHint")}</Hint>
      </Card>
    </div>

    <Card title={t("economy.newActivityTitle")} eyebrow={t("economy.newActivityEyebrow")}>
      <div className="activity-planner">
        <div className="activity-type-grid">{(["escort_caravan", "investigate", "hire_outsider"] as ActivityType[]).map(type => <button key={type} className={activityType === type ? "active" : ""} onClick={() => { setActivityType(type); setActivityInvestment(activityMinimumCost[type]); }}>
          {type === "escort_caravan" ? <Shield /> : type === "investigate" ? <Search /> : <UsersRound />}
          <span><b>{labelForActivity(type)}</b><small>{descriptionForActivity(type)}</small></span>
        </button>)}</div>
        <div className="activity-config">
          <Field label={t("economy.investment")} hint={t("economy.investmentHint", { min: activityMinimumCost[activityType] })}>
            <input type="number" min={0} max={500} value={activityInvestment} onChange={event => setActivityInvestment(clampNumber(Number(event.target.value), 0, 500))} />
          </Field>
          {activityType === "hire_outsider" ? <Field label={t("economy.specialty")}>
            <select value={activitySpecialty} onChange={event => setActivitySpecialty(event.target.value as OutsiderSpecialty)}>{(Object.keys(specialtyKeys) as OutsiderSpecialty[]).map(id => <option key={id} value={id}>{labelForSpecialty(id)}</option>)}</select>
          </Field> : <Field label={activityType === "escort_caravan" ? t("economy.escortRoute") : t("economy.investigationTarget")} hint={t("economy.targetHint")}>
            <input value={activityTarget} onChange={event => setActivityTarget(event.target.value)} />
          </Field>}
          <div className="activity-summary"><span><small>{t("economy.duration")}</small><b>{t("economy.foodMonthsValue", { months: activityDuration[activityType] })}</b></span><span><small>{t("economy.actualCost")}</small><b>{t("economy.moneyUnit", { value: format(activityCost, 0) })}</b></span><span><small>{t("economy.estimate")}</small><b>{activityPreview}</b></span></div>
        </div>
      </div>
      <ParticipantPicker people={available} selected={activityParticipants} onToggle={toggleNewParticipant} activityType={activityType} t={t} />
      {activityBlockReason ? <Hint tone="warning">{activityBlockReason}</Hint> : <Hint tone="success">{t("economy.activityValid", { count: selectedParticipants.length })}</Hint>}
      <Button disabled={busy || Boolean(activityBlockReason)} onClick={startActivity}>{t("economy.startActivity", { activity: labelForActivity(activityType) })}</Button>
    </Card>

    <Card title={t("economy.activeTitle")} eyebrow={t("economy.activeEyebrow")}>
      {!activeActivities.length ? <Empty title={t("economy.noActiveTitle")}>{t("economy.noActiveBody")}</Empty> : <div className="active-activity-list">{activeActivities.map(activity => {
        const assignment = activityAssignments[activity.id] ?? activity.participantIds.map(String);
        const assignedPeople = assignment.map(id => state.characters[id as CharacterId]).filter(Boolean);
        const assignBlockReason = validateActivity(activity.type, assignedPeople, activity.investment, family.treasury, t, true);
        return <article className="active-activity-card" key={activity.id}>
          <header><span><b>{labelForActivity(activity.type)}</b><small>{String(activity.context.target ?? (activity.context.specialty ? labelForSpecialty(activity.context.specialty as OutsiderSpecialty) : undefined) ?? t("economy.noTarget"))} · {t("economy.moneyUnit", { value: format(activity.investment, 0) })}</small></span><strong>{format(activity.progress * 100, 0)}%</strong></header>
          <Progress value={activity.progress} max={1} label={t("economy.progressOf", { activity: labelForActivity(activity.type) })} />
          <div className="activity-summary"><span><small>{t("economy.startedAt")}</small><b>{t("economy.monthAt", { month: activity.startedAtMonth })}</b></span><span><small>{t("economy.expectedAt")}</small><b>{t("economy.monthAt", { month: activity.expectedCompletionMonth })}</b></span><span><small>{t("economy.currentParticipants")}</small><b>{activity.participantIds.map(id => nameOf(state.characters[id])).join(", ")}</b></span></div>
          <ParticipantPicker people={Object.values(state.characters).filter(person => person.status === "alive" && (!person.currentActivityId || person.currentActivityId === activity.id))} selected={assignment} onToggle={id => toggleAssignment(activity, id)} activityType={activity.type} t={t} />
          {assignBlockReason && <small className="blocked-reason">{assignBlockReason}</small>}
          <div className="button-row"><Button variant="secondary" disabled={busy || Boolean(assignBlockReason)} onClick={() => void run({ type: "ASSIGN_ACTIVITY", activityId: activity.id as ActivityInstanceId, participantIds: assignment.map(id => id as CharacterId) })}>{t("economy.saveAssignment")}</Button><Button variant="danger" disabled={busy} onClick={() => void run({ type: "CANCEL_ACTIVITY", activityId: activity.id as ActivityInstanceId })}>{t("common.cancel")}<small>{t("economy.cancelRefund", { amount: format(cancelRefund(activity), 0) })}</small></Button></div>
        </article>;
      })}</div>}
    </Card>

    <Card title={t("economy.pendingEventsTitle")} eyebrow={t("economy.pendingEventsEyebrow")}>
      {!pendingEvents.length ? <Empty title={t("economy.noPendingEventsTitle")}>{t("economy.noPendingEventsBody")}</Empty> : <div className="pending-event-list">{pendingEvents.map(pending => <article className="pending-event-card" key={pending.id}>
        <header><span><b>{pending.title}</b><small>{eventDefinitionLabel(locale, pending.definitionId)} · {t("event.createdAtMonth", { month: pending.createdAtMonth })}</small></span></header>
        <p>{pending.description}</p>
        <div className="event-choice-grid">{pending.choices.map(choice => <Button key={choice.id} variant="secondary" disabled={busy} onClick={() => void run({ type: "RESOLVE_EVENT", eventId: pending.id, choiceId: choice.id })}><span>{choice.label}<small>{choice.description} {summarizeEffects(choice.effects, t)}</small></span></Button>)}</div>
      </article>)}</div>}
    </Card>

    <Card title={t("economy.laborTitle")} eyebrow={t("economy.laborEyebrow")}>
      <div className="occupation-bars">{Object.entries(counts).map(([id, count]) => <div key={id}><span><b>{id === "unassigned" ? t("economy.internalAffairs") : occupationLabel(locale, id)}</b><small>{count}</small></span><Progress value={count} max={maxOccupation} tone={id === "unassigned" ? "warning" : ""} label={`${id} ${count}`} /></div>)}</div>
      <Hint>{t("economy.mortalLaborHint")}</Hint>
      <div className="button-row"><Button variant="ghost" disabled={busy} onClick={() => void run({ type: "SET_ALL_OCCUPATIONS", occupation: "farmer" })}>{t("economy.assignFarmers")}</Button><Button variant="ghost" disabled={busy} onClick={() => void run({ type: "SET_ALL_OCCUPATIONS", occupation: "trader" })}>{t("economy.assignTraders")}</Button></div>
    </Card>

    <Card title={t("economy.contractTitle")} eyebrow={t("economy.contractEyebrow")}>
      <div className="contract-grid">
        <div className="contract-card"><span className="contract-icon"><UsersRound /></span><div><h3>{t("member.servant")}</h3><p>{t("economy.servantBody")}</p></div><Field label={t("economy.servantPrice")} hint={t("economy.priceRange")}><input type="number" min={1} max={10} value={servantPrice} onChange={event => setServantPrice(clampNumber(Number(event.target.value), 1, 10))} /></Field><Button disabled={busy} onClick={() => setStep("servant")}>{t("economy.hireServantButton")}</Button></div>
        <div className="contract-card"><span className="contract-icon martial"><Shield /></span><div><h3>{t("member.retainer")}</h3><p>{t("economy.retainerBody")}</p></div><Field label={t("economy.rank")}><select value={retainerRank} onChange={event => setRetainerRank(event.target.value as MartialRank)}>{MARTIAL_RANK_ORDER.slice(1, 9).map(rank => <option value={rank} key={rank}>{martialRankLabel(locale, rank)}</option>)}</select></Field><Button variant="secondary" disabled={busy} onClick={() => setStep("retainer")}>{t("economy.viewContract")}</Button></div>
      </div>
      {step === "servant" && <div className="inline-confirm"><strong>{t("economy.confirmServant", { price: servantPrice })}</strong><span>{t("economy.servantContract")}</span><div><Button variant="ghost" onClick={() => setStep(undefined)}>{t("common.cancel")}</Button><Button disabled={busy} onClick={() => { setStep(undefined); void run({ type: "HIRE_SERVANT", price: servantPrice }); }}>{t("economy.confirmHire")}</Button></div></div>}
      {step === "retainer" && <div className="inline-confirm"><strong>{t("economy.confirmRetainer", { rank: martialRankLabel(locale, retainerRank) })}</strong><span>{t("economy.retainerContract")}</span><div><Button variant="ghost" onClick={() => setStep(undefined)}>{t("common.cancel")}</Button><Button disabled={busy} onClick={() => { setStep(undefined); void run({ type: "HIRE_MARTIAL_RETAINER", rank: retainerRank }); }}>{t("economy.signContract")}</Button></div></div>}
    </Card>

    <Card title={t("economy.martialEconomyTitle")} eyebrow={t("economy.martialEconomyEyebrow")}>
      <div className="benefit-strip"><span><BriefcaseBusiness /><small>{t("economy.trainers")}</small><b>{counts.trainer}</b></span><span><Hammer /><small>{t("economy.martialHall")}</small><b>{t("economy.levelValue", { level: `${family.projects.martial_hall}/3` })}</b></span><span><Coins /><small>{t("economy.reputation")}</small><b>{format(family.reputation)}</b></span><span><Coins /><small>{t("economy.marketDemand")}</small><b>{t("economy.moneyPerMonth", { amount: format(30 + family.projects.caravan * 30 + family.branchEstates * 50 + family.reputation * 1.5 + family.projects.martial_hall * 25) })}</b></span></div>
      <p>{t("economy.martialEconomyBody")}</p>
    </Card>
  </div>;
}

function ParticipantPicker({ people, selected, onToggle, activityType, t }: { people: CharacterState[]; selected: string[]; onToggle: (id: string) => void; activityType: ActivityType; t: Translator }) {
  return <div className="participant-picker" role="group" aria-label={t("economy.participantLabel")}>
    {people.map(person => <label key={person.id} className={selected.includes(String(person.id)) ? "selected" : ""}>
      <input type="checkbox" checked={selected.includes(String(person.id))} disabled={!selected.includes(String(person.id)) && selected.length >= 3} onChange={() => onToggle(String(person.id))} />
      <span><b>{nameOf(person)}</b><small>{participantMeta(person, activityType, t)}</small></span>
    </label>)}
    {!people.length && <Empty title={t("economy.noFreePeopleTitle")}>{t("economy.noFreePeopleBody")}</Empty>}
  </div>;
}

function participantMeta(person: CharacterState, type: ActivityType, t: Translator) {
  const healthBurden = person.healthConditions.reduce((sum, condition) => sum + condition.severity, 0);
  const main = type === "escort_caravan"
    ? t("economy.metaEscort", { martial: format(person.skills.martialArts, 0), health: format(person.attributes.health, 0) })
    : type === "investigate"
      ? t("economy.metaInvestigate", { investigation: format(person.skills.investigation, 0), intelligence: format(person.attributes.intelligence, 0) })
      : t("economy.metaHire", { intelligence: format(person.attributes.intelligence, 0), social: format(person.attributes.social, 0) });
  return healthBurden ? t("economy.healthBurden", { main, burden: format(healthBurden, 0) }) : main;
}

function activityScore(person: CharacterState, type: ActivityType) {
  if (type === "escort_caravan") return person.skills.martialArts * 2 + person.attributes.health;
  if (type === "investigate") return person.skills.investigation * 2 + person.attributes.intelligence;
  return person.attributes.intelligence + person.attributes.social + person.skills.commerce;
}

function validateActivity(type: ActivityType, participants: CharacterState[], cost: number, treasury: number, t: Translator, reassignment = false) {
  if (!participants.length) return t("economy.validation.needParticipant");
  if (participants.length > 3) return t("economy.validation.maxThree");
  if (type === "escort_caravan" && participants.every(person => person.skills.martialArts < 20)) return t("economy.validation.escort");
  if (type === "investigate" && participants.every(person => person.skills.investigation < 10)) return t("economy.validation.investigate");
  if (!reassignment && treasury < cost) return t("economy.validation.treasury", { cost: format(cost, 0) });
  return "";
}

function previewActivity(type: ActivityType, participants: CharacterState[], cost: number, t: Translator) {
  if (!participants.length) return t("economy.preview.noParticipants");
  if (type === "escort_caravan") {
    const power = participants.reduce((sum, person) => sum + person.skills.martialArts + person.attributes.health * .25, 0);
    const chance = Math.min(.95, .55 + power / 500 + cost / 500);
    return t("economy.preview.success", { chance: format(chance * 100, 0) });
  }
  if (type === "investigate") {
    const skill = participants.reduce((sum, person) => sum + person.skills.investigation + person.attributes.intelligence * .25, 0);
    const chance = Math.min(.95, .4 + skill / 250 + cost / 300);
    return t("economy.preview.success", { chance: format(chance * 100, 0) });
  }
  return t("economy.preview.reliability", { cost: format(cost, 0) });
}

function previewFoodSale(marketPrice: number, commerceLevel: number, trader: CharacterState, amount: number) {
  const attributeBonus = Math.max(-.35, Math.min(.75, (trader.attributes.intelligence - 50) / 100));
  return amount * marketPrice * (3 / 3.6) * (1 + attributeBonus) * (1 + commerceLevel * .01);
}

function summarizeEffects(effects: EffectDefinition[], t: Translator) {
  if (!effects.length) return "";
  const text = effects.map(effect => {
    if (effect.type === "CHANGE_RESOURCE") {
      const amount = `${effect.amount > 0 ? "+" : ""}${format(effect.amount)}`;
      return `${amount} ${t(resourceKeys[effect.resource])}`;
    }
    if (effect.type === "CHANGE_REPUTATION") {
      const amount = `${effect.amount > 0 ? "+" : ""}${format(effect.amount)}`;
      return t("economy.effect.reputation", { amount });
    }
    if (effect.type === "HEAL_CHARACTER") return t("economy.effect.heal", { amount: format(effect.amount, 0) });
    if (effect.type === "INJURE_CHARACTER") return t("economy.effect.injury", { amount: format(effect.severity, 0) });
    if (effect.type === "CHANGE_CHARACTER_ATTRIBUTE") return `${effect.amount > 0 ? "+" : ""}${format(effect.amount)} ${effect.attribute}`;
    return t("economy.effect.flag");
  }).join(", ");
  return t("economy.effects", { effects: text });
}

function cancelRefund(activity: ActivityInstance) {
  return activity.investment * Math.max(0, .5 - activity.progress * .5);
}

function clampNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}
