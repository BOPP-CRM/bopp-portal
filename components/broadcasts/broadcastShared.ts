import type { PortalMePartner } from "@/services/auth/types";
import type {
  BroadcastBubble,
  BroadcastFilterSummary,
  BroadcastFilters,
  BroadcastReward,
  BroadcastRewardSummary,
  BroadcastState,
  DefaultRewardCta,
  DefaultRewardCtaMap,
  PortalBroadcast,
} from "@/services/broadcasts/types";
import {
  getDefaultScheduledLocalTime,
  getThaiDatetimeLocalValue,
  toBangkokIsoDateTime,
  toDatetimeLocalValue,
} from "@/utils/datetime";

export { MAX_SCHEDULED_TIMES } from "@/utils/datetime";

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

/** Short Thai month labels for condition rows / chips (ม.ค.–ธ.ค.). */
export const BIRTH_MONTH_SHORT_OPTIONS = [
  { value: 1, label: "ม.ค." },
  { value: 2, label: "ก.พ." },
  { value: 3, label: "มี.ค." },
  { value: 4, label: "เม.ย." },
  { value: 5, label: "พ.ค." },
  { value: 6, label: "มิ.ย." },
  { value: 7, label: "ก.ค." },
  { value: 8, label: "ส.ค." },
  { value: 9, label: "ก.ย." },
  { value: 10, label: "ต.ค." },
  { value: 11, label: "พ.ย." },
  { value: 12, label: "ธ.ค." },
] as const;

export const GENDER_OPTIONS = [
  { value: "any", label: "ทุกเพศ" },
  { value: "M", label: "ชาย (M)" },
  { value: "F", label: "หญิง (F)" },
  { value: "O", label: "อื่นๆ (O)" },
] as const;

export const GENDER_CONDITION_OPTIONS = [
  { value: "M", label: "ชาย" },
  { value: "F", label: "หญิง" },
  { value: "O", label: "อื่นๆ" },
] as const;

export const VERIFIED_OPTIONS = [
  { value: "any", label: "ทั้งหมด" },
  { value: "yes", label: "ยืนยันแล้ว" },
  { value: "no", label: "ยังไม่ยืนยัน" },
] as const;

export const VERIFIED_CONDITION_OPTIONS = [
  { value: "yes", label: "ยืนยันแล้ว" },
  { value: "no", label: "ยังไม่ยืนยัน" },
] as const;

export type ExtraConditionKey =
  | "points"
  | "birthMonth"
  | "age"
  | "gender"
  | "signup"
  | "phoneVerified"
  | "emailVerified";

export const EXTRA_CONDITION_OPTIONS: {
  key: ExtraConditionKey;
  label: string;
}[] = [
  { key: "points", label: "แต้มสะสม" },
  { key: "birthMonth", label: "เดือนเกิด" },
  { key: "age", label: "อายุ" },
  { key: "gender", label: "เพศ" },
  { key: "signup", label: "วันที่สมัคร" },
  { key: "phoneVerified", label: "ยืนยันเบอร์โทร" },
  { key: "emailVerified", label: "ยืนยันอีเมล" },
];

export type RangeOperator = "min" | "max" | "between";
export type DateOperator = "from" | "to" | "between";

export const RANGE_OPERATOR_OPTIONS: {
  value: RangeOperator;
  label: string;
  symbol: string;
}[] = [
  { value: "min", label: "อย่างน้อย (≥)", symbol: "≥" },
  { value: "max", label: "ไม่เกิน (≤)", symbol: "≤" },
  { value: "between", label: "ระหว่าง", symbol: "–" },
];

export const DATE_OPERATOR_OPTIONS: {
  value: DateOperator;
  label: string;
}[] = [
  { value: "from", label: "ตั้งแต่" },
  { value: "to", label: "ถึง" },
  { value: "between", label: "ระหว่าง" },
];

export type FilterSummaryChip = {
  id: string;
  label: string;
};

function genderLabel(gender: string): string {
  const label = genderDisplayLabel(gender);
  return label === "-" ? gender : label;
}

function verifiedLabel(value: "yes" | "no"): string {
  return (
    VERIFIED_CONDITION_OPTIONS.find((option) => option.value === value)
      ?.label ?? value
  );
}

