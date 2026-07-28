import { describe, expect, it } from "vitest";
import { characterId } from "../../../../packages/domain-common/src/index.js";
import { selectPersonalLife, selectWorldMap } from "../../../../packages/game-read-model/src/index.js";
import { createGame, execute } from "../../../../packages/simulation-core/src/index.js";
import { buildLifeThreeScene, buildWorldThreeScene } from "./ThreeScene.js";

function expectFiniteTransforms(scene: import("three").Scene): void {
  scene.traverse(object => {
    expect([object.position.x, object.position.y, object.position.z, object.rotation.x, object.rotation.y, object.rotation.z].every(Number.isFinite)).toBe(true);
  });
}

describe("Three.js scene builders", () => {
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
      features: ["terrain", "day-night", "fog", "spirit-particles"],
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
      features: ["diorama", "day-night", "action-aura", "ambient-particles"],
    });
    built.animate(7.25);
    expectFiniteTransforms(built.scene);
  });
});
