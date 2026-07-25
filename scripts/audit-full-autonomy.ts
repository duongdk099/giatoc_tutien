import { createGame, execute } from "../packages/simulation-core/src/index.js";
import type { CharacterState, GameState } from "../packages/domain-common/src/index.js";

const martialOrder = [
  "ordinary", "body_tempering", "bone_strengthening", "strongman", "hero",
  "national_champion", "grandmaster", "great_grandmaster", "martial_saint", "human_immortal",
] as const;

function cultivationPower(person: CharacterState): number {
  const cultivation = person.cultivation;
  if (!cultivation) return 0;
  if (cultivation.realm === "awakening") return .25;
  if (cultivation.realm === "qi_sensing") return 1;
  if (cultivation.realm === "qi_refining") return 1 + cultivation.layer;
  return 15;
}

function snapshot(state: GameState, recentEvents: ReturnType<typeof execute>["emittedEvents"]) {
  const family = state.families[state.playerFamilyId];
  const living = Object.values(state.characters).filter(person => person.status === "alive");
  const cultivators = living.filter(person => person.cultivation);
  const strongestMartial = [...living].sort((a, b) => martialOrder.indexOf(b.martialRank) - martialOrder.indexOf(a.martialRank))[0];
  const strongestCultivator = [...cultivators].sort((a, b) => cultivationPower(b) - cultivationPower(a))[0];
  const officials = new Set([family.leaderId, family.coLeaderId, family.stewardId, family.coStewardId, family.autonomousMartialFocusId]);
  const idleAdults = living.filter(person => !person.cultivation && !person.occupation && !officials.has(person.id) && state.clock.totalMonths - person.identity.birthMonth >= 16 * 12);
  const unpaidServants = living.filter(person => (person.servantEmployment?.unpaidWageMonths ?? 0) > 0);
  return {
    year: state.clock.year,
    population: living.length,
    treasury: family.treasury,
    food: family.food,
    spiritFood: family.spiritFood,
    contribution: family.contributionTreasury,
    strategy: family.activeStrategy,
    strategyChanges: recentEvents.filter(item => item.type === "FAMILY_STRATEGY_CHANGED").length,
    projects: family.projects,
    branchEstates: family.branchEstates,
    research: Object.fromEntries(Object.entries(family.research.tracks).map(([id, track]) => [id, track.level])),
    idleAdults: idleAdults.length,
    servants: living.filter(person => person.householdRole === "servant").length,
    unpaidServants: unpaidServants.length,
    strongestMartial: strongestMartial?.martialRank,
    martialFocus: family.autonomousMartialFocusId,
    cultivators: cultivators.length,
    cultivatorDetails: cultivators.map(person => ({
      id: person.id, realm: person.cultivation!.realm, layer: person.cultivation!.layer,
      progress: person.cultivation!.progress, duty: person.cultivation!.duty,
      affiliation: person.cultivation!.affiliation, shortage: person.cultivation!.shortageMonths,
      contribution: person.contributionPoints, lifetimeContribution: person.totalContributionPoints ?? person.contributionPoints,
    })),
    strongestCultivator: strongestCultivator?.cultivation
      ? `${strongestCultivator.cultivation.realm}:${strongestCultivator.cultivation.layer}`
      : undefined,
    strongestCultivatorContribution: strongestCultivator?.contributionPoints ?? 0,
    cultivationFocus: family.autonomousCultivationFocusId,
    visibility: family.immortalPath.visibility,
    favor: family.immortalPath.favor,
    spiritField: family.immortalPath.spiritFieldLevel,
    threatsSuffered: recentEvents.filter(item => item.type === "IMMORTAL_PRESSURE_SUFFERED").length,
  };
}

let state = createGame("autonomy-longitudinal-200-v2");
state = execute(state, { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
for (const targetYear of [30, 60, 90, 120, 150, 180, 200]) {
  const months = (targetYear - state.clock.year) * 12;
  const result = execute(state, { type: "ADVANCE_TIME", months });
  state = result.state;
  console.log(JSON.stringify(snapshot(state, result.emittedEvents)));
}