function hasNumericValue(value: string): boolean {
  return value.trim() !== "" && Number.isFinite(Number(value));
}

/** True when Point condition has a currency and at least one bound. */
export function hasActivePointsFilter(form: BroadcastFiltersForm): boolean {
  return (
    form.pointsCurrencyId > 0 &&
    (hasNumericValue(form.pointsMin) || hasNumericValue(form.pointsMax))
  );
}

/** True when an extra condition row currently has a meaningful filter value. */
export function extraConditionHasValue(
  form: BroadcastFiltersForm,
  key: ExtraConditionKey,
): boolean {
  switch (key) {
    case "points":
      return (
        form.pointsCurrencyId > 0 ||
        form.pointsMin.trim() !== "" ||
        form.pointsMax.trim() !== ""
      );
    case "birthMonth":
      return form.birthMonth > 0;
    case "age":
      return form.ageMin.trim() !== "" || form.ageMax.trim() !== "";
    case "gender":
      return form.gender !== "any";
    case "signup":
      return Boolean(form.signupFrom || form.signupTo);
    case "phoneVerified":
      return form.phoneVerified !== "any";
    case "emailVerified":
      return form.emailVerified !== "any";
    default:
      return false;
  }
}

/** Extra condition keys that currently affect the audience filter. */
export function getActiveExtraConditions(
  form: BroadcastFiltersForm,
): ExtraConditionKey[] {
  return EXTRA_CONDITION_OPTIONS.map((option) => option.key).filter((key) =>
    extraConditionHasValue(form, key),
  );
}

export function birthMonthShortLabel(month: number): string {
  return (
    BIRTH_MONTH_SHORT_OPTIONS.find((option) => option.value === month)?.label ??
    String(month)
  );
}

export function birthMonthFullLabel(month: number): string {
  return (
    BIRTH_MONTH_OPTIONS.find((option) => option.value === month)?.label ??
    String(month)
  );
}

export function genderDisplayLabel(gender: string | false | null | undefined): string {
  if (!gender) return "-";
  const normalized = String(gender).trim();
  if (!normalized) return "-";
  const mapped = GENDER_CONDITION_OPTIONS.find(
    (option) =>
      option.value === normalized ||
      option.label === normalized ||
      option.value.toLowerCase() === normalized.toLowerCase(),
  );
  if (mapped) return mapped.label;
  if (normalized === "male" || normalized === "ชาย") return "ชาย";
  if (normalized === "female" || normalized === "หญิง") return "หญิง";
  if (
    normalized === "other" ||
    normalized === "อื่นๆ" ||
    normalized === "อื่น ๆ"
  ) {
    return "อื่นๆ";
  }
  return "-";
}

export function verifiedDisplayLabel(
  value: boolean | number | "yes" | "no" | string | null | undefined,
): "ยืนยันแล้ว" | "ยังไม่ยืนยัน" | null {
  if (value === true || value === "yes" || value === "true" || value === 1) {
    return "ยืนยันแล้ว";
  }
  if (value === false || value === "no" || value === "false" || value === 0) {
    return "ยังไม่ยืนยัน";
  }
  return null;
}

export function inferRangeOperator(
  minValue: string,
  maxValue: string,
): RangeOperator {
  const hasMin = minValue.trim() !== "";
  const hasMax = maxValue.trim() !== "";
  if (hasMin && hasMax) return "between";
  if (hasMax && !hasMin) return "max";
  return "min";
}

export function inferDateOperator(
  fromValue: string,
  toValue: string,
): DateOperator {
  const hasFrom = fromValue.trim() !== "";
  const hasTo = toValue.trim() !== "";
  if (hasFrom && hasTo) return "between";
  if (hasTo && !hasFrom) return "to";
  return "from";
}

export function clearExtraCondition(
  form: BroadcastFiltersForm,
  key: ExtraConditionKey,
): BroadcastFiltersForm {
  switch (key) {
    case "points":
      return {
        ...form,
        pointsCurrencyId: 0,
        pointsMin: "",
        pointsMax: "",
      };
    case "birthMonth":
      return { ...form, birthMonth: 0 };
    case "age":
      return { ...form, ageMin: "", ageMax: "" };
    case "gender":
      return { ...form, gender: "any" };
    case "signup":
      return { ...form, signupFrom: "", signupTo: "" };
    case "phoneVerified":
      return { ...form, phoneVerified: "any" };
    case "emailVerified":
      return { ...form, emailVerified: "any" };
    default:
      return form;
  }
}

