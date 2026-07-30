import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AppShell } from "./layout/AppShell.js";
import { GameSessionProvider } from "./session/GameSession.js";
import { LocaleProvider, useLocale } from "./i18n.js";

const OverviewScreen = lazy(() => import("./screens/Overview.js"));
const MembersScreen = lazy(() => import("./screens/Members.js"));
const GenealogyScreen = lazy(() => import("./screens/Genealogy.js"));
const EconomyScreen = lazy(() => import("./screens/Economy.js"));
const ProjectsScreen = lazy(() => import("./screens/Projects.js"));
const MartialScreen = lazy(() => import("./screens/Martial.js"));
const ImmortalScreen = lazy(() => import("./screens/Immortal.js"));
const ChronicleScreen = lazy(() => import("./screens/Chronicle.js"));
const AnalyticsScreen = lazy(() => import("./screens/Analytics.js"));
const WorldMapScreen = lazy(() => import("./screens/WorldMap.js"));
const PersonalLifeScreen = lazy(() => import("./screens/PersonalLife.js"));
const PlayableEstateScreen = lazy(() => import("./screens/PlayableEstate.js"));
const SettingsScreen = lazy(() => import("./screens/Settings.js"));
const LegacyScreen = lazy(() => import("./screens/Legacy.js"));

export function App() {
  return <LocaleProvider><GameSessionProvider>
    <AppRoutes />
  </GameSessionProvider></LocaleProvider>;
}

function AppRoutes() {
  const { t } = useLocale();
  return <>
    <BrowserRouter>
      <Suspense fallback={<div className="boot"><span className="brand__mark">P</span><h1>{t("app.loadingScreen")}</h1></div>}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/overview" replace />} />
            <Route path="/overview" element={<OverviewScreen />} />
            <Route path="/clan/members" element={<MembersScreen />} />
            <Route path="/clan/members/:characterId" element={<MembersScreen />} />
            <Route path="/clan/genealogy" element={<GenealogyScreen />} />
            <Route path="/management/economy" element={<EconomyScreen />} />
            <Route path="/management/projects" element={<ProjectsScreen />} />
            <Route path="/management/legacy" element={<LegacyScreen />} />
            <Route path="/paths/martial" element={<MartialScreen />} />
            <Route path="/paths/immortal" element={<ImmortalScreen />} />
            <Route path="/chronicle/timeline" element={<ChronicleScreen mode="timeline" />} />
            <Route path="/chronicle/reports" element={<ChronicleScreen mode="reports" />} />
            <Route path="/chronicle/analytics" element={<AnalyticsScreen />} />
            <Route path="/world/map" element={<WorldMapScreen />} />
            <Route path="/life" element={<PersonalLifeScreen />} />
            <Route path="/play" element={<PlayableEstateScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/overview" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  </>;
}
