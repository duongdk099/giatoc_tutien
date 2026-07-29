import { BookOpen, Building2, Coins, Hammer, HeartPulse, Shield, Sprout } from "lucide-react";
import type { FamilyAssetId, FamilyProjectId, FamilyResearchId, SupportSupplyId } from "../../../../packages/domain-common/src/index.js";
import { PROJECT_NAMES, selectProjectDevelopment } from "../../../../packages/game-read-model/src/index.js";
import { useLocale } from "../i18n.js";
import { Button, Card, Hint, Metric, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

const projectIcon: Record<FamilyProjectId, typeof Building2> = { farmland: Sprout, caravan: Coins, academy: BookOpen, training_ground: Shield, martial_hall: Shield, housing: Building2, clinic: HeartPulse };
const researchNames: Record<FamilyResearchId, string> = { agriculture: "Nông chính", wellness: "Dưỡng sinh", martial: "Võ học" };
const supplies: Array<[SupportSupplyId, string]> = [["medicine", "Dược thang"], ["books", "Sách vở"], ["training_gear", "Dụng cụ luyện võ"], ["farm_tools", "Nông cụ"], ["body_tonics", "Thuốc tôi thể"]];
const assets: Array<[FamilyAssetId, string]> = [["wooden_training_array", "Mộc nhân trận"], ["medicine_chamber", "Dược thất"], ["martial_library", "Tàng thư võ học"]];

export default function ProjectsScreen() {
  const { state, run, status } = useGameSession();
  const { t } = useLocale();
  if (!state) return null;
  const family = state.families[state.playerFamilyId]; const development = selectProjectDevelopment(state); const busy = status === "running" || status === "cancelling";
  return <div className="screen">
    <ScreenHeader eyebrow={t("projects.eyebrow")} title={t("projects.title")} description={t("projects.description")} />
    <Card title={t("projects.investmentTitle")} eyebrow={t("projects.investmentEyebrow").toUpperCase()} tone="investment-card">
      <div className="development-strip"><Metric label={t("projects.treasury")} value={format(family.treasury, 0)} /><Metric label={t("projects.safeReserve")} value={format(development.reserve, 0)} /><Metric label={t("projects.availableCapital")} value={format(development.surplus, 0)} tone="gold" /><Metric label={t("projects.buildSlots")} value={development.slots} /></div>
      {development.next ? <div className="next-investment"><strong>{t("projects.nextPriority")}: {PROJECT_NAMES[development.next.projectId]}</strong><span>{development.next.reason}</span><small>{format(development.next.cost, 0)} tiền · {development.next.contributionCost} công đức</small></div> : <Hint>{t("projects.noAutoProject")}</Hint>}
    </Card>
    <div className="project-grid">{development.projects.map(project => {
      const Icon = projectIcon[project.projectId];
      return <Card title={project.name} eyebrow={project.projectId === "housing" ? t("projects.project.housing").toUpperCase() : project.projectId === "martial_hall" ? t("projects.project.martialHall").toUpperCase() : t("projects.project.other").toUpperCase()} key={project.projectId}>
        <div className="project-heading"><Icon /><span>{t("projects.currentLevel")} <b>{project.currentLevel}</b><small>/{project.maxLevel ?? "∞"}</small></span></div>
        <p>{project.currentEffect}</p>
        {project.nextEffect && <div className="next-effect"><small>{t("projects.nextLevel").toUpperCase()}</small><span>{project.nextEffect}</span></div>}
        <div className="project-cost"><span><Coins />{format(project.cost, 0)} tiền</span><span><Hammer />{project.contributionCost} công đức</span></div>
        {project.manualBlockReason && <Hint tone="warning">{project.manualBlockReason}</Hint>}
        {project.autonomyReason && <small className="autonomy-reason">{project.autonomyBlockReason ?? project.autonomyReason}</small>}
        <Button disabled={!project.canBuild || busy} onClick={() => void run({ type: "BUILD_FAMILY_PROJECT", projectId: project.projectId })}>{project.canBuild ? t("projects.upgrade") : t("projects.cannotUpgrade")}</Button>
      </Card>;
    })}</div>
    <div className="dashboard-grid">
      <Card title={t("projects.researchTitle")} eyebrow={t("projects.researchEyebrow").toUpperCase()}>
        <div className="research-list">{(["agriculture", "wellness", "martial"] as FamilyResearchId[]).map(id => <button className={family.research.active === id ? "active" : ""} disabled={family.research.tracks[id].level >= 5 || busy} key={id} onClick={() => void run({ type: "SET_RESEARCH_FOCUS", researchId: id })}><span><b>{researchNames[id]}</b><small>{family.research.tracks[id].level >= 5 ? t("projects.researchDone") : t("projects.totalXp", { xp: format(family.research.tracks[id].totalXp) })}</small></span><strong>{t("projects.currentLevel")} {family.research.tracks[id].level}/5</strong></button>)}</div>
      </Card>
      <Card title={t("projects.supplyTitle")} eyebrow={t("projects.supplyEyebrow").toUpperCase()}>
        <div className="button-grid">{supplies.map(([id, label]) => <Button variant="ghost" disabled={busy} key={id} onClick={() => void run({ type: "BUY_SUPPORT_SUPPLY", supplyId: id })}>{label}<small>{(family.activeSupplies[id] ?? -1) >= state.clock.totalMonths ? t("projects.supplyInUse") : t("projects.supplyBuyMonth")}</small></Button>)}</div>
        <hr />
        <div className="button-grid">{assets.map(([id, label]) => <Button variant="ghost" disabled={Boolean(family.assets[id]) || busy} key={id} onClick={() => void run({ type: "BUY_FAMILY_ASSET", assetId: id })}>{label}<small>{family.assets[id] ? t("projects.assetOwned") : t("projects.assetBuyOnce")}</small></Button>)}</div>
      </Card>
    </div>
  </div>;
}