export function clearFilterChip(
  form: BroadcastFiltersForm,
  chipId: string,
): BroadcastFiltersForm {
  if (chipId === "inactive") {
    return {
      ...form,
      inactiveDays: 0,
      lastActiveFrom: "",
      lastActiveTo: "",
    };
  }
  if (chipId === "tier" || chipId.startsWith("tier:")) {
    // Category-level clear: remove every selected Tier (OR group).
    return {
      ...form,
      tierIds: [],
    };
  }
  if (chipId.startsWith("extra:")) {
    return clearExtraCondition(
      form,
      chipId.slice("extra:".length) as ExtraConditionKey,
    );
  }
  return form;
}

type ChipContext = {
  tiers: { id: number; name: string }[];
  currencies: { id: number; name: string }[];
};

/**
 * Compact removable summary chips for any active audience filter
 * (Last active, Tier, or extra conditions with a value).
 */
export function buildFilterSummaryChips(
  form: BroadcastFiltersForm,
  context: ChipContext,
): FilterSummaryChip[] {
  const chips: FilterSummaryChip[] = [];

  if (form.inactiveDays > 0) {
    chips.push({
      id: "inactive",
      label: `ไม่ได้ใช้งานเกิน ${form.inactiveDays} วัน`,
    });
  } else if (form.lastActiveFrom || form.lastActiveTo) {
    const from = form.lastActiveFrom || "…";
    const to = form.lastActiveTo || "…";
    chips.push({
      id: "inactive",
      label: `Last active: ${from} → ${to}`,
    });
  }

  if (form.tierIds.length > 0) {
    const tierNames = form.tierIds.map((tierId) => {
      const tier = context.tiers.find((item) => item.id === tierId);
      return tier?.name ?? String(tierId);
    });
    chips.push({
      id: "tier",
      label: `Tier: ${tierNames.join(" หรือ ")}`,
    });
  }

  if (hasActivePointsFilter(form)) {
    const currency =
      context.currencies.find((item) => item.id === form.pointsCurrencyId)
        ?.name ?? "Point";
    const hasMin = hasNumericValue(form.pointsMin);
    const hasMax = hasNumericValue(form.pointsMax);
    let label = currency;
    if (hasMin && hasMax) {
      label = `${currency} ${form.pointsMin}–${form.pointsMax}`;
    } else if (hasMin) {
      label = `${currency} ≥ ${form.pointsMin}`;
    } else if (hasMax) {
      label = `${currency} ≤ ${form.pointsMax}`;
    }
    chips.push({ id: "extra:points", label });
  }

  if (form.birthMonth > 0) {
    chips.push({
      id: "extra:birthMonth",
      label: `เดือนเกิด: ${birthMonthShortLabel(form.birthMonth)}`,
    });
  }

  if (form.ageMin.trim() || form.ageMax.trim()) {
    const hasMin = form.ageMin.trim() !== "";
    const hasMax = form.ageMax.trim() !== "";
    let label = "อายุ";
    if (hasMin && hasMax) {
      label = `อายุ ${form.ageMin}–${form.ageMax}`;
    } else if (hasMin) {
      label = `อายุ ≥ ${form.ageMin}`;
    } else {
      label = `อายุ ≤ ${form.ageMax}`;
    }
    chips.push({ id: "extra:age", label });
  }

  if (form.gender && form.gender !== "any") {
    chips.push({
      id: "extra:gender",
      label: `เพศ: ${genderLabel(form.gender)}`,
    });
  }

  if (form.signupFrom || form.signupTo) {
    const hasFrom = Boolean(form.signupFrom);
    const hasTo = Boolean(form.signupTo);
    let label = "วันที่สมัคร";
    if (hasFrom && hasTo) {
      label = `สมัคร ${form.signupFrom} → ${form.signupTo}`;
    } else if (hasFrom) {
      label = `สมัครตั้งแต่ ${form.signupFrom}`;
    } else {
      label = `สมัครถึง ${form.signupTo}`;
    }
    chips.push({ id: "extra:signup", label });
  }

  if (form.phoneVerified !== "any") {
    chips.push({
      id: "extra:phoneVerified",
      label: `ยืนยันเบอร์โทร: ${verifiedLabel(form.phoneVerified)}`,
    });
  }

  if (form.emailVerified !== "any") {
    chips.push({
      id: "extra:emailVerified",
      label: `ยืนยันอีเมล: ${verifiedLabel(form.emailVerified)}`,
    });
  }

  return chips;
}

