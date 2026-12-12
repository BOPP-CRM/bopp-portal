import type { PortalMePartner } from "@/services/auth/types";
import type {
  BroadcastBubble,
  BroadcastFilters,
  BroadcastReward,
  BroadcastState,
  DefaultRewardCta,
  DefaultRewardCtaMap,
} from "@/services/broadcasts/types";

export const ACCENT_PRESETS = [
  "#E85D04",
  "#D3966C",
  "#1F2937",
  "#0EA5E9",
  "#16A34A",
  "#DC2626",
  "#7C3AED",
  "#DB2777",
] as const;

export const HERO_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const HERO_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

export type RewardMode = "none" | "coupon" | "points";

/**
 * Broadcast readiness matches backend token gate.
 * Never use `line_messaging_enabled` — admins often only paste the Channel Access Token.
 */
export function partnerCanBroadcast(
  partner?: Pick<
    PortalMePartner,
    "can_broadcast" | "has_line_channel_access_token" | "line_messaging_enabled"
  > | null,
): boolean {
  if (!partner) return false;
  if (partner.can_broadcast === true) return true;
  if (partner.has_line_channel_access_token === true) return true;
  return false;
}

export function normalizeRewardCta(
  value: DefaultRewardCta | false | null | undefined,
): DefaultRewardCta | null {
  if (!value || typeof value !== "object") return null;
  const cta_url = value.cta_url?.trim() || "";
  const cta_label = value.cta_label?.trim() || "";
  if (!cta_url) return null;
  return {
    cta_label: cta_label || "ดูรายละเอียด",
    cta_url,
    reward_type: value.reward_type,
  };
}

export function pickDefaultRewardCta(
  map: DefaultRewardCtaMap | null | undefined,
  mode: RewardMode,
): DefaultRewardCta | null {
  if (!map || mode === "none") return null;
  return normalizeRewardCta(mode === "coupon" ? map.coupon : map.points);
}

export function rewardCtaHint(mode: RewardMode): string | null {
  if (mode === "coupon") return "ลิงก์อัตโนมัติไปหน้าคูปองของฉัน";
  if (mode === "points") return "ลิงก์อัตโนมัติไปหน้า Point ของฉัน";
  return null;
}

export type BubbleTemplateId =
  | "promo"
  | "coupon"
  | "points"
  | "short";

export type BubbleTemplate = {
  id: BubbleTemplateId;
  label: string;
  description: string;
  rewardMode: RewardMode;
  messageType: "bubble" | "text";
  name: string;
  bubble: Partial<BroadcastBubble>;
  messageText?: string;
};

export const BUBBLE_TEMPLATES: BubbleTemplate[] = [
  {
    id: "promo",
    label: "โปรโมชั่น / ข่าวสาร",
    description: "ประกาศข่าวสารหรือโปรโมชั่นทั่วไป",
    rewardMode: "none",
    messageType: "bubble",
    name: "โปรโมชั่น",
    bubble: {
      title: "โปรโมชั่นพิเศษสำหรับคุณ",
      body: "ดูรายละเอียดและสิทธิพิเศษได้ที่นี่",
      cta_label: "ดูรายละเอียด",
      cta_url: "",
      accent_color: "#E85D04",
    },
  },
  {
    id: "coupon",
    label: "แจกคูปองพิเศษ",
    description: "แจก Coupon พร้อมลิงก์ไปหน้าคูปอง",
    rewardMode: "coupon",
    messageType: "bubble",
    name: "แจกคูปอง",
    bubble: {
      title: "คุณได้รับคูปองพิเศษ!",
      body: "กดปุ่มด้านล่างเพื่อดูคูปองในบัญชีของคุณ",
      cta_label: "ดูคูปองของฉัน",
      cta_url: "",
      accent_color: "#DC2626",
    },
  },
  {
    id: "points",
    label: "แจก Point พิเศษ",
    description: "แจก Point พร้อมลิงก์ไปประวัติ Point",
    rewardMode: "points",
    messageType: "bubble",
    name: "แจก Point",
    bubble: {
      title: "คุณได้รับ Point พิเศษ!",
      body: "สะสม Point เพื่อแลกของรางวัลได้ทันที",
      cta_label: "ดู Point ของฉัน",
      cta_url: "",
      accent_color: "#0EA5E9",
    },
  },
  {
    id: "short",
    label: "ข้อความสั้น",
    description: "ข้อความสั้น ๆ ไม่มีปุ่มหรือรูป",
    rewardMode: "none",
    messageType: "bubble",
    name: "ข้อความสั้น",
    bubble: {
      title: "สวัสดีจากเรา",
      body: "",
      cta_label: "",
      cta_url: "",
      accent_color: "#1F2937",
    },
  },
];

