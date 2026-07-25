import type { DomainEvent, GameCommand, GameError, GameReport, GameState } from "../../../packages/domain-common/src/index.js";

export interface GameResult {
  state: GameState;
  reports: GameReport[];
  events: DomainEvent[];
  save: string;
  cancelled?: boolean;
}

interface Pending {
  resolve: (result: GameResult) => void;
  reject: (errors: GameError[]) => void;
}

export class GameClient {
  private worker = new Worker(new URL("./game.worker.ts", import.meta.url), { type: "module" });
  private pending = new Map<string, Pending>();
  private sequence = 0;
  onProgress?: (completed: number, total: number) => void;

  constructor() {
    this.worker.onmessage = (message: MessageEvent<Record<string, unknown>>) => {
      const data = message.data; const id = String(data.id ?? "");
      if (data.type === "PROGRESS") {
        this.onProgress?.(Number(data.completed), Number(data.total));
        return;
      }
      const pending = this.pending.get(id); if (!pending) return;
      if (data.type === "ERROR") pending.reject(data.errors as GameError[]);
      else pending.resolve(data as unknown as GameResult);
      this.pending.delete(id);
    };
  }

  private request(payload: object): Promise<GameResult> {
    const id = `ui-${++this.sequence}`;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, ...payload });
    });
  }

  create(seed: string): Promise<GameResult> { return this.request({ type: "CREATE", seed }); }
  load(json: string): Promise<GameResult> { return this.request({ type: "LOAD", json }); }
  command(command: GameCommand): Promise<GameResult> { return this.request({ type: "COMMAND", command }); }
  cancel(): void { this.worker.postMessage({ id: `cancel-${++this.sequence}`, type: "CANCEL" }); }
  dispose(): void { this.worker.terminate(); }
}
