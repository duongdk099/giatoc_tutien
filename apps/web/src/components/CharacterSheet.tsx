import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { Briefcase, Dna, Footprints, Shield, Sparkles, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { CharacterId, CultivationDuty, Occupation } from "../../../../packages/domain-common/src/index.js";
import { martialTier, nameOf, selectCharacterProfile } from "../../../../packages/game-read-model/src/index.js";
import { activityLabel, characterStatusLabel, cultivationBlockReasonLabel, cultivationDutyLabel, cultivationRealmLabel, healthConditionLabel, martialRankLabel, occupationLabel } from "../../../../packages/i18n/src/index.js";
import { useGameSession } from "../session/GameSession.js";
import { Button, Card, ConfirmDialog, Empty, Hint, Metric, Progress, format } from "./ui.js";
import { useLocale } from "../i18n.js";

const occupations: Occupation[] = ["farmer", "trader", "teacher", "scholar", "physician", "trainer", "artisan"];
const duties: CultivationDuty[] = ["cultivate", "guard", "teach", "spirit_farming", "sect_service", "conceal"];
type CharacterProfile = NonNullable<ReturnType<typeof selectCharacterProfile>>;
type CharacterBenefits = NonNullable<CharacterProfile["benefits"]>;

export function CharacterSheet({ id }: { id: CharacterId }) {
  const { state, run, status } = useGameSession();
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [occupation, setOccupation] = useState<Occupation>("farmer");
  const [confirmBreakthrough, setConfirmBreakthrough] = useState(false);
  const profile = state ? selectCharacterProfile(state, id) : undefined;
  useEffect(() => { if (profile?.person.occupation && profile.person.occupation !== "cultivator") setOccupation(profile.person.occupation); }, [profile?.person.occupation]);
  if (!state || !profile) return null;
  const { person, parents, spouses, children, benefits, breakthrough } = profile;
  const close = () => navigate("/clan/members");
  const busy = status === "running" || status === "cancelling";
  const enterLife = async () => {
    if (state.perspective.mode === "character" && state.perspective.controlledCharacterId === id) { navigate("/life"); return; }
    const result = await run({ type: "ENTER_CHARACTER", characterId: id });
    if (result?.state.perspective.controlledCharacterId === id) navigate("/life");
  };
  return <Dialog.Root open onOpenChange={open => !open && close()}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content className="character-sheet" aria-describedby={undefined}>
        <Dialog.Close className="sheet-close" aria-label={t("sheet.close")}><X /></Dialog.Close>
        <header className={`profile-head ${person.cultivation ? "spirit" : ""}`}>
          <span className={`avatar ${person.cultivation ? "spirit" : "martial"}`}>{person.cultivation ? <Sparkles /> : <UserRound />}</span>
          <div><small>{person.householdRole === "servant" ? t("member.hired") : t("member.generation", { generation: person.identity.generation })}</small><Dialog.Title>{nameOf(person)}</Dialog.Title><p>{t("sheet.ageGender", { age: profile.age, gender: person.identity.gender === "male" ? t("sheet.male") : t("sheet.female") })}</p></div>
        </header>
        <div className="sheet-metrics"><Metric label={t("stat.intelligence")} value={format(person.attributes.intelligence, 0)} /><Metric label={t("stat.health")} value={format(person.attributes.health, 0)} /><Metric label={t("stat.martial")} value={format(person.skills.martialArts, 0)} /></div>
        <Button variant="secondary" icon={<Footprints />} disabled={busy || person.householdRole !== "clan_member" || profile.age < 12 || Boolean(state.perspective.action || state.perspective.pendingEvent)} onClick={() => void enterLife()}>
          {state.perspective.controlledCharacterId === id ? t("sheet.returnLife") : t("sheet.enterLife")}
        </Button>
        <Tabs.Root defaultValue="summary" className="sheet-tabs">
          <Tabs.List aria-label={t("sheet.summary")}><Tabs.Trigger value="summary">{t("sheet.summary")}</Tabs.Trigger><Tabs.Trigger value="work">{t("sheet.work")}</Tabs.Trigger><Tabs.Trigger value="relations">{t("sheet.relations")}</Tabs.Trigger><Tabs.Trigger value="history">{t("sheet.history")}</Tabs.Trigger></Tabs.List>
          <Tabs.Content value="summary">
            <div className="detail-list">
              <span><small>{t("sheet.martial")}</small><b>{martialRankLabel(locale, person.martialRank)}</b></span>
              <span><small>{t("sheet.immortal")}</small><b>{person.cultivation ? cultivationRealmLabel(locale, person.cultivation.realm, person.cultivation.layer) : cultivationRealmLabel(locale, "mortal")}</b></span>
              <span><small>{t("sheet.contribution")}</small><b>{format(person.contributionPoints)} / {format(person.totalContributionPoints ?? person.contributionPoints)}</b></span>
              <span><small>{t("sheet.role")}</small><b>{person.cultivation ? cultivationDutyLabel(locale, person.cultivation.duty) : person.occupation ? occupationLabel(locale, person.occupation) : t("member.household")}</b></span>
              <span><small>{t("sheet.health")}</small><b>{person.healthConditions.length ? person.healthConditions.map(condition => t("sheet.conditionRemaining", { condition: healthConditionLabel(locale, condition.id), months: condition.remainingMonths })).join(", ") : t("sheet.healthStable")}</b></span>
              {person.pregnancy && <span><small>{t("sheet.pregnancy")}</small><b>{t("sheet.pregnancyProgress", { current: state.clock.totalMonths - person.pregnancy.conceivedAtMonth + 1, due: person.pregnancy.dueAtMonth })}</b></span>}
              {person.currentActivityId && <span><small>{t("sheet.activity")}</small><b>{state.activities[person.currentActivityId] ? activityLabel(locale, state.activities[person.currentActivityId].type) : t("sheet.currentActivity")}</b></span>}
            </div>
            {benefits && <Card title={t("sheet.benefits")} eyebrow={t("sheet.currentEffects").toUpperCase()}><ul className="report-list">{benefitLines(t, benefits, person).map(line => <li key={line}>{line}</li>)}</ul></Card>}
          </Tabs.Content>
          <Tabs.Content value="work">
            {person.cultivation ? <div className="action-panel spirit-panel">
              <label><span>{t("sheet.immortalDuty")}</span><select value={person.cultivation.duty} disabled={busy} onChange={event => void run({ type: "SET_CULTIVATION_DUTY", characterId: id, duty: event.target.value as CultivationDuty })}>{duties.map(duty => <option value={duty} key={duty}>{cultivationDutyLabel(locale, duty)}</option>)}</select></label>
              {breakthrough?.target ? <>
                <div className="quote"><b>{t("sheet.nextTarget")}</b><span>{cultivationRealmLabel(locale, breakthrough.target.realm, breakthrough.target.layer)}</span><small>{t("sheet.breakthroughCost", { cost: breakthrough.target.cost, days: breakthrough.target.days, risk: format(breakthrough.target.risk * 100) })}</small></div>
                <Progress value={person.cultivation.progress} max={breakthrough.target.progress} tone="spirit" label={t("sheet.progress")} />
                {!breakthrough.canStart && <Hint tone="warning">{cultivationBlockReasonLabel(locale, breakthrough.blockCode, breakthrough.blockReason)}</Hint>}
                <Button variant="spirit" disabled={!breakthrough.canStart || busy} onClick={() => setConfirmBreakthrough(true)}>{t("sheet.startBreakthrough")}</Button>
              </> : <Hint>{t("sheet.realmCap")}</Hint>}
            </div> : <div className="action-panel">
              <label><span>{t("sheet.occupation")}</span><select value={occupation} disabled={busy} onChange={event => setOccupation(event.target.value as Occupation)}>{occupations.map(item => <option value={item} key={item}>{occupationLabel(locale, item)}</option>)}</select></label>
              <div className="quote"><b>{t("sheet.newAssignment")}</b><span>{occupationLabel(locale, occupation)}</span></div>
              <Button icon={<Briefcase />} disabled={busy || Boolean(person.currentActivityId)} onClick={() => void run({ type: "SET_OCCUPATION", characterId: id, occupation })}>{t("sheet.assignOccupation")}</Button>
              <div className="button-row"><Button variant="ghost" icon={<Shield />} disabled={busy} onClick={() => void run({ type: "START_MARTIAL_BREAKTHROUGH", characterId: id })}>{t("sheet.martialBreakthrough")}</Button><Button variant="ghost" disabled={busy} onClick={() => void run({ type: "SEARCH_MARTIAL_ART", characterId: id })}>{t("sheet.findMartialArt")}</Button></div>
            </div>}
          </Tabs.Content>
          <Tabs.Content value="relations">
            <RelationList label={t("sheet.parents")} people={parents} locale={locale} />
            <RelationList label={t("sheet.spouses")} people={spouses} locale={locale} />
            <RelationList label={t("sheet.children")} people={children} locale={locale} />
            <Link className="button button--ghost" to={`/clan/genealogy?focus=${person.id}`}><Dna />{t("sheet.viewGenealogy")}</Link>
          </Tabs.Content>
          <Tabs.Content value="history">
            {!profile.history.length ? <Empty title={t("sheet.historyEmptyTitle")}>{t("sheet.historyEmptyDescription")}</Empty> : <div className="timeline">{profile.history.map(item => <div className="timeline__item" key={item.id}><i /><span><small>{t("sheet.historyYear", { year: Math.floor(item.month / 12) + 1 })}</small><b>{item.title}</b><p>{item.description}</p></span></div>)}</div>}
          </Tabs.Content>
        </Tabs.Root>
        <ConfirmDialog open={confirmBreakthrough} onOpenChange={setConfirmBreakthrough} title={t("sheet.confirmBreakthroughTitle")} description={breakthrough?.target ? t("sheet.confirmBreakthroughDescription", { cost: breakthrough.target.cost, days: breakthrough.target.days, risk: format(breakthrough.target.risk * 100) }) : ""} confirmLabel={t("sheet.confirmBreakthrough")} cancelLabel={t("common.back")} tone="spirit" onConfirm={() => void run({ type: "START_CULTIVATION_BREAKTHROUGH", characterId: id })} />
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function benefitLines(t: ReturnType<typeof useLocale>["t"], benefits: CharacterBenefits, person: CharacterProfile["person"]): string[] {
  if (!person.cultivation) return [t("sheet.martialPowerTier", { tier: martialTier(person) })];
  return [
    t("sheet.cultivationPower", { power: format(benefits.power) }),
    t("sheet.spiritDemand", { amount: benefits.spiritDemand ?? 0 }),
    t("sheet.longevity", { years: benefits.longevityOffset ?? 0 }),
    t("sheet.guardBenefit", { power: format(benefits.power), money: format(benefits.guardRevenue ?? 0) }),
    t("sheet.teachBenefit", { capacity: benefits.teachingCapacity ?? 0, money: format(benefits.teachingRevenue ?? 0) }),
    t("sheet.sectBenefit", { money: format(benefits.sectRevenue ?? 0), spirit: benefits.sectSpiritSupport ?? 0 }),
  ];
}

function RelationList({ label, people, locale }: { label: string; people: Array<{ id: CharacterId; identity: { firstName: string; familyName: string }; status: string }>; locale: ReturnType<typeof useLocale>["locale"] }) {
  return <section className="relation-list"><h3>{label}</h3>{people.length ? people.map(person => <Link to={`/clan/members/${person.id}`} key={person.id}><UserRound /><span><b>{nameOf(person as never)}</b><small>{characterStatusLabel(locale, person.status)}</small></span></Link>) : <span>—</span>}</section>;
}
