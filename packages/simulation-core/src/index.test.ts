import { describe, expect, it } from "vitest";
import { createGame, execute, loadSave, serializeSave } from "./index.js";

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
});
