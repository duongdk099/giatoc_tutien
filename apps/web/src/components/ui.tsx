import * as AlertDialog from "@radix-ui/react-alert-dialog";
import * as Tooltip from "@radix-ui/react-tooltip";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Card({ title, eyebrow, children, tone = "", actions }: { title?: string; eyebrow?: string; children: ReactNode; tone?: string; actions?: ReactNode }) {
  return <section className={`card ${tone}`}>
    {(title || eyebrow || actions) && <header className="card__header">
      <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}{title && <h2>{title}</h2>}</div>
      {actions}
    </header>}
    {children}
  </section>;
}

export function Metric({ label, value, sub, trend, tone = "" }: { label: string; value: ReactNode; sub?: ReactNode; trend?: number; tone?: string }) {
  return <div className={`metric ${tone}`}>
    <span>{label}</span>
    <strong>{value}</strong>
    <small>{trend !== undefined ? `${trend > 0 ? "+" : ""}${Number(trend.toFixed(1))} · ` : ""}{sub}</small>
  </div>;
}

export function Progress({ value, max, tone = "", label }: { value: number; max: number; tone?: string; label?: string }) {
  const percent = Math.max(0, Math.min(100, max ? value / max * 100 : 0));
  return <div className={`progress ${tone}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
    <i style={{ width: `${percent}%` }} />
  </div>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="empty"><Info aria-hidden="true" /><strong>{title}</strong>{children && <p>{children}</p>}{action}</div>;
}

export function ScreenHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description?: string; actions?: ReactNode }) {
  return <header className="screen-header">
    <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {actions && <div className="screen-header__actions">{actions}</div>}
  </header>;
}

export function Button({ variant = "primary", icon, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" | "spirit"; icon?: ReactNode }) {
  return <button className={`button button--${variant} ${className}`} {...props}>{icon}{children}</button>;
}

export function Hint({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "warning" | "danger" }) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "danger" || tone === "warning" ? AlertCircle : Info;
  return <div className={`hint hint--${tone}`}><Icon aria-hidden="true" /><span>{children}</span></div>;
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && !error && <small>{hint}</small>}{error && <small className="field__error">{error}</small>}</label>;
}

export function TooltipText({ content, children }: { content: string; children: ReactNode }) {
  return <Tooltip.Provider delayDuration={350}><Tooltip.Root><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="tooltip" sideOffset={8}>{content}<Tooltip.Arrow className="tooltip__arrow" /></Tooltip.Content></Tooltip.Portal></Tooltip.Root></Tooltip.Provider>;
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, cancelLabel, tone = "primary", children, onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; cancelLabel: string;
  tone?: "primary" | "danger" | "spirit"; children?: ReactNode; onConfirm: () => void;
}) {
  return <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="dialog-overlay" />
      <AlertDialog.Content className="dialog">
        <div className="dialog__icon"><AlertCircle aria-hidden="true" /></div>
        <AlertDialog.Title>{title}</AlertDialog.Title>
        <AlertDialog.Description>{description}</AlertDialog.Description>
        {children}
        <div className="dialog__actions">
          <AlertDialog.Cancel asChild><Button variant="ghost">{cancelLabel}</Button></AlertDialog.Cancel>
          <AlertDialog.Action asChild><Button variant={tone} onClick={onConfirm}>{confirmLabel}</Button></AlertDialog.Action>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>;
}

export function ErrorBanner({ errors, onClose, title, closeLabel }: { errors: Array<{ code: string; message: string }>; onClose: () => void; title: string; closeLabel: string }) {
  if (!errors.length) return null;
  return <div className="error-banner" role="alert">
    <AlertCircle aria-hidden="true" />
    <div><strong>{title}</strong>{errors.map(error => <span key={`${error.code}-${error.message}`}>{error.message}</span>)}</div>
    <button aria-label={closeLabel} onClick={onClose}><X /></button>
  </div>;
}

export function format(value: number, digits = 1): string {
  return Number(value.toFixed(digits)).toLocaleString("vi-VN", { maximumFractionDigits: digits });
}
