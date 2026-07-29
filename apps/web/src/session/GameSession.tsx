import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { DomainEvent, GameCommand, GameError, GameReport, GameState, GovernanceMode, DoctrineId, LegacyObjectiveId, RunOriginId } from "../../../../packages/domain-common/src/index.js";
import { selectFamilySummary } from "../../../../packages/game-read-model/src/index.js";
import { GameClient, type GameResult } from "../gameClient.js";

export const AUTOSAVE_KEY = "pham-gia-ky-autosave";
export const LEGACY_AUTOSAVE_KEY = "pham-gia-ky-autosave-v12";
export const UI_PREFS_KEY = "pham-gia-ky-ui-v1";

export type SessionStatus = "booting" | "ready" | "running" | "cancelling" | "error" | "game-over";
export type AutosaveStatus = "idle" | "saving" | "saved" | "error";
export interface AdvanceDelta {
  months: number;
  population: number;
  treasury: number;
  foodMonths: number;
  spiritFood: number;
  cancelled: boolean;
}
export interface UiPreferences {
  version: 1;
  sidebarCollapsed: boolean;
  density: "comfortable" | "compact";
  onboardingStep: number;
  onboardingDismissed: boolean;
}
const defaultPreferences: UiPreferences = { version: 1, sidebarCollapsed: false, density: "comfortable", onboardingStep: 0, onboardingDismissed: false };

interface GameSessionValue {
  state: GameState | null;
  reports: GameReport[];
  events: DomainEvent[];
  status: SessionStatus;
  progress?: { completed: number; total: number };
  errors: GameError[];
  autosaveStatus: AutosaveStatus;
  lastSavedAt?: Date;
  lastAdvance?: AdvanceDelta;
  preferences: UiPreferences;
  run: (command: GameCommand) => Promise<GameResult | undefined>;
  cancel: () => void;
  clearErrors: () => void;
  exportSave: () => Promise<string>;
  importSave: (json: string) => Promise<boolean>;
  createGame: (seed: string, mode?: GovernanceMode, setup?: { origin?: RunOriginId; objective?: LegacyObjectiveId; doctrines?: DoctrineId[] }) => Promise<boolean>;
  setPreferences: (patch: Partial<UiPreferences>) => void;
}

const GameSessionContext = createContext<GameSessionValue | null>(null);

function readPreferences(): UiPreferences {
  try {
    const parsed = JSON.parse(localStorage.getItem(UI_PREFS_KEY) ?? "") as Partial<UiPreferences>;
    return parsed.version === 1 ? { ...defaultPreferences, ...parsed } : defaultPreferences;
  } catch {
    return defaultPreferences;
  }
}

