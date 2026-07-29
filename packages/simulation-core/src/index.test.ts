import { describe, expect, it } from "vitest";
import { autonomousProjectPlan, compactAdvanceEvents, createGame, execute, loadSave, serializeSave } from "./index.js";
import { characterId, type DomainEvent, type IntelId } from "../../domain-common/src/index.js";

describe("simulation core", () => {
  it("lets the player enter a clan member and complete a personal action by day", () => {
    const id = characterId("duc-binh");
    let state = execute(createGame("personal-action"), { type: "ENTER_CHARACTER", characterId: id }).state;
    expect(state.perspective).toMatchObject({ mode: "character", controlledCharacterId: id, locationId: "nam-son" });
    const before = state.characters[id].skills.martialArts;
    state = execute(state, { type: "START_PERSONAL_ACTION", action: "martial_training" }).state;
    const result = execute(state, { type: "ADVANCE_DAYS", days: 7 });
    expect(result.success).toBe(true);
    expect(result.state.perspective.action).toBeUndefined();
    expect(result.state.characters[id].skills.martialArts).toBeGreaterThan(before);
    expect(result.state.perspective.journal.some(item => item.characterId === id && item.title === "Hoàn thành hành động")).toBe(true);
  });

  it("pauses day advance for a personal choice and resolves it deterministically", () => {
    const id = characterId("duc-binh");
    let state = execute(createGame("personal-event"), { type: "ENTER_CHARACTER", characterId: id }).state;
    state.perspective.rng.internalState = [1];
    state = execute(state, { type: "START_PERSONAL_ACTION", action: "socialize" }).state;
    const advanced = execute(state, { type: "ADVANCE_DAYS", days: 30 });
    expect(advanced.state.clock.totalDays).toBe(5);
    expect(advanced.state.perspective.pendingEvent?.kind).toBe("clan_dispute");
    expect(execute(advanced.state, { type: "ADVANCE_DAYS", days: 1 })).toMatchObject({ success: false, errors: [{ code: "PERSONAL_EVENT_PENDING" }] });
    const resolved = execute(advanced.state, { type: "RESPOND_PERSONAL_EVENT", choiceId: "mediate" });
    expect(resolved.success).toBe(true);
    expect(resolved.state.perspective.pendingEvent).toBeUndefined();
    expect(resolved.emittedEvents.some(item => item.type === "PERSONAL_EVENT_RESOLVED")).toBe(true);
  });

  it("prevents Full Autonomy from overwriting the controlled member", () => {
    const id = characterId("duc-binh");
    let state = execute(createGame("personal-autonomy"), { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    state = execute(state, { type: "ENTER_CHARACTER", characterId: id }).state;
    state = execute(state, { type: "SET_OCCUPATION", characterId: id, occupation: "trader" }).state;
    const advanced = execute(state, { type: "ADVANCE_DAYS", days: 90 }); state = advanced.state;
    expect(state.characters[id].occupation).toBe("trader");
    expect(state.characters[id].martialTrainingArtId).toBeUndefined();
    expect(state.characters[id].bodyTraining).toBeUndefined();
    expect(advanced.emittedEvents.some(item => item.payload.characterId === id && item.type === "FOOD_SOLD")).toBe(false);
  });

  it("travels between world regions and returns safely to family view", () => {
    const id = characterId("duc-binh");
    let state = execute(createGame("personal-travel"), { type: "ENTER_CHARACTER", characterId: id }).state;
    state.perspective.rng.internalState = [0x7fffffff];
    state = execute(state, { type: "START_PERSONAL_ACTION", action: "travel", targetRegionId: "thanh-ha" }).state;
    state = execute(state, { type: "ADVANCE_DAYS", days: 7 }).state;
    if (state.perspective.pendingEvent) state = execute(state, { type: "RESPOND_PERSONAL_EVENT", choiceId: state.perspective.pendingEvent.choices.at(-1)!.id }).state;
    expect(state.perspective.locationId).toBe("thanh-ha");
    const left = execute(state, { type: "LEAVE_CHARACTER" });
    expect(left.state.perspective.mode).toBe("family");
    expect(left.state.characters[id].metadata.personalLocationId).toBe("thanh-ha");
  });

  it("allows a controlled cultivator to spend spirit food on focused training", () => {
    const id = characterId("duc-binh");
    let state = createGame("personal-cultivation");
    state.characters[id].spiritualAptitude = "medium";
    state.characters[id].spiritualAptitudeRevealed = true;
    state.characters[id].cultivation = { realm: "qi_sensing", layer: 0, progress: 0, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    state.families[state.playerFamilyId].spiritFood = 20;
    state = execute(state, { type: "ENTER_CHARACTER", characterId: id }).state;
    state.perspective.rng.internalState = [0x7fffffff];
    state = execute(state, { type: "START_PERSONAL_ACTION", action: "cultivate" }).state;
    state = execute(state, { type: "ADVANCE_DAYS", days: 7 }).state;
    expect(state.characters[id].cultivation?.progress).toBeGreaterThan(0);
    expect(state.families[state.playerFamilyId].spiritFood).toBeLessThan(20);
    expect(state.characters[id].cultivation?.duty).toBe("cultivate");
  });

  it("can cancel an unfinished personal action without granting its reward", () => {
    const id = characterId("duc-binh");
    let state = execute(createGame("personal-cancel"), { type: "ENTER_CHARACTER", characterId: id }).state;
    const martial = state.characters[id].skills.martialArts;
    state = execute(state, { type: "START_PERSONAL_ACTION", action: "martial_training" }).state;
    state = execute(state, { type: "ADVANCE_DAYS", days: 2 }).state;
    const cancelled = execute(state, { type: "CANCEL_PERSONAL_ACTION" });
    expect(cancelled.success).toBe(true);
    expect(cancelled.state.perspective.action).toBeUndefined();
    expect(cancelled.state.characters[id].skills.martialArts).toBe(martial);
    expect(execute(cancelled.state, { type: "LEAVE_CHARACTER" }).success).toBe(true);
  });

  it("round-trips an active character perspective through JSON save", () => {
    const id = characterId("duc-binh");
    let state = execute(createGame("personal-save"), { type: "ENTER_CHARACTER", characterId: id }).state;
    state = execute(state, { type: "START_PERSONAL_ACTION", action: "investigate" }).state;
    state = execute(state, { type: "ADVANCE_DAYS", days: 3 }).state;
    expect(loadSave(serializeSave(state))).toEqual(state);
  });

  it("starts with a broad map but keeps immortal clans hidden", () => {
    const state = createGame("world-map-seed");
    const factions = Object.values(state.world.factions);
    expect(state.world.regions).toHaveLength(5);
    expect(factions.filter(faction => faction.kind === "martial_clan")).toHaveLength(8);
    expect(factions.filter(faction => faction.kind === "immortal_clan")).toHaveLength(2);
    expect(factions.filter(faction => faction.discovered && faction.kind === "martial_clan")).toHaveLength(2);
    expect(factions.filter(faction => faction.discovered && faction.kind === "immortal_clan")).toHaveLength(0);
  });

  it("gradually reveals world factions and records martial/immortal encounters", () => {
    let state = execute(createGame("normal-001"), { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    state = execute(state, { type: "ADVANCE_TIME", months: 1200 }).state;
    state = execute(state, { type: "ADVANCE_TIME", months: 1200 }).state;
    const factions = Object.values(state.world.factions);
    expect(factions.some(faction => faction.kind === "martial_clan" && faction.discovered && faction.discoveredAtMonth! > 0)).toBe(true);
    expect(factions.some(faction => faction.kind === "immortal_clan" && faction.discovered)).toBe(true);
    expect(state.world.encounters.some(item => item.kind === "exchange" || item.kind === "rivalry" || item.kind === "alliance")).toBe(true);
    expect(state.history.some(item => item.category === "major_event" && (item.title.includes("võ") || item.title.includes("đạo") || item.title.includes("gia")))).toBe(true);
  });

  it("keeps immortal clans exceptionally rare before the family has a cultivator", () => {
    const state = execute(createGame("normal-001"), { type: "ADVANCE_TIME", months: 1200 }).state;
    expect(Object.values(state.characters).some(person => person.status === "alive" && person.cultivation)).toBe(false);
    expect(Object.values(state.world.factions).filter(faction => faction.kind === "immortal_clan" && faction.discovered)).toHaveLength(0);
  });

  it("is deterministic for the same seed and commands", () => {
    const first = execute(createGame("deterministic"), { type: "ADVANCE_TIME", months: 1200 });
    const second = execute(createGame("deterministic"), { type: "ADVANCE_TIME", months: 1200 });
    expect(first.state).toEqual(second.state);
  });

  it("keeps Full Autonomy chunk-invariant across long advances", () => {
    const configured = execute(createGame("full-autonomy-chunks"), { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    const oneShot = execute(configured, { type: "ADVANCE_TIME", months: 1200 }).state;
    let chunked = structuredClone(configured);
    for (let index = 0; index < 10; index += 1) chunked = execute(chunked, { type: "ADVANCE_TIME", months: 120 }).state;
    expect(chunked).toEqual(oneShot);
  });

  it("keeps Full Autonomy on its century population plan", () => {
    let state = execute(createGame("full-autonomy-population-plan"), { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    state = execute(state, { type: "ADVANCE_TIME", months: 1200 }).state;
    const population = Object.values(state.characters).filter(person => person.status === "alive").length;
    expect(population).toBeGreaterThan(15);
    expect(population).toBeLessThanOrEqual(45);
  });

  it("keeps an active but contained immortal thread under normal Full Autonomy", () => {
    let state = execute(createGame("normal-001"), { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    state = execute(state, { type: "ADVANCE_TIME", months: 1200 }).state;
    const family = state.families[state.playerFamilyId];
    const cultivators = Object.values(state.characters).filter(person => person.status === "alive" && person.cultivation);
    expect(cultivators.length).toBeGreaterThan(0);
    expect(family.immortalPath.spiritFieldLevel).toBeGreaterThanOrEqual(2);
    expect(family.immortalPath.visibility).toBeLessThan(80);
  });

  it("keeps the autonomous immortal economy live through year 150", () => {
    let state = execute(createGame("normal-001"), { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    let dutyChanges = 0;
    for (let index = 0; index < 15; index += 1) {
      const result = execute(state, { type: "ADVANCE_TIME", months: 120 });
      state = result.state;
      dutyChanges += result.emittedEvents.filter(item => item.type === "CULTIVATION_DUTY_CHANGED").length;
    }
    const family = state.families[state.playerFamilyId];
    expect(family.immortalPath.spiritFieldLevel).toBeGreaterThanOrEqual(3);
    expect(family.spiritFood).toBeGreaterThan(24);
    expect(family.immortalPath.visibility).toBeLessThan(80);
    expect(dutyChanges).toBeLessThan(120);
  });

  it("round-trips a JSON save", () => {
    const state = execute(createGame("save-test"), { type: "ADVANCE_TIME", months: 24 }).state;
    expect(loadSave(serializeSave(state))).toEqual(state);
  });

  it("backfills the world map when loading a pre-map save", () => {
    const state = createGame("world-migration");
    delete (state as Partial<typeof state>).world;
    delete (state as Partial<typeof state>).perspective;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 13, gameVersion: "0.13.0", state }));
    expect(loaded.world.regions).toHaveLength(5);
    expect(loaded.meta.enabledModules).toContain("world");
    expect(loaded.perspective).toMatchObject({ mode: "family", locationId: "nam-son", journal: [] });
    expect(loaded.meta.enabledModules).toContain("perspective");
    expect(Object.values(loaded.world.factions).filter(faction => faction.kind === "immortal_clan" && faction.discovered)).toHaveLength(0);
  });

  it("records one deterministic annual analytics snapshot per year boundary", () => {
    const initial = createGame("annual-analytics");
    const oneShot = execute(initial, { type: "ADVANCE_TIME", months: 36 }).state;
    let chunked = structuredClone(initial);
    for (let index = 0; index < 36; index += 1) chunked = execute(chunked, { type: "ADVANCE_TIME", months: 1 }).state;
    const analytics = oneShot.families[oneShot.playerFamilyId].analytics;
    expect(analytics.trackingSinceMonth).toBe(0);
    expect(analytics.annual.map(item => item.month)).toEqual([0, 12, 24, 36]);
    expect(analytics).toEqual(chunked.families[chunked.playerFamilyId].analytics);
  });

  it("migrates a version-twelve save with a truthful analytics baseline", () => {
    const state = execute(createGame("analytics-migration"), { type: "ADVANCE_TIME", months: 30 }).state;
    delete (state.families[state.playerFamilyId] as Partial<typeof state.families[typeof state.playerFamilyId]>).analytics;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 12, gameVersion: "0.12.0", state }));
    const analytics = loaded.families[loaded.playerFamilyId].analytics;
    expect(loaded.meta).toMatchObject({ schemaVersion: 16, gameVersion: "0.16.0" });
    expect(analytics.trackingSinceMonth).toBe(30);
    expect(analytics.annual).toHaveLength(1);
    expect(analytics.annual[0]).toMatchObject({ year: loaded.clock.year, month: 30 });
  });

  it("uses one macro food reserve and starts the immortal-path spirit food reserve empty", () => {
    const state = createGame("macro-food");
    const family = state.families[state.playerFamilyId];
    expect(family.food).toBe(Object.values(state.characters).filter(person => person.status === "alive").length * 12);
    expect(family.spiritFood).toBe(0);
    expect("warehouse" in family).toBe(false);
  });

  it("doubles monthly food demand at every martial rank", () => {
    const state = createGame("martial-food-demand");
    const martialId = characterId("duc-thanh");
    state.characters[martialId].martialRank = "bone_strengthening";
    for (const person of Object.values(state.characters)) delete person.occupation;
    const family = state.families[state.playerFamilyId]; family.food = 1000; family.treasury = 0;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.families[result.state.playerFamilyId].food).toBe(985);
  });

  it("lets contribution-rich members claim repeated welfare at the original doubling prices", () => {
    const state = createGame("stacked-welfare"); const targetId = characterId("duc-thanh");
    const family = state.families[state.playerFamilyId]; family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.treasury = 100000; family.food = 100000;
    for (const person of Object.values(state.characters)) person.contributionPoints = 0;
    state.characters[targetId].martialRank = "body_tempering"; state.characters[targetId].contributionPoints = 1000;
    const result = execute(state, { type: "ADVANCE_TIME", months: 12 });
    const welfare = result.emittedEvents.find(item => item.type === "WELFARE_GRANTED" && item.payload.characterId === targetId);
    expect(welfare?.payload).toMatchObject({ tier: 1, claims: 5, contributionCost: 200, contributionSpent: 1000, share: 225, healthGain: 2, martialGain: 1 });
    expect(result.reports.find(report => report.title.includes("Đức Thành"))?.lines.some(line => line.includes("5 suất phúc lợi"))).toBe(true);
  });

  it("migrates a version-one three-resource warehouse to effective food rations", () => {
    const state = createGame("legacy-save");
    const family = state.families[state.playerFamilyId] as typeof state.families[typeof state.playerFamilyId] & { warehouse?: { fruit: number; meat: number; rice: number; fruitSeeds: number } };
    family.warehouse = { fruit: 90, meat: 70, rice: 80, fruitSeeds: 999 };
    delete (family as Partial<typeof family>).spiritFood;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 1, gameVersion: "0.1.0", state }));
    expect(loaded.families[loaded.playerFamilyId].food).toBe(70);
    expect(loaded.families[loaded.playerFamilyId].spiritFood).toBe(0);
    expect("warehouse" in loaded.families[loaded.playerFamilyId]).toBe(false);
  });

  it("migrates a version-two save with no family expertise", () => {
    const state = createGame("legacy-expertise");
    delete (state.families[state.playerFamilyId] as Partial<typeof state.families[typeof state.playerFamilyId]>).expertise;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 2, gameVersion: "0.2.0", state }));
    expect(loaded.families[loaded.playerFamilyId].expertise).toEqual({
      agriculture: { xp: 0, level: 0, totalXp: 0 },
      commerce: { xp: 0, level: 0, totalXp: 0 },
      education: { xp: 0, level: 0, totalXp: 0 },
    });
  });

  it("migrates the highest historical martial rank into permanent family lineage", () => {
    const state = createGame("legacy-lineage");
    state.characters[characterId("duc-binh")].martialRank = "bone_strengthening";
    delete (state.families[state.playerFamilyId] as Partial<typeof state.families[typeof state.playerFamilyId]>).lineage;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 3, gameVersion: "0.3.0", state }));
    expect(loaded.families[loaded.playerFamilyId].lineage.highestMartialRank).toBe("bone_strengthening");
    expect(loaded.meta.schemaVersion).toBe(16);
  });

  it("migrates one-spouse saves into a reciprocal marriage registry", () => {
    const state = createGame("marriage-migration");
    delete (state as Partial<typeof state>).marriages;
    for (const person of Object.values(state.characters)) delete (person as Partial<typeof person>).spouseIds;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 4, gameVersion: "0.4.0", state }));
    const husband = loaded.characters[characterId("duc-thanh")]; const wife = loaded.characters[characterId("thi-lan")];
    expect(husband.spouseIds).toEqual([wife.id]);
    expect(wife.spouseIds).toEqual([husband.id]);
    expect(loaded.marriages.some(marriage => marriage.spouseIds.includes(husband.id) && marriage.spouseIds.includes(wife.id))).toBe(true);
  });

  it("allows housing to expand beyond level five with progressive capacity", () => {
    const state = createGame("unbounded-housing"); const family = state.families[state.playerFamilyId];
    family.projects.housing = 5; family.treasury = 100000; family.contributionTreasury = 100000;
    const result = execute(state, { type: "BUILD_FAMILY_PROJECT", projectId: "housing" });
    expect(result.success).toBe(true);
    expect(result.state.families[result.state.playerFamilyId].projects.housing).toBe(6);
    expect(result.emittedEvents[0]?.payload).toMatchObject({ housingCapacity: 125, familySuites: 7 });
  });

  it("has Full Autonomy fall back to an unfinished economic project when martial projects are maxed", () => {
    const state = createGame("project-fallback"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial";
    family.treasury = 100_000; family.contributionTreasury = 100_000; family.food = 100_000;
    Object.assign(family.projects, { farmland: 5, caravan: 0, academy: 5, training_ground: 5, martial_hall: 3, clinic: 5 });
    state.characters[characterId("duc-binh")].martialRank = "body_tempering";
    const result = execute(state, { type: "ADVANCE_TIME", months: 3 });
    expect(result.state.families[result.state.playerFamilyId].projects.caravan).toBeGreaterThan(0);
    expect(result.emittedEvents.some(item => item.type === "FAMILY_PROJECT_BUILT" && item.payload.projectId === "caravan")).toBe(true);
  });

  it("skips capped autonomous Housing and still catches institutions up to population demand", () => {
    const state = createGame("housing-project-fallback"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial";
    family.treasury = 100_000; family.contributionTreasury = 100_000; family.food = 1_000_000; family.projects.housing = 10;
    const template = state.characters[characterId("duc-binh")];
    for (let index = 0; index < 190; index += 1) {
      const id = characterId(`project-resident-${index}`);
      state.characters[id] = { ...structuredClone(template), id, identity: { ...structuredClone(template.identity), firstName: `Dân ${index}` }, parents: [], children: [], spouseIds: [], spouseId: undefined };
    }
    const result = execute(state, { type: "ADVANCE_TIME", months: 6 });
    const projects = result.state.families[result.state.playerFamilyId].projects;
    expect(projects.housing).toBe(10);
    expect(projects.academy + projects.clinic).toBeGreaterThan(0);
  });

  it("does not let Full Autonomy overbuild institutions ahead of population demand", () => {
    const state = createGame("project-population-cap"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.treasury = 100_000; family.contributionTreasury = 100_000; family.food = 100_000;
    Object.assign(family.projects, { farmland: 1, caravan: 1, academy: 1, clinic: 1, training_ground: 0, martial_hall: 0 });
    const plan = autonomousProjectPlan(state);
    expect(plan.candidates.some(item => ["farmland", "caravan", "academy", "clinic", "training_ground", "martial_hall"].includes(item.projectId))).toBe(false);
  });

  it("moves Full Autonomy research to an unfinished branch after the preferred branch reaches level five", () => {
    const state = createGame("research-fallback"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial";
    family.treasury = 10_000; family.food = 10_000; family.research.active = "martial"; family.research.tracks.martial.level = 5;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.families[result.state.playerFamilyId].research.active).not.toBe("martial");
    expect(result.emittedEvents.some(item => item.type === "FAMILY_RESEARCH_FUNDED" && item.payload.researchId !== "martial")).toBe(true);
  });

  it("lets a body-tempering man establish a second household when food and suites permit", () => {
    const state = createGame("poly-2"); const family = state.families[state.playerFamilyId];
    family.food = 1_000_000; family.treasury = 1_000_000; family.projects.housing = 3;
    for (const person of Object.values(state.characters)) { person.spouseIds = []; delete person.spouseId; }
    state.marriages = []; state.characters[characterId("van-hung")].martialRank = "body_tempering";
    const result = execute(state, { type: "ADVANCE_TIME", months: 120 });
    const person = result.state.characters[characterId("van-hung")];
    expect(person.spouseIds).toHaveLength(2);
    expect(result.state.marriages.filter(marriage => marriage.spouseIds.includes(person.id) && marriage.requiresFamilySuite)).toHaveLength(1);
  });

  it("gives children of bone-strengthening parents a bounded physical foundation", () => {
    const state = createGame("blessed-0"); const family = state.families[state.playerFamilyId]; const mother = state.characters[characterId("thi-mai")]; const father = state.characters[characterId("van-hung")];
    family.food = 1_000_000; family.treasury = 1_000_000;
    for (const person of Object.values(state.characters)) { person.spouseIds = []; delete person.spouseId; }
    for (const person of Object.values(state.characters)) if (person.id !== mother.id && person.id !== father.id) person.status = "dead";
    mother.spouseIds = [father.id]; father.spouseIds = [mother.id]; mother.spouseId = father.id; father.spouseId = mother.id; mother.martialRank = "bone_strengthening";
    state.marriages = [{ id: "test-marriage", spouseIds: [mother.id, father.id], startedAtMonth: 0, requiresFamilySuite: false }];
    state.rng = { seed: "birth-test", cursor: 0, internalState: [1] };
    const result = execute(state, { type: "ADVANCE_TIME", months: 120 });
    const birth = result.emittedEvents.find(item => item.type === "CHARACTER_BORN" && item.payload.motherId === mother.id);
    expect(birth?.payload).toMatchObject({ strongestTier: 2, healthBonus: 12, talentBonus: 3 });
  });

  it("makes a body-tempering farmer cover their doubled ration", () => {
    const state = createGame("body-farmer"); const farmer = state.characters[characterId("thi-lan")];
    farmer.occupation = "farmer"; farmer.attributes.health = 10; farmer.martialRank = "body_tempering";
    const harvest = execute(state, { type: "ADVANCE_TIME", months: 1 }).emittedEvents.find(item => item.type === "FARM_HARVESTED" && item.payload.characterId === farmer.id);
    expect(harvest?.payload.food).toBe(5);
  });

  it("uses bone-strengthening mentors to bring ordinary members into the martial cohort", () => {
    const state = createGame("martial-mentorship"); const family = state.families[state.playerFamilyId]; const mentor = state.characters[characterId("duc-binh")]; const trainee = state.characters[characterId("van-hung")];
    for (const person of Object.values(state.characters)) if (person.id !== mentor.id && person.id !== trainee.id) person.status = "dead";
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.food = 1_000; family.treasury = 500;
    mentor.martialRank = "bone_strengthening"; mentor.attributes.health = 100; mentor.skills.martialArts = 100;
    trainee.attributes.health = 35; trainee.skills.martialArts = 20;
    const result = execute(state, { type: "ADVANCE_TIME", months: 2 });
    expect(result.state.characters[trainee.id].martialArtProgress["pham-basic-fist"]).toBeDefined();
  });

  it("burns martial surplus into a tier-three treasury program without touching the survival reserve", () => {
    let state = createGame("martial-treasury"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.treasury = 10_000; family.food = 10_000;
    state.characters[characterId("van-hung")].martialRank = "body_tempering";
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.find(item => item.type === "MARTIAL_TREASURY_INVESTED")?.payload).toMatchObject({ level: 3, rate: .06, spend: 595.92, practiceMultiplier: 1.5, bodyTrainingMultiplier: 1.6, searchDays: 19 });
    expect(result.state.families[result.state.playerFamilyId].food).toBeGreaterThan(0);
  });

  it("turns three breakthrough manuals into a capped path through a high martial realm", () => {
    const state = createGame("breakthrough-library"); const person = state.characters[characterId("duc-binh")];
    person.martialRank = "hero"; person.skills.martialArts = 620; person.attributes.health = 310;
    state.martialArts["medium-expert"] = { id: "medium-expert", name: "Trung phẩm bí quyết", difficulty: "medium", description: "test" };
    person.martialArtProgress["medium-expert"] = { artId: "medium-expert", stage: "expert", practicePoints: 0 };
    expect(execute(state, { type: "START_MARTIAL_BREAKTHROUGH", characterId: person.id }).success).toBe(false);
    for (const id of ["a", "b", "c"]) state.martialArts[`breakthrough-${id}`] = { id: `breakthrough-${id}`, name: "Phá quan phổ", difficulty: "hard", description: "test", heritage: "breakthrough" };
    expect(execute(state, { type: "START_MARTIAL_BREAKTHROUGH", characterId: person.id }).success).toBe(true);
  });

  it("has full martial autonomy train the manual required by the next realm", () => {
    const state = createGame("targeted-manual"); const family = state.families[state.playerFamilyId]; const person = state.characters[characterId("duc-binh")];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.food = 10_000; family.treasury = 30;
    person.martialRank = "hero"; person.attributes.health = 400; person.skills.martialArts = 400; person.metadata.lastMartialJourneyMonth = 0;
    state.martialArts["medium-manual"] = { id: "medium-manual", name: "Trung phẩm võ phổ", difficulty: "medium", description: "test" };
    const result = execute(state, { type: "ADVANCE_TIME", months: 2 });
    expect(result.state.characters[person.id].martialArtProgress["medium-manual"]).toBeDefined();
  });

  it("searches for the next realm's required manual even when the martial library is full", () => {
    const state = createGame("required-manual-search"); const family = state.families[state.playerFamilyId]; const person = state.characters[characterId("duc-binh")];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.food = 10_000; family.treasury = 10_000; family.contributionTreasury = 500;
    person.martialRank = "hero"; person.attributes.health = 400; person.skills.martialArts = 400; person.metadata.lastMartialJourneyMonth = 0;
    for (let index = 0; index < 8; index += 1) state.martialArts[`easy-${index}`] = { id: `easy-${index}`, name: "Cơ sở quyền", difficulty: "easy", description: "test" };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.find(event => event.type === "MARTIAL_SEARCH_STARTED" && event.payload.autonomous === true)?.payload.difficulty).toBe("medium");
  });

  it("uses a wealthy full-martial treasury to send a hero on an automatic high-rank journey", () => {
    const state = createGame("martial-journey"); const family = state.families[state.playerFamilyId]; const hero = state.characters[characterId("duc-binh")];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.treasury = 20_000; family.food = 20_000;
    hero.martialRank = "hero"; hero.attributes.health = 240; hero.skills.martialArts = 380;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 }); const started = result.emittedEvents.find(item => item.type === "MARTIAL_JOURNEY_STARTED");
    expect(started?.payload).toMatchObject({ characterId: hero.id, rate: .12 });
    expect(result.state.characters[hero.id].martialJourney).toBeDefined();
    expect(Number(started?.payload.expense)).toBeGreaterThan(2_000);
  });

  it("holds a martial tournament automatically when a hero is available and journey cooldown applies", () => {
    const state = createGame("martial-tournament"); const family = state.families[state.playerFamilyId]; const hero = state.characters[characterId("duc-binh")];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.treasury = 20_000; family.food = 20_000;
    hero.martialRank = "hero"; hero.attributes.health = 240; hero.skills.martialArts = 380; hero.metadata.lastMartialJourneyMonth = 0;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.find(item => item.type === "MARTIAL_TOURNAMENT_STARTED")?.payload.participantIds).toContain(hero.id);
    expect(result.state.families[result.state.playerFamilyId].martialTournament).toBeDefined();
  });

  it("establishes a branch estate from a large autonomous clan's surplus", () => {
    const state = createGame("branch-estate"); const family = state.families[state.playerFamilyId]; family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.treasury = 20_000; family.food = 20_000; family.contributionTreasury = 10_000;
    for (let index = 0; index < 90; index += 1) { const clone = structuredClone(state.characters[characterId("gia-bao")]); clone.id = characterId(`estate-member-${index}`); clone.parents = []; clone.children = []; clone.spouseIds = []; delete clone.spouseId; clone.identity.birthMonth = -20 * 12; clone.flags.cameOfAge = true; state.characters[clone.id] = clone; }
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.families[result.state.playerFamilyId].branchEstates).toBe(1);
    expect(result.emittedEvents.find(item => item.type === "BRANCH_ESTATE_ESTABLISHED")?.payload).toMatchObject({ estate: 1, housingCapacity: 90 });
  });

  it("runs a low-risk jianghu expedition and a clan ceremony as autonomous macro activities", () => {
    const state = createGame("jianghu-ceremony"); const family = state.families[state.playerFamilyId]; const fighter = state.characters[characterId("duc-binh")];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "survival"; family.treasury = 10_000; family.food = 10_000; family.morality = 70;
    fighter.martialRank = "bone_strengthening"; fighter.attributes.health = 100; fighter.skills.martialArts = 100;
    for (let index = 0; index < 20; index += 1) { const clone = structuredClone(state.characters[characterId("gia-bao")]); clone.id = characterId(`ceremony-member-${index}`); clone.parents = []; clone.children = []; clone.spouseIds = []; delete clone.spouseId; clone.identity.birthMonth = -20 * 12; clone.flags.cameOfAge = true; state.characters[clone.id] = clone; }
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.find(item => item.type === "JIANGHU_EXPEDITION_STARTED")?.payload.kind).toBe("suppress_bandits");
    expect(result.emittedEvents.find(item => item.type === "CLAN_CEREMONY_HELD")).toBeDefined();
  });

  it("funds a chosen academy research branch from a percentage of surplus under full autonomy", () => {
    let state = createGame("academy-research"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.treasury = 10_000; family.food = 10_000;
    state = execute(state, { type: "SET_RESEARCH_FOCUS", researchId: "wellness" }).state;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 }); const funded = result.emittedEvents.find(item => item.type === "FAMILY_RESEARCH_FUNDED");
    expect(funded?.payload).toMatchObject({ researchId: "wellness", rate: .02 });
    expect(Number(funded?.payload.spend)).toBeGreaterThan(150);
    expect(result.state.families[result.state.playerFamilyId].research.tracks.wellness.totalXp).toBeGreaterThan(0);
  });

  it("turns specialist work into permanent vocational traditions and boosts research", () => {
    const base = createGame("specialists"); const specialist = structuredClone(base); const scholarId = characterId("duc-thanh");
    for (const state of [base, specialist]) { const family = state.families[state.playerFamilyId]; family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.treasury = 10_000; family.food = 10_000; family.projects.academy = 1; state.characters[scholarId].attributes.intelligence = 60; }
    specialist.characters[scholarId].occupation = "scholar";
    const baseResult = execute(base, { type: "ADVANCE_TIME", months: 1 }); const specialistResult = execute(specialist, { type: "ADVANCE_TIME", months: 1 });
    expect(specialistResult.state.families[specialistResult.state.playerFamilyId].vocationalTraditions.scholarship.totalXp).toBeGreaterThan(0);
    expect(Number(specialistResult.emittedEvents.find(item => item.type === "FAMILY_RESEARCH_FUNDED")?.payload.gained)).toBeGreaterThan(Number(baseResult.emittedEvents.find(item => item.type === "FAMILY_RESEARCH_FUNDED")?.payload.gained));
  });

  it("migrates pre-profession saves with empty vocational traditions", () => {
    const state = createGame("vocational-migration"); delete (state.families[state.playerFamilyId] as Partial<typeof state.families[typeof state.playerFamilyId]>).vocationalTraditions;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 6, gameVersion: "0.6.0", state }));
    expect(loaded.families[loaded.playerFamilyId].vocationalTraditions.wellness).toEqual({ xp: 0, level: 0, totalXp: 0 });
  });

  it("unlocks martial facilities and a one-time training asset behind their prerequisites", () => {
    const state = createGame("martial-institution"); const family = state.families[state.playerFamilyId];
    family.treasury = 10_000; family.contributionTreasury = 10_000; family.projects.training_ground = 2;
    state.characters[characterId("duc-thanh")].martialRank = "body_tempering";
    const hall = execute(state, { type: "BUILD_FAMILY_PROJECT", projectId: "martial_hall" });
    expect(hall.success).toBe(true); expect(hall.state.families[hall.state.playerFamilyId].projects.martial_hall).toBe(1);
    const asset = execute(hall.state, { type: "BUY_FAMILY_ASSET", assetId: "wooden_training_array" });
    expect(asset.success).toBe(true); expect(asset.state.families[asset.state.playerFamilyId].assets.wooden_training_array).toBe(true);
  });

  it("gives young descendants catch-up learning only while below the family benchmark", () => {
    const young = createGame("youth-catch-up"); const adult = structuredClone(young);
    const teacherId = characterId("duc-thanh"); const studentId = characterId("gia-bao");
    for (const state of [young, adult]) {
      state.characters[teacherId].attributes.intelligence = 50; state.characters[teacherId].attributes.health = 50; state.characters[teacherId].occupation = "teacher";
      state.characters[studentId].attributes.intelligence = 5; state.characters[studentId].skills.martialArts = 5;
    }
    adult.characters[studentId].identity.birthMonth = adult.clock.totalMonths - 20 * 12; adult.characters[studentId].flags.cameOfAge = true; adult.characters[studentId].contributionPoints = 1000;
    const youngResult = execute(execute(young, { type: "START_TEACHING", teacherId, studentId }).state, { type: "ADVANCE_TIME", months: 1 });
    const adultResult = execute(execute(adult, { type: "START_TEACHING", teacherId, studentId }).state, { type: "ADVANCE_TIME", months: 1 });
    expect(youngResult.state.characters[studentId].attributes.intelligence).toBe(7);
    expect(adultResult.state.characters[studentId].attributes.intelligence).toBe(6);
  });

  it("automatically gives a small foundation and direction at age sixteen", () => {
    const state = createGame("coming-of-age"); const childId = characterId("gia-bao"); const child = state.characters[childId];
    child.identity.birthMonth = state.clock.totalMonths - 16 * 12 + 1; child.flags.cameOfAge = false;
    for (const parentId of child.parents) { state.characters[parentId].attributes.health = 50; state.characters[parentId].attributes.intelligence = 50; }
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const milestone = result.emittedEvents.find(item => item.type === "CHARACTER_CAME_OF_AGE" && item.payload.characterId === childId);
    expect(milestone).toBeDefined();
    expect(result.state.characters[childId].flags.cameOfAge).toBe(true);
    expect(result.state.characters[childId].occupation).toMatch(/farmer|trader/);
    expect(Number(milestone?.payload.healthGain)).toBeLessThanOrEqual(3);
  });

  it("turns accumulated education and martial lineage into a larger, bounded coming-of-age foundation", () => {
    const state = createGame("strong-upbringing"); const family = state.families[state.playerFamilyId]; const childId = characterId("gia-bao"); const child = state.characters[childId];
    child.identity.birthMonth = state.clock.totalMonths - 16 * 12 + 1; child.flags.cameOfAge = false; child.attributes.health = 1;
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "survival";
    family.expertise.education.level = 10; family.lineage.highestMartialRank = "bone_strengthening";
    for (const parentId of child.parents) state.characters[parentId].attributes.health = 50;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const milestone = result.emittedEvents.find(item => item.type === "CHARACTER_CAME_OF_AGE" && item.payload.characterId === childId);
    expect(milestone?.payload).toMatchObject({ track: "farm", healthGain: 8, educationFoundation: 5, lineageFoundation: 2 });
    expect(result.state.characters[childId].martialRank).toBe("ordinary");
  });

  it("lets stable food reserves and a body corps accelerate youth learning", () => {
    const plain = createGame("natural-youth"); const blessed = structuredClone(plain); const childId = characterId("gia-bao");
    for (const state of [plain, blessed]) {
      const child = state.characters[childId]; child.identity.birthMonth = state.clock.totalMonths - 12 * 12; child.attributes.health = 1; child.occupation = "farmer";
      for (const parentId of child.parents) state.characters[parentId].attributes.health = 50;
    }
    blessed.families[blessed.playerFamilyId].food = 1_000;
    Object.values(blessed.characters).slice(0, 5).forEach(person => { person.martialRank = "body_tempering"; });
    const plainResult = execute(plain, { type: "ADVANCE_TIME", months: 3 });
    const blessedResult = execute(blessed, { type: "ADVANCE_TIME", months: 3 });
    expect(blessedResult.state.characters[childId].attributes.health).toBeGreaterThan(plainResult.state.characters[childId].attributes.health);
  });

  it("speeds martial recovery only below the family's historical rank", () => {
    const legacy = createGame("martial-lineage"); const base = structuredClone(legacy); const personId = characterId("thi-lan");
    legacy.characters[personId].skills.martialArts = 0; base.characters[personId].skills.martialArts = 0;
    legacy.families[legacy.playerFamilyId].lineage.highestMartialRank = "body_tempering";
    const legacyResult = execute(legacy, { type: "PRACTICE_MARTIAL_ART", characterId: personId, martialArtId: "pham-basic-fist", days: 48 });
    const baseResult = execute(base, { type: "PRACTICE_MARTIAL_ART", characterId: personId, martialArtId: "pham-basic-fist", days: 48 });
    expect(legacyResult.state.characters[personId].skills.martialArts).toBe(1);
    expect(baseResult.state.characters[personId].skills.martialArts).toBe(0);
  });

  it("turns real farm, trade, and teaching results into permanent family expertise", () => {
    let state = createGame("family-expertise");
    const family = state.families[state.playerFamilyId]; const farmerId = characterId("thi-lan"); const traderId = characterId("duc-thanh"); const studentId = characterId("gia-bao");
    family.expertise.agriculture.xp = 119; family.expertise.agriculture.totalXp = 119;
    state.characters[farmerId].occupation = "farmer";
    state.characters[traderId].occupation = "teacher"; state.characters[traderId].attributes.intelligence = 50; state.characters[traderId].attributes.health = 50;
    state = execute(state, { type: "START_TEACHING", teacherId: traderId, studentId }).state;
    const advance = execute(state, { type: "ADVANCE_TIME", months: 1 }); state = advance.state;
    expect(state.families[state.playerFamilyId].expertise.agriculture.level).toBe(1);
    expect(state.families[state.playerFamilyId].expertise.education.totalXp).toBe(1);
    expect(advance.emittedEvents.some(event => event.type === "FAMILY_EXPERTISE_LEVEL_UP" && event.payload.expertiseId === "agriculture")).toBe(true);
    expect(advance.reports[0]?.lines.some(line => line.includes("Nông học"))).toBe(true);
    expect(advance.reports.find(report => report.title.includes("Thị Lan"))?.lines.some(line => line.includes("Đóng góp truyền thừa"))).toBe(true);

    state.characters[traderId].occupation = "trader"; state.families[state.playerFamilyId].food += 20;
    state = execute(state, { type: "SELL_FOOD", characterId: traderId, amount: 10 }).state;
    expect(state.families[state.playerFamilyId].expertise.commerce.totalXp).toBeGreaterThan(0);
  });

  it("applies expertise bonuses and matching project milestones", () => {
    const base = createGame("expertise-bonus"); const expert = structuredClone(base); const farmerId = characterId("thi-lan"); const traderId = characterId("duc-thanh");
    base.characters[farmerId].occupation = "farmer"; expert.characters[farmerId].occupation = "farmer";
    expert.families[expert.playerFamilyId].expertise.agriculture.level = 20;
    const baseHarvest = execute(base, { type: "ADVANCE_TIME", months: 1 }).emittedEvents.find(event => event.type === "FARM_HARVESTED")!;
    const expertHarvest = execute(expert, { type: "ADVANCE_TIME", months: 1 }).emittedEvents.find(event => event.type === "FARM_HARVESTED")!;
    expect(Number(expertHarvest.payload.food)).toBeGreaterThan(Number(baseHarvest.payload.food));

    base.characters[traderId].occupation = "trader"; expert.characters[traderId].occupation = "trader";
    const baseRevenue = execute(base, { type: "SELL_FOOD", characterId: traderId, amount: 2 }).emittedEvents.find(event => event.type === "FOOD_SOLD")!;
    expert.families[expert.playerFamilyId].expertise.commerce.level = 10;
    const expertRevenue = execute(expert, { type: "SELL_FOOD", characterId: traderId, amount: 2 }).emittedEvents.find(event => event.type === "FOOD_SOLD")!;
    expect(Number(expertRevenue.payload.revenue)).toBeGreaterThan(Number(baseRevenue.payload.revenue));

    expert.families[expert.playerFamilyId].expertise.agriculture.level = 5; expert.families[expert.playerFamilyId].treasury = 90; expert.families[expert.playerFamilyId].contributionTreasury = 50;
    expect(execute(expert, { type: "BUILD_FAMILY_PROJECT", projectId: "farmland" }).success).toBe(true);

    let educated = createGame("education-expertise"); const studentId = characterId("gia-bao");
    educated.families[educated.playerFamilyId].expertise.education.level = 10;
    educated.characters[traderId].attributes.intelligence = 50; educated.characters[traderId].attributes.health = 50; educated.characters[traderId].occupation = "teacher";
    educated.characters[studentId].attributes.intelligence = 9;
    educated = execute(educated, { type: "START_TEACHING", teacherId: traderId, studentId }).state;
    educated = execute(educated, { type: "ADVANCE_TIME", months: 2 }).state;
    expect(educated.characters[studentId].attributes.intelligence).toBe(10);
  });

  it("rejects an invalid time command", () => {
    const result = execute(createGame(), { type: "ADVANCE_TIME", months: 0 });
    expect(result.success).toBe(false);
  });

  it("protects the six-month food alarm reserve from trade", () => {
    let state = createGame("trade");
    const traderId = characterId("duc-thanh");
    state.characters[traderId].occupation = "trader";
    const reserve = Object.values(state.characters).filter(person => person.status === "alive").length * 12;
    state.families[state.playerFamilyId].food = reserve / 2 + 2;

    expect(execute(state, { type: "SELL_FOOD", characterId: traderId, amount: 3 }).success).toBe(false);
    const result = execute(state, { type: "SELL_FOOD", characterId: traderId, amount: 2 });
    expect(result.success).toBe(true);
    expect(result.state.families[result.state.playerFamilyId].food).toBe(reserve / 2);
  });

  it("can assign every living family member to farming or trading", () => {
    let state = execute(createGame("all-workers"), { type: "SET_ALL_OCCUPATIONS", occupation: "farmer" }).state;
    expect(Object.values(state.characters).filter(person => person.status === "alive").every(person => person.occupation === "farmer")).toBe(true);
    state = execute(state, { type: "SET_ALL_OCCUPATIONS", occupation: "trader" }).state;
    expect(Object.values(state.characters).filter(person => person.status === "alive").every(person => person.occupation === "trader")).toBe(true);
  });

  it("applies intelligence trading bonus and health farming bonus", () => {
    let state = createGame("bonuses");
    const traderId = characterId("duc-thanh");
    const farmerId = characterId("thi-lan");
    state.characters[traderId].occupation = "trader";
    state.characters[traderId].attributes.intelligence = 20;
    state.characters[farmerId].occupation = "farmer";
    state.characters[farmerId].attributes.health = 30;
    const reserve = Object.values(state.characters).filter(person => person.status === "alive").length * 12;
    state.families[state.playerFamilyId].food = reserve + 20;
    const initialTreasury = state.families[state.playerFamilyId].treasury;

    const sale = execute(state, { type: "SELL_FOOD", characterId: traderId, amount: 10 });
    expect(sale.state.families[sale.state.playerFamilyId].treasury).toBe(initialTreasury + 31.5);
    const advance = execute(sale.state, { type: "ADVANCE_TIME", months: 1 });
    expect(advance.emittedEvents.find(event => event.type === "FARM_HARVESTED")?.payload).toMatchObject({ food: 5 });
  });

  it("starts with the founder's son as leader", () => {
    const state = createGame("leadership");
    expect(state.families[state.playerFamilyId].leaderId).toBe(characterId("van-hung"));
  });

  it("has a steward assign idle adults to farming, then trading at a two-year reserve", () => {
    let state = createGame("steward");
    state.characters[characterId("thi-mai")].attributes.intelligence = 1;
    state.characters[characterId("thi-mai")].occupation = "teacher";
    state.characters[characterId("thi-mai")].occupationSource = "manual";
    let result = execute(state, { type: "SET_STEWARD_AUTOMATION", enabled: true });
    state = result.state;
    const family = state.families[state.playerFamilyId];
    expect(family.stewardId).toBeDefined();
    expect(Object.values(state.characters).some(person => person.occupationSource === "steward" && person.occupation === "farmer")).toBe(true);
    expect(state.characters[characterId("thi-mai")].occupation).not.toBe("teacher");

    family.food = 288;
    result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(Object.values(result.state.characters).some(person => person.occupationSource === "steward" && person.occupation === "trader")).toBe(true);
  });

  it("has the steward enroll children with contribution points, up to five per qualified teacher", () => {
    let state = createGame("steward-school");
    state.characters[characterId("duc-thanh")].attributes.intelligence = 50;
    state.characters[characterId("duc-thanh")].attributes.health = 50;
    state.characters[characterId("thi-lan")].attributes.intelligence = 45;
    state.characters[characterId("thi-lan")].attributes.health = 45;
    state = execute(state, { type: "SET_STEWARD_AUTOMATION", enabled: true }).state;
    expect(state.teachingAssignments).toHaveLength(4);
    expect(state.characters[characterId("thi-lan")].occupation).toBe("teacher");
  });

  it("supports full autonomy: the leader chooses strategy and the steward may assign the leader too", () => {
    const state = createGame("full-autonomy");
    state.families[state.playerFamilyId].food = 300;
    const result = execute(state, { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" });
    const family = result.state.families[result.state.playerFamilyId];
    expect(family.governanceMode).toBe("full_autonomy");
    expect(family.stewardAutomationEnabled).toBe(true);
    expect(family.activeStrategy).toBe("prosperity");
    expect(result.state.characters[family.leaderId].occupation).toBe("trader");
    expect(family.decisionLog.some(item => item.action.includes("Phân công"))).toBe(true);
    expect(execute(result.state, { type: "SET_FAMILY_STRATEGY", strategy: "martial" }).success).toBe(false);
  });

  it("puts full autonomy into population recovery before spending on expansion", () => {
    const state = createGame("population-recovery");
    const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial";
    family.food = 100; family.treasury = 1_000;
    state.clock.totalMonths = 13; state.clock.year = 2; state.clock.month = 2;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const updated = result.state.families[result.state.playerFamilyId];
    expect(updated.activeStrategy).toBe("survival");
    expect(updated.food).toBeGreaterThanOrEqual(18 * 12);
    expect(result.emittedEvents.some(event => event.type === "MARTIAL_TREASURY_INVESTED" || event.type === "FAMILY_RESEARCH_FUNDED")).toBe(false);
  });

  it("restores the 24-month martial reserve as soon as population recovery is complete", () => {
    let state = createGame("martial-after-recovery");
    const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial";
    family.food = 500; family.treasury = 1_000;
    state.clock.totalMonths = 13; state.clock.year = 2; state.clock.month = 2;
    for (let index = 0; index < 3; index += 1) state = execute(state, { type: "HIRE_SERVANT", price: 1 }).state;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const updated = result.state.families[result.state.playerFamilyId];
    expect(updated.activeStrategy).toBe("martial");
    expect(updated.food).toBeGreaterThanOrEqual(24 * 15);
  });

  it("separates the full-martial cultivation cohort from farming and caps idle traders", () => {
    const state = createGame("governance-roles"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.food = 10_000; family.treasury = 10_000;
    Object.values(state.characters).forEach(person => { person.attributes.health = Math.max(person.attributes.health, 100); person.skills.martialArts = Math.max(person.skills.martialArts, 100); person.martialRank = "body_tempering"; });
    const result = execute(state, { type: "ADVANCE_TIME", months: 2 }); const adults = Object.values(result.state.characters).filter(person => person.status === "alive" && person.identity.birthMonth <= -16 * 12);
    expect(adults.some(person => person.occupation === "cultivator")).toBe(true);
    expect(adults.filter(person => person.occupation === "trader").length).toBeLessThanOrEqual(Math.ceil(adults.length / 8));
  });

  it("advances from one cloned working state and returns family and per-character summaries", () => {
    const input = createGame("advance-report");
    const farmerId = characterId("duc-thanh");
    input.characters[farmerId].occupation = "farmer";
    const before = structuredClone(input);
    const result = execute(input, { type: "ADVANCE_TIME", months: 1 });
    expect(input).toEqual(before);
    expect(result.reports[0]?.title).toContain("Tổng kết gia tộc");
    const farmerReport = result.reports.find(report => report.title.includes("Đức Thành"));
    expect(farmerReport?.lines.some(line => line.includes("nông vụ 1 tháng"))).toBe(true);
    expect(farmerReport?.lines.some(line => line.includes("khẩu phần"))).toBe(true);
  });

  it("has full autonomy hire a strategy-fit servant for a funded labor gap", () => {
    let state = createGame("autonomous-hiring");
    const family = state.families[state.playerFamilyId];
    family.food = 300; family.treasury = 1000;
    state = execute(state, { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" }).state;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const hired = result.emittedEvents.find(event => event.type === "SERVANT_HIRED" && event.payload.autonomous === true);
    expect(hired?.payload.focus).toBe("trade");
    const servant = Object.values(result.state.characters).find(person => person.id === hired?.payload.characterId);
    expect(servant?.householdRole).toBe("servant");
    expect(servant?.servantEmployment?.hiringPrice).toBe(5);
    expect(result.state.families[result.state.playerFamilyId].decisionLog.some(item => item.action === "Tuyển người hầu")).toBe(true);
  });

  it("hires servants by price, pays wages, and has them leave after two unpaid months", () => {
    let state = createGame("servants");
    state.families[state.playerFamilyId].treasury = 10;
    state = execute(state, { type: "HIRE_SERVANT", price: 5 }).state;
    const servant = Object.values(state.characters).find(person => person.householdRole === "servant")!;
    expect(servant.identity.familyName).not.toBe("Phạm");
    expect(servant.attributes.intelligence).toBeGreaterThanOrEqual(20);
    expect(servant.attributes.intelligence).toBeLessThanOrEqual(25);
    expect(servant.attributes.health).toBeGreaterThanOrEqual(20);
    state.families[state.playerFamilyId].treasury = 0;
    state = execute(state, { type: "ADVANCE_TIME", months: 2 }).state;
    expect(state.characters[servant.id].status).toBe("departed");
  });

  it("lets a 30-year servant ask to join the clan", () => {
    let state = createGame("citizenship");
    state = execute(state, { type: "HIRE_SERVANT", price: 1 }).state;
    const servant = Object.values(state.characters).find(person => person.householdRole === "servant")!;
    servant.servantEmployment!.hiredAtMonth = state.clock.totalMonths - 360;
    state = execute(state, { type: "ADVANCE_TIME", months: 1 }).state;
    expect(state.characters[servant.id].servantEmployment?.citizenshipRequestStatus).toBe("pending");
    state = execute(state, { type: "DECIDE_SERVANT_CITIZENSHIP", characterId: servant.id, accept: true }).state;
    expect(state.characters[servant.id].householdRole).toBe("clan_member");
    expect(state.characters[servant.id].identity.familyName).toBe("Phạm");
  });

  it("caps automatic food sales at the monthly market capacity", () => {
    const state = createGame("automatic-trade");
    const trader = state.characters[characterId("duc-thanh")];
    trader.occupation = "trader";
    trader.attributes.intelligence = 10;
    const reserve = Object.values(state.characters).filter(person => person.status === "alive").length * 12;
    state.families[state.playerFamilyId].food = reserve + 100;
    const treasury = state.families[state.playerFamilyId].treasury;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.filter(event => event.type === "FOOD_SOLD" && event.payload.automatic === true)).toHaveLength(1);
    const reserveThreshold = Object.values(result.state.characters).filter(person => person.status === "alive").length * 12;
    const sale = result.emittedEvents.find(event => event.type === "FOOD_SOLD" && event.payload.automatic === true);
    expect(result.state.families[result.state.playerFamilyId].food).toBeGreaterThan(reserveThreshold);
    expect(Number(sale?.payload.amount)).toBeLessThan(100);
    expect(Number(sale?.payload.marketCapacity)).toBeGreaterThan(0);
    expect(result.state.families[result.state.playerFamilyId].treasury).toBeGreaterThan(treasury + 3);
  });

  it("requires a qualified teacher and three months of preparation to cross a ten", () => {
    let state = createGame("teaching");
    const teacherId = characterId("duc-thanh");
    const studentId = characterId("gia-bao");
    state.characters[teacherId].attributes.intelligence = 50;
    state.characters[teacherId].attributes.health = 45;
    state.characters[teacherId].skills.martialArts = 45;
    state.characters[studentId].attributes.intelligence = 9;
    state.characters[studentId].skills.martialArts = 9;

    expect(execute(state, { type: "START_TEACHING", teacherId, studentId }).success).toBe(false);
    state = execute(state, { type: "SET_OCCUPATION", characterId: teacherId, occupation: "teacher" }).state;
    state = execute(state, { type: "START_TEACHING", teacherId, studentId }).state;
    state = execute(state, { type: "ADVANCE_TIME", months: 2 }).state;
    expect(state.characters[studentId].attributes.intelligence).toBe(9);
    expect(state.characters[studentId].skills.martialArts).toBe(9);
    state = execute(state, { type: "ADVANCE_TIME", months: 1 }).state;
    expect(state.characters[studentId].attributes.intelligence).toBe(10);
    expect(state.characters[studentId].skills.martialArts).toBe(10);
    state = execute(state, { type: "ADVANCE_TIME", months: 50 }).state;
    expect(state.characters[studentId].attributes.intelligence).toBeLessThanOrEqual(60);
    expect(state.characters[studentId].skills.martialArts).toBeLessThanOrEqual(55);
  });

  it("lets martial teachers accelerate both subjects up to their bounded teaching multiplier", () => {
    const ordinary = createGame("ordinary-teacher"); const martial = structuredClone(ordinary); const teacherId = characterId("duc-thanh"); const studentId = characterId("gia-bao");
    for (const state of [ordinary, martial]) {
      state.characters[teacherId].attributes.intelligence = 50; state.characters[teacherId].attributes.health = 50; state.characters[teacherId].occupation = "teacher";
      state.characters[studentId].attributes.intelligence = 1; state.characters[studentId].skills.martialArts = 1;
      for (const parentId of state.characters[studentId].parents) { state.characters[parentId].attributes.intelligence = 50; state.characters[parentId].skills.martialArts = 50; }
    }
    martial.characters[teacherId].martialRank = "body_tempering";
    const ordinaryResult = execute(execute(ordinary, { type: "START_TEACHING", teacherId, studentId }).state, { type: "ADVANCE_TIME", months: 1 });
    const martialResult = execute(execute(martial, { type: "START_TEACHING", teacherId, studentId }).state, { type: "ADVANCE_TIME", months: 1 });
    expect(martialResult.state.characters[studentId].attributes.intelligence).toBeGreaterThan(ordinaryResult.state.characters[studentId].attributes.intelligence);
    expect(martialResult.state.characters[studentId].skills.martialArts).toBeGreaterThan(ordinaryResult.state.characters[studentId].skills.martialArts);
  });

  it("lets a contribution-rich adult keep working while paying to study", () => {
    let state = createGame("adult-study"); const teacherId = characterId("duc-thanh"); const studentId = characterId("van-hung");
    state.characters[teacherId].attributes.intelligence = 50; state.characters[teacherId].attributes.health = 50; state.characters[teacherId].occupation = "teacher";
    state.characters[studentId].occupation = "farmer"; state.characters[studentId].contributionPoints = 300; state.characters[studentId].attributes.intelligence = 1; state.characters[studentId].skills.martialArts = 1;
    const started = execute(state, { type: "START_TEACHING", teacherId, studentId });
    expect(started.success).toBe(true); expect(started.emittedEvents[0]?.payload.concurrentWorkMultiplier).toBe(.6);
    const advanced = execute(started.state, { type: "ADVANCE_TIME", months: 2 }); state = advanced.state;
    expect(state.characters[studentId].occupation).toBe("farmer");
    expect(advanced.emittedEvents.find(item => item.type === "TEACHING_SESSION_COMPLETED" && item.payload.studentId === studentId)?.payload.personalContributionSpent).toBe(1);
    expect(state.characters[studentId].attributes.intelligence).toBeGreaterThan(1);
  });

  it("raises adult health and intelligence slowly through farm and trade, with a two-month work breakthrough", () => {
    let state = createGame("work-learning");
    const farmerId = characterId("gia-bao");
    const traderId = characterId("thanh-van");
    state.characters[farmerId].occupation = "farmer";
    state.characters[farmerId].attributes.health = 8;
    state.characters[farmerId].identity.birthMonth = state.clock.totalMonths - 20 * 12; state.characters[farmerId].flags.cameOfAge = true;
    state.characters[traderId].occupation = "trader";
    state.characters[traderId].attributes.intelligence = 8;
    state.characters[traderId].identity.birthMonth = state.clock.totalMonths - 20 * 12; state.characters[traderId].flags.cameOfAge = true;
    state = execute(state, { type: "ADVANCE_TIME", months: 4 }).state;
    expect(state.characters[farmerId].attributes.health).toBe(9);
    expect(state.characters[traderId].attributes.intelligence).toBe(9);
    state = execute(state, { type: "ADVANCE_TIME", months: 5 }).state;
    expect(state.characters[farmerId].attributes.health).toBe(10);
    expect(state.characters[traderId].attributes.intelligence).toBe(10);
  });

  it("practices the family martial art by day and reaches novice after ten easy sessions", () => {
    const state = createGame("martial-practice");
    const result = execute(state, { type: "PRACTICE_MARTIAL_ART", characterId: characterId("gia-bao"), martialArtId: "pham-basic-fist", days: 10 });
    expect(result.success).toBe(true);
    expect(result.state.characters[characterId("gia-bao")].martialArtProgress["pham-basic-fist"]).toMatchObject({ stage: "novice", practicePoints: 24 });
    expect(result.state.characters[characterId("gia-bao")].contributionPoints).toBeCloseTo(127);
    expect(result.state.families[result.state.playerFamilyId].contributionTreasury).toBeCloseTo(3);
    expect(result.state.clock.totalDays).toBe(10);
  });

  it("migrates a version-ten save into an empty, valid immortal path", () => {
    const state = createGame("immortal-migration");
    delete (state as Partial<typeof state>).immortalIntels;
    delete (state as Partial<typeof state>).immortalInvestigations;
    delete (state.families[state.playerFamilyId] as Partial<typeof state.families[typeof state.playerFamilyId]>).immortalPath;
    for (const person of Object.values(state.characters)) {
      delete (person as Partial<typeof person>).spiritualAptitude;
      delete (person as Partial<typeof person>).spiritualAptitudeRevealed;
    }
    const loaded = loadSave(JSON.stringify({ schemaVersion: 10, gameVersion: "0.10.0", state }));
    expect(loaded.meta).toMatchObject({ schemaVersion: 16, gameVersion: "0.16.0" });
    expect(loaded.immortalIntels).toEqual({});
    expect(loaded.families[loaded.playerFamilyId].immortalPath).toMatchObject({ unlocked: false, spiritFieldLevel: 0, favor: 0, visibility: 0 });
    expect(Object.values(loaded.characters).every(person => person.spiritualAptitude && person.spiritualAptitudeRevealed === false)).toBe(true);
  });

  it("investigates a hidden immortal truth into a verified opportunity", () => {
    let state = createGame("immortal-investigation");
    const intelId = "test-immortal-lead" as IntelId; const investigatorId = characterId("duc-binh");
    state.immortalIntels[intelId] = { id: intelId, title: "Đạo nhân qua núi", description: "Một dấu chân lạ.", source: "scholar", reliability: .4, detailLevel: 0, freshness: 1, status: "rumor", truth: "wandering_cultivator", difficulty: 1, discoveredAtMonth: 0, expiresAtMonth: 120, investigationCount: 0 };
    state.characters[investigatorId].skills.investigation = 100; state.characters[investigatorId].attributes.intelligence = 100; state.families[state.playerFamilyId].treasury = 1000;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const started = execute(state, { type: "START_IMMORTAL_INVESTIGATION", intelId, investigatorId, approach: "decode", investment: 50 });
      expect(started.success).toBe(true);
      started.state.families[started.state.playerFamilyId].immortalPath.rng = { seed: "test", cursor: 0, internalState: [1] };
      state = execute(started.state, { type: "ADVANCE_DAYS", days: started.state.immortalInvestigations[0]!.remainingDays }).state;
    }
    expect(state.immortalIntels[intelId]).toMatchObject({ status: "verified", detailLevel: 4 });
    expect(state.characters[investigatorId].skills.investigation).toBe(104);
  });

  it("turns a verified contact into aptitude testing and a first cultivator", () => {
    let state = createGame("first-cultivator");
    const intelId = "verified-contact" as IntelId; const representativeId = characterId("duc-binh"); const candidateId = characterId("gia-bao");
    state.immortalIntels[intelId] = { id: intelId, title: "Thanh Vân ngoại sứ", description: "Một ngoại sứ đang chờ.", source: "jianghu", reliability: .95, detailLevel: 4, freshness: 1, status: "verified", truth: "sect_envoy", difficulty: 3, discoveredAtMonth: 0, expiresAtMonth: 120, investigationCount: 2 };
    Object.assign(state.characters[representativeId].attributes, { social: 100, luck: 100 }); state.families[state.playerFamilyId].treasury = 1000; state.families[state.playerFamilyId].reputation = 100; state.families[state.playerFamilyId].morality = 100; state.families[state.playerFamilyId].immortalPath.rng = { seed: "test", cursor: 0, internalState: [1] };
    let result = execute(state, { type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId, representativeId, approach: "gift" });
    expect(result.success).toBe(true); state = result.state;
    expect(state.families[state.playerFamilyId].immortalPath).toMatchObject({ unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, contactKind: "sect_envoy" });
    expect(state.families[state.playerFamilyId].spiritFood).toBe(24);
    state.characters[candidateId].spiritualAptitude = "medium"; state.characters[candidateId].identity.birthMonth = -240;
    result = execute(state, { type: "TEST_SPIRITUAL_APTITUDE", characterId: candidateId }); expect(result.success).toBe(true); state = result.state;
    result = execute(state, { type: "START_CULTIVATION", characterId: candidateId, affiliation: "clan" }); expect(result.success).toBe(true); state = result.state;
    expect(state.characters[candidateId].cultivation).toMatchObject({ realm: "awakening", duty: "cultivate", affiliation: "clan", stability: 100 });
    expect(state.characters[candidateId].occupation).toBeUndefined();
    expect(state.families[state.playerFamilyId].spiritFood).toBe(11);
  });

  it("keeps an ancient trace as a testing lead instead of granting a full immortal path", () => {
    const state = createGame("ancient-trace-contact"); const intelId = "ancient-trace" as IntelId; const representativeId = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    state.immortalIntels[intelId] = { id: intelId, title: "Vết khắc không phai", description: "Một bia đá cũ.", source: "scholar", reliability: .95, detailLevel: 4, freshness: 1, status: "verified", truth: "ancient_trace", difficulty: 1, discoveredAtMonth: 0, expiresAtMonth: 120, investigationCount: 2 };
    Object.assign(state.characters[representativeId].attributes, { social: 100, luck: 100 }); Object.assign(family, { treasury: 1_000, reputation: 100, morality: 100 }); family.immortalPath.rng = { seed: "test", cursor: 0, internalState: [1] };
    const result = execute(state, { type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId, representativeId, approach: "gift" });
    expect(result.success).toBe(true);
    expect(result.state.families[result.state.playerFamilyId].immortalPath).toMatchObject({ unlocked: false, aptitudeTestingUnlocked: true, initiationMethodUnlocked: false, contactKind: "ancient_legacy" });
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_ANCIENT_TRACE_ACQUIRED")).toBe(true);
  });

  it("does not let a later ancient trace erase an existing sect sponsorship", () => {
    const state = createGame("sect-contact-retention"); const intelId = "later-ancient-trace" as IntelId; const representativeId = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 1, favor: 20, visibility: 0, legacy: 5, contactKind: "sect_envoy", contactName: "Thanh Vân môn ngoại sứ", rng: { seed: "test", cursor: 0, internalState: [1] } }; Object.assign(family, { treasury: 1_000, reputation: 100, morality: 100 }); Object.assign(state.characters[representativeId].attributes, { social: 100, luck: 100 });
    state.immortalIntels[intelId] = { id: intelId, title: "Vết khắc không phai", description: "Một bia đá cũ.", source: "scholar", reliability: .95, detailLevel: 4, freshness: 1, status: "verified", truth: "ancient_trace", difficulty: 1, discoveredAtMonth: 0, expiresAtMonth: 120, investigationCount: 2 };
    const result = execute(state, { type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId, representativeId, approach: "gift" });
    expect(result.state.families[result.state.playerFamilyId].immortalPath).toMatchObject({ contactKind: "sect_envoy", contactName: "Thanh Vân môn ngoại sứ", initiationMethodUnlocked: true });
  });

  it("makes a wandering cultivator a clan-only initiation path", () => {
    let state = createGame("wandering-contact"); const intelId = "wandering-contact" as IntelId; const representativeId = characterId("duc-binh"); const candidateId = characterId("gia-bao"); const family = state.families[state.playerFamilyId];
    state.immortalIntels[intelId] = { id: intelId, title: "Đạo nhân qua núi", description: "Một đạo nhân dừng chân.", source: "jianghu", reliability: .95, detailLevel: 4, freshness: 1, status: "verified", truth: "wandering_cultivator", difficulty: 2, discoveredAtMonth: 0, expiresAtMonth: 120, investigationCount: 2 };
    Object.assign(state.characters[representativeId].attributes, { social: 100, luck: 100 }); Object.assign(family, { treasury: 1_000, reputation: 100, morality: 100 }); family.immortalPath.rng = { seed: "test", cursor: 0, internalState: [1] };
    state = execute(state, { type: "CONTACT_IMMORTAL_OPPORTUNITY", intelId, representativeId, approach: "respectful" }).state;
    state.characters[candidateId].identity.birthMonth = -240; state.characters[candidateId].spiritualAptitude = "low"; state.characters[candidateId].spiritualAptitudeRevealed = true;
    expect(execute(state, { type: "START_CULTIVATION", characterId: candidateId, affiliation: "sect" }).errors[0]?.code).toBe("SECT_SPONSORSHIP_REQUIRED");
    expect(execute(state, { type: "START_CULTIVATION", characterId: candidateId, affiliation: "clan" }).success).toBe(true);
  });

  it("makes cultivation consume spirit food, progress by aptitude, and suffer shortages", () => {
    let state = createGame("cultivation-economy"); const id = characterId("gia-bao"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 0, favor: 20, visibility: 0, legacy: 0 };
    family.spiritFood = 20; state.characters[id].spiritualAptitude = "high"; state.characters[id].spiritualAptitudeRevealed = true; state.characters[id].identity.birthMonth = -240;
    state = execute(state, { type: "START_CULTIVATION", characterId: id, affiliation: "clan" }).state;
    state = execute(state, { type: "ADVANCE_TIME", months: 3 }).state;
    expect(state.characters[id].cultivation!.progress).toBeCloseTo(5.4);
    expect(state.families[state.playerFamilyId].spiritFood).toBe(4);
    state = execute(state, { type: "ADVANCE_TIME", months: 3 }).state;
    expect(state.characters[id].cultivation).toMatchObject({ shortageMonths: 1, stability: 92 });
  });

  it("builds a spirit field whose resident keeper produces a sustainable spirit-food stream", () => {
    let state = createGame("spirit-field"); const id = characterId("gia-bao"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 0, favor: 20, visibility: 0, legacy: 0 };
    family.spiritFood = 30; family.treasury = 2000; family.contributionTreasury = 500; state.characters[id].spiritualAptitude = "low"; state.characters[id].spiritualAptitudeRevealed = true; state.characters[id].identity.birthMonth = -240;
    state = execute(state, { type: "START_CULTIVATION", characterId: id, affiliation: "clan" }).state;
    let result = execute(state, { type: "BUILD_SPIRIT_FIELD" }); expect(result.success).toBe(true); state = result.state;
    state = execute(state, { type: "SET_CULTIVATION_DUTY", characterId: id, duty: "spirit_farming" }).state;
    const before = state.families[state.playerFamilyId].spiritFood;
    result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.families[result.state.playerFamilyId].spiritFood).toBeCloseTo(before + 1.5);
    expect(result.emittedEvents.some(item => item.type === "SPIRIT_FOOD_PRODUCED")).toBe(true);
  });

  it("turns immortal rituals into costly, cooldown-bound interventions across both realms", () => {
    const prepare = (seed: string) => {
      const state = createGame(seed); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
      family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 2, favor: 30, visibility: 70, legacy: 5 };
      family.spiritFood = 100;
      state.characters[id].spiritualAptitude = "medium";
      state.characters[id].cultivation = { realm: "qi_sensing", layer: 0, progress: 4, duty: "cultivate", affiliation: "clan", stability: 90, shortageMonths: 0, daoInjuryMonths: 0 };
      return { state, id, family };
    };

    let prepared = prepare("ritual-veil");
    let result = execute(prepared.state, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: "veil_heaven", officiantId: prepared.id });
    expect(result.success).toBe(true);
    expect(result.state.families[result.state.playerFamilyId]).toMatchObject({ spiritFood: 92, immortalPath: { favor: 28, visibility: 56, lastRitualMonth: 0 } });
    expect(result.state.characters[prepared.id].cultivation!.stability).toBe(86);
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_RITUAL_VEIL_PERFORMED")).toBe(true);
    expect(execute(result.state, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: "bless_harvest", officiantId: prepared.id }).errors[0]?.code).toBe("IMMORTAL_RITUAL_COOLDOWN");

    prepared = prepare("ritual-harvest");
    const foodBefore = prepared.family.food;
    result = execute(prepared.state, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: "bless_harvest", officiantId: prepared.id });
    expect(result.success).toBe(true);
    expect(result.state.families[result.state.playerFamilyId].food).toBeGreaterThan(foodBefore);
    expect(result.state.families[result.state.playerFamilyId].immortalPath.visibility).toBe(76);
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_RITUAL_HARVEST_BLESSED")).toBe(true);

    prepared = prepare("ritual-communion");
    const studentId = characterId("gia-bao");
    prepared.state.characters[studentId].spiritualAptitude = "low";
    prepared.state.characters[studentId].cultivation = { realm: "awakening", layer: 0, progress: 1, duty: "cultivate", affiliation: "clan", stability: 70, shortageMonths: 0, daoInjuryMonths: 0 };
    result = execute(prepared.state, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: "dao_communion", officiantId: prepared.id });
    expect(result.success).toBe(true);
    expect(result.state.families[result.state.playerFamilyId]).toMatchObject({ spiritFood: 86, immortalPath: { favor: 27, visibility: 78, legacy: 6 } });
    expect(result.state.characters[prepared.id].cultivation!.progress).toBeGreaterThan(4);
    expect(result.state.characters[prepared.id].cultivation!.stability).toBe(84);
    expect(result.state.characters[studentId].cultivation!.stability).toBe(76);
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_RITUAL_DAO_COMMUNION")).toBe(true);
  });

  it("requires a stable resident cultivator and a spirit field to lead an immortal ritual", () => {
    const state = createGame("ritual-gates"); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    family.immortalPath.unlocked = true; family.spiritFood = 100; family.immortalPath.favor = 30;
    state.characters[id].cultivation = { realm: "awakening", layer: 0, progress: 0, duty: "sect_service", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    expect(execute(state, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: "bless_harvest", officiantId: id }).errors[0]?.code).toBe("SPIRIT_FIELD_REQUIRED");
    family.immortalPath.spiritFieldLevel = 1;
    expect(execute(state, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: "bless_harvest", officiantId: id }).errors[0]?.code).toBe("INVALID_RITUAL_OFFICIANT");
    state.characters[id].cultivation.affiliation = "clan"; state.characters[id].cultivation.stability = 40;
    expect(execute(state, { type: "PERFORM_IMMORTAL_RITUAL", ritualId: "bless_harvest", officiantId: id }).errors[0]?.code).toBe("RITUAL_OFFICIANT_UNAVAILABLE");
  });

  it("applies the same Favor and realm gates to manual spirit-field construction", () => {
    const state = createGame("manual-field-gates"); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 1, favor: 15, visibility: 0, legacy: 0 }; family.treasury = 20_000; family.contributionTreasury = 2_000;
    expect(execute(state, { type: "BUILD_SPIRIT_FIELD" }).errors[0]?.code).toBe("SPIRIT_FIELD_CULTIVATION_REQUIRED");
    state.characters[id].spiritualAptitude = "medium"; state.characters[id].cultivation = { realm: "awakening", layer: 0, progress: 0, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    let result = execute(state, { type: "BUILD_SPIRIT_FIELD" }); expect(result.success).toBe(true); expect(result.state.families[result.state.playerFamilyId].immortalPath).toMatchObject({ spiritFieldLevel: 2, favor: 10 });
    expect(execute(result.state, { type: "BUILD_SPIRIT_FIELD" }).errors[0]?.code).toBe("SPIRIT_FIELD_CULTIVATION_REQUIRED");
    result.state.characters[id].cultivation!.realm = "qi_sensing"; result.state.families[result.state.playerFamilyId].immortalPath.favor = 30;
    result = execute(result.state, { type: "BUILD_SPIRIT_FIELD" }); expect(result.success).toBe(true); expect(result.state.families[result.state.playerFamilyId].immortalPath).toMatchObject({ spiritFieldLevel: 3, favor: 20 });
  });

  it("resolves cultivation breakthroughs deterministically and records failed dao injuries", () => {
    const prepare = (seed: string) => {
      const state = createGame(seed); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
      family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 0, favor: 20, visibility: 0, legacy: 0 };
      family.spiritFood = 100; state.characters[id].spiritualAptitude = "medium"; state.characters[id].spiritualAptitudeRevealed = true;
      state.characters[id].cultivation = { realm: "awakening", layer: 0, progress: 20, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
      return { state, id };
    };
    let prepared = prepare("cultivation-breakthrough-success");
    let started = execute(prepared.state, { type: "START_CULTIVATION_BREAKTHROUGH", characterId: prepared.id }); expect(started.success).toBe(true);
    started.state.characters[prepared.id].cultivation!.breakthrough!.remainingDays = 1; started.state.families[started.state.playerFamilyId].immortalPath.rng = { seed: "test", cursor: 0, internalState: [1] };
    let finished = execute(started.state, { type: "ADVANCE_DAYS", days: 1 });
    expect(finished.state.characters[prepared.id].cultivation).toMatchObject({ realm: "qi_sensing", layer: 0, progress: 0 });
    expect(finished.emittedEvents.some(item => item.type === "CULTIVATION_BREAKTHROUGH_SUCCEEDED")).toBe(true);

    prepared = prepare("cultivation-breakthrough-failure");
    started = execute(prepared.state, { type: "START_CULTIVATION_BREAKTHROUGH", characterId: prepared.id });
    started.state.characters[prepared.id].cultivation!.breakthrough!.remainingDays = 1; started.state.families[started.state.playerFamilyId].immortalPath.rng = { seed: "test", cursor: 0, internalState: [15872] };
    finished = execute(started.state, { type: "ADVANCE_DAYS", days: 1 });
    expect(finished.state.characters[prepared.id].cultivation!.realm).toBe("awakening");
    expect(finished.state.characters[prepared.id].cultivation!.daoInjuryMonths).toBeGreaterThanOrEqual(6);
    expect(finished.emittedEvents.some(item => item.type === "CULTIVATION_BREAKTHROUGH_FAILED")).toBe(true);
  });

  it("lets a resident high-layer guardian deter pressure created by immortal visibility", () => {
    const state = createGame("immortal-guardian"); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 0, favor: 20, visibility: 100, legacy: 20 };
    family.spiritFood = 5000; state.characters[id].spiritualAptitude = "high"; state.characters[id].spiritualAptitudeRevealed = true;
    state.characters[id].cultivation = { realm: "qi_refining", layer: 9, progress: 0, duty: "guard", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 60 });
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_THREAT_DETERRED")).toBe(true);
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_PRESSURE_SUFFERED")).toBe(false);
  });

  it("requires resident teaching capacity before initiating additional clan cultivators", () => {
    let state = createGame("cultivation-teaching"); const teacherId = characterId("duc-binh"); const studentId = characterId("gia-bao"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 1, favor: 20, visibility: 0, legacy: 5 };
    family.spiritFood = 100; state.characters[teacherId].spiritualAptitude = "medium"; state.characters[teacherId].spiritualAptitudeRevealed = true;
    state.characters[teacherId].cultivation = { realm: "qi_sensing", layer: 0, progress: 0, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    state.characters[studentId].identity.birthMonth = -240; state.characters[studentId].spiritualAptitude = "low"; state.characters[studentId].spiritualAptitudeRevealed = true;
    let result = execute(state, { type: "START_CULTIVATION", characterId: studentId, affiliation: "clan" });
    expect(result.success).toBe(false); expect(result.errors[0]?.code).toBe("CULTIVATION_TEACHER_REQUIRED");
    state = execute(state, { type: "SET_CULTIVATION_DUTY", characterId: teacherId, duty: "teach" }).state;
    result = execute(state, { type: "START_CULTIVATION", characterId: studentId, affiliation: "clan" });
    expect(result.success).toBe(true);
  });

  it("uses a mature spirit field and a major resource stake to establish a Foundation cultivator", () => {
    let state = createGame("foundation-establishment"); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 3, favor: 30, visibility: 20, legacy: 15 };
    family.spiritFood = 500; state.characters[id].spiritualAptitude = "high"; state.characters[id].spiritualAptitudeRevealed = true;
    state.characters[id].cultivation = { realm: "qi_refining", layer: 9, progress: 120, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    let result = execute(state, { type: "START_CULTIVATION_BREAKTHROUGH", characterId: id });
    expect(result.success).toBe(true); expect(result.state.characters[id].cultivation!.breakthrough).toMatchObject({ targetRealm: "foundation_establishment", cost: 300, risk: .25 });
    result.state.characters[id].cultivation!.breakthrough!.remainingDays = 1; result.state.families[result.state.playerFamilyId].immortalPath.rng = { seed: "test", cursor: 0, internalState: [1] };
    result = execute(result.state, { type: "ADVANCE_DAYS", days: 1 });
    expect(result.state.characters[id].cultivation).toMatchObject({ realm: "foundation_establishment", layer: 0 });
    expect(result.state.families[result.state.playerFamilyId].immortalPath.legacy).toBe(35);
  });

  it("uses aptitude ceilings to stop low roots before high cultivation layers", () => {
    const state = createGame("low-root-ceiling"); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 5, favor: 100, visibility: 0, legacy: 0 }; family.spiritFood = 1_000;
    state.characters[id].spiritualAptitude = "low"; state.characters[id].spiritualAptitudeRevealed = true;
    state.characters[id].cultivation = { realm: "qi_refining", layer: 4, progress: 100, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "START_CULTIVATION_BREAKTHROUGH", characterId: id });
    expect(result.success).toBe(false); expect(result.errors[0]?.code).toBe("CULTIVATION_APTITUDE_CEILING");
  });

  it("has Full Autonomy fund and assign a fitting immortal-rumor investigation", () => {
    const state = createGame("autonomous-immortal-investigation"); const family = state.families[state.playerFamilyId]; const intelId = "auto-rumor" as IntelId;
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "education"; family.treasury = 5000; family.food = 5000;
    state.immortalIntels[intelId] = { id: intelId, title: "Cổ bia Thanh Vân", description: "Một văn tự không phai.", source: "scholar", reliability: .5, detailLevel: 1, freshness: 1, status: "lead", truth: "ancient_trace", difficulty: 1, discoveredAtMonth: 0, expiresAtMonth: 60, investigationCount: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.immortalInvestigations).toHaveLength(1);
    expect(result.state.immortalInvestigations[0]).toMatchObject({ intelId, approach: "decode", investment: 40 });
    expect(result.state.families[result.state.playerFamilyId].decisionLog.some(item => item.action === "Điều tra tiên tung")).toBe(true);
    expect(result.emittedEvents.find(item => item.type === "IMMORTAL_INVESTIGATION_STARTED")?.payload.autonomous).toBe(true);
  });

  it("has Full Autonomy contact a verified opportunity and unlock the immortal path", () => {
    const state = createGame("autonomous-immortal-contact"); const family = state.families[state.playerFamilyId]; const intelId = "auto-contact" as IntelId;
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity"; family.treasury = 5000; family.food = 5000; family.reputation = 100; family.morality = 100;
    state.immortalIntels[intelId] = { id: intelId, title: "Thanh Vân ngoại sứ", description: "Ngoại sứ đang chờ.", source: "trade", reliability: .95, detailLevel: 4, freshness: 1, status: "verified", truth: "sect_envoy", difficulty: 3, discoveredAtMonth: 0, expiresAtMonth: 60, investigationCount: 2 };
    for (const person of Object.values(state.characters)) { person.attributes.social = 100; person.attributes.luck = 100; }
    family.immortalPath.rng = { seed: "test", cursor: 0, internalState: [1] };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.families[result.state.playerFamilyId].immortalPath).toMatchObject({ unlocked: true, contactKind: "sect_envoy" });
    expect(result.state.families[result.state.playerFamilyId].decisionLog.some(item => item.action === "Tiếp xúc tiên duyên")).toBe(true);
    expect(result.emittedEvents.find(item => item.type === "IMMORTAL_PATH_UNLOCKED")?.payload.autonomous).toBe(true);
  });

  it("has Full Autonomy build the first spirit field, test roots and initiate a sustainable sect disciple", () => {
    const state = createGame("autonomous-first-cultivator"); const family = state.families[state.playerFamilyId]; const candidateId = characterId("duc-binh");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "education"; family.food = 5000; family.treasury = 5000; family.contributionTreasury = 1000; family.spiritFood = 30;
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 0, favor: 30, visibility: 5, legacy: 5, rng: { seed: "test", cursor: 0, internalState: [1] } };
    state.characters[candidateId].spiritualAptitude = "faint"; state.characters[candidateId].spiritualAptitudeRevealed = true;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const updated = result.state.families[result.state.playerFamilyId];
    expect(updated.immortalPath.spiritFieldLevel).toBe(1);
    expect(result.state.characters[candidateId].cultivation).toMatchObject({ realm: "awakening", affiliation: "sect", duty: "sect_service" });
    expect(updated.decisionLog.some(item => item.action === "Mở rộng linh điền")).toBe(true);
    expect(updated.decisionLog.some(item => item.action === "Chọn người khai linh")).toBe(true);
  });

  it("has Full Autonomy assign guardians and spirit keepers, then start a funded breakthrough", () => {
    const state = createGame("autonomous-cultivator-management"); const family = state.families[state.playerFamilyId]; const guardId = characterId("duc-binh"); const keeperId = characterId("duc-thanh"); const breakerId = characterId("van-hung");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.food = 5000; family.treasury = 5000; family.contributionTreasury = 1000; family.spiritFood = 500;
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 2, favor: 50, visibility: 55, legacy: 10, rng: { seed: "test", cursor: 0, internalState: [1] } };
    for (const [id, layer] of [[guardId, 5], [keeperId, 2]] as const) {
      state.characters[id].spiritualAptitude = "medium"; state.characters[id].spiritualAptitudeRevealed = true;
      state.characters[id].cultivation = { realm: "qi_refining", layer, progress: 0, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    }
    state.characters[breakerId].spiritualAptitude = "high"; state.characters[breakerId].spiritualAptitudeRevealed = true;
    state.characters[breakerId].cultivation = { realm: "qi_sensing", layer: 0, progress: 30, duty: "sect_service", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    for (const person of Object.values(state.characters)) if (!person.cultivation) person.spiritualAptitudeRevealed = true;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.characters[guardId].cultivation?.duty).toBe("guard");
    expect(result.state.characters[keeperId].cultivation?.duty).toBe("spirit_farming");
    expect(result.state.characters[breakerId].cultivation?.breakthrough).toMatchObject({ targetRealm: "qi_refining", targetLayer: 1 });
    expect(result.state.families[result.state.playerFamilyId].decisionLog.some(item => item.action === "Bế quan phá cảnh tiên đạo")).toBe(true);
  });

  it("hires only martial retainers below the strongest living clan member", () => {
    const state = createGame("martial-retainer-ceiling"); const family = state.families[state.playerFamilyId]; const pillar = state.characters[characterId("duc-binh")];
    family.treasury = 20_000; family.food = 20_000; pillar.martialRank = "body_tempering";
    let result = execute(state, { type: "HIRE_MARTIAL_RETAINER", rank: "body_tempering" });
    expect(result.success).toBe(false); expect(result.errors[0]?.code).toBe("RETAINER_RANK_LOCKED");
    pillar.martialRank = "bone_strengthening";
    result = execute(state, { type: "HIRE_MARTIAL_RETAINER", rank: "body_tempering" });
    expect(result.success).toBe(true);
    const retainer = Object.values(result.state.characters).find(person => person.servantEmployment?.contractKind === "martial_retainer");
    expect(retainer).toMatchObject({ martialRank: "body_tempering", occupation: "trainer", householdRole: "servant", servantEmployment: { hiringPrice: 120, monthlyWage: 8 } });
    expect(execute(result.state, { type: "HIRE_MARTIAL_RETAINER", rank: "bone_strengthening" }).errors[0]?.code).toBe("RETAINER_RANK_LOCKED");
  });

  it("pays retainers rank-scaled wages and lets a staffed Martial Hall earn capped service revenue", () => {
    const state = createGame("martial-service-economy"); const family = state.families[state.playerFamilyId]; const pillar = state.characters[characterId("duc-binh")];
    family.treasury = 20_000; family.food = 20_000; family.projects.martial_hall = 1; pillar.martialRank = "bone_strengthening";
    const hired = execute(state, { type: "HIRE_MARTIAL_RETAINER", rank: "body_tempering" });
    const result = execute(hired.state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.find(item => item.type === "SERVANT_WAGE_PAID" && item.payload.contractKind === "martial_retainer")?.payload.amount).toBe(8);
    const work = result.emittedEvents.find(item => item.type === "MARTIAL_SERVICE_REVENUE");
    expect(Number(work?.payload.revenue)).toBeGreaterThan(8);
    expect(Number(work?.payload.revenue)).toBeLessThanOrEqual(Number(work?.payload.marketCapacity));
  });

  it("keeps sect service useful without making it a major favor and money engine", () => {
    const state = createGame("cultivation-service-income"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 1, favor: 10, visibility: 0, legacy: 0, rng: { seed: "safe", cursor: 0, internalState: [1] } };
    family.spiritFood = 100; family.treasury = 100; state.characters[id].spiritualAptitude = "medium";
    state.characters[id].cultivation = { realm: "qi_refining", layer: 3, progress: 0, duty: "sect_service", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const service = result.emittedEvents.find(item => item.type === "CULTIVATION_SERVICE_REVENUE" && item.payload.characterId === id);
    expect(service?.payload).toMatchObject({ duty: "sect_service", revenue: 10, spiritFood: 1, favor: .15 });
    expect(result.state.characters[id].cultivation!.progress).toBeLessThan(1.35);
  });

  it("scales sect spirit support with a high realm disciple's upkeep", () => {
    const state = createGame("sect-spirit-support"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath.unlocked = true; family.spiritFood = 100; state.characters[id].spiritualAptitude = "medium";
    state.characters[id].cultivation = { realm: "qi_refining", layer: 7, progress: 0, duty: "sect_service", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.find(item => item.type === "CULTIVATION_SERVICE_REVENUE" && item.payload.characterId === id)?.payload.spiritFood).toBe(3);
  });

  it("does not let sect rations fully sustain a Foundation cultivator without clan reserves", () => {
    const state = createGame("sect-ration-order"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 5; family.spiritFood = 0;
    state.characters[id].spiritualAptitude = "high";
    state.characters[id].cultivation = { realm: "foundation_establishment", layer: 0, progress: 0, duty: "sect_service", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.characters[id].cultivation).toMatchObject({ shortageMonths: 1, stability: 92 });
    expect(result.emittedEvents.some(item => item.type === "CULTIVATOR_SPIRIT_FOOD_SHORTAGE" && item.payload.characterId === id)).toBe(true);
  });

  it("has Full Autonomy hire an affordable retainer one realm below the clan pillar", () => {
    const state = createGame("autonomous-retainer"); const family = state.families[state.playerFamilyId]; const pillar = state.characters[characterId("duc-binh")];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial";
    family.treasury = 50_000; family.food = 50_000; family.contributionTreasury = 10_000; family.projects.training_ground = 2; family.projects.martial_hall = 1;
    pillar.martialRank = "bone_strengthening"; family.lineage.highestMartialRank = "bone_strengthening";
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const retainer = Object.values(result.state.characters).find(person => person.servantEmployment?.contractKind === "martial_retainer");
    expect(retainer?.martialRank).toBe("body_tempering");
    expect(result.state.families[result.state.playerFamilyId].decisionLog.some(item => item.action === "Chiêu mộ võ khách")).toBe(true);
  });

  it("migrates ordinary servant contracts into the version-twelve wage model", () => {
    const state = createGame("retainer-migration"); const hired = execute(state, { type: "HIRE_SERVANT", price: 2 }).state;
    const servant = Object.values(hired.characters).find(person => person.servantEmployment)!;
    delete servant.servantEmployment!.monthlyWage; delete servant.servantEmployment!.contractKind;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 11, gameVersion: "0.11.0", state: hired }));
    expect(loaded.meta).toMatchObject({ schemaVersion: 16, gameVersion: "0.16.0" });
    expect(loaded.characters[servant.id].servantEmployment).toMatchObject({ monthlyWage: 1, contractKind: "household" });
  });

  it("clears stale mortal occupations when loading cultivators", () => {
    const state = createGame("cultivator-occupation-migration"); const id = characterId("duc-binh");
    state.characters[id].occupation = "farmer";
    state.characters[id].cultivation = { realm: "qi_refining", layer: 4, progress: 0, duty: "cultivate", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const loaded = loadSave(JSON.stringify({ schemaVersion: 12, gameVersion: "0.12.0", state }));
    expect(loaded.characters[id].occupation).toBeUndefined();
  });

  it("keeps a strategy for its commitment window instead of thrashing every quarter", () => {
    const state = createGame("strategy-commitment"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.autonomousStrategySinceMonth = state.clock.totalMonths; family.food = 100_000; family.treasury = 100_000;
    const result = execute(state, { type: "ADVANCE_TIME", months: 6 });
    expect(result.state.families[result.state.playerFamilyId].activeStrategy).toBe("prosperity");
    expect(result.emittedEvents.filter(item => item.type === "FAMILY_STRATEGY_CHANGED")).toHaveLength(0);
  });

  it("keeps one martial breakthrough focus training outside the martial strategy", () => {
    const state = createGame("persistent-martial-focus"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.autonomousStrategySinceMonth = state.clock.totalMonths; family.food = 100_000; family.treasury = 100_000;
    const result = execute(state, { type: "ADVANCE_TIME", months: 2 });
    const focusId = result.state.families[result.state.playerFamilyId].autonomousMartialFocusId;
    expect(focusId).toBeDefined();
    const learning = result.state.characters[focusId!].workLearning!;
    expect(learning.martialPracticeDays + learning.bodyTrainingDays).toBeGreaterThan(0);
  });

  it("assigns productive fallback work instead of leaving qualified adults idle", () => {
    const state = createGame("productive-fallback"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.autonomousStrategySinceMonth = state.clock.totalMonths; family.food = 100_000; family.treasury = 100_000;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const managedFamily = result.state.families[result.state.playerFamilyId];
    const officials = new Set([managedFamily.leaderId, managedFamily.coLeaderId, managedFamily.stewardId, managedFamily.coStewardId, managedFamily.autonomousMartialFocusId]);
    const idleAdults = Object.values(result.state.characters).filter(person => person.status === "alive" && !person.cultivation && !person.occupation && !officials.has(person.id) && result.state.clock.totalMonths - person.identity.birthMonth >= 16 * 12);
    expect(idleAdults).toHaveLength(0);
  });

  it("turns immortal duties into personal and family contribution", () => {
    const state = createGame("cultivator-contribution"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath.unlocked = true; family.spiritFood = 100; family.treasury = 0; state.characters[id].spiritualAptitude = "medium"; state.characters[id].contributionPoints = 0;
    state.characters[id].cultivation = { realm: "qi_refining", layer: 4, progress: 0, duty: "guard", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const beforePersonal = state.characters[id].contributionPoints; const beforeFamily = family.contributionTreasury;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.characters[id].contributionPoints).toBeGreaterThan(beforePersonal);
    expect(result.state.characters[id].totalContributionPoints).toBeGreaterThan(0);
    expect(result.state.families[result.state.playerFamilyId].contributionTreasury).toBeGreaterThan(beforeFamily);
  });

  it("makes breakthrough-ready sect disciples work toward the protected spirit reserve", () => {
    const state = createGame("breakthrough-reserve"); const family = state.families[state.playerFamilyId]; const focusId = characterId("duc-binh"); const helperId = characterId("van-hung");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity"; family.autonomousStrategySinceMonth = 0;
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 1; family.spiritFood = 20; family.food = 100_000; family.treasury = 100_000;
    state.characters[focusId].spiritualAptitude = "medium"; state.characters[focusId].cultivation = { realm: "qi_refining", layer: 6, progress: 100, duty: "cultivate", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    state.characters[helperId].spiritualAptitude = "low"; state.characters[helperId].cultivation = { realm: "qi_refining", layer: 2, progress: 0, duty: "cultivate", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.families[result.state.playerFamilyId].autonomousCultivationFocusId).toBe(focusId);
    expect(result.state.characters[focusId].cultivation?.duty).toBe("sect_service");
    expect(result.state.characters[helperId].cultivation?.duty).toBe("sect_service");
  });

  it("puts even the cultivation focus on sect service during a spirit-food crisis", () => {
    const state = createGame("cultivation-supply-crisis"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 5; family.spiritFood = 0; family.food = 100_000; family.treasury = 100_000;
    state.characters[id].spiritualAptitude = "high";
    state.characters[id].cultivation = { realm: "qi_refining", layer: 7, progress: 0, duty: "cultivate", affiliation: "sect", stability: 80, shortageMonths: 1, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.characters[id].cultivation).toMatchObject({ duty: "sect_service", shortageMonths: 0 });
  });

  it("moves a starving resident guardian onto the spirit field before defending visibility", () => {
    const state = createGame("resident-supply-crisis"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 2; family.immortalPath.visibility = 70; family.spiritFood = 0; family.food = 100_000; family.treasury = 100_000;
    state.characters[id].spiritualAptitude = "high";
    state.characters[id].cultivation = { realm: "awakening", layer: 0, progress: 0, duty: "guard", affiliation: "clan", stability: 80, shortageMonths: 1, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.characters[id].cultivation).toMatchObject({ duty: "spirit_farming", shortageMonths: 0 });
  });

  it("does not oscillate a capped resident between cultivation and spirit farming", () => {
    const state = createGame("capped-duty-stability"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 1; family.immortalPath.favor = 10;
    family.spiritFood = 47; family.food = 100_000; family.treasury = 100_000;
    state.characters[id].spiritualAptitude = "faint";
    state.characters[id].cultivation = { realm: "qi_sensing", layer: 0, progress: 12, duty: "spirit_farming", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 12 });
    expect(result.emittedEvents.filter(item => item.type === "CULTIVATION_DUTY_CHANGED")).toHaveLength(0);
    expect(result.state.characters[id].cultivation).toMatchObject({ duty: "spirit_farming", progress: 12 });
  });

  it("uses one resident to conceal a critical immortal footprint before guarding it", () => {
    const state = createGame("resident-concealment"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 2; family.immortalPath.visibility = 70;
    family.spiritFood = 100; family.food = 100_000; family.treasury = 100_000;
    state.characters[id].spiritualAptitude = "high";
    state.characters[id].cultivation = { realm: "awakening", layer: 0, progress: 0, duty: "guard", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.state.characters[id].cultivation?.duty).toBe("conceal");
    expect(result.state.families[result.state.playerFamilyId].immortalPath.visibility).toBeLessThan(70);
  });

  it("has Full Autonomy invoke a costly veil when immortal visibility becomes dangerous", () => {
    const state = createGame("autonomous-ritual-veil"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.immortalPath = { unlocked: true, aptitudeTestingUnlocked: true, initiationMethodUnlocked: true, spiritFieldLevel: 2, favor: 40, visibility: 90, legacy: 5 };
    family.spiritFood = 100; family.food = 100_000; family.treasury = 100_000;
    state.characters[id].spiritualAptitude = "medium";
    state.characters[id].cultivation = { realm: "qi_sensing", layer: 0, progress: 0, duty: "guard", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const ritual = result.emittedEvents.find(item => item.type === "IMMORTAL_RITUAL_VEIL_PERFORMED");
    expect(ritual?.payload).toMatchObject({ ritualId: "veil_heaven", autonomous: true });
    expect(result.state.families[result.state.playerFamilyId].decisionLog.some(item => item.action === "Cử hành nghi thức tiên gia")).toBe(true);
    expect(result.state.families[result.state.playerFamilyId].immortalPath.visibility).toBeLessThan(75);
  });

  it("reserves Favor needed for the next spirit-field level while mitigating visibility", () => {
    const state = createGame("favor-reserve"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity";
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 1; family.immortalPath.visibility = 90; family.immortalPath.favor = 16;
    family.food = 100_000; family.treasury = 100_000;
    const result = execute(state, { type: "ADVANCE_TIME", months: 12 });
    expect(result.state.families[result.state.playerFamilyId].immortalPath.favor).toBe(10);
  });

  it("keeps a breakthrough reserve safe from immortal pressure", () => {
    const state = createGame("pressure-reserve"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.immortalPath.unlocked = true; family.immortalPath.visibility = 100; family.immortalPath.rng = { seed: "pressure", cursor: 0, internalState: [1] };
    family.spiritFood = 20; family.treasury = 1_000;
    state.characters[id].spiritualAptitude = "high";
    state.characters[id].cultivation = { realm: "qi_refining", layer: 2, progress: 0, duty: "cultivate", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    const pressure = result.emittedEvents.find(item => item.type === "IMMORTAL_PRESSURE_SUFFERED");
    expect(pressure?.payload).toMatchObject({ spiritLoss: 0, protectedSpirit: 20 });
  });

  it("continues discovering sparse recovery opportunities after cultivation is established", () => {
    const state = createGame("established-rumors"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    state.clock = { year: 11, month: 1, totalMonths: 120, day: 1, totalDays: 3_600 };
    family.projects.academy = 1; family.immortalPath.unlocked = true; family.immortalPath.rng = { seed: "rumors", cursor: 0, internalState: [1] };
    family.spiritFood = 100;
    state.characters[id].spiritualAptitude = "faint";
    state.characters[id].cultivation = { realm: "qi_sensing", layer: 0, progress: 0, duty: "spirit_farming", affiliation: "clan", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_RUMOR_DISCOVERED")).toBe(true);
  });

  it("lets spirit-field storage reach the protected Foundation Establishment budget", () => {
    const state = createGame("foundation-storage"); const family = state.families[state.playerFamilyId]; const id = characterId("duc-binh");
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity"; family.autonomousStrategySinceMonth = 0;
    family.immortalPath.unlocked = true; family.immortalPath.spiritFieldLevel = 5; family.immortalPath.favor = 100;
    family.spiritFood = 315; family.food = 100_000; family.treasury = 100_000;
    state.characters[id].spiritualAptitude = "high"; state.characters[id].cultivation = { realm: "qi_refining", layer: 9, progress: 120, duty: "sect_service", affiliation: "sect", stability: 100, shortageMonths: 0, daoInjuryMonths: 0 };
    const result = execute(state, { type: "ADVANCE_TIME", months: 3 });
    expect(result.state.characters[id].cultivation?.breakthrough).toMatchObject({ targetRealm: "foundation_establishment", cost: 300 });
  });

  it("spends favor to cool critical immortal visibility under Full Autonomy", () => {
    const state = createGame("visibility-mitigation"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "prosperity"; family.autonomousStrategySinceMonth = 0;
    family.immortalPath.unlocked = true; family.immortalPath.visibility = 90; family.immortalPath.favor = 10; family.food = 100_000; family.treasury = 100_000;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.some(item => item.type === "IMMORTAL_VISIBILITY_MITIGATED")).toBe(true);
    expect(result.state.families[result.state.playerFamilyId].immortalPath.favor).toBeLessThan(10);
  });

  it("carries pregnancy for nine months before creating a child", () => {
    const state = createGame("pregnancy-nine-months"); const motherId = characterId("thi-mai"); const fatherId = characterId("van-hung");
    state.characters[motherId].pregnancy = { fatherId, conceivedAtMonth: 0, dueAtMonth: 9, risk: 0, prenatalCare: 0 };
    const before = state.characters[motherId].children.length;
    const eightMonths = execute(state, { type: "ADVANCE_TIME", months: 8 });
    expect(eightMonths.state.characters[motherId].children).toHaveLength(before);
    expect(eightMonths.state.characters[motherId].pregnancy).toBeDefined();
    const birth = execute(eightMonths.state, { type: "ADVANCE_TIME", months: 1 });
    expect(birth.state.characters[motherId].children).toHaveLength(before + 1);
    expect(birth.state.characters[motherId].pregnancy).toBeUndefined();
    expect(birth.emittedEvents.find(item => item.type === "CHARACTER_BORN")?.payload.gestationMonths).toBe(9);
  });

  it("treats and recovers health conditions with medicine and a clinic", () => {
    const state = createGame("health-treatment"); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    state.characters[id].healthConditions = [{ id: "injury", severity: 2, remainingMonths: 3, name: "Gãy tay", source: "accident", treated: false }];
    family.projects.clinic = 1; family.medicine = 2; family.food = 10_000; family.treasury = 10_000;
    const first = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(first.state.families[first.state.playerFamilyId].medicine).toBe(1);
    expect(first.state.characters[id].healthConditions[0]).toMatchObject({ severity: 1, remainingMonths: 2, treated: true });
    expect(first.emittedEvents.some(item => item.type === "HEALTH_CONDITION_TREATED")).toBe(true);
    const recovered = execute(first.state, { type: "ADVANCE_TIME", months: 2 });
    expect(recovered.state.characters[id].healthConditions.some(condition => condition.name === "Gãy tay")).toBe(false);
    expect(recovered.emittedEvents.some(item => item.type === "HEALTH_CONDITION_RECOVERED")).toBe(true);
  });

  it("starts, reassigns and cancels a general activity", () => {
    const state = createGame("activity-management"); const firstId = characterId("duc-binh"); const secondId = characterId("ngoc-ha");
    state.characters[firstId].skills.investigation = 30; state.characters[secondId].skills.investigation = 30; state.families[state.playerFamilyId].treasury = 100;
    const started = execute(state, { type: "START_ACTIVITY", activityType: "investigate", participantIds: [firstId], investment: 10, target: "thương hội" });
    expect(started.success).toBe(true);
    const activity = Object.values(started.state.activities)[0]!;
    expect(started.state.characters[firstId].currentActivityId).toBe(activity.id);
    const assigned = execute(started.state, { type: "ASSIGN_ACTIVITY", activityId: activity.id, participantIds: [secondId] });
    expect(assigned.state.characters[firstId].currentActivityId).toBeUndefined();
    expect(assigned.state.characters[secondId].currentActivityId).toBe(activity.id);
    const cancelled = execute(assigned.state, { type: "CANCEL_ACTIVITY", activityId: activity.id });
    expect(cancelled.state.activities[activity.id].status).toBe("cancelled");
    expect(cancelled.state.characters[secondId].currentActivityId).toBeUndefined();
  });

  it("completes outsider hiring as a risky delayed activity", () => {
    const state = createGame("activity-outsider"); const recruiterId = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    family.treasury = 500; family.food = 10_000;
    const started = execute(state, { type: "START_ACTIVITY", activityType: "hire_outsider", participantIds: [recruiterId], investment: 30, specialty: "detective" });
    const result = execute(started.state, { type: "ADVANCE_TIME", months: 1 });
    const hired = result.emittedEvents.find(item => item.type === "OUTSIDER_HIRED");
    expect(hired).toBeDefined();
    expect(result.state.characters[characterId(String(hired!.payload.characterId))].skills.investigation).toBeGreaterThanOrEqual(20);
    expect(Object.values(result.state.activities)[0]?.status).toBe("completed");
  });

  it("earns outside income from escort work and exposes its injury risk", () => {
    const state = createGame("activity-escort"); const id = characterId("duc-binh"); const family = state.families[state.playerFamilyId];
    state.characters[id].skills.martialArts = 2_000; family.treasury = 500; family.food = 10_000;
    const started = execute(state, { type: "START_ACTIVITY", activityType: "escort_caravan", participantIds: [id], investment: 20, target: "Thanh Hà" });
    const result = execute(started.state, { type: "ADVANCE_TIME", months: 3 });
    const escort = result.emittedEvents.find(item => item.type === "ESCORT_COMPLETED");
    expect(escort?.payload.revenue).toBeGreaterThan(0);
    expect(result.emittedEvents.some(item => item.type === "ECONOMY_MONTH_SETTLED" && Number(item.payload.outsideIncome) > 0)).toBe(true);
    expect(result.state.activities[Object.keys(result.state.activities)[0] as keyof typeof result.state.activities].status).toBe("completed");
  });

  it("applies shared pending-event effects and detects bankruptcy", () => {
    const state = createGame("event-effects"); const family = state.families[state.playerFamilyId];
    state.events.pendingEvents.push({ id: "test-event", definitionId: "test", title: "Thử effect", description: "Một biến cố thử nghiệm.", createdAtMonth: 0, context: {}, choices: [{ id: "accept", label: "Nhận", description: "Nhận tài nguyên.", effects: [{ type: "CHANGE_RESOURCE", resource: "information", amount: 3 }, { type: "CHANGE_REPUTATION", amount: 2 }] }] });
    const resolved = execute(state, { type: "RESOLVE_EVENT", eventId: "test-event", choiceId: "accept" });
    expect(resolved.state.events.pendingEvents).toHaveLength(0);
    expect(resolved.state.families[resolved.state.playerFamilyId]).toMatchObject({ information: family.information + 3, reputation: family.reputation + 2 });
    resolved.state.families[resolved.state.playerFamilyId].treasury = 0; resolved.state.families[resolved.state.playerFamilyId].food = 0;
    const bankrupt = execute(resolved.state, { type: "ADVANCE_TIME", months: 1 });
    expect(bankrupt.state.families[bankrupt.state.playerFamilyId].economy?.bankrupt).toBe(true);
    expect(bankrupt.emittedEvents.some(item => item.type === "FAMILY_BANKRUPTCY_DECLARED")).toBe(true);
  });

  it("keeps legacy milestones non-terminal and persists a political stance", () => {
    const state = createGame("political-aspiration"); const family = state.families[state.playerFamilyId];
    family.objective = "martial_house"; family.projects.martial_hall = 2; family.food = 10_000;
    state.characters[characterId("duc-binh")].martialRank = "national_champion";
    const stance = execute(state, { type: "SET_POLITICAL_STANCE", stance: "mercantile" });
    expect(stance.state.families[stance.state.playerFamilyId].politicalStance).toBe("mercantile");
    const advanced = execute(stance.state, { type: "ADVANCE_TIME", months: 1 });
    expect(advanced.state.families[advanced.state.playerFamilyId].flags.objective_martial_house_completed).toBe(true);
    expect(advanced.state.gameOver).toBeUndefined();
    expect(advanced.state.world.polities?.["great-liang"]?.rulerName).toBeTruthy();
  });

  it("migrates legacy victory saves into an ongoing polity-enabled run", () => {
    const state = createGame("polity-migration");
    (state as unknown as { gameOver: { reason: string; month: number } }).gameOver = { reason: "legacy_victory", month: 12 };
    delete (state.world as Partial<typeof state.world>).polities;
    const loaded = loadSave(JSON.stringify({ schemaVersion: 15, gameVersion: "0.15.0", state }));
    expect(loaded.gameOver).toBeUndefined();
    expect(loaded.world.polities?.["great-liang"]?.era).toBe("prosperity");
    expect(loaded.families[loaded.playerFamilyId].politicalStance).toBe("compliant");
  });

  it("applies every political stance through the command boundary", () => {
    let state = createGame("all-political-stances");
    for (const stance of ["compliant", "mercantile", "martial", "independent"] as const) {
      const result = execute(state, { type: "SET_POLITICAL_STANCE", stance });
      expect(result.success).toBe(true);
      expect(result.emittedEvents[0]).toMatchObject({ type: "POLITICAL_STANCE_SET", payload: { stance } });
      state = result.state;
    }
  });

  it("charges less tax to a mercantile household with the same trading income", () => {
    const prepared = createGame("polity-tax");
    const family = prepared.families[prepared.playerFamilyId];
    family.food = 10_000; prepared.characters[characterId("duc-binh")].occupation = "trader";
    const compliant = execute(prepared, { type: "ADVANCE_TIME", months: 1 });
    const mercantileState = structuredClone(prepared); mercantileState.families[mercantileState.playerFamilyId].politicalStance = "mercantile";
    const mercantile = execute(mercantileState, { type: "ADVANCE_TIME", months: 1 });
    expect(mercantile.state.families[mercantile.state.playerFamilyId].treasury).toBeGreaterThan(compliant.state.families[compliant.state.playerFamilyId].treasury);
    expect(compliant.emittedEvents.some(item => item.type === "POLITY_TAX_PAID")).toBe(true);
  });

  it("raises the local food price under the same war-time polity shock", () => {
    const peaceful = createGame("polity-market"); const wartime = structuredClone(peaceful);
    peaceful.world.polities!["great-liang"]!.atWar = false; peaceful.world.polities!["great-liang"]!.commerceModifier = 1.12;
    wartime.world.polities!["great-liang"]!.atWar = true; wartime.world.polities!["great-liang"]!.commerceModifier = .78;
    const peaceResult = execute(peaceful, { type: "ADVANCE_TIME", months: 1 });
    const warResult = execute(wartime, { type: "ADVANCE_TIME", months: 1 });
    expect(warResult.state.families[warResult.state.playerFamilyId].economy!.market.foodPrice).toBeGreaterThan(peaceResult.state.families[peaceResult.state.playerFamilyId].economy!.market.foodPrice);
  });

  it("grants the appropriate annual political payoff for mercantile and martial stances", () => {
    const merchant = createGame("polity-annual-merchant"); merchant.families[merchant.playerFamilyId].food = 10_000; merchant.families[merchant.playerFamilyId].treasury = 10_000; merchant.families[merchant.playerFamilyId].politicalStance = "mercantile";
    const merchantResult = execute(merchant, { type: "ADVANCE_TIME", months: 12 });
    expect(merchantResult.state.families[merchantResult.state.playerFamilyId].information).toBeGreaterThanOrEqual(1);
    const martial = createGame("polity-annual-martial"); martial.families[martial.playerFamilyId].food = 10_000; martial.families[martial.playerFamilyId].treasury = 10_000; martial.families[martial.playerFamilyId].politicalStance = "martial"; martial.world.polities!["great-liang"]!.martialPolicy = "encourage";
    const martialResult = execute(martial, { type: "ADVANCE_TIME", months: 12 });
    expect(martialResult.state.families[martialResult.state.playerFamilyId].prestige).toBeGreaterThanOrEqual(martial.families[martial.playerFamilyId].prestige + 1);
  });

  it("round-trips v16 polity state and restores regional jurisdiction", () => {
    const state = execute(createGame("polity-roundtrip"), { type: "SET_POLITICAL_STANCE", stance: "independent" }).state;
    state.world.polities!["great-liang"]!.era = "fragmentation";
    const loaded = loadSave(serializeSave(state));
    expect(loaded.meta).toMatchObject({ schemaVersion: 16, gameVersion: "0.16.0" });
    expect(loaded.world.polities!["great-liang"]!.era).toBe("fragmentation");
    expect(loaded.world.regions.every(region => region.polityId === "great-liang")).toBe(true);
    expect(loaded.families[loaded.playerFamilyId].politicalStance).toBe("independent");
  });

  it("backfills a missing regional jurisdiction without disturbing factions", () => {
    const state = createGame("polity-jurisdiction-migration");
    for (const region of state.world.regions) delete (region as Partial<typeof region>).polityId;
    const knownFactions = Object.keys(state.world.factions);
    const loaded = loadSave(JSON.stringify({ schemaVersion: 16, gameVersion: "0.16.0", state }));
    expect(loaded.world.regions.every(region => region.polityId === "great-liang")).toBe(true);
    expect(Object.keys(loaded.world.factions)).toEqual(knownFactions);
  });

  it("compacts more events than V8 can safely accept as spread arguments", () => {
    const events: DomainEvent[] = Array.from({ length: 150_000 }, (_, index) => ({
      id: `large-event-${index}`, type: `UNIQUE_EVENT_${index}`, occurredAtMonth: index, sourceModule: "test", payload: { index },
    }));
    expect(() => compactAdvanceEvents(events)).not.toThrow();
    expect(events).toHaveLength(150_000);
    expect(events[149_999]?.id).toBe("large-event-149999");
  });
});
