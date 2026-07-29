import { BarChart3, BookOpenText, CalendarDays, Filter, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { nameOf, selectAnalyticsSeries } from "../../../../packages/game-read-model/src/index.js";
import { historyCategoryLabel, resolveLocalizedText } from "../../../../packages/i18n/src/index.js";
import { Card, Empty, Hint, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";

type ChronicleMode = "timeline" | "reports";
export default function ChronicleScreen({ mode = "timeline" }: { mode?: ChronicleMode }) {
  const { state, reports } = useGameSession();
  const { locale, t } = useLocale();
  const [category, setCategory] = useState("all"); const [importance, setImportance] = useState("all"); const [query, setQuery] = useState("");
  if (!state) return null;
  const family = state.families[state.playerFamilyId];
  const entries = state.history.slice().reverse().filter(item => category === "all" || item.category === category).filter(item => importance === "all" || item.importance >= Number(importance)).filter(item => !query || `${resolveLocalizedText(locale, item.titleText, item.title)} ${resolveLocalizedText(locale, item.descriptionText, item.description)}`.toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale)));
  return <div className="screen">
    <ScreenHeader eyebrow={t("chronicle.eyebrow")} title={t("chronicle.title")} description={t("chronicle.description")} actions={<div className="segmented"><Link className={mode === "timeline" ? "active" : ""} to="/chronicle/timeline">{t("chronicle.timeline")}</Link><Link className={mode === "reports" ? "active" : ""} to="/chronicle/reports">{t("chronicle.reports")}</Link><Link to="/chronicle/analytics"><BarChart3 /> {t("chronicle.analytics")}</Link></div>} />
    {mode === "timeline" ? <><div className="filter-bar chronicle-filters"><label className="search-field"><Search /><input placeholder={t("chronicle.search")} value={query} onChange={event => setQuery(event.target.value)} /></label><label><Filter /><select value={category} onChange={event => setCategory(event.target.value)}><option value="all">{t("chronicle.allCategories")}</option><option value="birth">{historyCategoryLabel(locale, "birth")}</option><option value="death">{historyCategoryLabel(locale, "death")}</option><option value="marriage">{historyCategoryLabel(locale, "marriage")}</option><option value="succession">{historyCategoryLabel(locale, "succession")}</option><option value="major_event">{historyCategoryLabel(locale, "major_event")}</option></select></label><select value={importance} onChange={event => setImportance(event.target.value)}><option value="all">{t("chronicle.allImportance")}</option><option value="3">{t("chronicle.importance3")}</option><option value="4">{t("chronicle.importance4")}</option><option value="5">{t("chronicle.importance5")}</option></select></div>
      <Card title={t("chronicle.matching", { count: entries.length })} eyebrow={t("chronicle.timelineEyebrow").toUpperCase()}><div className="history-list">{entries.slice(0, 150).map(item => <article className="history-item" key={item.id}><span className={`importance importance--${item.importance}`}><CalendarDays /></span><div><small>{t("chronicle.year", { year: Math.floor(item.month / 12) + 1 })} · {historyCategoryLabel(locale, item.category)}</small><h3>{resolveLocalizedText(locale, item.titleText, item.title)}</h3><p>{resolveLocalizedText(locale, item.descriptionText, item.description)}</p>{item.characterIds?.map(id => <Link to={`/clan/members/${id}`} key={id}>{nameOf(state.characters[id])}</Link>)}</div></article>)}</div>{!entries.length && <Empty title={t("chronicle.emptyTitle")}>{t("chronicle.emptyDescription")}</Empty>}</Card>
    </> : <Reports reports={reports} />}
  </div>;
}

function Reports({ reports }: { reports: Array<{ title: string; lines: string[]; titleText?: { key: string; values?: Record<string, string | number | boolean> }; lineTexts?: Array<{ key: string; values?: Record<string, string | number | boolean> }> }> }) {
  const { locale, t } = useLocale();
  if (!reports.length) return <Empty title={t("chronicle.noReportsTitle")}>{t("chronicle.noReportsDescription")}</Empty>;
  return <div className="report-grid">{reports.map(report => <Card title={resolveLocalizedText(locale, report.titleText, report.title)} eyebrow={t("chronicle.reportEyebrow").toUpperCase()} key={report.title}><ul className="report-list">{report.lines.map((line, index) => <li key={`${index}-${line}`}>{resolveLocalizedText(locale, report.lineTexts?.[index], line)}</li>)}</ul></Card>)}</div>;
}