export const INACTIVE_DAY_PRESETS = [
  { value: 7, label: "ไม่ได้ใช้งานเกิน 7 วัน" },
  { value: 30, label: "ไม่ได้ใช้งานเกิน 30 วัน" },
  { value: 60, label: "ไม่ได้ใช้งานเกิน 60 วัน" },
  { value: 90, label: "ไม่ได้ใช้งานเกิน 90 วัน" },
] as const;

export const BIRTH_MONTH_OPTIONS = [
  { value: 0, label: "ทุกเดือน" },
  { value: 1, label: "มกราคม" },
  { value: 2, label: "กุมภาพันธ์" },
  { value: 3, label: "มีนาคม" },
  { value: 4, label: "เมษายน" },
  { value: 5, label: "พฤษภาคม" },
  { value: 6, label: "มิถุนายน" },
  { value: 7, label: "กรกฎาคม" },
  { value: 8, label: "สิงหาคม" },
  { value: 9, label: "กันยายน" },
  { value: 10, label: "ตุลาคม" },
  { value: 11, label: "พฤศจิกายน" },
  { value: 12, label: "ธันวาคม" },
] as const;

export const GENDER_OPTIONS = [
  { value: "any", label: "ทุกเพศ" },
  { value: "M", label: "ชาย (M)" },
  { value: "F", label: "หญิง (F)" },
  { value: "O", label: "อื่นๆ (O)" },
] as const;

export const VERIFIED_OPTIONS = [
  { value: "any", label: "ทั้งหมด" },
  { value: "yes", label: "ยืนยันแล้ว" },
  { value: "no", label: "ยังไม่ยืนยัน" },
] as const;

export type BroadcastComposerState = {
  name: string;
  messageType: "bubble" | "text";
  messageText: string;
  bubble: BroadcastBubble;
  rewardMode: RewardMode;
  couponId: number;
  pointValue: string;
  pointCurrencyId: number;
  pointNote: string;
  dryRun: boolean;
  sendLine: boolean;
  filters: BroadcastFiltersForm;
};

export type BroadcastFiltersForm = {
  inactiveDays: number;
  lastActiveFrom: string;
  lastActiveTo: string;
  tierIds: number[];
  gender: string;
  phoneVerified: "any" | "yes" | "no";
  emailVerified: "any" | "yes" | "no";
  birthMonth: number;
  ageMin: string;
  ageMax: string;
  signupFrom: string;
  signupTo: string;
  pointsCurrencyId: number;
  pointsMin: string;
  pointsMax: string;
};

export function createDefaultBubble(_partnerName?: string): BroadcastBubble {
  return {
    // Keep header empty by default — no partner-name / brand prefill.
    header_text: "",
    accent_color: "#E85D04",
    // Hero is optional — leave unset until the admin uploads one.
    title: "",
    body: "",
    cta_label: "เปิดเลย",
    cta_url: "",
    alt_text: "",
  };
}

export function createDefaultFiltersForm(): BroadcastFiltersForm {
  return {
    inactiveDays: 0,
    lastActiveFrom: "",
    lastActiveTo: "",
    tierIds: [],
    gender: "any",
    phoneVerified: "any",
    emailVerified: "any",
    birthMonth: 0,
    ageMin: "",
    ageMax: "",
    signupFrom: "",
    signupTo: "",
    pointsCurrencyId: 0,
    pointsMin: "",
    pointsMax: "",
  };
}

export function createDefaultComposerState(
  partnerName?: string,
): BroadcastComposerState {
  return {
    name: "",
    messageType: "bubble",
    messageText: "",
    bubble: createDefaultBubble(partnerName),
    rewardMode: "none",
    couponId: 0,
    pointValue: "",
    pointCurrencyId: 0,
    pointNote: "",
    dryRun: false,
    sendLine: true,
    filters: createDefaultFiltersForm(),
  };
}

