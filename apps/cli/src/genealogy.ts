import type { CharacterId, CharacterState, GameState } from "../../../packages/domain-common/src/index.js";
import type { Locale } from "../../../packages/i18n/src/index.js";
import { t } from "../../../packages/i18n/src/index.js";

const RANK_NAMES: Record<string, string> = {
  ordinary: "Người thường", body_tempering: "Luyện Thân", bone_strengthening: "Cường Cốt", strongman: "Tráng Sĩ", hero: "Hào Kiệt",
  national_champion: "Quốc Sĩ", grandmaster: "Tông Sư", great_grandmaster: "Đại Tông Sư", martial_saint: "Võ Thánh", human_immortal: "Nhân Tiên",
};

export interface FamilyTreeOptions { livingOnly?: boolean; maxDepth?: number }

function ageAtLastKnownMonth(state: GameState, person: CharacterState): number {
  return Math.max(0, Math.floor(((person.identity.deathMonth ?? state.clock.totalMonths) - person.identity.birthMonth) / 12));
}

function familyMember(state: GameState, id: CharacterId | undefined): CharacterState | undefined {
  const person = id ? state.characters[id] : undefined;
  return person?.householdRole === "clan_member" ? person : undefined;
}

function historicalPartners(state: GameState, person: CharacterState): CharacterState[] {
  const ids = new Set<CharacterId>();
  for (const spouseId of person.spouseIds ?? []) ids.add(spouseId);
  if (person.spouseId) ids.add(person.spouseId);
  for (const marriage of state.marriages ?? []) {
    if (!marriage.spouseIds.includes(person.id)) continue;
    ids.add(marriage.spouseIds[0] === person.id ? marriage.spouseIds[1] : marriage.spouseIds[0]);
  }
  for (const childId of person.children) {
    const child = familyMember(state, childId);
    for (const parentId of child?.parents ?? []) if (parentId !== person.id) ids.add(parentId);
  }
  return sortedByBirth([...ids].map(id => familyMember(state, id)).filter((partner): partner is CharacterState => Boolean(partner)));
}

function hasLivingLine(state: GameState, person: CharacterState, checking = new Set<CharacterId>()): boolean {
  if (person.status === "alive") return true;
  if (checking.has(person.id)) return false;
  checking.add(person.id);
  return person.children.some(id => {
    const child = familyMember(state, id);
    return child ? hasLivingLine(state, child, checking) : false;
  });
}

function memberLabel(state: GameState, person: CharacterState): string {
  const family = state.families[state.playerFamilyId];
  const status = person.status === "alive" ? "●" : person.status === "dead" ? "†" : "↗";
  const tags: string[] = [];
  if (family.leaderId === person.id) tags.push("Tộc trưởng");
  if (family.coLeaderId === person.id) tags.push("Đồng tộc trưởng");
  if (family.stewardId === person.id) tags.push("Quản gia");
  if (family.coStewardId === person.id) tags.push("Đồng quản gia");
  const details = [`${ageAtLastKnownMonth(state, person)}t`];
  if (person.status === "alive" && person.occupation) details.push(person.occupation);
  if (person.martialRank !== "ordinary") details.push(RANK_NAMES[person.martialRank] ?? person.martialRank);
  return `${person.identity.familyName} ${person.identity.firstName} ${status}${tags.length ? ` [${tags.join(" · ")}]` : ""} · ${details.join(" · ")}`;
}

function sortedByBirth(people: CharacterState[]): CharacterState[] {
  return people.sort((a, b) => a.identity.birthMonth - b.identity.birthMonth || String(a.id).localeCompare(String(b.id)));
}

export function renderFamilyTree(state: GameState, locale: Locale, options: FamilyTreeOptions = {}): string[] {
  const clan = Object.values(state.characters).filter(person => person.householdRole === "clan_member");
  const relevant = (person: CharacterState) => !options.livingOnly || hasLivingLine(state, person) || historicalPartners(state, person).some(partner => partner.status === "alive");
  const visible = clan.filter(relevant); const visibleIds = new Set(visible.map(person => person.id));
  const roots = sortedByBirth(visible.filter(person => !person.parents.some(id => visibleIds.has(id))));
  const founderId = state.families[state.playerFamilyId].founderId;
  roots.sort((a, b) => Number(b.id === founderId) - Number(a.id === founderId) || a.identity.generation - b.identity.generation || a.identity.birthMonth - b.identity.birthMonth);
  const visited = new Set<CharacterId>(); const lines: string[] = [t(locale, "genealogy.treeTitle"), ""];

  const markHiddenBranch = (person: CharacterState): void => {
    if (visited.has(person.id)) return;
    visited.add(person.id);
    const partners = historicalPartners(state, person).filter(relevant);
    for (const partner of partners) visited.add(partner.id);
    const childIds = new Set<CharacterId>([...person.children, ...partners.flatMap(partner => partner.children)]);
    for (const childId of childIds) {
      const child = familyMember(state, childId);
      if (child && relevant(child)) markHiddenBranch(child);
    }
  };

  const renderPerson = (person: CharacterState, prefix: string, connector: string, depth: number): void => {
    if (visited.has(person.id)) return;
    const partners = historicalPartners(state, person).filter(partner => relevant(partner) && !visited.has(partner.id));
    visited.add(person.id); for (const partner of partners) visited.add(partner.id);
    const partnerLabel = partners.length ? ` ── ${partners.map(partner => memberLabel(state, partner)).join(" / ")}` : "";
    lines.push(`${prefix}${connector}${memberLabel(state, person)}${partnerLabel}`);
    const childIds = new Set<CharacterId>([...person.children, ...partners.flatMap(partner => partner.children)]);
    const children = sortedByBirth([...childIds].map(id => familyMember(state, id)).filter((child): child is CharacterState => Boolean(child && relevant(child) && !visited.has(child.id))));
    if (options.maxDepth !== undefined && depth >= options.maxDepth && children.length) {
      lines.push(`${prefix}   └─ … ${t(locale, "genealogy.hiddenDescendants", { count: children.length })}`);
      for (const child of children) markHiddenBranch(child);
      return;
    }
    children.forEach((child, index) => {
      const last = index === children.length - 1;
      renderPerson(child, `${prefix}${connector ? (connector === "└─ " ? "   " : "│  ") : ""}`, last ? "└─ " : "├─ ", depth + 1);
    });
  };

  let branch = 0;
  for (const root of [...roots, ...sortedByBirth(visible.filter(person => !roots.includes(person)))]) {
    if (visited.has(root.id)) continue;
    branch += 1; lines.push(branch === 1 ? t(locale, "genealogy.mainBranch") : t(locale, "genealogy.otherBranch", { branch }));
    renderPerson(root, "", "", 1); lines.push("");
  }
  if (branch === 0) lines.push(t(locale, "genealogy.noMembers"), "");
  lines.push(t(locale, "genealogy.legend"));
  return lines;
}
