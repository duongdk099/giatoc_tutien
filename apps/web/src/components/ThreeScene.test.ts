import { describe, expect, it } from "vitest";
import { characterId } from "../../../../packages/domain-common/src/index.js";
import { martialTier, nameOf, selectFamilySummary, selectPersonalLife, selectWorldMap } from "../../../../packages/game-read-model/src/index.js";
import { createGame, execute } from "../../../../packages/simulation-core/src/index.js";
import {
  buildEstateThreeScene,
  buildImmortalSanctumThreeScene,
  buildLifeThreeScene,
  buildMartialArenaThreeScene,
  buildWorldThreeScene,
} from "./ThreeScene.js";

function expectFiniteTransforms(scene: import("three").Scene): void {
  scene.traverse(object => {
    expect([object.position.x, object.position.y, object.position.z, object.rotation.x, object.rotation.y, object.rotation.z].every(Number.isFinite)).toBe(true);
  });
}

describe("Three.js scene builders", () => {
  it("builds a living clan estate from economy and population state", () => {
    const built = buildEstateThreeScene({
      population: 42, cultivators: 3, martialTier: 4, housingLevel: 7, farmlandLevel: 5,
      caravanLevel: 3, academyLevel: 4, trainingGroundLevel: 5, spiritFieldLevel: 2,
      strategy: "martial", month: 7, day: 16, foodMonths: 8,
      residents: [
        { id: characterId("farmer"), name: "Phạm Điền", occupation: "farmer", martial: false },
        { id: characterId("trader"), name: "Phạm Thương", occupation: "trader", martial: false },
        { id: characterId("trainer"), name: "Phạm Võ", occupation: "trainer", martial: true },
        { id: characterId("cultivator"), name: "Phạm Linh", occupation: "cultivator", martial: false, cultivationDuty: "spirit_farming" },
      ],
      recentEvents: [{ id: "project-vfx", type: "FAMILY_PROJECT_BUILT", occurredAtMonth: 6, sourceModule: "test", payload: {} }],
    });
    expect(built.scene.userData).toMatchObject({
      mode: "estate",
      houseCount: 10,
      visiblePeople: 14,
      fieldTiles: 24,
      spiritCrystals: 6,
      visualEventCount: 1,
    });
    expect(built.scene.userData.agentTasks).toEqual(expect.arrayContaining(["farm", "trade", "train", "cultivate"]));
    expect(built.scene.userData.features).toContain("rigged-humanoids");
    expect(built.interactive?.length).toBeGreaterThan(20);
    built.animate(32.5);
    expectFiniteTransforms(built.scene);
  });

  it("builds a populated martial arena with active sparring", () => {
    const built = buildMartialArenaThreeScene({
      fighters: 18, currentTier: 5, hallLevel: 3, trainingGroundLevel: 5,
      activeActivities: 4, reputation: 140, month: 4, day: 9,
    });
    expect(built.scene.userData).toMatchObject({ mode: "martial", fighterCount: 18, dummyCount: 8, spectators: 16 });
    expect(built.interactive?.length).toBeGreaterThan(8);
    built.animate(18.75);
    expectFiniteTransforms(built.scene);
  });

  it("builds an immortal sanctum with cultivators and visible pressure", () => {
    const built = buildImmortalSanctumThreeScene({
      unlocked: true, cultivators: 6, spiritFieldLevel: 4, visibility: 82, favor: 64,
      guardianPower: 18, threatPower: 57, month: 11, day: 24,
      recentEvents: [{ id: "ritual-vfx", type: "IMMORTAL_RITUAL_DAO_COMMUNION", occurredAtMonth: 10, sourceModule: "test", payload: {} }],
    });
    expect(built.scene.userData).toMatchObject({ mode: "immortal", cultivators: 6, spiritFieldLevel: 4, threats: 4, activeRitual: "dao_communion" });
    expect(built.scene.userData.features).toContain("ritual-vfx");
    expect(built.interactive?.length).toBeGreaterThan(20);
    built.animate(44.2);
    expectFiniteTransforms(built.scene);
  });

  it("builds terrain, faction and encounter layers without a WebGL renderer", () => {
    let state = createGame("three-world");
    state = execute(state, { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    state = execute(state, { type: "ADVANCE_TIME", months: 36 }).state;
    const map = selectWorldMap(state);
    const built = buildWorldThreeScene({
      regions: map.regions,
      factions: map.factions,
      encounters: map.recentEncounters,
      year: state.clock.year,
      month: state.clock.month,
      day: state.clock.day,
      selectedRegionId: map.regions[0]?.id,
    });
    expect(built.scene.userData).toMatchObject({
      mode: "world",
      regionCount: 5,
      factionCount: map.factions.length,
      features: ["terrain", "day-night", "fog", "spirit-particles", "trade-routes", "moving-parties"],
    });
    expect(built.interactive.length).toBeGreaterThanOrEqual(map.regions.length * 2);
    built.animate(12.5);
    expectFiniteTransforms(built.scene);
  });

  it("builds an action-aware character diorama", () => {
    const id = characterId("duc-binh");
    let state = execute(createGame("three-life"), { type: "ENTER_CHARACTER", characterId: id }).state;
    state = execute(state, { type: "START_PERSONAL_ACTION", action: "martial_training" }).state;
    const life = selectPersonalLife(state)!;
    const built = buildLifeThreeScene({
      region: life.region,
      person: life.person,
      action: life.action,
      month: state.clock.month,
      day: state.clock.day,
    });
    expect(built.scene.userData).toMatchObject({
      mode: "life",
      regionId: "nam-son",
      characterId: id,
      action: "martial_training",
      features: ["diorama", "day-night", "action-aura", "moving-npcs", "regional-market", "ambient-particles"],
    });
    expect(built.interactive.length).toBeGreaterThan(20);
    built.animate(7.25);
    expectFiniteTransforms(built.scene);
  });

  it("keeps scheduled rigs and event VFX finite through year 150", () => {
    let state = execute(createGame("living-rig-century"), { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    let renderedScenes = 0;
    for (let decade = 0; decade < 15; decade += 1) {
      const result = execute(state, { type: "ADVANCE_TIME", months: 120 });
      state = result.state;
      const summary = selectFamilySummary(state);
      const events = result.emittedEvents.slice(-80);
      const scenes = [
        buildEstateThreeScene({
          population: summary.population, cultivators: summary.cultivators.length, martialTier: summary.pillar ? martialTier(summary.pillar) : 0,
          housingLevel: summary.family.projects.housing, farmlandLevel: summary.family.projects.farmland, caravanLevel: summary.family.projects.caravan,
          academyLevel: summary.family.projects.academy, trainingGroundLevel: summary.family.projects.training_ground,
          spiritFieldLevel: summary.family.immortalPath.spiritFieldLevel, strategy: summary.family.activeStrategy,
          month: state.clock.month, day: state.clock.day, foodMonths: summary.foodMonths, recentEvents: events,
          residents: summary.living.map(person => ({
            id: person.id, name: nameOf(person), occupation: person.occupation, martial: person.martialRank !== "ordinary",
            cultivationDuty: person.cultivation?.duty, unhealthy: person.healthConditions.length > 0,
          })),
        }),
        buildMartialArenaThreeScene({
          fighters: summary.living.filter(person => person.martialRank !== "ordinary").length,
          currentTier: summary.pillar ? martialTier(summary.pillar) : 0, hallLevel: summary.family.projects.martial_hall,
          trainingGroundLevel: summary.family.projects.training_ground, activeActivities: summary.living.filter(person => person.martialRetreat || person.martialSearch || person.martialJourney).length,
          reputation: summary.family.reputation, month: state.clock.month, day: state.clock.day, recentEvents: events,
        }),
        buildImmortalSanctumThreeScene({
          unlocked: summary.family.immortalPath.unlocked, cultivators: summary.cultivators.length,
          spiritFieldLevel: summary.family.immortalPath.spiritFieldLevel, visibility: summary.family.immortalPath.visibility,
          favor: summary.family.immortalPath.favor, guardianPower: summary.guardian.guardianPower, threatPower: summary.guardian.threatPower,
          month: state.clock.month, day: state.clock.day, recentEvents: events,
        }),
      ];
      for (const built of scenes) {
        for (const elapsed of [0, 4.5, 13, 31, 90]) {
          built.animate(elapsed);
          expectFiniteTransforms(built.scene);
        }
        let objects = 0;
        built.scene.traverse(() => { objects += 1; });
        expect(objects).toBeLessThan(500);
        renderedScenes += 1;
      }
    }
    expect(state.clock.year).toBe(151);
    expect(renderedScenes).toBe(45);
  });
});
