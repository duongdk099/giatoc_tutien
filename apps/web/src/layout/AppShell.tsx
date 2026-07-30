import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  BarChart3, BookOpenText, Building2, ChevronLeft, ChevronRight, CircleDollarSign, Clock3,
  Dna, Ellipsis, Footprints, Gamepad2, Home, Landmark, MapPinned, Menu, Mountain, Settings, Shield, Sparkles, Trees, Users, X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { selectFamilySummary } from "../../../../packages/game-read-model/src/index.js";
import { AdvanceControls } from "../components/AdvanceControls.js";
import { Button, ErrorBanner, format, TooltipText } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";

const navigation = [
  { labelKey: "nav.overview", to: "/overview", icon: Home, groupKey: "nav.group.overview" },
  { labelKey: "nav.play", to: "/play", icon: Gamepad2, groupKey: "nav.group.overview" },
  { labelKey: "nav.members", to: "/clan/members", icon: Users, groupKey: "nav.group.clan" },
  { labelKey: "nav.genealogy", to: "/clan/genealogy", icon: Dna, groupKey: "nav.group.clan" },
  { labelKey: "nav.economy", to: "/management/economy", icon: CircleDollarSign, groupKey: "nav.group.management" },
  { labelKey: "nav.projects", to: "/management/projects", icon: Building2, groupKey: "nav.group.management" },
  { labelKey: "nav.legacy", to: "/management/legacy", icon: Landmark, groupKey: "nav.group.management" },
  { labelKey: "nav.martial", to: "/paths/martial", icon: Shield, groupKey: "nav.group.paths" },
  { labelKey: "nav.immortal", to: "/paths/immortal", icon: Sparkles, groupKey: "nav.group.paths" },
  { labelKey: "nav.world", to: "/world/map", icon: MapPinned, groupKey: "nav.group.world" },
  { labelKey: "nav.life", to: "/life", icon: Footprints, groupKey: "nav.group.world" },
  { labelKey: "nav.chronicle", to: "/chronicle/timeline", icon: BookOpenText, groupKey: "nav.group.chronicle" },
  { labelKey: "nav.analytics", to: "/chronicle/analytics", icon: BarChart3, groupKey: "nav.group.chronicle" },
] as const;

function SideNavigation() {
  const { preferences, setPreferences, state, autosaveStatus } = useGameSession();
  const { t } = useLocale();
  const groups = [...new Set(navigation.map(item => item.groupKey))];
  return <aside className={`sidebar ${preferences.sidebarCollapsed ? "sidebar--collapsed" : ""}`}>
    <div className="brand"><span className="brand__mark"><Trees /></span><span><b>{t("app.name")}</b><small>{t("app.tagline")}</small></span></div>
    <nav aria-label={t("app.primaryNavigation")}>
      {groups.map(group => <div className="nav-group" key={group}>
        <span className="nav-group__label">{t(group)}</span>
        {navigation.filter(item => item.groupKey === group).map(({ labelKey, to, icon: Icon }) =>
          <NavLink key={to} title={t(labelKey)} to={to} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}><Icon /><span>{t(labelKey)}</span></NavLink>)}
      </div>)}
    </nav>
    <div className="sidebar__bottom">
      {state && <div className="mode-chip"><small>{t("app.management")}</small><b>{state.families[state.playerFamilyId].governanceMode === "full_autonomy" ? t("app.fullAutonomy") : state.families[state.playerFamilyId].governanceMode === "assisted" ? t("app.assisted") : t("app.manual")}</b></div>}
      <NavLink className="nav-link" to="/settings"><Settings /><span>{t("nav.settings")}</span><i className={`save-dot save-dot--${autosaveStatus}`} /></NavLink>
      <button className="sidebar-toggle" aria-label={preferences.sidebarCollapsed ? t("app.expandNavigation") : t("app.collapseNavigation")} onClick={() => setPreferences({ sidebarCollapsed: !preferences.sidebarCollapsed })}>
        {preferences.sidebarCollapsed ? <ChevronRight /> : <><ChevronLeft /><span>{t("app.collapse")}</span></>}
      </button>
    </div>
  </aside>;
}

function MobileNavigation() {
  const { t } = useLocale();
  const main = navigation.filter(item => ["/overview", "/play", "/clan/members", "/paths/immortal"].includes(item.to));
  return <nav className="mobile-nav" aria-label={t("app.mobileNavigation")}>
    {main.map(({ labelKey, to, icon: Icon }) => <NavLink to={to} key={to} className={({ isActive }) => isActive ? "active" : ""}><Icon /><span>{t(labelKey)}</span></NavLink>)}
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="mobile-nav__more"><Ellipsis /><span>{t("app.more")}</span></DropdownMenu.Trigger>
      <DropdownMenu.Portal><DropdownMenu.Content className="dropdown" sideOffset={10} align="end">
        {navigation.filter(item => !main.includes(item)).map(({ labelKey, to, icon: Icon }) => <DropdownMenu.Item asChild key={to}><NavLink to={to}><Icon />{t(labelKey)}</NavLink></DropdownMenu.Item>)}
        <DropdownMenu.Separator />
        <DropdownMenu.Item asChild><NavLink to="/settings"><Settings />{t("nav.settings")}</NavLink></DropdownMenu.Item>
      </DropdownMenu.Content></DropdownMenu.Portal>
    </DropdownMenu.Root>
  </nav>;
}