export function GameSessionProvider({ children }: { children: ReactNode }) {
  const clientRef = useRef<GameClient | null>(null);
  if (!clientRef.current) clientRef.current = new GameClient();
  const client = clientRef.current;
  const [state, setState] = useState<GameState | null>(null);
  const [reports, setReports] = useState<GameReport[]>([]);
  const [events, setEvents] = useState<DomainEvent[]>([]);
  const [status, setStatus] = useState<SessionStatus>("booting");
  const [progress, setProgress] = useState<{ completed: number; total: number }>();
  const [errors, setErrors] = useState<GameError[]>([]);
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date>();
  const [lastAdvance, setLastAdvance] = useState<AdvanceDelta>();
  const [preferences, setPreferencesState] = useState<UiPreferences>(readPreferences);
  const pendingRef = useRef(false);

  const persist = useCallback((save: string) => {
    setAutosaveStatus("saving");
    try {
      localStorage.setItem(AUTOSAVE_KEY, save);
      localStorage.removeItem(LEGACY_AUTOSAVE_KEY);
      setAutosaveStatus("saved");
      setLastSavedAt(new Date());
    } catch {
      setAutosaveStatus("error");
    }
  }, []);

  const applyResult = useCallback((result: GameResult) => {
    setState(result.state);
    setReports(result.reports);
    setEvents(result.events);
    persist(result.save);
    setStatus(result.state.gameOver ? "game-over" : "ready");
  }, [persist]);

  useEffect(() => {
    client.onProgress = (completed, total) => setProgress({ completed, total });
    const saved = localStorage.getItem(AUTOSAVE_KEY) ?? localStorage.getItem(LEGACY_AUTOSAVE_KEY);
    (saved ? client.load(saved) : client.create("normal-001"))
      .then(applyResult)
      .catch(async (caught: GameError[]) => {
        setErrors(caught);
        try {
          localStorage.removeItem(AUTOSAVE_KEY);
          localStorage.removeItem(LEGACY_AUTOSAVE_KEY);
          applyResult(await client.create("normal-001"));
        }
        catch (fallback) { setErrors(fallback as GameError[]); setStatus("error"); }
      });
    return () => client.dispose();
  }, [applyResult, client]);

  const run = useCallback(async (command: GameCommand): Promise<GameResult | undefined> => {
    if (pendingRef.current || !state) return undefined;
    pendingRef.current = true;
    setErrors([]);
    setProgress(undefined);
    setStatus("running");
    const before = selectFamilySummary(state);
    try {
      const result = await client.command(command);
      if (command.type === "ADVANCE_TIME") {
        const after = selectFamilySummary(result.state);
        setLastAdvance({
          months: command.months,
          population: after.population - before.population,
          treasury: after.family.treasury - before.family.treasury,
          foodMonths: after.foodMonths - before.foodMonths,
          spiritFood: after.family.spiritFood - before.family.spiritFood,
          cancelled: Boolean(result.cancelled),
        });
      }
      // Unlock before publishing the ready state. Otherwise a just-enabled button can
      // be clicked in the tiny window where pendingRef still drops the next command.
      pendingRef.current = false;
      applyResult(result);
      return result;
    } catch (caught) {
      setErrors(caught as GameError[]);
      setStatus("error");
      return undefined;
    } finally {
      pendingRef.current = false;
      setProgress(undefined);
    }
  }, [applyResult, client, state]);

  const cancel = useCallback(() => {
    if (!pendingRef.current) return;
    setStatus("cancelling");
    client.cancel();
  }, [client]);

  const importSave = useCallback(async (json: string): Promise<boolean> => {
    if (pendingRef.current) return false;
    pendingRef.current = true; setStatus("running"); setErrors([]);
    try {
      const result = await client.load(json);
      pendingRef.current = false;
      applyResult(result);
      setReports([]);
      return true;
    }
    catch (caught) { setErrors(caught as GameError[]); setStatus(state?.gameOver ? "game-over" : state ? "ready" : "error"); return false; }
    finally { pendingRef.current = false; }
  }, [applyResult, client, state]);

  const createGame = useCallback(async (seed: string, mode: GovernanceMode = "manual", setup?: { origin?: RunOriginId; objective?: LegacyObjectiveId; doctrines?: DoctrineId[] }): Promise<boolean> => {
    if (pendingRef.current) return false;
    pendingRef.current = true; setStatus("running"); setErrors([]);
    try {
      let result = await client.create(seed.trim() || "normal-001", setup);
      if (mode !== "manual") result = await client.command({ type: "SET_GOVERNANCE_MODE", mode });
      // Publish the ready state only after the command gate is open.
      pendingRef.current = false;
      applyResult(result);
      setReports([]);
      setLastAdvance(undefined);
      return true;
    } catch (caught) { setErrors(caught as GameError[]); setStatus(state?.gameOver ? "game-over" : state ? "ready" : "error"); return false; }
    finally { pendingRef.current = false; }
  }, [applyResult, client, state]);

  const setPreferences = useCallback((patch: Partial<UiPreferences>) => {
    setPreferencesState(current => {
      const next = { ...current, ...patch };
      localStorage.setItem(UI_PREFS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<GameSessionValue>(() => ({
    state, reports, events, status, progress, errors, autosaveStatus, lastSavedAt, lastAdvance, preferences,
    run, cancel, clearErrors: () => setErrors([]), exportSave: () => client.serialize(), importSave, createGame, setPreferences,
  }), [autosaveStatus, cancel, client, createGame, errors, events, importSave, lastAdvance, lastSavedAt, preferences, progress, reports, run, state, status, setPreferences]);
  return <GameSessionContext.Provider value={value}>{children}</GameSessionContext.Provider>;
}

export function useGameSession(): GameSessionValue {
  const context = useContext(GameSessionContext);
  if (!context) throw new Error("useGameSession must be used inside GameSessionProvider.");
  return context;
}
