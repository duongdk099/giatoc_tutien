import { CalendarClock, ChevronDown, LoaderCircle, Square } from "lucide-react";
import { useState } from "react";
import { quoteAdvance } from "../../../../packages/game-read-model/src/index.js";
import { useGameSession } from "../session/GameSession.js";
import { useLocale } from "../i18n.js";
import { Button, ConfirmDialog, Field, format } from "./ui.js";

export function AdvanceControls() {
  const { state, status, progress, run, cancel } = useGameSession();
  const { t } = useLocale();
  const [custom, setCustom] = useState(24);
  const [previewMonths, setPreviewMonths] = useState<number>();
  if (!state) return null;
  const busy = status === "running" || status === "cancelling";
  if (state.perspective.mode === "character") {
    const pending = Boolean(state.perspective.pendingEvent);
    const remaining = state.perspective.action?.remainingDays;
    const requestDays = (days: number) => void run({ type: "ADVANCE_DAYS", days });
    return <div className="advance-controls advance-controls--personal" aria-label={t("time.characterControls")}>
      {busy ? <div className="advance-progress" aria-live="polite"><LoaderCircle className="spin" /><span>{t("time.processingDays")}</span></div> : <>
        <Button icon={<CalendarClock />} disabled={Boolean(state.gameOver) || pending} onClick={() => requestDays(1)}>{t("time.oneDay")}</Button>
        <Button variant="secondary" disabled={Boolean(state.gameOver) || pending} onClick={() => requestDays(remaining ?? 7)}>{remaining ? t("time.untilComplete") : t("time.sevenDays")}</Button>
        <details className="advance-more">
          <summary aria-label={t("time.openDayOptions")}><ChevronDown /></summary>
          <div className="advance-menu">
            {pending && <small className="danger-text">{t("time.resolvePersonalEvent")}</small>}
            <Field label={t("time.customDays")} hint={t("time.dayRange")}>
              <input type="number" min={1} max={360} value={custom} onChange={event => setCustom(Math.max(1, Math.min(360, Number(event.target.value))))} />
            </Field>
            <Button disabled={pending} onClick={() => requestDays(custom)}>{t("time.advanceDays")}</Button>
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
  return <div className="advance-controls" aria-label={t("time.controls")}>
    {busy ? <div className="advance-progress" aria-live="polite">
      <LoaderCircle className="spin" aria-hidden="true" />
      <span>{status === "cancelling" ? t("time.stopping") : progress ? t("time.progressMonths", progress) : t("common.loading")}</span>
      <Button variant="danger" disabled={status === "cancelling"} icon={<Square />} onClick={cancel}>{t("common.stop")}</Button>
    </div> : <>
      <Button icon={<CalendarClock />} disabled={Boolean(state.gameOver)} onClick={() => request(1)}>{t("time.oneMonth")}</Button>
      <Button variant="secondary" disabled={Boolean(state.gameOver)} onClick={() => request(12)}>{t("time.oneYear")}</Button>
      <details className="advance-more">
        <summary aria-label={t("time.openOptions")}><ChevronDown /></summary>
        <div className="advance-menu">
          <Button variant="ghost" onClick={() => request(120)}>{t("time.tenYears")}</Button>
          <Field label={t("time.customMonths")} hint={t("time.monthRange")}>
            <input type="number" min={1} max={1200} value={custom} onChange={event => setCustom(Math.max(1, Math.min(1200, Number(event.target.value))))} />
          </Field>
          <Button onClick={() => request(custom)}>{t("time.simulate")}</Button>
        </div>
      </details>
    </>}
    <ConfirmDialog open={Boolean(previewMonths)} onOpenChange={open => !open && setPreviewMonths(undefined)}
      title={t("time.confirmAdvance", { months: format(previewMonths ?? 0, 0) })}
      description={t("time.confirmDescription")}
      confirmLabel={t("time.startSimulation")}
      cancelLabel={t("common.back")}
      onConfirm={() => { const months = previewMonths; setPreviewMonths(undefined); if (months) void run({ type: "ADVANCE_TIME", months }); }}>
      {quote?.effects.map(effect => <p className="dialog__note" key={effect}>{effect}</p>)}
    </ConfirmDialog>
  </div>;
}
