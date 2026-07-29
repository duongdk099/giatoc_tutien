import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, Download, FileJson, Globe2, HardDrive, RotateCcw, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import type { DoctrineId, GovernanceMode, LegacyObjectiveId, RunOriginId } from "../../../../packages/domain-common/src/index.js";
import { DOCTRINES, LEGACY_OBJECTIVES, RUN_ORIGINS } from "../../../../packages/simulation-core/src/index.js";
import { useGameSession, AUTOSAVE_KEY } from "../session/GameSession.js";
import { Button, Card, ConfirmDialog, Field, Hint, ScreenHeader } from "../components/ui.js";
import { useLocale, type Locale } from "../i18n.js";

export default function SettingsScreen() {
  const { state, status, autosaveStatus, lastSavedAt, preferences, setPreferences, exportSave, importSave, createGame } = useGameSession();
  const { locale, setLocale, t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [seed, setSeed] = useState(state?.meta.seed ?? "normal-001"); const [mode, setMode] = useState<GovernanceMode>("manual");
  const [origin, setOrigin] = useState<RunOriginId>("balanced"); const [objective, setObjective] = useState<LegacyObjectiveId | "">(""); const [doctrines, setDoctrines] = useState<DoctrineId[]>([]);
  const [newGameOpen, setNewGameOpen] = useState(false); const [importOpen, setImportOpen] = useState(false); const [pendingImport, setPendingImport] = useState<{ json: string; seed?: string; version?: number; year?: number }>(); const [fileError, setFileError] = useState("");
  const busy = status === "running" || status === "cancelling";
  const download = async () => {
    const json = await exportSave(); const blob = new Blob([json], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `pham-gia-ky-${state?.meta.seed ?? "save"}-y${state?.clock.year ?? 1}.json`; link.click(); URL.revokeObjectURL(url);
  };
  const chooseFile = async (file: File) => {
    const json = await file.text();
    try {
      const parsed = JSON.parse(json) as { schemaVersion?: number; state?: { meta?: { seed?: string }; clock?: { year?: number } } };
      if (!parsed.state) throw new Error(t("settings.importMissingState"));
      setPendingImport({ json, seed: parsed.state.meta?.seed, version: parsed.schemaVersion, year: parsed.state.clock?.year }); setImportOpen(true);
    } catch (error) {
      setPendingImport(undefined); setImportOpen(false);
      setFileError(error instanceof Error ? error.message : t("settings.importInvalid"));
    } finally { if (inputRef.current) inputRef.current.value = ""; }
  };
  return <div className="screen">
    <ScreenHeader eyebrow={t("settings.eyebrow").toUpperCase()} title={t("app.settings")} description={t("settings.description")} />
    <div className="dashboard-grid">
      <Card title={t("settings.autosave")} eyebrow={t("settings.saveStatus").toUpperCase()}>
        <div className="save-status"><span className={`save-dot save-dot--${autosaveStatus}`} /><strong>{autosaveStatus === "saved" ? t("settings.saved") : autosaveStatus === "saving" ? t("settings.saving") : autosaveStatus === "error" ? t("settings.saveError") : t("settings.ready")}</strong><small>{lastSavedAt ? t("settings.savedAt", { time: lastSavedAt.toLocaleTimeString(locale) }) : t("settings.noSessionSave")}</small></div>
        {autosaveStatus === "error" && <Hint tone="danger">{t("settings.storageRejected")}</Hint>}
        <div className="button-row"><Button icon={<Download />} disabled={!state || busy} onClick={() => void download()}>{t("settings.export")}</Button><Button variant="secondary" icon={<Upload />} disabled={busy} onClick={() => inputRef.current?.click()}>{t("settings.import")}</Button><input ref={inputRef} hidden type="file" accept=".json,application/json" onChange={event => event.target.files?.[0] && void chooseFile(event.target.files[0])} /></div>
        {fileError && <Hint tone="danger">{fileError}</Hint>}
        <small className="muted">{t("settings.saveKey", { key: AUTOSAVE_KEY })}</small>
      </Card>
      <Card title={t("settings.interface")} eyebrow={t("settings.displayOptions").toUpperCase()}>
        <label className="toggle-row"><span><Globe2 /> {t("app.language")}</span><select aria-label={t("app.languageControl")} value={locale} onChange={event => setLocale(event.target.value as Locale)}><option value="vi">{t("app.vietnamese")}</option><option value="en">{t("app.english")}</option><option value="fr">{t("app.french")}</option></select><small>Ngôn ngữ được lưu riêng cho trình duyệt này.</small></label>
        <label className="toggle-row"><span><HardDrive /> {t("settings.density")}</span><select value={preferences.density} onChange={event => setPreferences({ density: event.target.value as "comfortable" | "compact" })}><option value="comfortable">{t("settings.comfortable")}</option><option value="compact">{t("settings.compact")}</option></select></label>
        <label className="toggle-row"><span><CheckCircle2 /> {t("settings.guide")}</span><Button variant="ghost" onClick={() => setPreferences({ onboardingDismissed: false, onboardingStep: 0 })}>{t("settings.resetChecklist")}</Button></label>
      </Card>
    </div>
    <Card title={t("settings.newRun")} eyebrow={t("settings.seedAuthority").toUpperCase()} tone="danger-zone">
      <p>{t("settings.newRunWarning")}</p>
      <div className="new-game-form"><Field label={t("settings.seed")}><input value={seed} onChange={event => setSeed(event.target.value)} /></Field><Field label={t("settings.initialMode")}><select value={mode} onChange={event => setMode(event.target.value as GovernanceMode)}><option value="manual">{t("app.manual")}</option><option value="assisted">{t("app.assisted")}</option><option value="full_autonomy">{t("app.fullAutonomy")}</option></select></Field><Field label={t("settings.origin")}><select value={origin} onChange={event => { const next = event.target.value as RunOriginId; setOrigin(next); setObjective(""); setDoctrines([]); }}>{(Object.keys(RUN_ORIGINS) as RunOriginId[]).map(id => <option key={id} value={id}>{RUN_ORIGINS[id].name}</option>)}</select><small>{RUN_ORIGINS[origin].description}</small></Field><Field label={t("settings.objective")}><select value={objective} onChange={event => setObjective(event.target.value as LegacyObjectiveId | "")}><option value="">{t("settings.originObjective", { objective: LEGACY_OBJECTIVES[RUN_ORIGINS[origin].objective].name })}</option>{(Object.keys(LEGACY_OBJECTIVES) as LegacyObjectiveId[]).map(id => <option key={id} value={id}>{LEGACY_OBJECTIVES[id].name}</option>)}</select></Field><div className="doctrine-picker"><b>{t("settings.startingDoctrines")}</b>{(Object.keys(DOCTRINES) as DoctrineId[]).map(id => <label key={id}><input type="checkbox" checked={doctrines.includes(id)} disabled={!doctrines.includes(id) && doctrines.length >= 2} onChange={() => setDoctrines(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])} /><span>{DOCTRINES[id].name}<small>{DOCTRINES[id].description}</small></span></label>)}</div><Button variant="danger" icon={<RotateCcw />} disabled={busy} onClick={() => setNewGameOpen(true)}>{t("settings.createRun")}</Button></div>
    </Card>
    <ConfirmDialog open={newGameOpen} onOpenChange={setNewGameOpen} title={t("settings.replaceRunTitle")} description={t("settings.replaceRunDescription", { seed: seed || "normal-001", origin: RUN_ORIGINS[origin].name })} confirmLabel={t("settings.createRun")} cancelLabel={t("common.back")} tone="danger" onConfirm={() => { setNewGameOpen(false); void createGame(seed, mode, { origin, ...(objective ? { objective } : {}), ...(doctrines.length ? { doctrines } : {}) }); }} />
    <Dialog.Root open={importOpen} onOpenChange={setImportOpen}><Dialog.Portal><Dialog.Overlay className="dialog-overlay" /><Dialog.Content className="dialog"><Dialog.Close className="sheet-close" aria-label={t("settings.close")}><X /></Dialog.Close><FileJson /><Dialog.Title>{t("settings.importTitle")}</Dialog.Title><Dialog.Description>{t("settings.importDescription", { seed: pendingImport?.seed ?? t("settings.unknown"), version: pendingImport?.version ?? "?", year: pendingImport?.year ?? "?" })}</Dialog.Description><div className="dialog__actions"><Button variant="ghost" onClick={() => setImportOpen(false)}>{t("common.cancel")}</Button><Button icon={<Upload />} disabled={!pendingImport || busy} onClick={async () => { if (pendingImport && await importSave(pendingImport.json)) { setImportOpen(false); setPendingImport(undefined); } }}>{t("settings.importConvert")}</Button></div></Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}