function TopStatus() {
  const { state } = useGameSession();
  const { t } = useLocale();
  if (!state) return null;
  const summary = selectFamilySummary(state); const family = summary.family;
  const resource = [
    { label: t("app.population"), value: `${summary.population}/${summary.capacity}`, hint: t("top.populationHint") },
    { label: t("app.food"), value: `${format(summary.foodMonths)} ${t("app.month")}`, hint: t("top.foodHint"), warning: summary.foodMonths < 6 },
    { label: t("app.treasury"), value: format(family.treasury, 0), hint: t("top.treasuryHint") },
    { label: t("app.spiritFood"), value: format(family.spiritFood), hint: t("top.spiritFoodHint"), spirit: true },
  ];
  return <header className="topbar">
    <div className="calendar"><Clock3 /><span><small>{state.perspective.mode === "character" ? t("app.personalLife") : t("app.calendar")}</small><b>{t("app.year")} {state.clock.year} · {t("app.month")} {state.clock.month}{state.perspective.mode === "character" ? ` · ${t("app.day")} ${state.clock.day}` : ""}</b></span></div>
    <div className="resource-strip">{resource.map(item => <TooltipText content={item.hint} key={item.label}><div className={`${item.warning ? "warning" : ""} ${item.spirit ? "spirit" : ""}`} tabIndex={0}><small>{item.label}</small><b>{item.value}</b></div></TooltipText>)}</div>
    <AdvanceControls />
  </header>;
}

export function AppShell() {
  const { state, status, errors, clearErrors, lastAdvance, autosaveStatus } = useGameSession();
  const { t } = useLocale();
  const [summaryOpen, setSummaryOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const immersivePlay = location.pathname === "/play";
  if (!state && status === "booting") return <div className="boot"><span className="brand__mark"><Trees /></span><h1>{t("app.bootTitle")}</h1><p>{t("app.bootDescription")}</p></div>;
  if (!state) return <div className="fatal"><h1>{t("app.openFailed")}</h1><ErrorBanner errors={errors} onClose={clearErrors} title={t("ui.errorTitle")} closeLabel={t("ui.closeError")} /><Button onClick={() => window.location.reload()}>{t("app.tryAgain")}</Button></div>;
  return <div className={`app-shell ${immersivePlay ? "app-shell--immersive-play" : ""}`}>
    {!immersivePlay && <SideNavigation />}
    <main className={immersivePlay ? "app-shell__main app-shell__main--immersive" : "app-shell__main"}>
      {!immersivePlay && <TopStatus />}
      {autosaveStatus === "error" && !immersivePlay && <div className="save-warning" role="alert">{t("app.autosaveFailed")}</div>}
      <ErrorBanner errors={errors} onClose={clearErrors} title={t("ui.errorTitle")} closeLabel={t("ui.closeError")} />
      <div className={`page ${immersivePlay ? "page--immersive" : ""}`}><Outlet /></div>
    </main>
    {!immersivePlay && <MobileNavigation />}
    {!immersivePlay && lastAdvance && state.perspective.mode === "family" && summaryOpen && <aside className="result-toast" aria-live="polite">
      <button aria-label={t("app.closeSummary")} onClick={() => setSummaryOpen(false)}><X /></button>
      <strong>{lastAdvance.cancelled ? t("app.simulationStopped") : t("app.advancedMonths", { months: lastAdvance.months })}</strong>
      <span>{t("app.advanceSummary", { population: `${lastAdvance.population >= 0 ? "+" : ""}${lastAdvance.population}`, treasury: `${lastAdvance.treasury >= 0 ? "+" : ""}${format(lastAdvance.treasury)}`, foodMonths: `${lastAdvance.foodMonths >= 0 ? "+" : ""}${format(lastAdvance.foodMonths)}` })}</span>
      <button onClick={() => { setSummaryOpen(false); navigate("/chronicle/reports"); }}>{t("app.viewReports")}</button>
    </aside>}
    {state.gameOver && <div className="game-over" role="dialog" aria-modal="true">
      <div><Mountain /><span className="eyebrow">{t("gameOver.eyebrow")}</span><h1>{t("gameOver.title")}</h1><p>{t("gameOver.description", { month: state.gameOver.month })}</p><div><Button onClick={() => navigate("/settings")}>{t("gameOver.manageSaves")}</Button><Button variant="ghost" onClick={() => navigate("/chronicle/timeline")}>{t("gameOver.viewChronicle")}</Button></div></div>
    </div>}
  </div>;
}
