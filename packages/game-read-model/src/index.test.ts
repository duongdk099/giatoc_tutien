import { describe, expect, it } from "vitest";
import { characterId } from "../../domain-common/src/index.js";
import { createGame } from "../../simulation-core/src/index.js";
import {
  housingCapacity, selectCharacterBenefits, selectCultivationCandidates, selectFamilySummary,
  selectGuardianAssessment, selectImmortalJourney, selectProjectDevelopment,
} from "./index.js";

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

  it("shows the fallback investment and protected reserve", () => {
    const state = createGame("ui-project-plan"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.activeStrategy = "martial"; family.treasury = 100_000; family.contributionTreasury = 100_000;
    family.projects.training_ground = 5; family.projects.martial_hall = 3;
    const development = selectProjectDevelopment(state);
    expect(development.next?.projectId).toBe("farmland");
    expect(development.reserve).toBeGreaterThan(0);
    expect(development.projects.find(project => project.projectId === "training_ground")).toMatchObject({
      manualBlockReason: "Đã đạt cấp tối đa.",
      canBuildAutonomously: false,
    });
  });

  it("explains both cultivation affiliations and the next immortal-path action", () => {
    const state = createGame("ui-initiation"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath.unlocked = true; family.immortalPath.aptitudeTestingUnlocked = true; family.immortalPath.initiationMethodUnlocked = true;
    family.spiritFood = 100; family.immortalPath.favor = 100;
    state.characters[id].spiritualAptitudeRevealed = true; state.characters[id].spiritualAptitude = "medium";
    const candidate = selectCultivationCandidates(state).find(item => item.person.id === id);
    expect(candidate?.clan).toMatchObject({ canStart: true, spiritFoodCost: 12 });
    expect(candidate?.sect).toMatchObject({ canStart: true, spiritFoodCost: 12, favorCost: 10 });
    expect(selectImmortalJourney(state)).toMatchObject({
      currentIndex: 4, hasTested: true, hasCultivator: false,
      nextAction: "Chọn người có linh căn để khai linh tại gia hoặc vào tông môn.",
    });
  });
});
