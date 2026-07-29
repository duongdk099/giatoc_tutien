import { describe, expect, it } from "vitest";
import { activityLabel, eventDefinitionLabel, martialRankLabel, resolveLocalizedText, t } from "./index.js";

describe("public event presentation", () => {
  it("never exposes an internal event definition ID", () => {
    for (const locale of ["vi", "en", "fr"] as const) {
      expect(eventDefinitionLabel(locale, "polity_decree")).not.toContain("polity_decree");
      expect(eventDefinitionLabel(locale, "travelling_healer")).not.toContain("travelling_healer");
      expect(eventDefinitionLabel(locale, "an_unregistered_future_event")).not.toContain("an_unregistered_future_event");
    }
  });

  it("never exposes an internal activity ID", () => {
    expect(activityLabel("vi", "escort_caravan")).toBe("Hộ tống thương đội");
    expect(activityLabel("en", "hire_outsider")).toBe("Hire outsider");
    expect(activityLabel("fr", "unregistered_activity")).toBe("Activité");
  });

  it("never exposes a martial rank implementation ID", () => {
    expect(martialRankLabel("vi", "hero")).toBe("Hào Kiệt");
    expect(martialRankLabel("en", "hero")).toBe("Hero");
    expect(martialRankLabel("fr", "future_rank")).toBe("Artiste martial");
  });

  it("localizes event timestamps in every supported locale", () => {
    expect(t("vi", "event.createdAtMonth", { month: 80 })).toBe("Tạo tháng 80");
    expect(t("en", "event.createdAtMonth", { month: 80 })).toBe("Created in month 80");
    expect(t("fr", "event.createdAtMonth", { month: 80 })).toBe("Créé au mois 80");
  });

  it("uses a text token when present and preserves old-save fallback text", () => {
    expect(resolveLocalizedText("en", { key: "event.createdAtMonth", values: { month: 12 } }, "Tạo tháng 12")).toBe("Created in month 12");
    expect(resolveLocalizedText("fr", undefined, "Nội dung bản lưu cũ")).toBe("Nội dung bản lưu cũ");
  });
});
