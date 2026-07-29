/// <reference lib="webworker" />
import type { DomainEvent, GameCommand, GameReport, GameState } from "../../../packages/domain-common/src/index.js";
import { createGame, execute, loadSave, serializeSave } from "../../../packages/simulation-core/src/index.js";
import type { GameSetupOptions } from "../../../packages/simulation-core/src/index.js";

type WorkerRequest =
  | { id: string; type: "CREATE"; seed: string; setup?: GameSetupOptions }
  | { id: string; type: "COMMAND"; command: GameCommand }
  | { id: string; type: "LOAD"; json: string }
  | { id: string; type: "SERIALIZE" }
  | { id: string; type: "CANCEL" };

type GamePayload = { state: GameState; reports: GameReport[]; events: DomainEvent[]; save: string };

type WorkerResponse =
  | ({ id: string; type: "RESULT" } & GamePayload & { cancelled?: boolean })
  | { id: string; type: "SERIALIZED"; save: string }
  | { id: string; type: "PROGRESS"; completed: number; total: number }
  | { id: string; type: "ERROR"; errors: Array<{ code: string; message: string }> };

let state = createGame("normal-001");
let cancelled = false;

function post(payload: WorkerResponse): void {
  self.postMessage(payload);
}

async function runCommand(id: string, command: GameCommand): Promise<void> {
  cancelled = false;
  if (command.type !== "ADVANCE_TIME" || command.months <= 60) {
    const result = execute(state, command);
    if (!result.success) { post({ id, type: "ERROR", errors: result.errors }); return; }
    state = result.state;
    post({ id, type: "RESULT", state, reports: result.reports, events: result.emittedEvents.slice(-2_000), save: serializeSave(state) });
    return;
  }
  let completed = 0; let reports: GameReport[] = []; const events: DomainEvent[] = [];
  while (completed < command.months && !cancelled && !state.gameOver) {
    const months = Math.min(60, command.months - completed);
    const result = execute(state, { type: "ADVANCE_TIME", months });
    if (!result.success) { post({ id, type: "ERROR", errors: result.errors }); return; }
    state = result.state; completed += months; reports = result.reports;
    events.push(...result.emittedEvents.slice(-500));
    if (events.length > 2_000) events.splice(0, events.length - 2_000);
    post({ id, type: "PROGRESS", completed, total: command.months });
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  post({ id, type: "RESULT", state, reports, events, save: serializeSave(state), cancelled });
}

self.onmessage = async (message: MessageEvent<WorkerRequest>) => {
  const request = message.data;
  try {
    if (request.type === "CANCEL") { cancelled = true; return; }
    if (request.type === "CREATE") {
      state = createGame(request.seed.trim() || "normal-001", request.setup);
      post({ id: request.id, type: "RESULT", state, reports: [], events: [], save: serializeSave(state) });
      return;
    }
    if (request.type === "LOAD") {
      state = loadSave(request.json);
      post({ id: request.id, type: "RESULT", state, reports: [], events: [], save: serializeSave(state) });
      return;
    }
    if (request.type === "SERIALIZE") { post({ id: request.id, type: "SERIALIZED", save: serializeSave(state) }); return; }
    await runCommand(request.id, request.command);
  } catch (error) {
    post({ id: request.id, type: "ERROR", errors: [{ code: "WORKER_ERROR", message: error instanceof Error ? error.message : String(error) }] });
  }
};

export {};