export type BroadcastScheduleMode = "now" | "later";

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
  scheduleMode: BroadcastScheduleMode;
  /** Bangkok `datetime-local` values (`YYYY-MM-DDTHH:mm`) queued for later send. */
  scheduledLocalTimes: string[];
};

export type BroadcastWizardStep = "audience" | "message" | "schedule";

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
    scheduleMode: "now",
    scheduledLocalTimes: [],
  };
}

function apiDateToDateInput(value: string | false | null | undefined): string {
  if (!value) return "";
  const match = String(value)
    .trim()
    .match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? "";
}

function optionalNumberToString(value: number | false | null | undefined): string {
  if (value === false || value === null || value === undefined) return "";
  return String(value);
}

/** Rebuild filter form state from a saved broadcast filter summary (copy flow). */
export function filtersFormFromSummary(
  summary?: BroadcastFilterSummary | null,
): BroadcastFiltersForm {
  const form = createDefaultFiltersForm();
  if (!summary) return form;

  const inactiveDays =
    typeof summary.inactive_days === "number" ? summary.inactive_days : 0;
  form.inactiveDays = inactiveDays > 0 ? inactiveDays : 0;
  form.lastActiveFrom = apiDateToDateInput(summary.last_active_from);
  form.lastActiveTo = apiDateToDateInput(summary.last_active_to);
  form.tierIds = summary.tier_ids?.length
    ? [...summary.tier_ids]
    : summary.tiers?.map((tier) => tier.id) ?? [];
  form.gender = summary.gender || "any";
  form.phoneVerified =
    summary.phone_verified === "yes" || summary.phone_verified === "no"
      ? summary.phone_verified
      : "any";
  form.emailVerified =
    summary.email_verified === "yes" || summary.email_verified === "no"
      ? summary.email_verified
      : "any";
  form.birthMonth =
    typeof summary.birth_month === "number" ? summary.birth_month : 0;
  form.ageMin = optionalNumberToString(summary.age_min);
  form.ageMax = optionalNumberToString(summary.age_max);
  form.signupFrom = apiDateToDateInput(summary.signup_from);
  form.signupTo = apiDateToDateInput(summary.signup_to);
  form.pointsCurrencyId =
    typeof summary.points_currency_id === "number"
      ? summary.points_currency_id
      : 0;
  form.pointsMin = optionalNumberToString(summary.points_min);
  form.pointsMax = optionalNumberToString(summary.points_max);
  return form;
}

function rewardFromSummary(
  reward: BroadcastRewardSummary | false | undefined,
  broadcast: PortalBroadcast,
): Pick<
  BroadcastComposerState,
  "rewardMode" | "couponId" | "pointValue" | "pointCurrencyId" | "pointNote"
> {
  if (reward && typeof reward === "object") {
    if (reward.type === "coupon") {
      return {
        rewardMode: "coupon",
        couponId: reward.coupon.id,
        pointValue: "",
        pointCurrencyId: 0,
        pointNote: "",
      };
    }
    if (reward.type === "points") {
      return {
        rewardMode: "points",
        couponId: 0,
        pointValue: String(reward.points.value ?? ""),
        pointCurrencyId:
          typeof reward.points.currency_id === "number"
            ? reward.points.currency_id
            : 0,
        pointNote:
          typeof reward.points.note === "string" ? reward.points.note : "",
      };
    }
  }
  if (broadcast.include_coupon && broadcast.coupon) {
    return {
      rewardMode: "coupon",
      couponId: broadcast.coupon.id,
      pointValue: "",
      pointCurrencyId: 0,
      pointNote: "",
    };
  }
  return {
    rewardMode: "none",
    couponId: 0,
    pointValue: "",
    pointCurrencyId: 0,
    pointNote: "",
  };
}

