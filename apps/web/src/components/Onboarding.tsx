import { Check, ChevronRight, Compass, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useGameSession } from "../session/GameSession.js";
import { Button, Card } from "./ui.js";
import { useLocale } from "../i18n.js";

const steps = [
  { titleKey: "onboarding.step.resources.title", bodyKey: "onboarding.step.resources.body", to: "/overview" },
  { titleKey: "onboarding.step.governance.title", bodyKey: "onboarding.step.governance.body", to: "/overview#governance" },
  { titleKey: "onboarding.step.profile.title", bodyKey: "onboarding.step.profile.body", to: "/clan/members" },
  { titleKey: "onboarding.step.assignment.title", bodyKey: "onboarding.step.assignment.body", to: "/management/economy" },
  { titleKey: "onboarding.step.advance.title", bodyKey: "onboarding.step.advance.body", to: "/overview#advance" },
] as const;

export function Onboarding() {
  const { preferences, setPreferences } = useGameSession();
  const { t } = useLocale();
  if (preferences.onboardingDismissed || preferences.onboardingStep >= steps.length) return null;
  const active = steps[preferences.onboardingStep]!;
  return <Card tone="onboarding">
    <div className="onboarding__top">
      <span><Compass aria-hidden="true" /> {t("onboarding.title")}</span>
      <button aria-label={t("onboarding.skip")} onClick={() => setPreferences({ onboardingDismissed: true })}><X /></button>
    </div>
    <div className="onboarding__steps" aria-label={t("onboarding.stepProgress", { current: preferences.onboardingStep + 1, total: steps.length })}>
      {steps.map((step, index) => <i className={index <= preferences.onboardingStep ? "active" : ""} key={step.titleKey}>{index < preferences.onboardingStep ? <Check /> : index + 1}</i>)}
    </div>
    <strong>{t(active.titleKey)}</strong>
    <p>{t(active.bodyKey)}</p>
    <div className="onboarding__actions">
      <Link className="button button--ghost" to={active.to}>{t("onboarding.openScreen")}</Link>
      <Button icon={<ChevronRight />} onClick={() => setPreferences({ onboardingStep: preferences.onboardingStep + 1 })}>{t("onboarding.understood")}</Button>
    </div>
  </Card>;
}
