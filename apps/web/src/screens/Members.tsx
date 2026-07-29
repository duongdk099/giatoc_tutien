import { useVirtualizer } from "@tanstack/react-virtual";
import { Filter, Search, SlidersHorizontal, UserRound } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { CharacterId, CultivationDuty, MartialRank, Occupation } from "../../../../packages/domain-common/src/index.js";
import { ageOf, MARTIAL_RANK_ORDER, nameOf } from "../../../../packages/game-read-model/src/index.js";
import { cultivationDutyLabel, cultivationRealmLabel, martialRankLabel, occupationLabel } from "../../../../packages/i18n/src/index.js";
import { CharacterSheet } from "../components/CharacterSheet.js";
import { Button, Empty, ScreenHeader, format } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";

type Kind = "all" | "clan" | "servant" | "martial" | "cultivator" | "idle";
type Sort = "power" | "name" | "age" | "intelligence" | "health";

export default function MembersScreen() {
  const { state, preferences } = useGameSession();
  const { locale, t } = useLocale();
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
    <ScreenHeader eyebrow={t("member.eyebrow")} title={t("nav.members")} description={t("member.matching", { count: members.length })} actions={<Button variant="ghost" icon={<SlidersHorizontal />} onClick={() => { setKind("all"); setOccupation("all"); setRank("all"); setDuty("all"); }}>{t("member.clearFilters")}</Button>} />
    <section className="filter-bar" aria-label={t("member.filters")}>
      <label className="search-field"><Search /><input aria-label={t("member.search")} placeholder={t("member.searchPlaceholder")} value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label><Filter /><select aria-label={t("member.group")} value={kind} onChange={event => setKind(event.target.value as Kind)}><option value="all">{t("member.allLiving")}</option><option value="clan">{t("member.clan")}</option><option value="servant">{t("member.hired")}</option><option value="martial">{t("member.martial")}</option><option value="cultivator">{t("member.cultivator")}</option><option value="idle">{t("member.idle")}</option></select></label>
      <select aria-label={t("member.occupation")} value={occupation} onChange={event => setOccupation(event.target.value as Occupation | "all")}><option value="all">{t("member.allOccupations")}</option>{(["farmer", "trader", "teacher", "scholar", "physician", "trainer", "artisan"] as Occupation[]).map(id => <option value={id} key={id}>{occupationLabel(locale, id)}</option>)}</select>
      <select aria-label={t("member.rank")} value={rank} onChange={event => setRank(event.target.value as MartialRank | "all")}><option value="all">{t("member.allRanks")}</option>{MARTIAL_RANK_ORDER.map(id => <option value={id} key={id}>{martialRankLabel(locale, id)}</option>)}</select>
      <select aria-label={t("member.sort")} value={sort} onChange={event => setSort(event.target.value as Sort)}><option value="power">{t("member.power")}</option><option value="name">{t("member.name")}</option><option value="age">{t("member.age")}</option><option value="intelligence">{t("member.intelligence")}</option><option value="health">{t("member.health")}</option></select>
    </section>
    {!members.length ? <Empty title={t("member.emptyTitle")}>{t("member.emptyDescription")}</Empty> : <div className="member-table">
      <div className="member-head" role="row"><span>{t("member.character")}</span><span>{t("member.age")}</span><span>{t("member.realm")}</span><span>{t("member.stats")}</span><span>{t("member.duty")}</span></div>
      <div className="member-scroll" ref={parentRef} role="grid" aria-rowcount={members.length}>
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map(row => {
            const person = members[row.index]!;
            return <button aria-label={t("member.openProfile", { name: nameOf(person) })} className="member-row" key={person.id} onClick={() => open(person.id)} style={{ height: row.size, transform: `translateY(${row.start}px)` }}>
              <span className="member-identity"><i className={person.cultivation ? "spirit" : ""}>{person.cultivation ? "仙" : <UserRound />}</i><span><b>{nameOf(person)}</b><small>{person.householdRole === "servant" ? person.servantEmployment?.contractKind === "martial_retainer" ? t("member.retainer") : t("member.servant") : t("member.generation", { generation: person.identity.generation })}</small></span></span>
              <span data-label={t("member.age")}>{ageOf(person, state.clock.totalMonths)}</span>
              <span data-label={t("member.realm")}><b>{person.cultivation ? cultivationRealmLabel(locale, person.cultivation.realm, person.cultivation.layer) : martialRankLabel(locale, person.martialRank)}</b></span>
              <span data-label={t("member.stats")}>{format(person.attributes.intelligence, 0)} / {format(person.attributes.health, 0)} / {format(person.skills.martialArts, 0)}</span>
              <span data-label={t("member.duty")}>{person.cultivation ? cultivationDutyLabel(locale, person.cultivation.duty) : person.occupation ? occupationLabel(locale, person.occupation) : t("member.household")}</span>
            </button>;
          })}
        </div>
      </div>
    </div>}
    {params.characterId && <CharacterSheet id={params.characterId as CharacterId} />}
  </div>;
}
