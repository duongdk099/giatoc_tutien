import { Check, ChevronRight, Compass, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useGameSession } from "../session/GameSession.js";
import { Button, Card } from "./ui.js";

const steps = [
  { title: "Hiểu tài nguyên cốt lõi", body: "Dân số, lương thực, ngân quỹ và linh thực luôn nằm trên thanh trạng thái.", to: "/overview" },
  { title: "Chọn cách quản trị", body: "Thủ công, Hỗ trợ và Toàn quyền thay đổi cách Action Center hướng dẫn mày.", to: "/overview#governance" },
  { title: "Mở hồ sơ một thành viên", body: "Xem năng lực, nghề nghiệp, quan hệ và các hành động hợp lệ.", to: "/clan/members" },
  { title: "Kiểm tra phân công", body: "Gán nghề thủ công hoặc đọc quyết định của quản gia.", to: "/management/economy" },
  { title: "Tiến một tháng", body: "Sau khi mô phỏng, đọc báo cáo thay đổi ở Tổng quan hoặc Biên niên.", to: "/overview#advance" },
] as const;

export function Onboarding() {
  const { preferences, setPreferences } = useGameSession();
  if (preferences.onboardingDismissed || preferences.onboardingStep >= steps.length) return null;
  const active = steps[preferences.onboardingStep]!;
  return <Card tone="onboarding">
    <div className="onboarding__top">
      <span><Compass aria-hidden="true" /> Khởi đầu nhanh</span>
      <button aria-label="Bỏ qua hướng dẫn" onClick={() => setPreferences({ onboardingDismissed: true })}><X /></button>
    </div>
    <div className="onboarding__steps" aria-label={`Bước ${preferences.onboardingStep + 1} trên ${steps.length}`}>
      {steps.map((step, index) => <i className={index <= preferences.onboardingStep ? "active" : ""} key={step.title}>{index < preferences.onboardingStep ? <Check /> : index + 1}</i>)}
    </div>
    <strong>{active.title}</strong>
    <p>{active.body}</p>
    <div className="onboarding__actions">
      <Link className="button button--ghost" to={active.to}>Mở đúng màn</Link>
      <Button icon={<ChevronRight />} onClick={() => setPreferences({ onboardingStep: preferences.onboardingStep + 1 })}>Đã hiểu</Button>
    </div>
  </Card>;
}
