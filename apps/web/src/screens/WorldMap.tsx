import { Crown, Eye, Landmark, MapPinned, Shield, Sparkles, Swords, UsersRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { selectWorldMap } from "../../../../packages/game-read-model/src/index.js";
import type { PoliticalStance } from "../../../../packages/domain-common/src/index.js";
import { POLITICAL_STANCE_NAMES, POLITY_ERA_NAMES } from "../../../../packages/simulation-core/src/index.js";
import { Button, Card, Empty, Metric, ScreenHeader, format } from "../components/ui.js";
import { ThreeWorldScene } from "../components/ThreeScene.js";
import { useLocale } from "../i18n.js";
import { useGameSession } from "../session/GameSession.js";

export default function WorldMapScreen() {
  const { state, run, status } = useGameSession();
  const { t } = useLocale();
  const [view, setView] = useState<"3d" | "2d">("3d");
  const [selectedRegionId, setSelectedRegionId] = useState<string>();
  if (!state) return null;
  const map = selectWorldMap(state);
  const busy = status === "running" || status === "cancelling";
  const selectedRegion = map.regions.find(region => region.id === selectedRegionId) ?? map.regions[0];
  return <div className="screen">
    <ScreenHeader eyebrow={t("worldmap.eyebrow")} title={t("worldmap.title")} description={t("worldmap.description")} actions={<div className="button-row"><Button variant={view === "3d" ? "primary" : "secondary"} onClick={() => setView("3d")}>{t("worldmap.view3d")}</Button><Button variant={view === "2d" ? "primary" : "secondary"} onClick={() => setView("2d")}>{t("worldmap.view2d")}</Button><Link className="button button--secondary" to="/chronicle/timeline"><MapPinned />{t("worldmap.viewChronicle")}</Link></div>} />
    <div className="metric-grid">
      <Metric label={t("worldmap.knownMartial")} value={map.martialCount} sub={`${Object.values(state.world.factions).filter(faction => faction.kind === "martial_clan").length} thế lực trong vùng`} tone="gold" />
      <Metric label={t("worldmap.knownImmortal")} value={map.immortalCount} sub={`${map.hiddenCount} thế lực còn ẩn`} tone="spirit" />
      <Metric label={t("worldmap.recentEncounter")} value={state.world.encounters.length} sub="Tối đa 100 sự kiện được lưu" />
      <Metric label={t("worldmap.currentYear")} value={state.clock.year} sub="Tin tức lan theo thời gian" />
    </div>
    <Card title={t("worldmap.polityTitle")} eyebrow={t("worldmap.polityEyebrow").toUpperCase()} actions={<Landmark />}>
      {!map.homePolity ? <Empty title={t("worldmap.noPolityTitle")}>{t("worldmap.noPolityDescription")}</Empty> : <>
        <div className="benefit-strip"><span><Crown /><small>{t("worldmap.monarch")}</small><b>{map.homePolity.rulerName}</b></span><span><small>{t("worldmap.dynasty")}</small><b>{map.homePolity.dynasty}</b></span><span><small>{t("worldmap.era")}</small><b>{POLITY_ERA_NAMES[map.homePolity.era]}</b></span><span><small>{t("worldmap.stability")}</small><b>{format(map.homePolity.stability)}/100</b></span><span><small>{t("worldmap.tax")}</small><b>{format(map.homePolity.taxRate * 100)}%</b></span></div>
        <p className="muted">{map.homePolity.name} đang {map.homePolity.atWar ? t("worldmap.atWarInfo") : t("worldmap.peace")}. {t("worldmap.martialPolicy")}: {map.homePolity.martialPolicy}; {t("worldmap.immortalPolicy")}: {map.homePolity.immortalPolicy}.</p>
        <div className="polity-stance-grid" role="group" aria-label={t("worldmap.stanceTitle")}>{(["compliant", "mercantile", "martial", "independent"] as PoliticalStance[]).map(stance => <Button key={stance} variant={map.politicalStance === stance ? "primary" : "ghost"} disabled={busy || map.politicalStance === stance} onClick={() => void run({ type: "SET_POLITICAL_STANCE", stance })}>{POLITICAL_STANCE_NAMES[stance]}<small>{stance === "compliant" ? t("worldmap.stance.compliant") : stance === "mercantile" ? t("worldmap.stance.mercantile") : stance === "martial" ? t("worldmap.stance.martial") : t("worldmap.stance.independent")}</small></Button>)}</div>
      </>}
    </Card>
    <Card title={t("worldmap.regionTitle")} eyebrow={t("worldmap.regionEyebrow").toUpperCase()}>
      {view === "3d" ? <ThreeWorldScene regions={map.regions} factions={map.factions} encounters={map.recentEncounters} year={state.clock.year} month={state.clock.month} day={state.clock.day} selectedRegionId={selectedRegion?.id} onSelectRegion={setSelectedRegionId} /> :
        <div className="world-map">
          {map.regions.map(region => <button className={`world-region ${selectedRegion?.id === region.id ? "world-region--selected" : ""}`} style={{ left: `${region.x}%`, top: `${region.y}%` }} key={region.id} onClick={() => setSelectedRegionId(region.id)}>
            <MapPinned size={16} /><b>{region.name}</b><small>{region.description}</small><span>Nguy hiểm {region.danger}/5 · Phồn thịnh {region.prosperity}/5</span>
          </button>)}
        </div>}
      {view === "3d" && <p className="world-map-help">Kéo để xoay · cuộn để thu phóng · chọn đảo hoặc tín hiệu để xem vùng. Khối vàng là võ gia, tinh thể xanh là tiên gia, vòng sáng là biến cố gần đây.</p>}
      {selectedRegion && <div className="world-map-selection"><MapPinned /><div><b>{selectedRegion.name}</b><span>{selectedRegion.description}</span></div><small>Nguy hiểm {selectedRegion.danger}/5 · Phồn thịnh {selectedRegion.prosperity}/5</small></div>}
    </Card>
    <div className="dashboard-grid">
      <Card title={t("worldmap.factionTitle")} eyebrow={t("worldmap.factionEyebrow").toUpperCase()}>
        {!map.factions.length ? <Empty title={t("worldmap.noFactionTitle")}>{t("worldmap.noFactionDescription")}</Empty> : <div className="world-faction-list">{map.factions.map(faction => <article className={`world-faction ${faction.kind}`} key={faction.id}>
          <span className="avatar">{faction.kind === "immortal_clan" ? <Sparkles /> : <Swords />}</span>
          <div><b>{faction.name}</b><small>{faction.kind === "immortal_clan" ? t("worldmap.knownImmortal") : t("worldmap.knownMartial")} · {faction.specialty}</small><p>{faction.traits.join(" · ")}</p></div>
          <aside><strong>{format(faction.power, 1)}</strong><small>{t("worldmap.strength")}</small><span className={faction.relation >= 0 ? "success-text" : "danger-text"}>{t("worldmap.relationship")} {faction.relation > 0 ? "+" : ""}{format(faction.relation, 0)}</span></aside>
        </article>)}</div>}
        <p className="world-hint"><Eye /> {map.nextImmortalHint}</p>
      </Card>
      <Card title={t("worldmap.spotlightTitle")} eyebrow={t("worldmap.spotlightEyebrow").toUpperCase()}>
        {!map.recentEncounters.length ? <Empty title={t("worldmap.noEncounterTitle")}>{t("worldmap.noEncounterDescription")}</Empty> : <div className="world-encounters">{map.recentEncounters.map(item => <article key={item.id}><span className={`encounter-icon ${item.outcome}`}><UsersRound /></span><div><b>{item.title}</b><small>Năm {Math.floor(item.month / 12) + 1} · {item.kind}</small><p>{item.description}</p></div></article>)}</div>}
      </Card>
    </div>
    <Card title={t("worldmap.expeditionTitle")} eyebrow={t("worldmap.expeditionEyebrow").toUpperCase()}>
      <p><Shield /> {t("worldmap.expeditionNote")}</p>
      <Button variant="ghost" disabled>{t("worldmap.expeditionNext")}</Button>
    </Card>
  </div>;
}
