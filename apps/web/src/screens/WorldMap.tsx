import { Eye, MapPinned, Shield, Sparkles, Swords, UsersRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { selectWorldMap } from "../../../../packages/game-read-model/src/index.js";
import { Button, Card, Empty, Metric, ScreenHeader, format } from "../components/ui.js";
import { ThreeWorldScene } from "../components/ThreeScene.js";
import { useGameSession } from "../session/GameSession.js";

const kindNames = { martial_clan: "Gia tộc võ đạo", immortal_clan: "Tiên gia ẩn thế" } as const;

export default function WorldMapScreen() {
  const { state } = useGameSession();
  const [view, setView] = useState<"3d" | "2d">("3d");
  const [selectedRegionId, setSelectedRegionId] = useState<string>();
  if (!state) return null;
  const map = selectWorldMap(state);
  const selectedRegion = map.regions.find(region => region.id === selectedRegionId) ?? map.regions[0];
  return <div className="screen">
    <ScreenHeader eyebrow="Thiên hạ & thế lực" title="Bản đồ thế lực" description="Võ gia hiện ngoài ánh sáng; tiên gia chỉ lộ diện khi Phạm gia có đủ đạo hạnh để nhìn thấy." actions={<div className="button-row"><Button variant={view === "3d" ? "primary" : "secondary"} onClick={() => setView("3d")}>Không gian 3D</Button><Button variant={view === "2d" ? "primary" : "secondary"} onClick={() => setView("2d")}>Bản đồ 2D</Button><Link className="button button--secondary" to="/chronicle/timeline"><MapPinned />Xem biên niên</Link></div>} />
    <div className="metric-grid">
      <Metric label="Võ gia đã biết" value={map.martialCount} sub={`${Object.values(state.world.factions).filter(faction => faction.kind === "martial_clan").length} thế lực trong vùng`} tone="gold" />
      <Metric label="Tiên gia đã biết" value={map.immortalCount} sub={`${map.hiddenCount} thế lực còn ẩn`} tone="spirit" />
      <Metric label="Cuộc gặp gần đây" value={state.world.encounters.length} sub="Tối đa 100 sự kiện được lưu" />
      <Metric label="Năm hiện tại" value={state.clock.year} sub="Tin tức lan theo thời gian" />
    </div>
    <Card title="Các vùng đất" eyebrow="BẢN ĐỒ NAM SƠN">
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
      <Card title="Thế lực đã lộ diện" eyebrow="QUAN HỆ & ẢNH HƯỞNG">
        {!map.factions.length ? <Empty title="Chưa thấy thế lực nào">Advance thời gian để tin giang hồ lan tới Phạm gia.</Empty> : <div className="world-faction-list">{map.factions.map(faction => <article className={`world-faction ${faction.kind}`} key={faction.id}>
          <span className="avatar">{faction.kind === "immortal_clan" ? <Sparkles /> : <Swords />}</span>
          <div><b>{faction.name}</b><small>{kindNames[faction.kind]} · {faction.specialty}</small><p>{faction.traits.join(" · ")}</p></div>
          <aside><strong>{format(faction.power, 1)}</strong><small>Sức mạnh</small><span className={faction.relation >= 0 ? "success-text" : "danger-text"}>Quan hệ {faction.relation > 0 ? "+" : ""}{format(faction.relation, 0)}</span></aside>
        </article>)}</div>}
        <p className="world-hint"><Eye /> {map.nextImmortalHint}</p>
      </Card>
      <Card title="Gần đây trong thiên hạ" eyebrow="ĐỘI HÌNH & BIẾN CỐ">
        {!map.recentEncounters.length ? <Empty title="Thiên hạ còn im ắng">Các cuộc luận võ, hộ tống và đạo duyên sẽ được ghi tại đây.</Empty> : <div className="world-encounters">{map.recentEncounters.map(item => <article key={item.id}><span className={`encounter-icon ${item.outcome}`}><UsersRound /></span><div><b>{item.title}</b><small>Năm {Math.floor(item.month / 12) + 1} · {item.kind}</small><p>{item.description}</p></div></article>)}</div>}
      </Card>
    </div>
    <Card title="Đội hình thám du" eyebrow="TỰ ĐỘNG HÓA">
      <p><Shield /> Toàn quyền tự cử tối đa ba võ giả hoặc ba tu sĩ phù hợp. Võ gia xuất hiện từ thương lộ và giang hồ; tiên gia cần Phạm gia đã có người tu tiên hoặc một lần bắt được linh khí hiếm.</p>
      <Button variant="ghost" disabled>Đội hình sẽ được chọn ở kỳ advance kế tiếp</Button>
    </Card>
  </div>;
}
