import { CalendarClock, ChevronDown, LoaderCircle, Square } from "lucide-react";
import { useState } from "react";
import { quoteAdvance } from "../../../../packages/game-read-model/src/index.js";
import { useGameSession } from "../session/GameSession.js";
import { Button, ConfirmDialog, Field, format } from "./ui.js";

export function AdvanceControls() {
  const { state, status, progress, run, cancel } = useGameSession();
  const [custom, setCustom] = useState(24);
  const [previewMonths, setPreviewMonths] = useState<number>();
  if (!state) return null;
  const busy = status === "running" || status === "cancelling";
  if (state.perspective.mode === "character") {
    const pending = Boolean(state.perspective.pendingEvent);
    const remaining = state.perspective.action?.remainingDays;
    const requestDays = (days: number) => void run({ type: "ADVANCE_DAYS", days });
    return <div className="advance-controls advance-controls--personal" aria-label="Điều khiển thời gian nhân vật">
      {busy ? <div className="advance-progress" aria-live="polite"><LoaderCircle className="spin" /><span>Đang xử lý ngày…</span></div> : <>
        <Button icon={<CalendarClock />} disabled={Boolean(state.gameOver) || pending} onClick={() => requestDays(1)}>1 ngày</Button>
        <Button variant="secondary" disabled={Boolean(state.gameOver) || pending} onClick={() => requestDays(remaining ?? 7)}>{remaining ? "Tới khi xong" : "7 ngày"}</Button>
        <details className="advance-more">
          <summary aria-label="Mở lựa chọn số ngày"><ChevronDown /></summary>
          <div className="advance-menu">
            {pending && <small className="danger-text">Hãy giải quyết biến cố cá nhân trước.</small>}
            <Field label="Tùy chọn (ngày)" hint="Từ 1 đến 360 ngày">
              <input type="number" min={1} max={360} value={custom} onChange={event => setCustom(Math.max(1, Math.min(360, Number(event.target.value))))} />
            </Field>
            <Button disabled={pending} onClick={() => requestDays(custom)}>Tiến theo ngày</Button>
          </div>
        </details>
      </>}
    </div>;
  }
  const request = (months: number) => {
    const quote = quoteAdvance(state, months);
    if (quote.confirmationKind === "risk") setPreviewMonths(months);
    else void run({ type: "ADVANCE_TIME", months });
  };
  const quote = previewMonths ? quoteAdvance(state, previewMonths) : undefined;
  return <div className="advance-controls" aria-label="Điều khiển thời gian">
    {busy ? <div className="advance-progress" aria-live="polite">
      <LoaderCircle className="spin" aria-hidden="true" />
      <span>{status === "cancelling" ? "Đang dừng an toàn…" : progress ? `${progress.completed}/${progress.total} tháng` : "Đang xử lý…"}</span>
      <Button variant="danger" disabled={status === "cancelling"} icon={<Square />} onClick={cancel}>Dừng</Button>
    </div> : <>
      <Button icon={<CalendarClock />} disabled={Boolean(state.gameOver)} onClick={() => request(1)}>1 tháng</Button>
      <Button variant="secondary" disabled={Boolean(state.gameOver)} onClick={() => request(12)}>1 năm</Button>
      <details className="advance-more">
        <summary aria-label="Mở lựa chọn thời gian"><ChevronDown /></summary>
        <div className="advance-menu">
          <Button variant="ghost" onClick={() => request(120)}>10 năm</Button>
          <Field label="Tùy chọn (tháng)" hint="Từ 1 đến 1.200 tháng">
            <input type="number" min={1} max={1200} value={custom} onChange={event => setCustom(Math.max(1, Math.min(1200, Number(event.target.value))))} />
          </Field>
          <Button onClick={() => request(custom)}>Mô phỏng</Button>
        </div>
      </details>
    </>}
    <ConfirmDialog open={Boolean(previewMonths)} onOpenChange={open => !open && setPreviewMonths(undefined)}
      title={`Tiến ${format(previewMonths ?? 0, 0)} tháng?`}
      description="Thời gian dài có thể tạo nhiều thay đổi về nhân khẩu, tài nguyên và tiên duyên."
      confirmLabel="Bắt đầu mô phỏng"
      onConfirm={() => { const months = previewMonths; setPreviewMonths(undefined); if (months) void run({ type: "ADVANCE_TIME", months }); }}>
      {quote?.effects.map(effect => <p className="dialog__note" key={effect}>{effect}</p>)}
    </ConfirmDialog>
  </div>;
}
