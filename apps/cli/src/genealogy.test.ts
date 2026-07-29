import { describe, expect, it } from "vitest";
import { characterId } from "../../../packages/domain-common/src/index.js";
import { SUPPORTED_LOCALES } from "../../../packages/i18n/src/index.js";
import { createGame, execute } from "../../../packages/simulation-core/src/index.js";
import { renderFamilyTree } from "./genealogy.js";

describe("CLI genealogy", () => {
  it("renders couples and descendants once in a readable tree", () => {
    const state = createGame("genealogy-tree");
    const output = renderFamilyTree(state, SUPPORTED_LOCALES[0]).join("\n");
    expect(output).toContain("Phạm Đức Thành");
    expect(output).toContain("── Phạm Thị Lan");
    expect(output).toContain("├─ Phạm Văn Hưng");
    expect(output.match(/Phạm Gia Bảo/g)).toHaveLength(1);
  });

  it("reconstructs a deceased couple from their children's parent records", () => {
    const state = createGame("genealogy-history"); const husband = state.characters[characterId("duc-thanh")]; const wife = state.characters[characterId("thi-lan")];
    delete husband.spouseId; delete wife.spouseId; husband.spouseIds = []; wife.spouseIds = []; state.marriages = []; husband.status = "dead"; wife.status = "dead";
    const output = renderFamilyTree(state, SUPPORTED_LOCALES[0]).join("\n");
    expect(output).toContain("Phạm Đức Thành † · 52t ── Phạm Thị Lan †");
    expect(output.match(/Phạm Thị Lan/g)).toHaveLength(1);
  });

  it("keeps dead ancestors of living descendants and excludes servants", () => {
    let state = createGame("genealogy-filter");
    state.characters[characterId("duc-thanh")].status = "dead";
    state = execute(state, { type: "HIRE_SERVANT", price: 1 }).state;
    const servant = Object.values(state.characters).find(person => person.householdRole === "servant")!;
    const output = renderFamilyTree(state, SUPPORTED_LOCALES[0], { livingOnly: true }).join("\n");
    expect(output).toContain("Phạm Đức Thành †");
    expect(output).not.toContain(`${servant.identity.familyName} ${servant.identity.firstName}`);
  });

  it("collapses deeper branches in the compact view", () => {
    const state = createGame("genealogy-depth");
    const output = renderFamilyTree(state, SUPPORTED_LOCALES[0], { maxDepth: 1 }).join("\n");
    expect(output).toContain("nhánh hậu duệ");
    expect(output).not.toContain("Phạm Gia Bảo");
  });
});
