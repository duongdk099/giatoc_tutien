import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  BarChart3, BookOpenText, Building2, ChevronLeft, ChevronRight, CircleDollarSign, Clock3,
  Dna, Ellipsis, Footprints, Home, Landmark, MapPinned, Menu, Mountain, Settings, Shield, Sparkles, Trees, Users, X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { selectFamilySummary } from "../../../../packages/game-read-model/src/index.js";
import { AdvanceControls } from "../components/AdvanceControls.js";
import { Button, ErrorBanner, format, TooltipText } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

const navigation = [
  { label: "Tổng quan", to: "/overview", icon: Home, group: "Tổng quan" },
  { label: "Nhân khẩu", to: "/clan/members", icon: Users, group: "Gia tộc" },
  { label: "Gia phả", to: "/clan/genealogy", icon: Dna, group: "Gia tộc" },
  { label: "Kinh tế", to: "/management/economy", icon: CircleDollarSign, group: "Quản trị" },
  { label: "Công trình", to: "/management/projects", icon: Building2, group: "Quản trị" },
  { label: "Truyền thừa", to: "/management/legacy", icon: Landmark, group: "Quản trị" },
  { label: "Võ đạo", to: "/paths/martial", icon: Shield, group: "Đạo lộ" },
  { label: "Tiên đạo", to: "/paths/immortal", icon: Sparkles, group: "Đạo lộ" },
  { label: "Thiên hạ", to: "/world/map", icon: MapPinned, group: "Thế giới" },
  { label: "Nhân sinh", to: "/life", icon: Footprints, group: "Thế giới" },
  { label: "Biên niên", to: "/chronicle/timeline", icon: BookOpenText, group: "Biên niên" },
  { label: "Phân tích", to: "/chronicle/analytics", icon: BarChart3, group: "Biên niên" },
] as const;

function SideNavigation() {
  const { preferences, setPreferences, state, autosaveStatus } = useGameSession();
  const groups = [...new Set(navigation.map(item => item.group))];
  return <aside className={`sidebar ${preferences.sidebarCollapsed ? "sidebar--collapsed" : ""}`}>
    <div className="brand"><span className="brand__mark"><Trees /></span><span><b>Phạm Gia Ký</b><small>Gia tộc tu tiên ký</small></span></div>
    <nav aria-label="Điều hướng chính">
      {groups.map(group => <div className="nav-group" key={group}>
        <span className="nav-group__label">{group}</span>
        {navigation.filter(item => item.group === group).map(({ label, to, icon: Icon }) =>
          <NavLink key={to} title={label} to={to} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}><Icon /><span>{label}</span></NavLink>)}
      </div>)}
    </nav>
    <div className="sidebar__bottom">
      {state && <div className="mode-chip"><small>Quản trị</small><b>{state.families[state.playerFamilyId].governanceMode === "full_autonomy" ? "Toàn quyền" : state.families[state.playerFamilyId].governanceMode === "assisted" ? "Hỗ trợ" : "Thủ công"}</b></div>}
      <NavLink className="nav-link" to="/settings"><Settings /><span>Cài đặt & save</span><i className={`save-dot save-dot--${autosaveStatus}`} /></NavLink>
      <button className="sidebar-toggle" aria-label={preferences.sidebarCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"} onClick={() => setPreferences({ sidebarCollapsed: !preferences.sidebarCollapsed })}>
        {preferences.sidebarCollapsed ? <ChevronRight /> : <><ChevronLeft /><span>Thu gọn</span></>}
      </button>
    </div>
  </aside>;
}

function MobileNavigation() {
  const main = navigation.filter(item => ["/overview", "/clan/members", "/paths/immortal", "/chronicle/timeline"].includes(item.to));
  return <nav className="mobile-nav" aria-label="Điều hướng di động">
    {main.map(({ label, to, icon: Icon }) => <NavLink to={to} key={to} className={({ isActive }) => isActive ? "active" : ""}><Icon /><span>{label}</span></NavLink>)}
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="mobile-nav__more"><Ellipsis /><span>Thêm</span></DropdownMenu.Trigger>
      <DropdownMenu.Portal><DropdownMenu.Content className="dropdown" sideOffset={10} align="end">
        {navigation.filter(item => !main.includes(item)).map(({ label, to, icon: Icon }) => <DropdownMenu.Item asChild key={to}><NavLink to={to}><Icon />{label}</NavLink></DropdownMenu.Item>)}
        <DropdownMenu.Separator />
        <DropdownMenu.Item asChild><NavLink to="/settings"><Settings />Cài đặt & save</NavLink></DropdownMenu.Item>
      </DropdownMenu.Content></DropdownMenu.Portal>
    </DropdownMenu.Root>
  </nav>;
}

