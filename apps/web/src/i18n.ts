import type { CultivationDuty, FamilyProjectId, MartialRank, Occupation } from "../../../packages/domain-common/src/index.js";

export type Locale = "vi" | "en";

export const LOCALE_STORAGE_KEY = "pham-gia-ky-locale";

type Messages = Record<string, string>;

const vi: Messages = {
  "nav.overview": "Tổng quan", "nav.members": "Nhân khẩu", "nav.economy": "Kinh tế", "nav.martial": "Võ đạo", "nav.immortal": "Tiên đạo", "nav.projects": "Công trình", "nav.chronicle": "Quyết sách",
  "app.subtitle": "Gia tộc tu tiên ký", "language": "Ngôn ngữ", "language.vi": "Tiếng Việt", "language.en": "English",
  "save.export": "⇩ Xuất save", "save.import": "⇧ Nạp save", "game.new": "Tạo game mới", "game.seed": "Seed game mới", "game.boot": "Đang khai mở gia phả…", "game.confirmNew": "Tạo game mới? Save tự động hiện tại sẽ bị thay thế.",
  "calendar": "THIÊN LỊCH", "year": "Năm {year}", "date": "Tháng {month} · Ngày {day}", "month": "tháng", "day": "ngày", "advance.month": "+1 tháng", "advance.year": "+1 năm", "advance.decade": "+10 năm", "busy.progress": "Đang mô phỏng {completed}/{total} tháng", "busy.action": "Đang xử lý quyết sách…", "cancel": "Hủy", "game.over": "Gia tộc đã tuyệt tự vào tháng {month}.",
  "resource.people": "Dân", "resource.food": "Lương", "resource.treasury": "Quỹ", "resource.spirit": "Linh", "resource.money": "tiền", "resource.spiritFood": "linh thực", "resource.contribution": "Công đức",
  "overview.kicker": "GIA PHẢ TRƯỜNG TỒN · ĐẠO LỘ VẠN NIÊN", "overview.ruler": "Năm {year}, tháng {month}, ngày {day} · do {leader} chấp chưởng", "overview.population": "Nhân khẩu", "overview.hired": "{count} nhân sự thuê", "overview.treasury": "Ngân quỹ", "overview.wages": "Lương {amount}/tháng", "overview.food": "Lương thực", "overview.foodEachMonth": "{food}/{demand} mỗi tháng", "overview.spiritFood": "Linh thực", "overview.spiritField": "Linh điền cấp {level}/5", "overview.martialPeak": "Đỉnh võ mạch", "overview.immortalPeak": "Đỉnh tiên lộ", "overview.noOne": "Chưa có", "overview.cultivators": "{count} tu sĩ", "overview.vitality": "Mệnh mạch gia tộc", "overview.current": "TÌNH HÌNH HIỆN TẠI", "overview.foodStore": "Kho lương", "overview.housing": "Sức chứa nhà ở", "overview.visibility": "Độ hiển lộ tiên đạo", "overview.pressure": "Áp lực", "overview.guardian": "Trấn thủ", "overview.deficit": "Thiếu hụt", "overview.attention": "Việc đáng chú ý", "overview.alerts": "CẢNH BÁO & CƠ HỘI", "overview.stable": "Gia tộc đang vận hành ổn định.", "overview.foodCritical": "Kho lương nguy cấp", "overview.foodCriticalBody": "Chỉ còn {months} tháng lương thực.", "overview.foodLow": "Kho lương dưới mục tiêu", "overview.foodLowBody": "Còn {months} tháng dự trữ.", "overview.defenseLow": "Phòng thủ tiên đạo thiếu hụt", "overview.defenseLowBody": "Áp lực {threat}, trấn thủ {power} — thiếu {deficit}.", "overview.housingFull": "Nhà ở đã đầy", "overview.housingFullBody": "{population}/{capacity} chỗ đang dùng.", "overview.pillar": "Trụ cột", "overview.path": "Tiên lộ", "overview.governance": "Quản trị", "overview.martial": "VÕ ĐẠO", "overview.cultivation": "TU HÀNH", "overview.delegate": "ỦY QUYỀN", "overview.noFighter": "Chưa có võ giả.", "overview.noCultivator": "Chưa có người nhập đạo.", "overview.mode": "Chế độ", "overview.strategy": "Đường lối", "overview.recentDecisions": "Quyết sách gần đây", "overview.explain": "TOÀN QUYỀN GIẢI THÍCH", "overview.noDecisions": "Chưa có quyết sách tự động.", "overview.latestReport": "BÁO CÁO KỲ GẦN NHẤT",
  "members.kicker": "SỔ BỘ GIA TỘC", "members.title": "Nhân khẩu", "members.count": "{count} người", "members.search": "Tìm tên hoặc ID…", "members.all": "Tất cả người sống", "members.clan": "Tộc nhân", "members.servants": "Nhân sự thuê", "members.fighters": "Võ giả", "members.cultivators": "Tu sĩ", "members.character": "Nhân vật", "members.age": "Tuổi", "members.realm": "Cảnh giới", "members.stats": "Trí / Sức / Võ", "members.duty": "Nhiệm vụ", "members.detail": "Chi tiết", "members.hint": "Danh sách được render theo vùng nhìn để vẫn mượt khi gia tộc có hàng trăm người.",
  "economy.kicker": "THU CHI & NHÂN LỰC", "economy.title": "Kinh tế", "economy.workforce": "Phân bổ lao động", "economy.mortals": "NGƯỜI PHÀM", "economy.unassigned": "Nội vụ", "economy.hired": "Nhân sự thuê", "economy.contract": "HỢP ĐỒNG", "economy.servantPrice": "Người hầu · giá", "economy.hire": "Tuyển", "economy.retainer": "Võ khách", "economy.sign": "Ký hợp đồng", "economy.peopleHired": "{count} người thuê", "economy.wages": "{amount} tiền lương/tháng",
  "martial.kicker": "VÕ MẠCH TRUYỀN THỪA", "martial.title": "Võ đạo", "martial.fighters": "{count} võ giả", "martial.currentPeak": "Đỉnh hiện tại", "martial.historicPeak": "Đỉnh lịch sử", "martial.hall": "Võ đường", "martial.manuals": "Bí kíp", "martial.leaders": "Cường giả dẫn đầu", "martial.ranking": "XẾP HẠNG", "martial.library": "Tàng thư võ học", "martial.active": "Đang hành động", "martial.activities": "BẾ QUAN & LỊCH LUYỆN", "martial.noActivity": "Không có hoạt động võ đạo dài ngày.",
  "governance.manual": "Thủ công", "governance.assisted": "Hỗ trợ", "governance.full_autonomy": "Toàn quyền", "strategy.survival": "Sinh tồn", "strategy.prosperity": "Thương nghiệp", "strategy.education": "Giáo dục", "strategy.martial": "Võ bị", "affiliation.clan": "Tại gia", "affiliation.sect": "Tông môn", "gender.male": "Nam", "gender.female": "Nữ", "servant": "Người hầu", "retainer": "Võ khách", "details": "Chi tiết", "unassigned": "Nội vụ", "none": "—", "notEntered": "Chưa nhập đạo",
};

