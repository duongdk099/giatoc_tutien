import type { DomainEvent, GameCommand, GameError, GameReport, GameState } from "../../../packages/domain-common/src/index.js";
import type { GameSetupOptions } from "../../../packages/simulation-core/src/index.js";

export interface GameResult {
  state: GameState;
  reports: GameReport[];
  events: DomainEvent[];
  save: string;
  cancelled?: boolean;
}

type WorkerRequest =
  | { type: "CREATE"; seed: string; setup?: GameSetupOptions }
  | { type: "COMMAND"; command: GameCommand }
  | { type: "LOAD"; json: string }
  | { type: "SERIALIZE" };

type WorkerResponse =
  | ({ id: string; type: "RESULT" } & GameResult)
  | { id: string; type: "SERIALIZED"; save: string }
  | { id: string; type: "PROGRESS"; completed: number; total: number }
  | { id: string; type: "ERROR"; errors: GameError[] };

interface Pending<T = unknown> {
  resolve: (result: T) => void;
  reject: (errors: GameError[]) => void;
}

export class GameClient {
  private worker = new Worker(new URL("./game.worker.ts", import.meta.url), { type: "module" });
  private pending = new Map<string, Pending>();
  private sequence = 0;
  onProgress?: (completed: number, total: number) => void;

  constructor() {
    this.worker.onmessage = (message: MessageEvent<WorkerResponse>) => {
      const data = message.data;
      if (data.type === "PROGRESS") {
        this.onProgress?.(data.completed, data.total);
        return;
      }
      const pending = this.pending.get(data.id);
      if (!pending) return;
      if (data.type === "ERROR") pending.reject(data.errors);
      else if (data.type === "SERIALIZED") pending.resolve(data.save);
      else pending.resolve(data);
      this.pending.delete(data.id);
    };
    this.worker.onerror = (event) => {
      const errors = [{ code: "WORKER_CRASH", message: event.message || "Simulation worker stopped unexpectedly." }];
      for (const pending of this.pending.values()) pending.reject(errors);
      this.pending.clear();
    };
  }

  private request<T>(payload: WorkerRequest): Promise<T> {
    const id = `ui-${++this.sequence}`;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (value: unknown) => void, reject });
      this.worker.postMessage({ id, ...payload });
    });
  }

  create(seed: string, setup?: GameSetupOptions): Promise<GameResult> { return this.request({ type: "CREATE", seed, setup }); }
  load(json: string): Promise<GameResult> { return this.request({ type: "LOAD", json }); }
  command(command: GameCommand): Promise<GameResult> { return this.request({ type: "COMMAND", command }); }
  serialize(): Promise<string> { return this.request({ type: "SERIALIZE" }); }
  cancel(): void { this.worker.postMessage({ id: `cancel-${++this.sequence}`, type: "CANCEL" }); }
  dispose(): void { this.worker.terminate(); }
}