function TopStatus() {
  const { state } = useGameSession();
  if (!state) return null;
  const summary = selectFamilySummary(state); const family = summary.family;
  const resource = [
    { label: "Dân số", value: `${summary.population}/${summary.capacity}`, hint: "Người sống trên sức chứa hiện tại." },
    { label: "Lương thực", value: `${format(summary.foodMonths)} tháng`, hint: "Số tháng gia tộc có thể duy trì với mức tiêu thụ hiện tại.", warning: summary.foodMonths < 6 },
    { label: "Ngân quỹ", value: format(family.treasury, 0), hint: "Tiền dùng cho vật tư, công trình, lương và hành động." },
    { label: "Linh thực", value: format(family.spiritFood), hint: "Tài nguyên để thử căn, tu luyện và phá cảnh.", spirit: true },
  ];
  return <header className="topbar">
    <div className="calendar"><Clock3 /><span><small>{state.perspective.mode === "character" ? "Nhân sinh" : "Thiên lịch"}</small><b>Năm {state.clock.year} · Tháng {state.clock.month}{state.perspective.mode === "character" ? ` · Ngày ${state.clock.day}` : ""}</b></span></div>
    <div className="resource-strip">{resource.map(item => <TooltipText content={item.hint} key={item.label}><div className={`${item.warning ? "warning" : ""} ${item.spirit ? "spirit" : ""}`} tabIndex={0}><small>{item.label}</small><b>{item.value}</b></div></TooltipText>)}</div>
    <AdvanceControls />
  </header>;
}

export function AppShell() {
  const { state, status, errors, clearErrors, lastAdvance, autosaveStatus } = useGameSession();
  const [summaryOpen, setSummaryOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  if (!state && status === "booting") return <div className="boot"><span className="brand__mark"><Trees /></span><h1>Đang khai mở gia phả…</h1><p>Đang đọc autosave và dựng thế giới.</p></div>;
  if (!state) return <div className="fatal"><h1>Không thể mở game</h1><ErrorBanner errors={errors} onClose={clearErrors} /><Button onClick={() => window.location.reload()}>Thử lại</Button></div>;
  return <div className="app-shell">
    <SideNavigation />
    <main>
      <TopStatus />
      {autosaveStatus === "error" && <div className="save-warning" role="alert">Không thể ghi autosave vào trình duyệt. Hãy xuất save thủ công trong Cài đặt.</div>}
      <ErrorBanner errors={errors} onClose={clearErrors} />
      <div className="page"><Outlet /></div>
    </main>
    <MobileNavigation />
    {lastAdvance && state.perspective.mode === "family" && summaryOpen && <aside className="result-toast" aria-live="polite">
      <button aria-label="Đóng tổng kết" onClick={() => setSummaryOpen(false)}><X /></button>
      <strong>{lastAdvance.cancelled ? "Đã dừng mô phỏng" : `Đã tiến ${lastAdvance.months} tháng`}</strong>
      <span>Dân số {lastAdvance.population >= 0 ? "+" : ""}{lastAdvance.population} · Quỹ {lastAdvance.treasury >= 0 ? "+" : ""}{format(lastAdvance.treasury)} · Lương {lastAdvance.foodMonths >= 0 ? "+" : ""}{format(lastAdvance.foodMonths)} tháng</span>
      <button onClick={() => { setSummaryOpen(false); navigate("/chronicle/reports"); }}>Xem báo cáo</button>
    </aside>}
    {state.gameOver && <div className="game-over" role="dialog" aria-modal="true">
      <div><Mountain /><span className="eyebrow">Gia phả khép lại</span><h1>Phạm gia đã tuyệt tự</h1><p>Dòng họ kết thúc vào tháng {state.gameOver.month}. Mày vẫn có thể xuất save để lưu lại biên niên.</p><div><Button onClick={() => navigate("/settings")}>Quản lý save</Button><Button variant="ghost" onClick={() => navigate("/chronicle/timeline")}>Xem biên niên</Button></div></div>
    </div>}
  </div>;
}