const en: Messages = {
  ...vi,
  "nav.overview": "Overview", "nav.members": "Members", "nav.economy": "Economy", "nav.martial": "Martial", "nav.immortal": "Immortal Path", "nav.projects": "Projects", "nav.chronicle": "Chronicle",
  "app.subtitle": "Immortal family chronicle", "language": "Language", "language.vi": "Tiếng Việt", "language.en": "English", "save.export": "⇩ Export save", "save.import": "⇧ Import save", "game.new": "New game", "game.seed": "New game seed", "game.boot": "Opening the family chronicle…", "game.confirmNew": "Create a new game? Your current autosave will be replaced.",
  "calendar": "CELESTIAL CALENDAR", "year": "Year {year}", "date": "Month {month} · Day {day}", "month": "months", "day": "days", "advance.month": "+1 month", "advance.year": "+1 year", "advance.decade": "+10 years", "busy.progress": "Simulating {completed}/{total} months", "busy.action": "Processing decisions…", "cancel": "Cancel", "game.over": "The family line ended in month {month}.",
  "resource.people": "People", "resource.food": "Food", "resource.treasury": "Funds", "resource.spirit": "Spirit", "resource.money": "silver", "resource.spiritFood": "spirit food", "resource.contribution": "Merit",
  "overview.kicker": "ENDURING LINEAGE · ETERNAL DAO", "overview.ruler": "Year {year}, month {month}, day {day} · led by {leader}", "overview.population": "Population", "overview.hired": "{count} hired staff", "overview.treasury": "Treasury", "overview.wages": "Wages {amount}/month", "overview.food": "Food", "overview.foodEachMonth": "{food}/{demand} each month", "overview.spiritFood": "Spirit food", "overview.spiritField": "Spirit field Lv. {level}/5", "overview.martialPeak": "Martial peak", "overview.immortalPeak": "Immortal peak", "overview.noOne": "None yet", "overview.cultivators": "{count} cultivators", "overview.vitality": "Family vitality", "overview.current": "CURRENT STATE", "overview.foodStore": "Food reserves", "overview.housing": "Housing capacity", "overview.visibility": "Immortal visibility", "overview.pressure": "Threat", "overview.guardian": "Guardians", "overview.deficit": "Deficit", "overview.attention": "Matters needing attention", "overview.alerts": "ALERTS & OPPORTUNITIES", "overview.stable": "The family is operating steadily.", "overview.foodCritical": "Critical food reserves", "overview.foodCriticalBody": "Only {months} months of food remain.", "overview.foodLow": "Food reserves below target", "overview.foodLowBody": "{months} months of reserves remain.", "overview.defenseLow": "Immortal defense is insufficient", "overview.defenseLowBody": "Threat {threat}, guardians {power} — deficit {deficit}.", "overview.housingFull": "Housing is full", "overview.housingFullBody": "{population}/{capacity} places are occupied.", "overview.pillar": "Pillar", "overview.path": "Immortal path", "overview.governance": "Governance", "overview.martial": "MARTIAL PATH", "overview.cultivation": "CULTIVATION", "overview.delegate": "DELEGATION", "overview.noFighter": "No martial artist yet.", "overview.noCultivator": "No one has entered cultivation yet.", "overview.mode": "Mode", "overview.strategy": "Strategy", "overview.recentDecisions": "Recent decisions", "overview.explain": "AUTONOMY EXPLANATION", "overview.noDecisions": "No autonomous decisions yet.", "overview.latestReport": "LATEST REPORT",
  "members.kicker": "FAMILY REGISTER", "members.title": "Members", "members.count": "{count} people", "members.search": "Search name or ID…", "members.all": "All living people", "members.clan": "Clan members", "members.servants": "Hired staff", "members.fighters": "Martial artists", "members.cultivators": "Cultivators", "members.character": "Character", "members.age": "Age", "members.realm": "Realm", "members.stats": "Mind / Health / Martial", "members.duty": "Duty", "members.detail": "Details", "members.hint": "The list is virtualized so it remains smooth even with hundreds of family members.",
  "economy.kicker": "INCOME & WORKFORCE", "economy.title": "Economy", "economy.workforce": "Workforce allocation", "economy.mortals": "MORTALS", "economy.unassigned": "Household", "economy.hired": "Hired staff", "economy.contract": "CONTRACTS", "economy.servantPrice": "Servant · price", "economy.hire": "Hire", "economy.retainer": "Martial retainer", "economy.sign": "Sign contract", "economy.peopleHired": "{count} hired people", "economy.wages": "{amount} monthly wages",
  "martial.kicker": "MARTIAL LINEAGE", "martial.title": "Martial path", "martial.fighters": "{count} martial artists", "martial.currentPeak": "Current peak", "martial.historicPeak": "Historic peak", "martial.hall": "Martial hall", "martial.manuals": "Manuals", "martial.leaders": "Leading experts", "martial.ranking": "RANKING", "martial.library": "Martial library", "martial.active": "Active pursuits", "martial.activities": "SECLUSION & JOURNEYS", "martial.noActivity": "No long-running martial activity.",
  "governance.manual": "Manual", "governance.assisted": "Assisted", "governance.full_autonomy": "Full autonomy", "strategy.survival": "Survival", "strategy.prosperity": "Commerce", "strategy.education": "Education", "strategy.martial": "Martial readiness", "affiliation.clan": "At home", "affiliation.sect": "Sect", "gender.male": "Male", "gender.female": "Female", "servant": "Servant", "retainer": "Martial retainer", "details": "Details", "unassigned": "Household", "none": "—", "notEntered": "Not yet initiated",
};

