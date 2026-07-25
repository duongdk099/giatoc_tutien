import { describe, expect, it } from "vitest";
import { characterId } from "../../domain-common/src/index.js";
import { createGame } from "../../simulation-core/src/index.js";
import { housingCapacity, selectCharacterBenefits, selectFamilySummary, selectGuardianAssessment } from "./index.js";

describe("game read model", () => {
  it("uses branch estates in the shared housing summary", () => {
    const state = createGame("ui-housing");
    const family = state.families[state.playerFamilyId];
    family.projects.housing = 14; family.branchEstates = 5;
    expect(housingCapacity(state)).toBe(395);
    expect(selectFamilySummary(state).capacity).toBe(395);
  });

  it("makes guardian deficit and losses explicit", () => {
    const state = createGame("ui-guardian"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath.visibility = 100;
    state.characters[id].cultivation = { realm: "qi_refining", layer: 2, progress: 0, duty: "guard", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    expect(selectGuardianAssessment(state)).toMatchObject({ threatPower: 5, guardianPower: 3, deficit: 2, estimatedMoneyLoss: 60, estimatedSpiritLoss: 6 });
  });

  it("explains the exact payoff of a layer-four Qi Refining cultivator", () => {
    const state = createGame("ui-benefits"); const id = characterId("duc-binh");
    state.characters[id].cultivation = { realm: "qi_refining", layer: 4, progress: 0, duty: "cultivate", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    expect(selectCharacterBenefits(state, id)).toMatchObject({
      power: 5, longevityOffset: 103, spiritDemand: 6, guardRevenue: 44, teachingCapacity: 2, teachingRevenue: 23, sectRevenue: 31,
    });
  });
});