/** Prefill composer from an existing campaign (คัดลอกตั้งเวลาใหม่). */
export function composerStateFromBroadcast(
  broadcast: PortalBroadcast,
  partnerName?: string,
): BroadcastComposerState {
  const bubble =
    broadcast.bubble && typeof broadcast.bubble === "object"
      ? { ...createDefaultBubble(partnerName), ...broadcast.bubble }
      : createDefaultBubble(partnerName);
  const messageType =
    broadcast.message_type === "text" ? "text" : "bubble";
  const rewardFields = rewardFromSummary(broadcast.reward, broadcast);

  return {
    ...createDefaultComposerState(partnerName),
    name: broadcast.name || "",
    messageType,
    messageText:
      typeof broadcast.message_text === "string" ? broadcast.message_text : "",
    bubble,
    dryRun: Boolean(broadcast.dry_run),
    sendLine: broadcast.send_line !== false,
    filters: filtersFormFromSummary(broadcast.filters),
    scheduleMode: "later",
    scheduledLocalTimes: [getDefaultScheduledLocalTime()],
    ...rewardFields,
  };
}

export function isScheduledBroadcast(broadcast: PortalBroadcast): boolean {
  if (broadcast.state === "scheduled") return true;
  if (!broadcast.scheduled_at) return false;
  return broadcast.state === "pending" || broadcast.state === "draft";
}