const packs: Record<Locale, Messages> = { vi, en };
let activeLocale: Locale = "vi";

export function getLocale(): Locale { return activeLocale; }
export function setLocale(locale: Locale): void { activeLocale = locale; localStorage.setItem(LOCALE_STORAGE_KEY, locale); }
export function loadLocale(): Locale {
  const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
  activeLocale = saved === "en" ? "en" : "vi";
  return activeLocale;
}

export function t(key: string, values: Record<string, string | number> = {}): string {
  const message = packs[activeLocale][key] ?? vi[key] ?? key;
  return message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
}

export function formatNumber(value: number, digits = 1): string {
  return Number(value.toFixed(digits)).toLocaleString(activeLocale === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: digits });
}

const martialRanks: Record<Locale, Record<MartialRank, string>> = {
  vi: { ordinary: "Người thường", body_tempering: "Luyện Thân", bone_strengthening: "Cường Cốt", strongman: "Tráng Sĩ", hero: "Hào Kiệt", national_champion: "Quốc Sĩ", grandmaster: "Tông Sư", great_grandmaster: "Đại Tông Sư", martial_saint: "Võ Thánh", human_immortal: "Nhân Tiên" },
  en: { ordinary: "Ordinary", body_tempering: "Body Tempering", bone_strengthening: "Bone Strengthening", strongman: "Strongman", hero: "Hero", national_champion: "National Champion", grandmaster: "Grandmaster", great_grandmaster: "Great Grandmaster", martial_saint: "Martial Saint", human_immortal: "Human Immortal" },
};
const occupations: Record<Locale, Record<Occupation, string>> = {
  vi: { farmer: "Nông vụ", teacher: "Gia sư", trader: "Thương vụ", scholar: "Học giả", physician: "Dược sư", trainer: "Võ sư", artisan: "Thợ công", cultivator: "Võ bị" },
  en: { farmer: "Farmer", teacher: "Tutor", trader: "Trader", scholar: "Scholar", physician: "Physician", trainer: "Martial instructor", artisan: "Artisan", cultivator: "Cultivator" },
};
const duties: Record<Locale, Record<CultivationDuty, string>> = {
  vi: { cultivate: "Chuyên tu", guard: "Trấn thủ", teach: "Truyền pháp", spirit_farming: "Chăm linh điền", sect_service: "Phụng sự tông môn", conceal: "Ẩn khí" },
  en: { cultivate: "Cultivate", guard: "Guard", teach: "Teach", spirit_farming: "Tend spirit fields", sect_service: "Serve sect", conceal: "Conceal aura" },
};
const projects: Record<Locale, Record<FamilyProjectId, string>> = {
  vi: { farmland: "Ruộng đất", caravan: "Thương đội", academy: "Học đường", training_ground: "Võ trường", martial_hall: "Võ đường", housing: "Nhà ở", clinic: "Dược phòng" },
  en: { farmland: "Farmland", caravan: "Caravan", academy: "Academy", training_ground: "Training grounds", martial_hall: "Martial hall", housing: "Housing", clinic: "Clinic" },
};

export const martialRankName = (rank: MartialRank) => martialRanks[activeLocale][rank];
export const occupationName = (occupation: Occupation) => occupations[activeLocale][occupation];
export const dutyName = (duty: CultivationDuty) => duties[activeLocale][duty];
export const projectName = (project: FamilyProjectId) => projects[activeLocale][project];
export function cultivationLabel(realm: "mortal" | "awakening" | "qi_sensing" | "qi_refining" | "foundation_establishment" | undefined, layer?: number): string {
  if (!realm) return activeLocale === "vi" ? "Phàm nhân" : "Mortal";
  if (realm === "awakening") return activeLocale === "vi" ? "Khai linh" : "Spirit Awakening";
  if (realm === "qi_sensing") return activeLocale === "vi" ? "Dẫn Khí" : "Qi Sensing";
  if (realm === "foundation_establishment") return activeLocale === "vi" ? "Trúc Cơ" : "Foundation Establishment";
  return activeLocale === "vi" ? `Luyện Khí tầng ${layer}` : `Qi Refining · Layer ${layer}`;
}
