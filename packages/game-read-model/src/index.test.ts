import { describe, expect, it } from "vitest";
import { characterId } from "../../domain-common/src/index.js";
import { createGame, execute } from "../../simulation-core/src/index.js";
import {
  housingCapacity, selectCharacterBenefits, selectCultivationCandidates, selectFamilySummary,
  selectActionCenter, selectAnalyticsSeries, selectGenealogyModel, selectGuardianAssessment, selectImmortalJourney, selectImmortalRituals, selectPersonalLife, selectProjectDevelopment, selectWorldMap,
} from "./index.js";

describe("game read model", () => {
  it("projects the hidden-world map for the dashboard", () => {
    const map = selectWorldMap(createGame("ui-world-map"));
    expect(map.regions).toHaveLength(5);
    expect(map.martialCount).toBe(2);
    expect(map.immortalCount).toBe(0);
    expect(map.hiddenCount).toBe(8);
    expect(map.nextImmortalHint).toContain("ẩn");
    expect(map.homePolity).toMatchObject({ name: "Đại Lương", rulerName: "Lương Minh Đế", era: "prosperity" });
    expect(map.politicalStance).toBe("compliant");
  });

  it("projects the political stance selected through the shared command", () => {
    const state = execute(createGame("ui-political-stance"), { type: "SET_POLITICAL_STANCE", stance: "martial" }).state;
    const map = selectWorldMap(state);
    expect(map.politicalStance).toBe("martial");
    expect(map.polities).toHaveLength(1);
  });

  it("projects actions and travel destinations for an embodied character", () => {
    const id = characterId("duc-binh");
    const state = execute(createGame("ui-personal-life"), { type: "ENTER_CHARACTER", characterId: id }).state;
    const life = selectPersonalLife(state)!;
    expect(life.person.id).toBe(id);
    expect(life.region.id).toBe("nam-son");
    expect(life.actions.find(item => item.type === "martial_training")).toMatchObject({ enabled: true, days: 7 });
    expect(life.actions.find(item => item.type === "cultivate")).toMatchObject({ enabled: false });
    expect(life.travelRegions).toHaveLength(4);
  });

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
      power: 5, longevityOffset: 103, spiritDemand: 6, guardRevenue: 44, teachingCapacity: 2, teachingRevenue: 23, sectRevenue: 12, sectSpiritSupport: 2,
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

  it("quotes the asymmetric payoff, costs and lock reasons of immortal rituals", () => {
    const state = createGame("ui-rituals"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 2, favor: 30, visibility: 65, legacy: 3 };
    family.spiritFood = 100;
    state.characters[id].cultivation = { realm: "qi_sensing", layer: 0, progress: 0, duty: "cultivate", affiliation: "clan", stability: 90, shortageMonths: 0, daoInjuryMonths: 0 };
    let view = selectImmortalRituals(state);
    expect(view.selectedOfficiantId).toBe(id);
    expect(view.rituals.find(item => item.ritualId === "veil_heaven")).toMatchObject({ canPerform: true, favorCost: 2, payoff: "Giảm 14 hiển lộ" });
    expect(view.rituals.find(item => item.ritualId === "bless_harvest")?.mortalFoodGain).toBeGreaterThan(0);
    expect(view.rituals.find(item => item.ritualId === "dao_communion")).toMatchObject({ canPerform: true, affectedCultivators: 1 });
    state.families[state.playerFamilyId].immortalPath.lastRitualMonth = state.clock.totalMonths;
    view = selectImmortalRituals(state);
    expect(view.rituals.every(item => item.blockReason === "Đạo đàn cần tĩnh dưỡng thêm 3 tháng.")).toBe(true);
  });

  it("builds an action center with routeable critical and opportunity items", () => {
    const state = createGame("ui-action-center");
    const family = state.families[state.playerFamilyId];
    family.food = 1; family.immortalPath.visibility = 80;
    const items = selectActionCenter(state);
    expect(items.find(item => item.id === "food-critical")).toMatchObject({ severity: "critical", route: "/management/economy" });
    expect(items.find(item => item.id === "verified-intel")).toBeUndefined();
  });

  it("partitions married clan members into genealogy units without duplicating people", () => {
    const state = createGame("ui-genealogy");
    const model = selectGenealogyModel(state);
    expect(model.units.length).toBeGreaterThan(0);
    expect(new Set(model.units.flatMap(unit => unit.personIds)).size).toBe(Object.keys(model.people).length);
    expect(model.roots.length).toBeGreaterThan(0);
  });

  it("exposes annual analytics and dashboard trends", () => {
    const state = createGame("ui-analytics");
    const series = selectAnalyticsSeries(state);
    expect(series.annual).toHaveLength(1);
    expect(series.coverageLabel).toContain("năm 1");
    expect(selectFamilySummary(state).family.analytics.annual[0]?.population).toBe(series.annual[0]?.population);
  });
});
