import { hierarchy, tree, type HierarchyPointNode } from "d3-hierarchy";
import { LocateFixed, Minus, Plus, Search, UserRound } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { nameOf, selectGenealogyModel, type GenealogyUnit } from "../../../../packages/game-read-model/src/index.js";
import { Button, Card, Empty, ScreenHeader } from "../components/ui.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";

interface TreeDatum { unit?: GenealogyUnit; children?: TreeDatum[] }

export default function GenealogyScreen() {
  const { state } = useGameSession();
  const { locale, t } = useLocale();
  const [params, setParams] = useSearchParams();
  const [livingOnly, setLivingOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 40, y: 40 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | undefined>(undefined);
  const model = useMemo(() => state ? selectGenealogyModel(state) : undefined, [state]);
  const layout = useMemo(() => {
    if (!model) return undefined;
    const visible = model.units.filter(unit => !livingOnly || unit.living);
    const visibleIds = new Set(visible.map(unit => unit.id));
    const childrenByParent = new Map<string, GenealogyUnit[]>();
    for (const unit of visible) {
      const parent = unit.parentUnitIds.find(id => visibleIds.has(id));
      if (!parent) continue;
      const list = childrenByParent.get(parent) ?? []; list.push(unit); childrenByParent.set(parent, list);
    }
    const build = (unit: GenealogyUnit, seen: Set<string>): TreeDatum => {
      if (seen.has(unit.id)) return { unit };
      const next = new Set(seen); next.add(unit.id);
      return { unit, children: (childrenByParent.get(unit.id) ?? []).map(child => build(child, next)) };
    };
    const roots = visible.filter(unit => !unit.parentUnitIds.some(id => visibleIds.has(id)));
    const data: TreeDatum = { children: roots.map(unit => build(unit, new Set())) };
    return tree<TreeDatum>().nodeSize([190, 150])(hierarchy(data));
  }, [livingOnly, model]);
  if (!state || !model || !layout) return null;
  const nodes = layout.descendants().filter(node => node.data.unit) as Array<HierarchyPointNode<TreeDatum> & { data: { unit: GenealogyUnit } }>;
  const links = layout.links().filter(link => link.target.data.unit);
  const focus = params.get("focus");
  const findPerson = () => {
    const person = Object.values(model.people).find(item => nameOf(item).toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
    if (person) setParams({ focus: String(person.id) });
  };
  return <div className="screen">
    <ScreenHeader eyebrow={t("genealogy.eyebrow")} title={t("genealogy.title")} description={t("genealogy.description", { households: model.units.length, people: Object.keys(model.people).length })} />
    <div className="genealogy-toolbar">
      <label className="search-field"><Search /><input value={query} placeholder={t("genealogy.search")} onChange={event => setQuery(event.target.value)} onKeyDown={event => event.key === "Enter" && findPerson()} /></label>
      <Button variant="secondary" onClick={findPerson}>{t("genealogy.find")}</Button>
      <label className="check"><input type="checkbox" checked={livingOnly} onChange={event => setLivingOnly(event.target.checked)} /> {t("genealogy.livingOnly")}</label>
      <div className="zoom-controls"><Button variant="ghost" aria-label={t("genealogy.zoomOut")} onClick={() => setScale(value => Math.max(.45, value - .15))}><Minus /></Button><Button variant="ghost" aria-label={t("genealogy.fit")} onClick={() => { setScale(.8); setOffset({ x: 60, y: 60 }); }}><LocateFixed /></Button><Button variant="ghost" aria-label={t("genealogy.zoomIn")} onClick={() => setScale(value => Math.min(2, value + .15))}><Plus /></Button></div>
    </div>
    <Card tone="genealogy-card">
      {!nodes.length ? <Empty title={t("genealogy.emptyTitle")}>{t("genealogy.emptyDescription")}</Empty> : <div className="genealogy-canvas"
        onPointerDown={event => { drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={event => { if (drag.current) setOffset({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y }); }}
        onPointerUp={() => { drag.current = undefined; }}>
        <svg viewBox="0 0 1400 760" role="img" aria-label={t("genealogy.diagram")}>
          <g transform={`translate(${offset.x} ${offset.y}) scale(${scale})`}>
            {links.map((link, index) => <path className="genealogy-link" key={index} d={`M${link.source.x},${link.source.y + 48} C${link.source.x},${link.source.y + 95} ${link.target.x},${link.target.y - 95} ${link.target.x},${link.target.y - 48}`} />)}
            {nodes.map(node => {
              const unit = node.data.unit; const people = unit.personIds.map(id => model.people[id]!).filter(Boolean);
              const active = focus && unit.personIds.includes(focus as never);
              return <g className={`genealogy-node ${active ? "active" : ""}`} transform={`translate(${node.x - 82} ${node.y - 44})`} key={unit.id} onClick={() => setParams({ focus: String(unit.personIds[0]) })}>
                <rect width="164" height={Math.max(88, 34 + people.length * 26)} rx="10" />
                <text x="14" y="22">{t("genealogy.generation", { generation: unit.generation })} · {unit.living ? t("genealogy.livingLine") : t("genealogy.historical")}</text>
                {people.map((person, index) => <LinkSvg key={person.id} x={14} y={48 + index * 26} href={`/clan/members/${person.id}`} label={`${person.status === "alive" ? "●" : "†"} ${nameOf(person)}`} />)}
              </g>;
            })}
          </g>
        </svg>
      </div>}
    </Card>
    <details className="accessible-tree">
      <summary>{t("genealogy.accessibleTree")}</summary>
      {model.units.sort((a, b) => a.generation - b.generation).map(unit => <section key={unit.id}><h3>{t("genealogy.householdGeneration", { generation: unit.generation })}</h3>{unit.personIds.map(id => <Link to={`/clan/members/${id}`} key={id}><UserRound />{nameOf(model.people[id])}</Link>)}</section>)}
    </details>
  </div>;
}

function LinkSvg({ x, y, href, label }: { x: number; y: number; href: string; label: string }) {
  return <a href={href}><text x={x} y={y}>{label}</text></a>;
}
