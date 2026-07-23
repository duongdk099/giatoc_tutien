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

  it("rejects an invalid time command", () => {
    const result = execute(createGame(), { type: "ADVANCE_TIME", months: 0 });
    expect(result.success).toBe(false);
  });

  it("protects the six-month food alarm reserve from trade", () => {
    let state = createGame("trade");
    const traderId = characterId("duc-thanh");
    state.characters[traderId].occupation = "trader";
    const reserve = Object.values(state.characters).filter(person => person.status === "alive").length * 12;
    state.families[state.playerFamilyId].warehouse.fruit = reserve / 2 + 2;

    expect(execute(state, { type: "SELL_FOOD", characterId: traderId, resource: "fruit", amount: 3 }).success).toBe(false);
    const result = execute(state, { type: "SELL_FOOD", characterId: traderId, resource: "fruit", amount: 2 });
    expect(result.success).toBe(true);
    expect(result.state.families[result.state.playerFamilyId].warehouse.fruit).toBe(reserve / 2);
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
    state.families[state.playerFamilyId].warehouse.fruit = reserve + 20;
    const initialTreasury = state.families[state.playerFamilyId].treasury;

    const sale = execute(state, { type: "SELL_FOOD", characterId: traderId, resource: "fruit", amount: 10 });
    expect(sale.state.families[sale.state.playerFamilyId].treasury).toBe(initialTreasury + 10.5);
    const advance = execute(sale.state, { type: "ADVANCE_TIME", months: 1 });
    expect(advance.emittedEvents.find(event => event.type === "FARM_HARVESTED")?.payload).toMatchObject({ fruit: 4, meat: 4, rice: 4 });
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
    expect(state.characters[characterId("thi-mai")].occupation).toBe("farmer");

    family.warehouse.fruit = 288;
    family.warehouse.meat = 288;
    family.warehouse.rice = 288;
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
    state.families[state.playerFamilyId].warehouse.fruit = 300;
    state.families[state.playerFamilyId].warehouse.meat = 300;
    state.families[state.playerFamilyId].warehouse.rice = 300;
    const result = execute(state, { type: "SET_GOVERNANCE_MODE", mode: "full_autonomy" });
    const family = result.state.families[result.state.playerFamilyId];
    expect(family.governanceMode).toBe("full_autonomy");
    expect(family.stewardAutomationEnabled).toBe(true);
    expect(family.activeStrategy).toBe("prosperity");
    expect(result.state.characters[family.leaderId].occupation).toBe("trader");
    expect(family.decisionLog.some(item => item.action.includes("Phân công"))).toBe(true);
    expect(execute(result.state, { type: "SET_FAMILY_STRATEGY", strategy: "martial" }).success).toBe(false);
  });

  it("hires servants by price, pays wages, and has them leave after two unpaid months", () => {
    let state = createGame("servants");
    state.families[state.playerFamilyId].treasury = 10;
    state = execute(state, { type: "HIRE_SERVANT", price: 5 }).state;
    const servant = Object.values(state.characters).find(person => person.householdRole === "servant")!;
    expect(servant.identity.familyName).not.toBe("Phạm");
    expect(servant.attributes.intelligence).toBeGreaterThanOrEqual(5);
    expect(servant.attributes.intelligence).toBeLessThanOrEqual(7);
    expect(servant.attributes.health).toBeGreaterThanOrEqual(5);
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

  it("has traders automatically sell all food down to the six-month alarm threshold", () => {
    const state = createGame("automatic-trade");
    const trader = state.characters[characterId("duc-thanh")];
    trader.occupation = "trader";
    trader.attributes.intelligence = 10;
    const reserve = Object.values(state.characters).filter(person => person.status === "alive").length * 12;
    state.families[state.playerFamilyId].warehouse.fruit = reserve + 100;
    state.families[state.playerFamilyId].warehouse.meat = reserve + 100;
    state.families[state.playerFamilyId].warehouse.rice = reserve + 100;
    const treasury = state.families[state.playerFamilyId].treasury;
    const result = execute(state, { type: "ADVANCE_TIME", months: 1 });
    expect(result.emittedEvents.filter(event => event.type === "FOOD_SOLD" && event.payload.automatic === true)).toHaveLength(3);
    const alarmThreshold = Object.values(result.state.characters).filter(person => person.status === "alive").length * 6;
    expect(result.state.families[result.state.playerFamilyId].warehouse).toMatchObject({ fruit: alarmThreshold, meat: alarmThreshold, rice: alarmThreshold });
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

  it("raises health and intelligence slowly through farm and trade, with a two-month work breakthrough", () => {
    let state = createGame("work-learning");
    const farmerId = characterId("gia-bao");
    const traderId = characterId("thanh-van");
    state.characters[farmerId].occupation = "farmer";
    state.characters[farmerId].attributes.health = 8;
    state.characters[traderId].occupation = "trader";
    state.characters[traderId].attributes.intelligence = 8;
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
    expect(result.state.characters[characterId("gia-bao")].martialArtProgress["pham-basic-fist"]).toMatchObject({ stage: "novice", practicePoints: 0 });
    expect(result.state.characters[characterId("gia-bao")].contributionPoints).toBeCloseTo(127);
    expect(result.state.families[result.state.playerFamilyId].contributionTreasury).toBeCloseTo(3);
    expect(result.state.clock.totalDays).toBe(10);
  });
});