export function isSentBroadcast(broadcast: PortalBroadcast): boolean {
  return (
    broadcast.state === "done" ||
    broadcast.state === "sent" ||
    broadcast.state === "completed" ||
    broadcast.state === "running" ||
    broadcast.state === "failed" ||
    (broadcast.state === "pending" && !isScheduledBroadcast(broadcast))
  );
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

  // Only send points_* when the Point condition is active with a value.
  if (hasActivePointsFilter(form)) {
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

function parseFilledNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Step 1 (กลุ่มเป้าหมาย): valid by default; flag invalid ranges / numeric values
 * when filter fields are partially filled with bad data.
 */
export function getAudienceStepIssues(form: BroadcastFiltersForm): string[] {
  const issues: string[] = [];

  const pointsMin = parseFilledNumber(form.pointsMin);
  const pointsMax = parseFilledNumber(form.pointsMax);
  if (form.pointsMin.trim() && Number.isNaN(pointsMin as number)) {
    issues.push("ค่า Point ขั้นต่ำไม่ถูกต้อง");
  } else if (pointsMin !== null && !Number.isNaN(pointsMin) && pointsMin < 0) {
    issues.push("ค่า Point ขั้นต่ำต้องไม่ติดลบ");
  }
  if (form.pointsMax.trim() && Number.isNaN(pointsMax as number)) {
    issues.push("ค่า Point สูงสุดไม่ถูกต้อง");
  } else if (pointsMax !== null && !Number.isNaN(pointsMax) && pointsMax < 0) {
    issues.push("ค่า Point สูงสุดต้องไม่ติดลบ");
  }
  if (
    pointsMin !== null &&
    pointsMax !== null &&
    !Number.isNaN(pointsMin) &&
    !Number.isNaN(pointsMax) &&
    pointsMin > pointsMax
  ) {
    issues.push("ช่วง Point ไม่ถูกต้อง (จาก ต้องไม่มากกว่า ถึง)");
  }

  const ageMin = parseFilledNumber(form.ageMin);
  const ageMax = parseFilledNumber(form.ageMax);
  if (form.ageMin.trim() && Number.isNaN(ageMin as number)) {
    issues.push("อายุขั้นต่ำไม่ถูกต้อง");
  } else if (ageMin !== null && !Number.isNaN(ageMin) && ageMin < 0) {
    issues.push("อายุขั้นต่ำต้องไม่ติดลบ");
  }
  if (form.ageMax.trim() && Number.isNaN(ageMax as number)) {
    issues.push("อายุสูงสุดไม่ถูกต้อง");
  } else if (ageMax !== null && !Number.isNaN(ageMax) && ageMax < 0) {
    issues.push("อายุสูงสุดต้องไม่ติดลบ");
  }
  if (
    ageMin !== null &&
    ageMax !== null &&
    !Number.isNaN(ageMin) &&
    !Number.isNaN(ageMax) &&
    ageMin > ageMax
  ) {
    issues.push("ช่วงอายุไม่ถูกต้อง (จาก ต้องไม่มากกว่า ถึง)");
  }

  if (form.signupFrom && form.signupTo && form.signupFrom > form.signupTo) {
    issues.push("ช่วงวันที่สมัครไม่ถูกต้อง (จาก ต้องไม่มากกว่า ถึง)");
  }

  if (
    form.inactiveDays <= 0 &&
    form.lastActiveFrom &&
    form.lastActiveTo &&
    form.lastActiveFrom > form.lastActiveTo
  ) {
    issues.push("ช่วงวันใช้งานล่าสุดไม่ถูกต้อง (จาก ต้องไม่มากกว่า ถึง)");
  }

  return issues;
}

/** Step 2 (ข้อความ): Broadcast name, message/bubble content, reward fields. */
export function getMessageStepIssues(state: BroadcastComposerState): string[] {
  const issues: string[] = [];

  if (!state.name.trim()) {
    issues.push("กรุณาระบุชื่อ Broadcast");
  }

  if (state.messageType === "bubble") {
    if (!state.bubble.title?.trim()) {
      issues.push("กรุณาระบุ Title ของ Bubble");
    }
    const ctaUrl = state.bubble.cta_url?.trim() || "";
    if (ctaUrl && !ctaUrl.startsWith("https://")) {
      issues.push("CTA URL ต้องขึ้นต้นด้วย https://");
    }
    if (isInvalidHeroImageUrl(state.bubble.hero_image_url)) {
      issues.push("รูป Hero ต้องเป็น URL แบบ https");
    }
    if (state.bubble.cta_label?.trim() && !state.bubble.cta_url?.trim()) {
      issues.push(
        "กรุณาระบุ CTA URL เมื่อมีข้อความปุ่มกด หรือเลือกของรางวัลเพื่อใช้ลิงก์อัตโนมัติ",
      );
    }
  } else if (!state.messageText.trim()) {
    issues.push("กรุณาระบุข้อความ");
  }

  if (state.rewardMode === "coupon" && state.couponId <= 0) {
    issues.push("กรุณาเลือก Coupon");
  }
  if (state.rewardMode === "points") {
    const value = Number(state.pointValue);
    if (!value || value <= 0) {
      issues.push("กรุณาระบุจำนวน Point ที่ถูกต้อง");
    }
    if (state.pointCurrencyId <= 0) {
      issues.push("กรุณาเลือกสกุล Point");
    }
  }

  return issues;
}

/**
 * Step 3 (ส่งตอนไหน): "now" is always valid; "later" needs ≥1 valid future time.
 * Also flags empty rows, invalid formats, and duplicate times.
 */
export function getScheduleStepIssues(state: BroadcastComposerState): string[] {
  if (state.scheduleMode !== "later") return [];

  if (state.scheduledLocalTimes.length === 0) {
    return ["กรุณาเพิ่มเวลารอบส่งล่วงหน้าอย่างน้อย 1 รอบ"];
  }

  const hasEmpty = state.scheduledLocalTimes.some((value) => !value.trim());
  if (hasEmpty) {
    return ["กรุณาเลือกวันที่และเวลาให้ครบทุกรอบส่ง"];
  }

  const invalidFormat = state.scheduledLocalTimes.some(
    (value) => !toBangkokIsoDateTime(value),
  );
  if (invalidFormat) {
    return ["รูปแบบวันเวลาส่งล่วงหน้าไม่ถูกต้อง"];
  }

  const seen = new Set<string>();
  for (const value of state.scheduledLocalTimes) {
    if (seen.has(value)) {
      return ["มีรอบส่งที่เวลาซ้ำกัน กรุณาเลือกเวลาที่ไม่ซ้ำ"];
    }
    seen.add(value);
  }

  const nowLocal = getThaiDatetimeLocalValue();
  const hasFuture = state.scheduledLocalTimes.some((value) => value > nowLocal);
  if (!hasFuture) {
    return ["กรุณาเลือกเวลาส่งล่วงหน้าที่เป็นอนาคตอย่างน้อย 1 รอบ"];
  }

  return [];
}

/** Per-row schedule warnings for inline UI (past / duplicate). */
export function getScheduledTimeRowIssue(
  value: string,
  allValues: string[],
  index: number,
): string | null {
  if (!value.trim()) {
    return "กรุณาเลือกวันที่และเวลา";
  }
  if (!toBangkokIsoDateTime(value)) {
    return "รูปแบบวันเวลาไม่ถูกต้อง";
  }
  const nowLocal = getThaiDatetimeLocalValue();
  if (value <= nowLocal) {
    return "เวลานี้อยู่ในอดีตแล้ว";
  }
  const duplicateIndex = allValues.findIndex(
    (item, itemIndex) => itemIndex !== index && item === value,
  );
  if (duplicateIndex >= 0) {
    return `เวลาซ้ำกับรอบที่ ${duplicateIndex + 1}`;
  }
  return null;
}

export function getStepIssues(
  state: BroadcastComposerState,
  stepId: BroadcastWizardStep,
): string[] {
  switch (stepId) {
    case "audience":
      return getAudienceStepIssues(state.filters);
    case "message":
      return getMessageStepIssues(state);
    case "schedule":
      return getScheduleStepIssues(state);
    default:
      return [];
  }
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
    case "scheduled":
      return "รอส่ง";
    case "pending":
      return "Pending";
    case "running":
      return "Running";
    case "done":
    case "sent":
    case "completed":
      return "ส่งแล้ว";
    case "failed":
      return "Failed";
    case "cancelled":
      return "ยกเลิกแล้ว";
    default:
      return state;
  }
}

export function broadcastStateClassName(state: BroadcastState | string): string {
  switch (state) {
    case "scheduled":
      return "bg-amber-50 text-amber-800";
    case "pending":
      return "bg-brown-yellow-5 text-brown-100";
    case "running":
      return "bg-sky-50 text-sky-700";
    case "done":
    case "sent":
    case "completed":
      return "bg-emerald-50 text-emerald-700";
    case "failed":
      return "bg-red-50 text-red-100";
    case "cancelled":
      return "bg-gray-10 text-gray-100";
    default:
      return "bg-gray-10 text-gray-100";
  }
}

export function audienceSummaryFromBroadcast(
  broadcast: PortalBroadcast,
): string {
  const filters = broadcast.filters;
  if (!filters) return "ทุกสมาชิก";
  const parts: string[] = [];
  if (filters.member_ids && filters.member_ids.length > 0) {
    parts.push(`สมาชิก ${filters.member_ids.length} คน`);
  }
  if (filters.tiers && filters.tiers.length > 0) {
    parts.push(
      `Tier: ${filters.tiers.map((tier) => tier.name).join(" หรือ ")}`,
    );
  } else if (filters.tier_ids && filters.tier_ids.length > 0) {
    parts.push(`Tier × ${filters.tier_ids.length}`);
  }
  if (typeof filters.inactive_days === "number" && filters.inactive_days > 0) {
    parts.push(`ไม่ได้ใช้งานเกิน ${filters.inactive_days} วัน`);
  }
  if (filters.gender && filters.gender !== "any") {
    parts.push(`เพศ ${filters.gender}`);
  }
  if (typeof filters.birth_month === "number" && filters.birth_month > 0) {
    parts.push(`เดือนเกิด ${filters.birth_month}`);
  }
  return parts.length > 0 ? parts.join(" และ ") : "ทุกสมาชิก";
}

export function messageTitleFromBroadcast(broadcast: PortalBroadcast): string {
  if (broadcast.bubble && typeof broadcast.bubble === "object") {
    const title = broadcast.bubble.title?.trim();
    if (title) return title;
  }
  if (typeof broadcast.message_text === "string" && broadcast.message_text.trim()) {
    return broadcast.message_text.trim();
  }
  return broadcast.name;
}

/** Prefer scheduled_at display; fall back to create_date. */
export function broadcastScheduleDisplayValue(
  broadcast: PortalBroadcast,
): string | false | null | undefined {
  if (broadcast.scheduled_at) return broadcast.scheduled_at;
  return broadcast.create_date;
}

export { toDatetimeLocalValue };

export const inputClassName =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brown-100";

export const labelClassName = "mb-2 block text-sm font-medium text-defualt-text";
