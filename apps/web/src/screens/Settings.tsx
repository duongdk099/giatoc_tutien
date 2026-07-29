import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, Download, FileJson, Globe2, HardDrive, RotateCcw, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import type { DoctrineId, GovernanceMode, LegacyObjectiveId, RunOriginId } from "../../../../packages/domain-common/src/index.js";
import { DOCTRINES, LEGACY_OBJECTIVES, RUN_ORIGINS } from "../../../../packages/simulation-core/src/index.js";
import { useGameSession, AUTOSAVE_KEY } from "../session/GameSession.js";
import { Button, Card, ConfirmDialog, Field, Hint, ScreenHeader } from "../components/ui.js";

export default function SettingsScreen() {
  const { state, status, autosaveStatus, lastSavedAt, preferences, setPreferences, exportSave, importSave, createGame } = useGameSession();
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
      if (!parsed.state) throw new Error("Thiếu state trong save.");
      setPendingImport({ json, seed: parsed.state.meta?.seed, version: parsed.schemaVersion, year: parsed.state.clock?.year }); setImportOpen(true);
    } catch (error) {
      setPendingImport(undefined); setImportOpen(false);
      setFileError(error instanceof Error ? error.message : "File save không hợp lệ hoặc không đọc được.");
    } finally { if (inputRef.current) inputRef.current.value = ""; }
  };
  return <div className="screen">
    <ScreenHeader eyebrow="Cài đặt & persistence" title="Cài đặt" description="Quản lý autosave, seed, onboarding và mật độ hiển thị." />
    <div className="dashboard-grid">
      <Card title="Autosave" eyebrow="TRẠNG THÁI LƯU">
        <div className="save-status"><span className={`save-dot save-dot--${autosaveStatus}`} /><strong>{autosaveStatus === "saved" ? "Đã lưu" : autosaveStatus === "saving" ? "Đang lưu…" : autosaveStatus === "error" ? "Lỗi ghi save" : "Sẵn sàng"}</strong><small>{lastSavedAt ? `Lúc ${lastSavedAt.toLocaleTimeString("vi-VN")}` : "Chưa có lần lưu trong phiên này"}</small></div>
        {autosaveStatus === "error" && <Hint tone="danger">Trình duyệt từ chối localStorage. Hãy Export save ngay để tránh mất tiến trình.</Hint>}
        <div className="button-row"><Button icon={<Download />} disabled={!state || busy} onClick={() => void download()}>Xuất save JSON</Button><Button variant="secondary" icon={<Upload />} disabled={busy} onClick={() => inputRef.current?.click()}>Nạp save JSON</Button><input ref={inputRef} hidden type="file" accept=".json,application/json" onChange={event => event.target.files?.[0] && void chooseFile(event.target.files[0])} /></div>
        {fileError && <Hint tone="danger">{fileError}</Hint>}
        <small className="muted">Key hiện tại: {AUTOSAVE_KEY}. Save cũ v12 sẽ tự migrate khi nạp.</small>
      </Card>
      <Card title="Giao diện" eyebrow="UI PREFERENCES">
        <label className="toggle-row"><span><Globe2 /> Ngôn ngữ</span><b>Tiếng Việt</b><small>English sẽ mở lại khi đạt parity.</small></label>
        <label className="toggle-row"><span><HardDrive /> Mật độ</span><select value={preferences.density} onChange={event => setPreferences({ density: event.target.value as "comfortable" | "compact" })}><option value="comfortable">Thoải mái</option><option value="compact">Gọn</option></select></label>
        <label className="toggle-row"><span><CheckCircle2 /> Hướng dẫn</span><Button variant="ghost" onClick={() => setPreferences({ onboardingDismissed: false, onboardingStep: 0 })}>Đặt lại checklist</Button></label>
      </Card>
    </div>
    <Card title="Tạo run mới" eyebrow="SEED VÀ QUYỀN HẠN" tone="danger-zone">
      <p>Tạo game mới sẽ thay autosave hiện tại sau khi xác nhận. Hãy Export trước nếu muốn giữ run này.</p>
      <div className="new-game-form"><Field label="Seed"><input value={seed} onChange={event => setSeed(event.target.value)} /></Field><Field label="Chế độ ban đầu"><select value={mode} onChange={event => setMode(event.target.value as GovernanceMode)}><option value="manual">Thủ công</option><option value="assisted">Hỗ trợ</option><option value="full_autonomy">Toàn quyền</option></select></Field><Field label="Khởi nguyên"><select value={origin} onChange={event => { const next = event.target.value as RunOriginId; setOrigin(next); setObjective(""); setDoctrines([]); }}>{(Object.keys(RUN_ORIGINS) as RunOriginId[]).map(id => <option key={id} value={id}>{RUN_ORIGINS[id].name}</option>)}</select><small>{RUN_ORIGINS[origin].description}</small></Field><Field label="Mục tiêu truyền thừa"><select value={objective} onChange={event => setObjective(event.target.value as LegacyObjectiveId | "")}><option value="">Theo khởi nguyên ({LEGACY_OBJECTIVES[RUN_ORIGINS[origin].objective].name})</option>{(Object.keys(LEGACY_OBJECTIVES) as LegacyObjectiveId[]).map(id => <option key={id} value={id}>{LEGACY_OBJECTIVES[id].name}</option>)}</select></Field><div className="doctrine-picker"><b>Doctrine khởi đầu (tối đa 2; để trống dùng preset origin)</b>{(Object.keys(DOCTRINES) as DoctrineId[]).map(id => <label key={id}><input type="checkbox" checked={doctrines.includes(id)} disabled={!doctrines.includes(id) && doctrines.length >= 2} onChange={() => setDoctrines(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])} /><span>{DOCTRINES[id].name}<small>{DOCTRINES[id].description}</small></span></label>)}</div><Button variant="danger" icon={<RotateCcw />} disabled={busy} onClick={() => setNewGameOpen(true)}>Tạo game mới</Button></div>
    </Card>
    <ConfirmDialog open={newGameOpen} onOpenChange={setNewGameOpen} title="Thay run hiện tại?" description={`Seed mới: ${seed || "normal-001"} · ${RUN_ORIGINS[origin].name}. Autosave hiện tại sẽ được thay sau khi game mới khởi tạo thành công.`} confirmLabel="Tạo run mới" tone="danger" onConfirm={() => { setNewGameOpen(false); void createGame(seed, mode, { origin, ...(objective ? { objective } : {}), ...(doctrines.length ? { doctrines } : {}) }); }} />
    <Dialog.Root open={importOpen} onOpenChange={setImportOpen}><Dialog.Portal><Dialog.Overlay className="dialog-overlay" /><Dialog.Content className="dialog"><Dialog.Close className="sheet-close" aria-label="Đóng"><X /></Dialog.Close><FileJson /><Dialog.Title>Nạp save này?</Dialog.Title><Dialog.Description>Seed {pendingImport?.seed ?? "không rõ"} · schema v{pendingImport?.version ?? "?"} · năm {pendingImport?.year ?? "?"}. Autosave hiện tại chỉ bị thay khi migration thành công.</Dialog.Description><div className="dialog__actions"><Button variant="ghost" onClick={() => setImportOpen(false)}>Hủy</Button><Button icon={<Upload />} disabled={!pendingImport || busy} onClick={async () => { if (pendingImport && await importSave(pendingImport.json)) { setImportOpen(false); setPendingImport(undefined); } }}>Nạp và migrate</Button></div></Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}
