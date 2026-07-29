import { AlertTriangle, CloudRain, Eye, FlaskConical, HandCoins, Leaf, LockKeyhole, MoonStar, Orbit, Search, ShieldCheck, Sparkles, Star, UsersRound, Wheat } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { CharacterId, InvestigationApproach } from "../../../../packages/domain-common/src/index.js";
import { cultivationName, nameOf, selectCultivationCandidates, selectFamilySummary, selectImmortalJourney, selectImmortalRituals } from "../../../../packages/game-read-model/src/index.js";
import { ImmortalSanctumScene } from "../components/ThreeScene.js";
import { Button, Card, Empty, Hint, Metric, Progress, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";

export default function ImmortalScreen() {
  const { state, run, status, events } = useGameSession();
  const { t } = useLocale();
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
  const statusNames: Record<string, string> = { rumor: t("status.rumor"), lead: t("status.lead"), verified: t("status.verified"), false: t("status.false"), expired: t("status.expired"), resolved: t("status.resolved") };
  const approaches: Array<[InvestigationApproach, string]> = [["inquire", t("immortal.investigator")], ["purchase", t("immortal.approachPurchase")], ["track", t("immortal.approachTrack")], ["decode", t("immortal.approachDecode")]];
  const adults = summary.living.filter(person => !person.cultivation && person.identity.birthMonth <= state.clock.totalMonths - 12 * 12);
  const intels = Object.values(state.immortalIntels).filter(intel => intelFilter === "all" || intel.status === intelFilter).slice(-12).reverse();
  return <div className="screen">
    <ScreenHeader eyebrow={t("immortal.eyebrow")} title={t("immortal.title")} description={t("immortal.description")} actions={family.immortalPath.unlocked && <Button variant="spirit" icon={<Leaf />} disabled={busy} onClick={() => void run({ type: "BUILD_SPIRIT_FIELD" })}>{t("immortal.buildSpiritField")}</Button>} />
    <ImmortalSanctumScene unlocked={family.immortalPath.unlocked} cultivators={summary.cultivators.length}
      spiritFieldLevel={family.immortalPath.spiritFieldLevel} visibility={family.immortalPath.visibility} favor={family.immortalPath.favor}
      guardianPower={summary.guardian.guardianPower} threatPower={summary.guardian.threatPower} strongestCultivatorId={summary.strongestCultivator?.id}
      ritualOfficiantId={ritualView.selectedOfficiantId}
      busy={busy} onCommand={command => void run(command)} recentEvents={events} month={state.clock.month} day={state.clock.day} />
    <Card title={t("immortal.pathTitle")} eyebrow={t("immortal.pathEyebrow").toUpperCase()} tone="journey-card">
      <div className="journey-steps">{journey.steps.map((step, index) => <div className={`journey-step ${step.status}`} key={step.label}><i>{step.status === "complete" ? "✓" : step.status === "current" ? index + 1 : <LockKeyhole />}</i><span>{step.label}</span></div>)}</div>
      <Hint tone={journey.currentIndex >= 0 ? "info" : "success"}>{journey.nextAction}</Hint>
    </Card>
    {!family.immortalPath.unlocked && !Object.keys(state.immortalIntels).length && <div className="locked-hero"><Sparkles /><h2>{t("immortal.lockedTitle")}</h2><p>{t("immortal.lockedDescription")}</p></div>}
    <div className="metric-grid">
      <Metric label={t("immortal.favor")} value={format(family.immortalPath.favor)} sub={t("immortal.favorSub")} tone="spirit" />
      <Metric label={t("immortal.visibility")} value={`${format(family.immortalPath.visibility)}/100`} sub={t("immortal.visibilitySub")} tone={summary.guardian.deficit ? "danger" : "spirit"} />
      <Metric label={t("immortal.spiritFood")} value={format(family.spiritFood)} sub={t("immortal.spiritField", { level: family.immortalPath.spiritFieldLevel })} />
      <Metric label={t("immortal.cultivators")} value={summary.cultivators.length} sub={summary.strongestCultivator ? cultivationName(summary.strongestCultivator) : t("immortal.noCultivator")} />
    </div>
    <Card title={t("immortal.duality")} eyebrow={t("immortal.dualityEyebrow").toUpperCase()} tone="realm-duality-card">
      <div className="realm-duality">
        <section className="realm-side mortal">
          <div><Wheat /><span><small>{t("immortal.realmMortal")}</small><b>{t("immortal.realmMortalTitle")}</b></span></div>
          <p>{t("immortal.realmMortalBody")}</p>
          <strong>{format(family.food)} {t("app.food")} · {summary.population} {t("analytics.peopleUnit")}</strong>
        </section>
        <div className="realm-gate"><Orbit /><span>{t("immortal.gate")}</span><small>{t("immortal.gateSub")}</small></div>
        <section className="realm-side immortal">
          <div><Sparkles /><span><small>{t("immortal.realmImmortal")}</small><b>{t("immortal.realmImmortalTitle")}</b></span></div>
          <p>{t("immortal.realmImmortalBody")}</p>
          <strong>{format(family.spiritFood)} {t("app.spiritFood")} · {format(family.immortalPath.visibility)} {t("immortal.visible")}</strong>
        </section>
      </div>
      <div className="ritual-toolbar">
        <label>{t("immortal.officiant")}
          <select aria-label={t("immortal.pickOfficiant")} value={ritualView.selectedOfficiantId ?? ""} onChange={event => setRitualOfficiantId(event.target.value as CharacterId)}>
            {!ritualView.officiants.length && <option value="">{t("immortal.noOfficiant")}</option>}
            {ritualView.officiants.map(person => <option value={person.id} key={person.id}>{nameOf(person)} · {cultivationName(person)} · {format(person.cultivation!.stability)}% {t("immortal.stability")}</option>)}
          </select>
        </label>
        <span>{t("immortal.ritualCooldown")}</span>
      </div>
      <div className="ritual-grid">{ritualView.rituals.map(ritual => {
        const RitualIcon = ritual.ritualId === "veil_heaven" ? MoonStar : ritual.ritualId === "bless_harvest" ? CloudRain : Orbit;
        return <article className={`ritual-card ritual-card--${ritual.ritualId}`} key={ritual.ritualId}>
          <div className="ritual-card__head"><span><RitualIcon /></span><div><small>{ritual.domain}</small><h3>{ritual.name}</h3></div></div>
          <p>{ritual.description}</p>
          <strong className="ritual-payoff">{ritual.payoff}</strong>
          <div className="ritual-costs">
            <span>−{ritual.spiritFoodCost} {t("app.spiritFood")}</span>
            {ritual.favorCost > 0 && <span>−{ritual.favorCost} {t("immortal.favor")}</span>}
            {ritual.visibilityDelta !== 0 && <span className={ritual.visibilityDelta > 0 ? "cost-risk" : "cost-safe"}>{ritual.visibilityDelta > 0 ? "+" : ""}{ritual.visibilityDelta} {t("immortal.visible")}</span>}
          </div>
          <small className="ritual-tradeoff">{ritual.tradeoff}</small>
          <Button variant="spirit" icon={<RitualIcon />} disabled={!ritual.canPerform || busy || !ritualView.selectedOfficiantId}
            onClick={() => ritualView.selectedOfficiantId && void run({ type: "PERFORM_IMMORTAL_RITUAL", ritualId: ritual.ritualId, officiantId: ritualView.selectedOfficiantId })}>
            {t("immortal.performRitual", { name: ritual.name })}
          </Button>
          {ritual.blockReason && <small className="blocked-reason">{ritual.blockReason}</small>}
        </article>;
      })}</div>
    </Card>
    {summary.guardian.threatPower > 0 && <Card title={t("immortal.pressureTitle")} eyebrow={t("immortal.pressureEyebrow")}>
      <div className="guardian-line"><strong>{summary.guardian.threatPower}</strong><span>{t("immortal.pressure")}</span><b>−</b><strong>{format(summary.guardian.guardianPower)}</strong><span>{t("immortal.defense")}</span><b>=</b><strong className={summary.guardian.deficit ? "danger-text" : "success-text"}>{summary.guardian.deficit}</strong><span>{t("immortal.deficit")}</span></div>
      {summary.guardian.deficit ? <Hint tone="danger"><AlertTriangle /> {t("immortal.couldLose", { money: summary.guardian.estimatedMoneyLoss, spirit: summary.guardian.estimatedSpiritLoss })} <Link to="/clan/members?kind=cultivator">{t("immortal.changeDutyHint")}</Link></Hint> : <Hint tone="success">{t("immortal.guardiansEnough")}</Hint>}
    </Card>}
    <div className="dashboard-grid">
      <Card title={t("immortal.intelTitle")} eyebrow={t("immortal.intelEyebrow").toUpperCase()} actions={<select aria-label={t("immortal.filterIntelStatus")} value={intelFilter} onChange={event => setIntelFilter(event.target.value)}><option value="all">{t("immortal.all")}</option>{Object.entries(statusNames).map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select>}>
        {!intels.length ? <Empty title={t("immortal.noMatchingIntel")}>{t("immortal.intelHint")}</Empty> : <div className="intel-list">{intels.map(intel => {
          const investigator = investigators[intel.id]; const approach = approachByIntel[intel.id] ?? "inquire"; const representative = representatives[intel.id]; const contact = contactApproaches[intel.id] ?? "respectful";
          return <article className="intel-card" key={intel.id}><div className="intel-card__head"><span className={`status-pill ${intel.status}`}>{statusNames[intel.status] ?? intel.status}</span><small>{t("immortal.monthsRemaining", { months: Math.max(0, intel.expiresAtMonth - state.clock.totalMonths) })}</small></div><h3>{intel.title}</h3><p>{intel.description}</p><div className="intel-meta"><span><Eye /> {t("immortal.reliability")} {format(intel.reliability * 100)}%</span><span><Star /> {t("immortal.details")} {intel.detailLevel}/4</span><span><HandCoins /> {t("immortal.investigations")} {intel.investigationCount} {t("analytics.peopleUnit")}</span></div>
            {(intel.status === "rumor" || intel.status === "lead") && <div className="intel-form"><select aria-label={t("immortal.chooseInvestigatorHint")} value={investigator ?? ""} onChange={event => setInvestigators(current => ({ ...current, [intel.id]: event.target.value as CharacterId }))}><option value="">{t("immortal.chooseInvestigatorHint")}</option>{adults.slice(0, 40).map(person => <option value={person.id} key={person.id}>{nameOf(person)}</option>)}</select><select aria-label={t("immortal.approach")} value={approach} onChange={event => setApproachByIntel(current => ({ ...current, [intel.id]: event.target.value as InvestigationApproach }))}>{approaches.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select><Button disabled={!investigator || busy} icon={<Search />} onClick={() => investigator && void run({ type: "START_IMMORTAL_INVESTIGATION", intelId: intel.id, investigatorId: investigator, approach, investment: 30 })}>{t("immortal.investigate")}</Button></div>}
            {intel.status === "verified" && <div className="intel-form"><select aria-label={t("immortal.chooseRepresentativeHint")} value={representative ?? ""} onChange={event => setRepresentatives(current => ({ ...current, [intel.id]: event.target.value as CharacterId }))}><option value="">{t("immortal.chooseRepresentativeHint")}</option>{adults.slice(0, 50).map(person => <option value={person.id} key={person.id}>{nameOf(person)}</option>)}</select><select aria-label={t("immortal.contactApproach")} value={contact} onChange={event => setContactApproaches(current => ({ ...current, [intel.id]: event.target.value as typeof contact }))}><option value="respectful">{t("immortal.contactRespectful")}</option><option value="gift">{t("immortal.contactGift")}</option><option value="service">{t("immortal.contactService")}</option></select><Button variant="spirit" disabled={!representative || busy} onClick={() => representative && void run({ type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId: intel.id, representativeId: representative, approach: contact })}>{t("immortal.contact")}</Button></div>}
          </article>;
        })}</div>}
      </Card>
      <Card title={t("immortal.cultivatorCard")} eyebrow={t("immortal.cultivatorEyebrow").toUpperCase()}>
        {!summary.cultivators.length ? <Empty title={t("immortal.noCultivationStarted")}>{t("immortal.findPathHint")}</Empty> : <div className="cultivator-list">{summary.cultivators.map(person => <Link className="cultivator-card" to={`/clan/members/${person.id}`} key={person.id}><span className="avatar spirit"><Sparkles /></span><span><b>{nameOf(person)}</b><small>{cultivationName(person)} · {person.cultivation!.affiliation === "clan" ? t("immortal.clanResident") : t("immortal.sectResident")}</small></span><strong>{format(person.cultivation!.stability)}% {t("immortal.stability")}</strong></Link>)}</div>}
        {summary.cultivators.length > 0 && <Hint><ShieldCheck /> {t("immortal.totalGuardians", { count: summary.cultivators.filter(person => person.cultivation?.duty === "guard").length, power: format(summary.guardian.guardianPower) })}</Hint>}
      </Card>
    </div>
    {family.immortalPath.aptitudeTestingUnlocked && <Card title={t("immortal.spiritSeedling")} eyebrow={t("immortal.seedlingEyebrow").toUpperCase()}>
      <Hint>{t("immortal.testHint")}</Hint>
        <div className="candidate-grid">{candidates.slice(0, 24).map(candidate => <article className="candidate-card" key={candidate.person.id}><Link to={`/clan/members/${candidate.person.id}`}><b>{nameOf(candidate.person)}</b><small>{candidate.person.spiritualAptitudeRevealed ? candidate.aptitudeName : t("immortal.tested")}</small></Link>{!candidate.person.spiritualAptitudeRevealed ? <><Button variant="ghost" disabled={!candidate.canTest || busy} icon={<FlaskConical />} onClick={() => void run({ type: "TEST_SPIRITUAL_APTITUDE", characterId: candidate.person.id })}>{t("immortal.testAptitudeButton")}</Button>{candidate.testBlockReason && <small className="blocked-reason">{candidate.testBlockReason}</small>}</> : candidate.person.spiritualAptitude === "none" ? <Hint tone="warning">{t("immortal.noSpiritAptitude")}</Hint> : <div className="initiation-actions"><Button variant="ghost" disabled={!candidate.clan.canStart || busy} onClick={() => void run({ type: "START_CULTIVATION", characterId: candidate.person.id, affiliation: "clan" })}>{t("immortal.clan")}<small>{candidate.clan.spiritFoodCost} {t("app.spiritFood")}</small></Button><Button variant="spirit" disabled={!candidate.sect.canStart || busy} onClick={() => void run({ type: "START_CULTIVATION", characterId: candidate.person.id, affiliation: "sect" })}>{t("immortal.sect")}<small>{candidate.sect.spiritFoodCost} {t("app.spiritFood")} · {candidate.sect.favorCost} {t("immortal.favor")}</small></Button>{!candidate.clan.canStart && !candidate.sect.canStart && <small className="blocked-reason">{candidate.clan.blockReason} {candidate.sect.blockReason}</small>}</div>}</article>)}</div>
    </Card>}
    {family.immortalPath.unlocked && <Card title={t("immortal.field")} eyebrow={t("immortal.fieldEyebrow").toUpperCase()}><div className="benefit-strip"><span><Leaf /><small>{t("immortal.currentLevel")}</small><b>{family.immortalPath.spiritFieldLevel}/5</b></span><span><FlaskConical /><small>{t("app.spiritFood")}</small><b>{format(family.spiritFood)}</b></span><span><Eye /><small>{t("immortal.visible")}</small><b>{format(family.immortalPath.visibility)}/100</b></span><span><UsersRound /><small>{t("immortal.exploiter")}</small><b>{summary.cultivators.filter(person => person.cultivation?.duty === "spirit_farming").length}</b></span></div></Card>}
  </div>;
}