export function AnalyticsScreen() {
  const { state } = useGameSession();
  const { t } = useLocale();
  const [range, setRange] = useState<"all" | "10" | "25">("all");
  const [series, setSeries] = useState({ population: true, treasury: true, foodMonths: true, spiritFood: false, visibility: false });
  if (!state) return null;
  const analytics = selectAnalyticsSeries(state);
  const data = analytics.annual.slice(range === "all" ? 0 : -Number(range)).map(point => ({ ...point, label: `N${point.year}` }));
  const toggle = (key: keyof typeof series) => setSeries(current => ({ ...current, [key]: !current[key] }));
  return <div className="screen">
    <ScreenHeader eyebrow={t("analytics.eyebrow")} title={t("analytics.title")} description={t("analytics.description")} actions={<div className="chart-controls"><select value={range} onChange={event => setRange(event.target.value as typeof range)}><option value="all">{t("analytics.allData")}</option><option value="25">{t("analytics.last25")}</option><option value="10">{t("analytics.last10")}</option></select></div>} />
    <Hint><BookOpenText /> {t("analytics.legacyNote", { coverage: analytics.coverageLabel })}</Hint>
    {!data.length ? <Empty title={t("analytics.emptyTitle")}>{t("analytics.emptyDescription")}</Empty> : <div className="chart-grid">
      <ChartCard title={t("analytics.populationCapacity")} unit={t("analytics.peopleUnit")}><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#263341" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Line hide={!series.population} type="monotone" dataKey="population" name={t("analytics.population")} stroke="#D9A441" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="capacity" name={t("analytics.capacity")} stroke="#5B9DFF" strokeDasharray="5 5" dot={false} /></LineChart></ChartCard>
      <ChartCard title={t("analytics.treasuryFood")} unit={t("analytics.valueUnit")}><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#263341" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Line hide={!series.treasury} type="monotone" dataKey="treasury" name={t("analytics.treasury")} stroke="#D9A441" strokeWidth={2} dot={false} /><Line hide={!series.foodMonths} type="monotone" dataKey="foodMonths" name={t("analytics.foodMonths")} stroke="#58C787" strokeWidth={2} dot={false} /><Line hide={!series.spiritFood} type="monotone" dataKey="spiritFood" name={t("analytics.spiritFood")} stroke="#49C5B6" strokeWidth={2} dot={false} /></LineChart></ChartCard>
      <ChartCard title={t("analytics.immortalPath")} unit={t("analytics.levelUnit")}><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#263341" /><XAxis dataKey="label" /><YAxis domain={[0, 100]} /><Tooltip /><Legend /><Line hide={!series.visibility} type="monotone" dataKey="visibility" name={t("analytics.visibility")} stroke="#EF6A6A" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="favor" name={t("analytics.favor")} stroke="#49C5B6" strokeWidth={2} dot={false} /></LineChart></ChartCard>
    </div>}
    <Card title={t("analytics.layers")} eyebrow={t("analytics.display").toUpperCase()}><div className="toggle-grid">{Object.entries({ population: t("analytics.population"), treasury: t("analytics.treasury"), foodMonths: t("analytics.foodMonths"), spiritFood: t("analytics.spiritFood"), visibility: t("analytics.visibility") }).map(([key, label]) => <label key={key}><input type="checkbox" checked={series[key as keyof typeof series]} onChange={() => toggle(key as keyof typeof series)} />{label}</label>)}</div></Card>
    <Card title={t("analytics.rawData")} eyebrow={t("analytics.rawDataEyebrow").toUpperCase()}><div className="data-table-wrap"><table><caption className="sr-only">{t("analytics.tableCaption")}</caption><thead><tr><th>{t("app.year")}</th><th>{t("analytics.population")}</th><th>{t("analytics.capacity")}</th><th>{t("analytics.treasury")}</th><th>{t("analytics.foodMonths")}</th><th>{t("analytics.spiritFood")}</th><th>{t("analytics.visibility")}</th></tr></thead><tbody>{data.slice().reverse().map(point => <tr key={point.month}><td>{point.year}</td><td>{point.population}</td><td>{point.capacity}</td><td>{format(point.treasury, 0)}</td><td>{format(point.foodMonths)}</td><td>{format(point.spiritFood)}</td><td>{format(point.visibility)}</td></tr>)}</tbody></table></div></Card>
  </div>;
}

function ChartCard({ title, unit, children }: { title: string; unit: string; children: React.ReactElement }) {
  return <Card title={title} eyebrow={unit.toUpperCase()}><div className="chart"><ResponsiveContainer width="100%" height={280}>{children}</ResponsiveContainer></div></Card>;
}
