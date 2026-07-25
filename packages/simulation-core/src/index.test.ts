import { describe, expect, it } from "vitest";
import { createGame, execute, loadSave, serializeSave } from "./index.js";
import { characterId } from "../../domain-common/src/index.js";

describe("simulation core", () => {
  it("is deterministic for the same seed and commands", () => {
    const first = execute(createGame("deterministic"), { type: "ADVANCE_TIME", months: 1200 });
    const second = execute(createGame("deterministic"), { type: "ADVANCE_TIME", months: 1200 });
    expect(first.state).toEqual(second.state);
  });

  it("round-trips a JSON save", () => {
    const state = execute(createGame("save-test"), { type: "ADVANCE_TIME", months: 24 }).state;
    expect(loadSave(serializeSave(state))).toEqual(state);
  });

  it("uses one macro food reserve and keeps spirit food dormant for the future immortal path", () => {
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
    expect(loaded.meta.schemaVersion).toBe(10);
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
    mother.spouseIds = [father.id]; father.spouseIds = [mother.id]; mother.spouseId = father.id; father.spouseId = mother.id; mother.martialRank = "bone_strengthening";
    state.marriages = [{ id: "test-marriage", spouseIds: [mother.id, father.id], startedAtMonth: 0, requiresFamilySuite: false }];
    const result = execute(state, { type: "ADVANCE_TIME", months: 120 });
    const birth = result.emittedEvents.find(item => item.type === "CHARACTER_BORN" && item.payload.motherId === mother.id);
    expect(birth?.payload).toMatchObject({ strongestTier: 2, healthBonus: 12, talentBonus: 3 });
  });

  it("makes a body-tempering farmer cover their doubled ration", () => {
    const state = createGame("body-farmer"); const farmer = state.characters[characterId("thi-lan")];
    farmer.occupation = "farmer"; farmer.attributes.health = 10; farmer.martialRank = "body_tempering";
    const harvest = execute(state, { type: "ADVANCE_TIME", months: 1 }).emittedEvents.find(item => item.type === "FARM_HARVESTED" && item.payload.characterId === farmer.id);
    expect(harvest?.payload.food).toBe(6);
  });

  it("turns five body-tempering members into a level-one corps that discounts housing", () => {
    const state = createGame("body-corps"); const family = state.families[state.playerFamilyId];
    family.treasury = 1000; family.contributionTreasury = 1000;
    Object.values(state.characters).slice(0, 5).forEach(person => { person.martialRank = "body_tempering"; });
    const result = execute(state, { type: "BUILD_FAMILY_PROJECT", projectId: "housing" });
    expect(result.emittedEvents[0]?.payload).toMatchObject({ cost: 88, housingCapacity: 70, familySuites: 1 });
  });

  it("burns martial surplus into a tier-three treasury program without touching the survival reserve", () => {
    let state = createGame("martial-treasury"); const family = state.families[state.playerFamilyId];
    family.governanceMode = "full_autonomy"; family.stewardAutomationEnabled = true; family.activeStrategy = "martial"; family.treasury = 10_000; family.food = 10_000;
    state.characters[characterId("van-hung")].martialRank = "body_tempering";
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.find(item => item.type === "MARTIAL_TREASURY_INVESTED")?.payload).toMatchObject({ level: 3, rate: .06, spend: 576.48, practiceMultiplier: 2.5, bodyTrainingMultiplier: 3, searchDays: 7 });
    expect(result.state.families[result.state.playerFamilyId].food).toBeGreaterThan(0);
  });

  it("turns three breakthrough manuals into a capped path through a high martial realm", () => {
    const state = createGame("breakthrough-library"); const person = state.characters[characterId("duc-binh")];
    person.martialRank = "hero"; person.skills.martialArts = 540; person.attributes.health = 270;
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
    expect(funded?.payload).toMatchObject({ researchId: "wellness", rate: .03 });
    expect(Number(funded?.payload.spend)).toBeGreaterThan(250);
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
    expect(hired?.payload.focus).toBe("martial");
    const servant = Object.values(result.state.characters).find(person => person.id === hired?.payload.characterId);
    expect(servant?.householdRole).toBe("servant");
    expect(servant?.servantEmployment?.hiringPrice).toBe(6);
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

  it("has traders automatically sell surplus food down to the twelve-month operating reserve", () => {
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
    expect(result.state.families[result.state.playerFamilyId].food).toBe(reserveThreshold);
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
});
