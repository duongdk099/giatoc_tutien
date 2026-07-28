import { useVirtualizer } from "@tanstack/react-virtual";
import { Filter, Search, SlidersHorizontal, UserRound } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { CharacterId, CultivationDuty, MartialRank, Occupation } from "../../../../packages/domain-common/src/index.js";
import { ageOf, cultivationName, DUTY_NAMES, MARTIAL_RANK_NAMES, MARTIAL_RANK_ORDER, nameOf, OCCUPATION_NAMES } from "../../../../packages/game-read-model/src/index.js";
import { CharacterSheet } from "../components/CharacterSheet.js";
import { Button, Empty, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";

type Kind = "all" | "clan" | "servant" | "martial" | "cultivator" | "idle";
type Sort = "power" | "name" | "age" | "intelligence" | "health";

export default function MembersScreen() {
  const { state, preferences } = useGameSession();
  const navigate = useNavigate(); const params = useParams();
  const [query, setQuery] = useState(""); const deferredQuery = useDeferredValue(query);
  const [kind, setKind] = useState<Kind>("all"); const [sort, setSort] = useState<Sort>("power");
  const [occupation, setOccupation] = useState<Occupation | "all">("all");
  const [rank, setRank] = useState<MartialRank | "all">("all");
  const [duty, setDuty] = useState<CultivationDuty | "all">("all");
  const parentRef = useRef<HTMLDivElement>(null);
  const members = useMemo(() => {
    if (!state) return [];
    const needle = deferredQuery.trim().toLocaleLowerCase("vi");
    return Object.values(state.characters).filter(person => {
      if (person.status !== "alive") return false;
      if (kind === "clan" && person.householdRole !== "clan_member") return false;
      if (kind === "servant" && person.householdRole !== "servant") return false;
      if (kind === "martial" && person.martialRank === "ordinary") return false;
      if (kind === "cultivator" && !person.cultivation) return false;
      if (kind === "idle" && (person.occupation || person.cultivation || ageOf(person, state.clock.totalMonths) < 16)) return false;
      if (occupation !== "all" && person.occupation !== occupation) return false;
      if (rank !== "all" && person.martialRank !== rank) return false;
      if (duty !== "all" && person.cultivation?.duty !== duty) return false;
      return !needle || nameOf(person).toLocaleLowerCase("vi").includes(needle);
    }).sort((a, b) => sort === "name" ? nameOf(a).localeCompare(nameOf(b), "vi")
      : sort === "age" ? ageOf(b, state.clock.totalMonths) - ageOf(a, state.clock.totalMonths)
        : sort === "intelligence" ? b.attributes.intelligence - a.attributes.intelligence
          : sort === "health" ? b.attributes.health - a.attributes.health
            : Number(Boolean(b.cultivation)) - Number(Boolean(a.cultivation)) || MARTIAL_RANK_ORDER.indexOf(b.martialRank) - MARTIAL_RANK_ORDER.indexOf(a.martialRank));
  }, [deferredQuery, duty, kind, occupation, rank, sort, state]);
  const virtualizer = useVirtualizer({ count: members.length, getScrollElement: () => parentRef.current, estimateSize: () => preferences.density === "compact" ? 56 : 70, overscan: 8 });
  if (!state) return null;
  const open = (id: CharacterId) => navigate(`/clan/members/${id}`);
  return <div className="screen">
    <ScreenHeader eyebrow="Sổ bộ gia tộc" title="Nhân khẩu" description={`${members.length} người phù hợp bộ lọc hiện tại`} actions={<Button variant="ghost" icon={<SlidersHorizontal />} onClick={() => { setKind("all"); setOccupation("all"); setRank("all"); setDuty("all"); }}>Xóa lọc</Button>} />
    <section className="filter-bar" aria-label="Lọc nhân khẩu">
      <label className="search-field"><Search /><input aria-label="Tìm nhân vật" placeholder="Tìm theo tên…" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label><Filter /><select aria-label="Nhóm nhân vật" value={kind} onChange={event => setKind(event.target.value as Kind)}><option value="all">Tất cả người sống</option><option value="clan">Tộc nhân</option><option value="servant">Nhân sự thuê</option><option value="martial">Võ giả</option><option value="cultivator">Tu sĩ</option><option value="idle">Đang nhàn rỗi</option></select></label>
      <select aria-label="Nghề nghiệp" value={occupation} onChange={event => setOccupation(event.target.value as Occupation | "all")}><option value="all">Mọi nghề</option>{Object.entries(OCCUPATION_NAMES).filter(([id]) => id !== "cultivator").map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select>
      <select aria-label="Cảnh giới võ" value={rank} onChange={event => setRank(event.target.value as MartialRank | "all")}><option value="all">Mọi cảnh giới</option>{MARTIAL_RANK_ORDER.map(id => <option value={id} key={id}>{MARTIAL_RANK_NAMES[id]}</option>)}</select>
      <select aria-label="Sắp xếp" value={sort} onChange={event => setSort(event.target.value as Sort)}><option value="power">Sức mạnh</option><option value="name">Tên</option><option value="age">Tuổi</option><option value="intelligence">Trí lực</option><option value="health">Sức khỏe</option></select>
    </section>
    {!members.length ? <Empty title="Không tìm thấy nhân vật">Thử bỏ bớt bộ lọc hoặc dùng từ khóa khác.</Empty> : <div className="member-table">
      <div className="member-head" role="row"><span>Nhân vật</span><span>Tuổi</span><span>Cảnh giới</span><span>Trí / Sức / Võ</span><span>Nhiệm vụ</span></div>
      <div className="member-scroll" ref={parentRef} role="grid" aria-rowcount={members.length}>
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map(row => {
            const person = members[row.index]!;
            return <button aria-label={`Mở hồ sơ ${nameOf(person)}`} className="member-row" key={person.id} onClick={() => open(person.id)} style={{ height: row.size, transform: `translateY(${row.start}px)` }}>
              <span className="member-identity"><i className={person.cultivation ? "spirit" : ""}>{person.cultivation ? "仙" : <UserRound />}</i><span><b>{nameOf(person)}</b><small>{person.householdRole === "servant" ? person.servantEmployment?.contractKind === "martial_retainer" ? "Võ khách" : "Người hầu" : `Đời ${person.identity.generation}`}</small></span></span>
              <span data-label="Tuổi">{ageOf(person, state.clock.totalMonths)}</span>
              <span data-label="Cảnh giới"><b>{person.cultivation ? cultivationName(person) : MARTIAL_RANK_NAMES[person.martialRank]}</b></span>
              <span data-label="Chỉ số">{format(person.attributes.intelligence, 0)} / {format(person.attributes.health, 0)} / {format(person.skills.martialArts, 0)}</span>
              <span data-label="Nhiệm vụ">{person.cultivation ? DUTY_NAMES[person.cultivation.duty] : person.occupation ? OCCUPATION_NAMES[person.occupation] : "Nội vụ"}</span>
            </button>;
          })}
        </div>
      </div>
    </div>}
    {params.characterId && <CharacterSheet id={params.characterId as CharacterId} />}
  </div>;
}
