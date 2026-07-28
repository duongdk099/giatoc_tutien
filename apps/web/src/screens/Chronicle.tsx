import { BarChart3, BookOpenText, CalendarDays, Filter, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { nameOf, selectAnalyticsSeries } from "../../../../packages/game-read-model/src/index.js";
import { Card, Empty, Hint, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

type ChronicleMode = "timeline" | "reports";
export default function ChronicleScreen({ mode = "timeline" }: { mode?: ChronicleMode }) {
  const { state, reports } = useGameSession();
  const [category, setCategory] = useState("all"); const [importance, setImportance] = useState("all"); const [query, setQuery] = useState("");
  if (!state) return null;
  const family = state.families[state.playerFamilyId];
  const entries = state.history.slice().reverse().filter(item => category === "all" || item.category === category).filter(item => importance === "all" || item.importance >= Number(importance)).filter(item => !query || `${item.title} ${item.description}`.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi")));
  return <div className="screen">
    <ScreenHeader eyebrow="Ghi chép vạn đại" title="Biên niên" description="Lọc đại sự, đọc báo cáo advance và nhìn gia tộc thay đổi qua thời gian." actions={<div className="segmented"><Link className={mode === "timeline" ? "active" : ""} to="/chronicle/timeline">Timeline</Link><Link className={mode === "reports" ? "active" : ""} to="/chronicle/reports">Báo cáo</Link><Link to="/chronicle/analytics"><BarChart3 /> Phân tích</Link></div>} />
    {mode === "timeline" ? <><div className="filter-bar chronicle-filters"><label className="search-field"><Search /><input placeholder="Tìm trong biên niên…" value={query} onChange={event => setQuery(event.target.value)} /></label><label><Filter /><select value={category} onChange={event => setCategory(event.target.value)}><option value="all">Mọi loại sự kiện</option><option value="birth">Sinh</option><option value="death">Mất</option><option value="marriage">Hôn phối</option><option value="succession">Kế vị</option><option value="major_event">Đại sự</option></select></label><select value={importance} onChange={event => setImportance(event.target.value)}><option value="all">Mọi mức quan trọng</option><option value="3">Từ mức 3</option><option value="4">Từ mức 4</option><option value="5">Chỉ mức 5</option></select></div>
      <Card title={`${entries.length} mốc phù hợp`} eyebrow="TIMELINE"><div className="history-list">{entries.slice(0, 150).map(item => <article className="history-item" key={item.id}><span className={`importance importance--${item.importance}`}><CalendarDays /></span><div><small>Năm {Math.floor(item.month / 12) + 1} · {item.category}</small><h3>{item.title}</h3><p>{item.description}</p>{item.characterIds?.map(id => <Link to={`/clan/members/${id}`} key={id}>{nameOf(state.characters[id])}</Link>)}</div></article>)}</div>{!entries.length && <Empty title="Không có mốc phù hợp">Hãy bỏ bớt bộ lọc hoặc advance thêm thời gian.</Empty>}</Card>
    </> : <Reports reports={reports} />}
  </div>;
}

function Reports({ reports }: { reports: Array<{ title: string; lines: string[] }> }) {
  if (!reports.length) return <Empty title="Chưa có báo cáo">Advance ít nhất một tháng để tạo báo cáo.</Empty>;
  return <div className="report-grid">{reports.map(report => <Card title={report.title} eyebrow="TỔNG KẾT" key={report.title}><ul className="report-list">{report.lines.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ul></Card>)}</div>;
}

export function AnalyticsScreen() {
  const { state } = useGameSession();
  const [range, setRange] = useState<"all" | "10" | "25">("all");
  const [series, setSeries] = useState({ population: true, treasury: true, foodMonths: true, spiritFood: false, visibility: false });
  if (!state) return null;
  const analytics = selectAnalyticsSeries(state);
  const data = analytics.annual.slice(range === "all" ? 0 : -Number(range)).map(point => ({ ...point, label: `N${point.year}` }));
  const toggle = (key: keyof typeof series) => setSeries(current => ({ ...current, [key]: !current[key] }));
  return <div className="screen">
    <ScreenHeader eyebrow="Dữ liệu trường tồn" title="Phân tích gia tộc" description="Snapshot hằng năm giúp nhìn xu hướng mà không làm thay đổi mô phỏng." actions={<div className="chart-controls"><select value={range} onChange={event => setRange(event.target.value as typeof range)}><option value="all">Toàn bộ dữ liệu</option><option value="25">25 năm gần nhất</option><option value="10">10 năm gần nhất</option></select></div>} />
    <Hint><BookOpenText /> {analytics.coverageLabel} Save v12 chỉ có dữ liệu từ thời điểm migrate.</Hint>
    {!data.length ? <Empty title="Chưa có snapshot">Advance qua ít nhất một mốc năm để bắt đầu biểu đồ.</Empty> : <div className="chart-grid">
      <ChartCard title="Dân số & sức chứa" unit="người"><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#263341" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Line hide={!series.population} type="monotone" dataKey="population" name="Dân số" stroke="#D9A441" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="capacity" name="Sức chứa" stroke="#5B9DFF" strokeDasharray="5 5" dot={false} /></LineChart></ChartCard>
      <ChartCard title="Ngân quỹ & lương thực" unit="giá trị"><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#263341" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Line hide={!series.treasury} type="monotone" dataKey="treasury" name="Ngân quỹ" stroke="#D9A441" strokeWidth={2} dot={false} /><Line hide={!series.foodMonths} type="monotone" dataKey="foodMonths" name="Tháng lương thực" stroke="#58C787" strokeWidth={2} dot={false} /><Line hide={!series.spiritFood} type="monotone" dataKey="spiritFood" name="Linh thực" stroke="#49C5B6" strokeWidth={2} dot={false} /></LineChart></ChartCard>
      <ChartCard title="Tiên đạo" unit="mức"><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#263341" /><XAxis dataKey="label" /><YAxis domain={[0, 100]} /><Tooltip /><Legend /><Line hide={!series.visibility} type="monotone" dataKey="visibility" name="Visibility" stroke="#EF6A6A" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="favor" name="Favor" stroke="#49C5B6" strokeWidth={2} dot={false} /></LineChart></ChartCard>
    </div>}
    <Card title="Chọn lớp dữ liệu" eyebrow="HIỂN THỊ"><div className="toggle-grid">{Object.entries({ population: "Dân số", treasury: "Ngân quỹ", foodMonths: "Tháng lương thực", spiritFood: "Linh thực", visibility: "Visibility" }).map(([key, label]) => <label key={key}><input type="checkbox" checked={series[key as keyof typeof series]} onChange={() => toggle(key as keyof typeof series)} />{label}</label>)}</div></Card>
    <Card title="Bảng số liệu accessible" eyebrow="DỮ LIỆU THÔ"><div className="data-table-wrap"><table><caption className="sr-only">Snapshot hằng năm của gia tộc</caption><thead><tr><th>Năm</th><th>Dân số</th><th>Sức chứa</th><th>Ngân quỹ</th><th>Lương thực</th><th>Linh thực</th><th>Visibility</th></tr></thead><tbody>{data.slice().reverse().map(point => <tr key={point.month}><td>{point.year}</td><td>{point.population}</td><td>{point.capacity}</td><td>{format(point.treasury, 0)}</td><td>{format(point.foodMonths)}</td><td>{format(point.spiritFood)}</td><td>{format(point.visibility)}</td></tr>)}</tbody></table></div></Card>
  </div>;
}

function ChartCard({ title, unit, children }: { title: string; unit: string; children: React.ReactElement }) {
  return <Card title={title} eyebrow={unit.toUpperCase()}><div className="chart"><ResponsiveContainer width="100%" height={280}>{children}</ResponsiveContainer></div></Card>;
}