function toApiDatetime(localValue: string, endOfDay = false): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  if (trimmed.includes("T")) {
    const [datePart, timePart = "00:00"] = trimmed.split("T");
    const normalizedTime = timePart.length === 5 ? `${timePart}:00` : timePart;
    return `${datePart} ${normalizedTime}`;
  }
  return endOfDay ? `${trimmed} 23:59:59` : `${trimmed} 00:00:00`;
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function buildApiFilters(
  form: BroadcastFiltersForm,
  memberIds?: number[],
): BroadcastFilters {
  const filters: BroadcastFilters = {
    gender: form.gender || "any",
    email_verified: form.emailVerified,
    phone_verified: form.phoneVerified,
  };

  if (form.tierIds.length > 0) {
    filters.tier_ids = form.tierIds;
  }

  if (form.inactiveDays > 0) {
    filters.inactive_days = form.inactiveDays;
  } else {
    filters.last_active_from = toApiDatetime(form.lastActiveFrom);
    filters.last_active_to = toApiDatetime(form.lastActiveTo, true);
  }

  if (form.birthMonth > 0) {
    filters.birth_month = form.birthMonth;
  }

  filters.age_min = parseOptionalNumber(form.ageMin);
  filters.age_max = parseOptionalNumber(form.ageMax);
  filters.signup_from = toApiDatetime(form.signupFrom);
  filters.signup_to = toApiDatetime(form.signupTo, true);

  if (form.pointsCurrencyId > 0) {
    filters.points_currency_id = form.pointsCurrencyId;
    filters.points_min = parseOptionalNumber(form.pointsMin);
    filters.points_max = parseOptionalNumber(form.pointsMax);
  }

  if (memberIds && memberIds.length > 0) {
    filters.member_ids = memberIds;
  }

  return filters;
}

export function buildRewardPayload(
  state: BroadcastComposerState,
): BroadcastReward | null {
  if (state.rewardMode === "coupon" && state.couponId > 0) {
    return { type: "coupon", coupon_id: state.couponId };
  }
  if (state.rewardMode === "points") {
    const value = Number(state.pointValue);
    if (value > 0 && state.pointCurrencyId > 0) {
      return {
        type: "points",
        value,
        currency_id: state.pointCurrencyId,
        note: state.pointNote.trim() || undefined,
      };
    }
  }
  return null;
}

export function buildBubblePayload(bubble: BroadcastBubble): BroadcastBubble {
  const title = bubble.title?.trim() || "";
  const heroImageUrl = bubble.hero_image_url?.trim() || "";
  const payload: BroadcastBubble = {
    header_text: bubble.header_text?.trim() || undefined,
    accent_color: bubble.accent_color?.trim() || undefined,
    title: title || undefined,
    body: bubble.body?.trim() || undefined,
    cta_label: bubble.cta_label?.trim() || undefined,
    cta_url: bubble.cta_url?.trim() || undefined,
    alt_text: bubble.alt_text?.trim() || title || undefined,
  };
  // Omit hero_image_url entirely when empty so bopp-odoo does not validate "".
  if (heroImageUrl) {
    payload.hero_image_url = heroImageUrl;
  }
  return payload;
}

/** True when a non-empty hero URL is present and does not start with https://. */
export function isInvalidHeroImageUrl(value?: string | null): boolean {
  const trimmed = value?.trim() || "";
  return Boolean(trimmed) && !trimmed.startsWith("https://");
}

/**
 * Strip decorative reward emojis so Live Preview matches real LINE Flex text
 * (bopp-odoo build_reward_highlight no longer prefixes 🎁 / ✨).
 */
export function stripRewardDecorations(label?: string | null): string {
  if (!label) return "";
  return label.replace(/^[🎁✨]\s*/u, "").trim();
}

/** Match bopp-odoo build_reward_highlight coupon line (no emoji). */
export function formatCouponRewardLabel(
  name: string,
  value?: number | null,
  currencyName?: string | null,
): string {
  const trimmedName = name.trim();
  if (!trimmedName) return "";
  if (value && value > 0) {
    const currency = currencyName?.trim() || "";
    const suffix = currency ? ` (${value} ${currency})` : ` (${value})`;
    return `${trimmedName}${suffix}`;
  }
  return trimmedName;
}

/** Match bopp-odoo build_reward_highlight points line (no emoji). */
export function formatPointsRewardLabel(
  value: string | number,
  currencyName?: string | null,
): string {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return "";
  const currency = currencyName?.trim() || "Points";
  return `+${amount} ${currency}`;
}

export function broadcastStateLabel(state: BroadcastState | string): string {
  switch (state) {
    case "draft":
      return "Draft";
    case "pending":
      return "Pending";
    case "running":
      return "Running";
    case "done":
      return "Done";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    default:
      return state;
  }
}

export function broadcastStateClassName(state: BroadcastState | string): string {
  switch (state) {
    case "pending":
      return "bg-brown-yellow-5 text-brown-100";
    case "running":
      return "bg-sky-50 text-sky-700";
    case "done":
      return "bg-emerald-50 text-emerald-700";
    case "failed":
      return "bg-red-50 text-red-100";
    case "cancelled":
      return "bg-gray-10 text-gray-100";
    default:
      return "bg-gray-10 text-gray-100";
  }
}

export const inputClassName =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brown-100";

export const labelClassName = "mb-2 block text-sm font-medium text-defualt-text";
