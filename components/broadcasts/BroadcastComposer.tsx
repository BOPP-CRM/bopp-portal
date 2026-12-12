"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AudienceFilters, {
  getInitialVisibleConditions,
} from "@/components/broadcasts/AudienceFilters";
import BubbleMessageForm from "@/components/broadcasts/BubbleMessageForm";
import LineBubblePreview from "@/components/broadcasts/LineBubblePreview";
import RewardSelector from "@/components/broadcasts/RewardSelector";
import {
  BUBBLE_TEMPLATES,
  birthMonthFullLabel,
  buildApiFilters,
  buildBubblePayload,
  buildFilterSummaryChips,
  buildRewardPayload,
  clearFilterChip,
  createDefaultComposerState,
  createDefaultBubble,
  createDefaultFiltersForm,
  formatCouponRewardLabel,
  formatPointsRewardLabel,
  genderDisplayLabel,
  getActiveExtraConditions,
  getScheduledTimeRowIssue,
  getStepIssues,
  MAX_SCHEDULED_TIMES,
  partnerCanBroadcast,
  pickDefaultRewardCta,
  verifiedDisplayLabel,
  type BroadcastComposerState,
  type BroadcastWizardStep,
  type BubbleTemplate,
  type ExtraConditionKey,
  type RewardMode,
} from "@/components/broadcasts/broadcastShared";
import dialog from "@/components/util/dialog";
import { useApp } from "@/providers/app-provider";
import {
  createBroadcast,
  previewBroadcast,
} from "@/services/broadcasts/broadcasts";
import type {
  BroadcastPreviewResponse,
  BroadcastPreviewSample,
  DefaultRewardCtaMap,
  PortalBroadcast,
} from "@/services/broadcasts/types";
import { getCoupons } from "@/services/coupons/coupons";
import type { PortalCoupon } from "@/services/coupons/types";
import { getCurrencies } from "@/services/currencies/currencies";
import type { PortalCurrency } from "@/services/currencies/types";
import { getTiers } from "@/services/tiers/tiers";
import type { PortalTier } from "@/services/tiers/types";
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatThaiDayMonth,
  formatThaiSchedulePreview,
  getDefaultScheduledLocalTime,
  getNextScheduledLocalTime,
  getScheduleQuickPresets,
  joinDatetimeLocal,
  splitDatetimeLocal,
  toBangkokIsoDateTime,
} from "@/utils/datetime";
import { handleError } from "@/utils/errors";
import { formatNumber } from "@/utils/format";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, X } from "lucide-react";

type StepIndicatorStatus = "active" | "complete" | "warning" | "upcoming";

const PRIMARY_BTN_CLASS =
  "group inline-flex items-center gap-2 rounded-xl bg-[#c87d4b] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#b56c3b] hover:shadow active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100";

const SECONDARY_BTN_CLASS =
  "group inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 transition-all hover:border-stone-300 hover:bg-stone-50 cursor-pointer";

const LINE_NOT_CONNECTED_PATTERNS = [
  "line_channel_access_token_required",
  "ยังไม่ได้เชื่อมต่อ LINE Messaging API",
  "ยังไม่ได้ตั้งค่า Channel Access Token",
  "ต้องตั้งค่า LINE Channel Access Token",
];

function isLineNotConnectedError(message: string, errorCode?: string): boolean {
  const haystack = `${errorCode ?? ""} ${message}`.toLowerCase();
  return LINE_NOT_CONNECTED_PATTERNS.some((pattern) =>
    haystack.includes(pattern.toLowerCase()),
  );
}

function formatPreviewPointBalance(
  value: number | null | undefined,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "-";
  }
  return formatNumber(value);
}

function formatPreviewBirthday(sample: BroadcastPreviewSample): string {
  const fromBirthday =
    formatThaiDayMonth(sample.birthday) ||
    formatThaiDayMonth(sample.birth_date);
  if (fromBirthday) return fromBirthday;

  const month =
    typeof sample.birthday_month === "number" && sample.birthday_month > 0
      ? sample.birthday_month
      : null;
  if (month) return birthMonthFullLabel(month);
  return "-";
}

function formatPreviewAge(age: number | false | null | undefined): string {
  if (typeof age !== "number" || !Number.isFinite(age)) return "-";
  return `${age} ปี`;
}

function VerifiedBadge({
  value,
}: {
  value: BroadcastPreviewSample["phone_verified"];
}) {
  const label = verifiedDisplayLabel(value);
  if (!label) {
    return <span className="text-gray-100">-</span>;
  }
  const verified = label === "ยืนยันแล้ว";
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
        verified
          ? "bg-emerald-50 text-emerald-700"
          : "bg-gray-10 text-gray-100"
      }`}
    >
      {label}
    </span>
  );
}

function extractErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "raw" in error &&
    typeof (error as { raw?: unknown }).raw === "object" &&
    (error as { raw?: { response?: { data?: { error?: string } } } }).raw
  ) {
    return (error as { raw?: { response?: { data?: { error?: string } } } })
      .raw?.response?.data?.error;
  }
  if (typeof error === "object" && error !== null && "response" in error) {
    return (error as { response?: { data?: { error?: string } } }).response
      ?.data?.error;
  }
  return undefined;
}

function friendlyBroadcastError(
  error: unknown,
  canBroadcast: boolean,
): string {
  const appError = handleError(error);
  const errorCode = extractErrorCode(appError.raw ?? error);

  if (isLineNotConnectedError(appError.message, errorCode)) {
    if (canBroadcast) {
      return "ส่งไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
    }
    return "ยังไม่ได้เชื่อมต่อ LINE กรุณาไปที่การเชื่อมต่อเพื่อตั้งค่าก่อน";
  }
  return appError.message;
}

type WizardStepDef = {
  id: BroadcastWizardStep;
  number: number;
  label: string;
};

type BroadcastComposerProps = {
  partnerName?: string;
  memberIds?: number[];
  memberSummary?: React.ReactNode;
  submitLabel?: string;
  onSuccess?: (broadcast: PortalBroadcast) => void;
  compact?: boolean;
  initialState?: BroadcastComposerState;
  initialStep?: BroadcastWizardStep;
  initialVisibleConditions?: ExtraConditionKey[];
};

export default function BroadcastComposer({
  partnerName,
  memberIds,
  memberSummary,
  submitLabel,
  onSuccess,
  compact = false,
  initialState,
  initialStep,
  initialVisibleConditions,
}: BroadcastComposerProps) {
  const { me } = useApp();
  const canBroadcast = partnerCanBroadcast(me?.partner);
  const partnerRewardCta = me?.partner.default_reward_cta;
  const isOneOnOne = Boolean(memberIds && memberIds.length > 0);

  const wizardSteps = useMemo<WizardStepDef[]>(() => {
    if (isOneOnOne) {
      return [
        { id: "message", number: 1, label: "ข้อความ" },
        { id: "schedule", number: 2, label: "ส่งตอนไหน" },
      ];
    }
    return [
      { id: "audience", number: 1, label: "กลุ่มเป้าหมาย" },
      { id: "message", number: 2, label: "ข้อความ" },
      { id: "schedule", number: 3, label: "ส่งตอนไหน" },
    ];
  }, [isOneOnOne]);

  const defaultStep = isOneOnOne ? "message" : "audience";
  const resolvedInitialStep =
    initialStep && wizardSteps.some((step) => step.id === initialStep)
      ? initialStep
      : defaultStep;

  const [state, setState] = useState<BroadcastComposerState>(
    () => initialState ?? createDefaultComposerState(partnerName),
  );
  const [step, setStep] = useState<BroadcastWizardStep>(resolvedInitialStep);
  const [ctaManual, setCtaManual] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [tiers, setTiers] = useState<PortalTier[]>([]);
  const [coupons, setCoupons] = useState<PortalCoupon[]>([]);
  const [currencies, setCurrencies] = useState<PortalCurrency[]>([]);
  const [preview, setPreview] = useState<BroadcastPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resourcesError, setResourcesError] = useState<string | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [visitedSteps, setVisitedSteps] = useState<Set<BroadcastWizardStep>>(
    () => new Set([resolvedInitialStep]),
  );
  const [previewRewardCta, setPreviewRewardCta] =
    useState<DefaultRewardCtaMap | null>(null);
  const [visibleConditions, setVisibleConditions] = useState<
    ExtraConditionKey[]
  >(
    () =>
      initialVisibleConditions ??
      getInitialVisibleConditions(
        (initialState ?? createDefaultComposerState(partnerName)).filters,
      ),
  );
  const wizardTopRef = useRef<HTMLDivElement>(null);
  const scheduleQuickPresets = useMemo(
    () =>
      state.scheduleMode === "later" ? getScheduleQuickPresets() : [],
    [state.scheduleMode],
  );
  const rewardCtaMap = previewRewardCta ?? partnerRewardCta ?? null;

  const stepIssuesById = useMemo(() => {
    const map = {} as Record<BroadcastWizardStep, string[]>;
    for (const item of wizardSteps) {
      map[item.id] = getStepIssues(state, item.id);
    }
    return map;
  }, [state, wizardSteps]);

  const blockingSteps = useMemo(
    () =>
      wizardSteps.filter((item) => (stepIssuesById[item.id]?.length ?? 0) > 0),
    [wizardSteps, stepIssuesById],
  );

  const hasBlockingStepIssues = blockingSteps.length > 0;
  const stepIndex = wizardSteps.findIndex((item) => item.id === step);

  const goToStep = (next: BroadcastWizardStep) => {
    setSubmitError(null);
    setStep(next);
    setVisitedSteps((prev) => {
      if (prev.has(next)) return prev;
      const copy = new Set(prev);
      copy.add(next);
      return copy;
    });
    requestAnimationFrame(() => {
      wizardTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  useEffect(() => {
    if (
      state.scheduleMode === "later" &&
      state.scheduledLocalTimes.length === 0
    ) {
      setState((prev) => {
        if (
          prev.scheduleMode !== "later" ||
          prev.scheduledLocalTimes.length > 0
        ) {
          return prev;
        }
        return {
          ...prev,
          scheduledLocalTimes: [getDefaultScheduledLocalTime()],
        };
      });
    }
  }, [state.scheduleMode, state.scheduledLocalTimes.length]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [tierData, couponData, currencyData] = await Promise.all([
          getTiers(),
          getCoupons(),
          getCurrencies(),
        ]);
        if (cancelled) return;
        setTiers(tierData);
        setCoupons(couponData);
        setCurrencies(currencyData);
        const defaultCurrency =
          currencyData.find((item) => item.is_default) ?? currencyData[0];
        if (defaultCurrency) {
          setState((prev) => ({
            ...prev,
            pointCurrencyId: prev.pointCurrencyId || defaultCurrency.id,
          }));
        }
        setResourcesError(null);
      } catch (error) {
        if (!cancelled) {
          setResourcesError(handleError(error).message);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCoupon = useMemo(
    () => coupons.find((coupon) => coupon.id === state.couponId) ?? null,
    [coupons, state.couponId],
  );

  const rewardLabel = useMemo(() => {
    if (state.rewardMode === "coupon" && selectedCoupon) {
      return formatCouponRewardLabel(
        selectedCoupon.name,
        selectedCoupon.value,
        selectedCoupon.currency_name,
      );
    }
    if (state.rewardMode === "points") {
      const currency = currencies.find(
        (item) => item.id === state.pointCurrencyId,
      );
      return formatPointsRewardLabel(state.pointValue, currency?.name);
    }
    return "";
  }, [
    currencies,
    selectedCoupon,
    state.pointCurrencyId,
    state.pointValue,
    state.rewardMode,
  ]);

  const autoCta = useMemo(
    () => pickDefaultRewardCta(rewardCtaMap, state.rewardMode),
    [rewardCtaMap, state.rewardMode],
  );

  const ctaAutoLinked = Boolean(
    !ctaManual &&
      autoCta &&
      state.bubble.cta_url?.trim() === autoCta.cta_url,
  );

  const filterSummaryChips = useMemo(
    () =>
      buildFilterSummaryChips(state.filters, {
        tiers,
        currencies,
      }),
    [state.filters, tiers, currencies],
  );

  const activeExtraConditions = useMemo(
    () => getActiveExtraConditions(state.filters),
    [state.filters],
  );

  const pointsColumnTitle = useMemo(() => {
    const fromFilter = currencies.find(
      (currency) => currency.id === state.filters.pointsCurrencyId,
    )?.name;
    if (fromFilter?.trim()) return fromFilter.trim();
    const fromSample = preview?.sample.find(
      (sample) =>
        typeof sample.points_currency_name === "string" &&
        sample.points_currency_name.trim(),
    )?.points_currency_name;
    if (typeof fromSample === "string" && fromSample.trim()) {
      return fromSample.trim();
    }
    return "แต้มสะสม";
  }, [currencies, preview?.sample, state.filters.pointsCurrencyId]);

  const patchState = (patch: Partial<BroadcastComposerState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const applyRewardCta = (
    mode: RewardMode,
    bubble: BroadcastComposerState["bubble"],
    map: DefaultRewardCtaMap | null | undefined,
    manual: boolean,
  ) => {
    if (manual) return bubble;
    const next = { ...bubble };
    if (mode === "none") {
      const previousAuto = pickDefaultRewardCta(map, state.rewardMode);
      if (previousAuto && next.cta_url?.trim() === previousAuto.cta_url) {
        next.cta_url = "";
        if (next.cta_label?.trim() === previousAuto.cta_label) {
          next.cta_label = "เปิดเลย";
        }
      }
      return next;
    }
    const defaults = pickDefaultRewardCta(map, mode);
    if (!defaults) return next;
    next.cta_url = defaults.cta_url;
    next.cta_label = defaults.cta_label;
    return next;
  };

  const handleRewardModeChange = (mode: RewardMode) => {
    setState((prev) => ({
      ...prev,
      rewardMode: mode,
      couponId: mode === "coupon" ? prev.couponId : 0,
      bubble: applyRewardCta(mode, prev.bubble, rewardCtaMap, ctaManual),
    }));
    setActiveTemplateId(null);
    setPreview(null);
  };

  const applyTemplate = (template: BubbleTemplate) => {
    const baseBubble = {
      ...createDefaultBubble(partnerName),
      ...template.bubble,
      header_text: template.bubble.header_text?.trim() || "",
    };
    const withCta = applyRewardCta(
      template.rewardMode,
      baseBubble,
      rewardCtaMap,
      false,
    );
    setCtaManual(false);
    setActiveTemplateId(template.id);
    setState((prev) => ({
      ...prev,
      name: prev.name.trim() ? prev.name : template.name,
      messageType: template.messageType,
      messageText: template.messageText ?? "",
      rewardMode: template.rewardMode,
      couponId: template.rewardMode === "coupon" ? prev.couponId : 0,
      bubble: withCta,
    }));
    setPreview(null);
  };

  const runPreview = async () => {
    setPreviewError(null);
    setPreviewLoading(true);
    try {
      const reward = buildRewardPayload(state);
      const response = await previewBroadcast({
        filters: buildApiFilters(state.filters, memberIds),
        include_coupon: reward?.type === "coupon",
        coupon_id: reward?.type === "coupon" ? reward.coupon_id : undefined,
        reward: reward ?? undefined,
      });
      setPreview(response);
      if (response.default_reward_cta) {
        setPreviewRewardCta(response.default_reward_cta);
        if (!ctaManual) {
          setState((prev) => ({
            ...prev,
            bubble: applyRewardCta(
              prev.rewardMode,
              prev.bubble,
              response.default_reward_cta,
              false,
            ),
          }));
        }
      }
    } catch (error) {
      setPreview(null);
      setPreviewError(friendlyBroadcastError(error, canBroadcast));
    } finally {
      setPreviewLoading(false);
    }
  };

  const clearSummaryChip = (chipId: string) => {
    patchState({ filters: clearFilterChip(state.filters, chipId) });
    if (chipId.startsWith("extra:")) {
      const key = chipId.slice("extra:".length) as ExtraConditionKey;
      setVisibleConditions((prev) => prev.filter((item) => item !== key));
    }
    setPreview(null);
  };

  const clearAllFilters = () => {
    patchState({ filters: createDefaultFiltersForm() });
    setVisibleConditions([]);
    setPreview(null);
  };

  const enableLaterSchedule = () => {
    const times =
      state.scheduledLocalTimes.length > 0
        ? state.scheduledLocalTimes
        : [getDefaultScheduledLocalTime()];
    patchState({ scheduleMode: "later", scheduledLocalTimes: times });
  };

  const updateScheduledTimeAt = (
    index: number,
    nextLocal: string,
  ) => {
    const next = state.scheduledLocalTimes.map((value, itemIndex) =>
      itemIndex === index ? nextLocal : value,
    );
    patchState({ scheduledLocalTimes: next });
  };

  const updateScheduledDateAt = (index: number, date: string) => {
    const current = splitDatetimeLocal(state.scheduledLocalTimes[index] ?? "");
    const time = current.time || "10:00";
    updateScheduledTimeAt(index, date ? joinDatetimeLocal(date, time) : "");
  };

  const updateScheduledClockAt = (index: number, time: string) => {
    const current = splitDatetimeLocal(state.scheduledLocalTimes[index] ?? "");
    const date = current.date || splitDatetimeLocal(getDefaultScheduledLocalTime()).date;
    updateScheduledTimeAt(index, time ? joinDatetimeLocal(date, time) : "");
  };

  const removeScheduledTimeAt = (index: number) => {
    if (state.scheduledLocalTimes.length <= 1) {
      patchState({ scheduledLocalTimes: [getDefaultScheduledLocalTime()] });
      return;
    }
    patchState({
      scheduledLocalTimes: state.scheduledLocalTimes.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    });
  };

  const addScheduledTimeRow = () => {
    if (state.scheduledLocalTimes.length >= MAX_SCHEDULED_TIMES) return;
    const previous =
      state.scheduledLocalTimes[state.scheduledLocalTimes.length - 1] ??
      getDefaultScheduledLocalTime();
    patchState({
      scheduleMode: "later",
      scheduledLocalTimes: [
        ...state.scheduledLocalTimes,
        getNextScheduledLocalTime(previous),
      ],
    });
  };

  const applySchedulePreset = (localValue: string) => {
    const times = state.scheduledLocalTimes;
    if (times.length <= 1) {
      patchState({
        scheduleMode: "later",
        scheduledLocalTimes: [localValue],
      });
      return;
    }

    if (times.includes(localValue)) {
      const next = [...times];
      next[next.length - 1] = localValue;
      patchState({ scheduledLocalTimes: next });
      return;
    }

    if (times.length >= MAX_SCHEDULED_TIMES) {
      const next = [...times];
      next[next.length - 1] = localValue;
      patchState({ scheduledLocalTimes: next });
      return;
    }

    patchState({
      scheduledLocalTimes: [...times, localValue],
    });
  };

  const firstIssue = (stepId: BroadcastWizardStep): string | null =>
    stepIssuesById[stepId]?.[0] ?? null;

  const validateBeforeSend = (): string | null => {
    for (const item of wizardSteps) {
      const issue = firstIssue(item.id);
      if (issue) return issue;
    }
    return null;
  };

  const handleSubmit = async () => {
    setSubmitAttempted(true);
    setSubmitError(null);
    const validationError = validateBeforeSend();
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    let latestPreview = preview;
    if (!latestPreview) {
      setPreviewLoading(true);
      try {
        const reward = buildRewardPayload(state);
        latestPreview = await previewBroadcast({
          filters: buildApiFilters(state.filters, memberIds),
          include_coupon: reward?.type === "coupon",
          coupon_id: reward?.type === "coupon" ? reward.coupon_id : undefined,
          reward: reward ?? undefined,
        });
        setPreview(latestPreview);
        if (latestPreview.default_reward_cta) {
          setPreviewRewardCta(latestPreview.default_reward_cta);
        }
      } catch (error) {
        setSubmitError(friendlyBroadcastError(error, canBroadcast));
        setPreviewLoading(false);
        return;
      } finally {
        setPreviewLoading(false);
      }
    }

    if (!latestPreview || latestPreview.count <= 0) {
      setSubmitError("ไม่พบสมาชิกที่ตรงเงื่อนไข");
      return;
    }

    if (latestPreview.coupon_pool && !latestPreview.coupon_pool.sufficient) {
      setSubmitError(
        `Coupon ไม่พอ: เหลือ ${latestPreview.coupon_pool.available} โค้ด แต่มีสมาชิก ${latestPreview.count} คน`,
      );
      return;
    }

    const reward = buildRewardPayload(state);
    const rewardNotice =
      reward?.type === "coupon"
        ? `จะแจก Coupon ให้เฉพาะ ${formatNumber(latestPreview.count)} สมาชิกที่ตรงเงื่อนไข`
        : reward?.type === "points"
          ? `จะแจก Point ให้เฉพาะ ${formatNumber(latestPreview.count)} สมาชิกที่ตรงเงื่อนไข`
          : "ไม่มีการแจกของรางวัล";

    const scheduleNotice =
      state.scheduleMode === "later"
        ? `ตั้งเวลาส่งล่วงหน้า ${state.scheduledLocalTimes.length} รอบ`
        : "ส่งทันที";

    const result = await dialog.fire({
      title:
        state.scheduleMode === "later"
          ? "ยืนยันตั้งเวลาส่ง Broadcast?"
          : state.dryRun
            ? "ยืนยันทดสอบส่ง?"
            : "ยืนยันส่ง Broadcast?",
      description: (
        <div className="space-y-2 text-left text-sm text-gray-100">
          <p>
            ชื่อ:{" "}
            <span className="font-medium text-defualt-text">{state.name}</span>
          </p>
          <p>
            จำนวนผู้รับ:{" "}
            <span className="font-medium text-defualt-text">
              {formatNumber(latestPreview.count)} คน
            </span>
          </p>
          <p>{rewardNotice}</p>
          <p>{scheduleNotice}</p>
          {state.dryRun ? (
            <p className="text-brown-100">
              โหมดทดสอบ: จะไม่ส่ง LINE และไม่มอบของรางวัลจริง
            </p>
          ) : null}
        </div>
      ),
      confirmText:
        state.scheduleMode === "later"
          ? "ตั้งเวลาส่ง"
          : state.dryRun
            ? "ทดสอบส่ง"
            : "ส่งเลย",
      cancelText: "ยกเลิก",
      confirmVariant: "primary",
    });

    if (!result.isConfirmed) return;

    setIsSubmitting(true);
    try {
      const payloadBubble = buildBubblePayload(state.bubble);
      const scheduledTimes =
        state.scheduleMode === "later"
          ? state.scheduledLocalTimes
              .map((value) => toBangkokIsoDateTime(value))
              .filter(Boolean)
          : [];

      const broadcast = await createBroadcast({
        name: state.name.trim(),
        dry_run: state.dryRun,
        send_line: state.sendLine,
        message_type: state.messageType,
        message_text:
          state.messageType === "text"
            ? state.messageText.trim()
            : payloadBubble.alt_text,
        bubble: state.messageType === "bubble" ? payloadBubble : undefined,
        filters: buildApiFilters(state.filters, memberIds),
        reward,
        ...(scheduledTimes.length > 0
          ? {
              scheduled_at: scheduledTimes[0],
              scheduled_times: scheduledTimes,
            }
          : {}),
      });
      onSuccess?.(broadcast);
      setState(createDefaultComposerState(partnerName));
      setVisibleConditions([]);
      setCtaManual(false);
      setActiveTemplateId(null);
      setPreview(null);
      setSubmitAttempted(false);
      setVisitedSteps(new Set([defaultStep]));
      setStep(defaultStep);
    } catch (error) {
      setSubmitError(friendlyBroadcastError(error, canBroadcast));
    } finally {
      setIsSubmitting(false);
    }
  };

  const goNextFromAudience = () => {
    setSubmitError(null);
    const audienceIssue = firstIssue("audience");
    if (audienceIssue) {
      setSubmitError(audienceIssue);
      setVisitedSteps((prev) => new Set(prev).add("audience"));
      return;
    }
    goToStep("message");
  };

  const goNextFromMessage = () => {
    setSubmitError(null);
    const messageIssue = firstIssue("message");
    // Block only on message/reward issues; schedule is validated on the next step.
    if (messageIssue) {
      setSubmitError(messageIssue);
      setVisitedSteps((prev) => new Set(prev).add("message"));
      return;
    }
    goToStep("schedule");
  };

  const revealStepIssues = (index: number, stepId: BroadcastWizardStep) => {
    if (submitAttempted || step === "schedule") return true;
    if (index < stepIndex) return true;
    if (visitedSteps.has(stepId) && stepId !== step) return true;
    return false;
  };

  const getStepIndicatorStatus = (
    index: number,
    stepId: BroadcastWizardStep,
  ): StepIndicatorStatus => {
    if (stepId === step) return "active";
    const issues = stepIssuesById[stepId] ?? [];
    const reveal = revealStepIssues(index, stepId);
    if (reveal && issues.length > 0) return "warning";
    if (index < stepIndex && issues.length === 0) return "complete";
    return "upcoming";
  };

  const rewardSummaryText = (() => {
    if (state.rewardMode === "coupon" && selectedCoupon) {
      return `Coupon: ${selectedCoupon.name}`;
    }
    if (state.rewardMode === "points") {
      const currency = currencies.find(
        (item) => item.id === state.pointCurrencyId,
      );
      return `Point: ${state.pointValue || "-"} ${currency?.name || ""}`.trim();
    }
    return "ไม่มีของรางวัล";
  })();

  const resolvedSubmitLabel =
    submitLabel ??
    (state.scheduleMode === "later"
      ? `ตั้งเวลาส่งล่วงหน้า (${state.scheduledLocalTimes.length || 0} รอบ)`
      : "ส่ง Broadcast ทันที");

  const advancedToggles = (
    <div className="flex flex-wrap gap-4">
      <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-defualt-text">
        <input
          type="checkbox"
          checked={state.sendLine}
          onChange={(event) => patchState({ sendLine: event.target.checked })}
          className="accent-brown-100"
        />
        ส่งข้อความ LINE
      </label>
      <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-defualt-text">
        <input
          type="checkbox"
          checked={state.dryRun}
          onChange={(event) => patchState({ dryRun: event.target.checked })}
          className="accent-brown-100"
        />
        ทดสอบส่ง (ไม่ส่งจริง)
      </label>
    </div>
  );

  const livePreview = (
    <aside
      className={
        compact
          ? "lg:sticky lg:top-4 lg:self-start"
          : "xl:sticky xl:top-4 xl:self-start"
      }
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-defualt-text">
          Live Preview
        </h3>
        <span className="text-xs text-gray-100">อัปเดตตามที่กรอก</span>
      </div>
      <LineBubblePreview
        bubble={state.bubble}
        messageType={state.messageType}
        messageText={state.messageText}
        rewardMode={state.rewardMode}
        rewardLabel={rewardLabel}
        partnerName={partnerName}
      />
      <p className="mt-3 text-xs text-gray-100">
        ตัวอย่างข้อความจริงที่จะส่งใน LINE
      </p>
    </aside>
  );

  const layoutClass = compact
    ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,300px)]"
    : "grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]";

  return (
    <div
      ref={wizardTopRef}
      className={compact ? "space-y-5" : "space-y-6"}
    >
      {memberSummary}

      {resourcesError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-100">
          {resourcesError}
        </div>
      ) : null}

      <nav
        aria-label="ขั้นตอนสร้าง Broadcast"
        className="rounded-2xl border border-stone-200 bg-white px-5 py-3 shadow-sm"
      >
        <ol className="flex w-full flex-wrap items-center gap-y-2 sm:flex-nowrap">
          {wizardSteps.flatMap((item, index) => {
            const status = getStepIndicatorStatus(index, item.id);
            const firstStepIssue = stepIssuesById[item.id]?.[0];
            const nodes = [
              <li key={item.id} className="shrink-0">
                <button
                  type="button"
                  title={
                    status === "warning" && firstStepIssue
                      ? firstStepIssue
                      : undefined
                  }
                  onClick={() => goToStep(item.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full px-3 py-1.5 transition ${
                    status === "active"
                      ? "bg-amber-50/70 font-semibold text-stone-900 ring-1 ring-amber-200/70"
                      : status === "warning"
                        ? "font-medium text-rose-800 hover:bg-rose-50"
                        : status === "complete"
                          ? "font-medium text-stone-800 hover:bg-stone-50"
                          : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  <span
                    className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      status === "active"
                        ? "bg-brown-100 text-white"
                        : status === "warning"
                          ? "bg-rose-600 text-white ring-2 ring-rose-200"
                          : status === "complete"
                            ? "bg-emerald-600 text-white"
                            : "border border-stone-300 bg-white text-stone-400"
                    }`}
                  >
                    {status === "complete" ? (
                      <Check className="size-3.5" />
                    ) : status === "warning" ? (
                      <span aria-hidden>!</span>
                    ) : (
                      item.number
                    )}
                  </span>
                  <span className="truncate text-sm">{item.label}</span>
                </button>
              </li>,
            ];
            if (index < wizardSteps.length - 1) {
              nodes.push(
                <li
                  key={`${item.id}-connector`}
                  aria-hidden
                  className={`mx-3 hidden h-px min-w-6 flex-1 sm:list-item ${
                    index < stepIndex ? "bg-amber-600/40" : "bg-stone-200"
                  }`}
                />,
              );
            }
            return nodes;
          })}
        </ol>
      </nav>

      {step === "audience" && !isOneOnOne ? (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-defualt-text">
            กลุ่มเป้าหมาย
          </h3>
          <div className="mt-4">
            <AudienceFilters
              value={state.filters}
              onChange={(filters) => {
                patchState({ filters });
                setPreview(null);
              }}
              tiers={tiers}
              currencies={currencies}
              lockedMemberIds={memberIds}
              visibleConditions={visibleConditions}
              onVisibleConditionsChange={setVisibleConditions}
            />
          </div>

          {filterSummaryChips.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-2">
              {filterSummaryChips.map((chip, index) => (
                <div key={chip.id} className="inline-flex items-center gap-1.5">
                  {index > 0 ? (
                    <span
                      className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-stone-500"
                      aria-hidden
                    >
                      และ
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => clearSummaryChip(chip.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-4xl border border-gray-200 bg-gray-10 px-2.5 py-1 text-xs font-medium text-defualt-text transition hover:border-brown-100 hover:bg-brown-yellow-5"
                    aria-label={`ล้างตัวกรอง ${chip.label}`}
                  >
                    <span>{chip.label}</span>
                    <X className="size-3.5 shrink-0 text-gray-100" />
                  </button>
                </div>
              ))}
              {filterSummaryChips.length >= 1 ? (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="ml-1 cursor-pointer text-xs font-medium text-brown-100 hover:underline"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void runPreview()}
              disabled={previewLoading}
              className="cursor-pointer rounded-4xl border border-brown-100 px-4 py-2 text-sm font-medium text-brown-100 transition hover:bg-brown-yellow-5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {previewLoading ? "กำลังนับ..." : "Preview / นับจำนวนสมาชิก"}
            </button>
            {preview ? (
              <p className="text-sm text-defualt-text">
                พบ{" "}
                <span className="font-semibold text-brown-100">
                  {formatNumber(preview.count)}
                </span>{" "}
                สมาชิก
              </p>
            ) : null}
          </div>
          {previewError ? (
            <p className="mt-2 text-sm text-red-100">{previewError}</p>
          ) : null}
          {preview?.coupon_pool ? (
            <div
              className={`mt-3 rounded-xl px-3 py-2 text-sm ${
                preview.coupon_pool.sufficient
                  ? "bg-brown-yellow-5 text-brown-100"
                  : "border border-red-200 bg-red-50 text-red-100"
              }`}
            >
              Coupon เหลือ {formatNumber(preview.coupon_pool.available)} โค้ด
              {preview.coupon_pool.sufficient
                ? " · พอสำหรับสมาชิกที่ตรงเงื่อนไข"
                : ` · ไม่พอสำหรับ ${formatNumber(preview.count)} คน`}
            </div>
          ) : null}
          {preview && preview.sample.length > 0 ? (
            <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-gray-10 text-gray-100">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">
                      ชื่อ
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">
                      Tier
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">
                      เบอร์
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-medium">
                      ใช้งานล่าสุด
                    </th>
                    {activeExtraConditions.includes("points") ? (
                      <th className="whitespace-nowrap px-3 py-2 font-medium">
                        {pointsColumnTitle}
                      </th>
                    ) : null}
                    {activeExtraConditions.includes("birthMonth") ? (
                      <th className="whitespace-nowrap px-3 py-2 font-medium">
                        วันเกิด
                      </th>
                    ) : null}
                    {activeExtraConditions.includes("age") ? (
                      <th className="whitespace-nowrap px-3 py-2 font-medium">
                        อายุ
                      </th>
                    ) : null}
                    {activeExtraConditions.includes("gender") ? (
                      <th className="whitespace-nowrap px-3 py-2 font-medium">
                        เพศ
                      </th>
                    ) : null}
                    {activeExtraConditions.includes("signup") ? (
                      <th className="whitespace-nowrap px-3 py-2 font-medium">
                        วันที่สมัคร
                      </th>
                    ) : null}
                    {activeExtraConditions.includes("phoneVerified") ? (
                      <th className="whitespace-nowrap px-3 py-2 font-medium">
                        ยืนยันเบอร์
                      </th>
                    ) : null}
                    {activeExtraConditions.includes("emailVerified") ? (
                      <th className="whitespace-nowrap px-3 py-2 font-medium">
                        ยืนยันอีเมล
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {preview.sample.map((sample) => (
                    <tr key={sample.id} className="border-t border-gray-200">
                      <td className="whitespace-nowrap px-3 py-2 text-defualt-text">
                        {sample.display_name}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                        {sample.tier || "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                        {sample.phone_masked || "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                        {formatDateTimeDisplay(
                          sample.last_active ?? sample.last_active_at,
                        )}
                      </td>
                      {activeExtraConditions.includes("points") ? (
                        <td className="whitespace-nowrap px-3 py-2 text-gray-100 tabular-nums">
                          {formatPreviewPointBalance(sample.point_balance)}
                        </td>
                      ) : null}
                      {activeExtraConditions.includes("birthMonth") ? (
                        <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                          {formatPreviewBirthday(sample)}
                        </td>
                      ) : null}
                      {activeExtraConditions.includes("age") ? (
                        <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                          {formatPreviewAge(sample.age)}
                        </td>
                      ) : null}
                      {activeExtraConditions.includes("gender") ? (
                        <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                          {genderDisplayLabel(sample.gender)}
                        </td>
                      ) : null}
                      {activeExtraConditions.includes("signup") ? (
                        <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                          {formatDateDisplay(sample.registered_at)}
                        </td>
                      ) : null}
                      {activeExtraConditions.includes("phoneVerified") ? (
                        <td className="whitespace-nowrap px-3 py-2">
                          <VerifiedBadge value={sample.phone_verified} />
                        </td>
                      ) : null}
                      {activeExtraConditions.includes("emailVerified") ? (
                        <td className="whitespace-nowrap px-3 py-2">
                          <VerifiedBadge value={sample.email_verified} />
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {submitError && step === "audience" ? (
            <p className="mt-4 text-sm text-red-100">{submitError}</p>
          ) : null}

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={goNextFromAudience}
              className={PRIMARY_BTN_CLASS}
            >
              <span>ถัดไป</span>
              <span className="font-normal text-white/75">· ข้อความ</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </section>
      ) : null}

      {step === "message" ? (
        <div className={layoutClass}>
          <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div>
              <h3 className="text-base font-semibold text-defualt-text">
                ข้อความ
              </h3>
              <p className="mt-1 text-xs text-gray-100">
                เลือกเทมเพลตเพื่อเริ่มเร็ว หรือปรับแต่งเองด้านล่าง
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {BUBBLE_TEMPLATES.map((template) => {
                  const selected = activeTemplateId === template.id;
                  return (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => applyTemplate(template)}
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition ${
                        selected
                          ? "border-brown-100 bg-brown-yellow-5"
                          : "border-gray-200 bg-white hover:border-brown-100 hover:bg-gray-10"
                      }`}
                    >
                      <p className="text-sm font-semibold text-defualt-text">
                        {template.label}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-100">
                        {template.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <RewardSelector
              rewardMode={state.rewardMode}
              onRewardModeChange={handleRewardModeChange}
              coupons={coupons}
              currencies={currencies}
              couponId={state.couponId}
              onCouponIdChange={(couponId) => {
                patchState({ couponId });
                setPreview(null);
              }}
              pointValue={state.pointValue}
              onPointValueChange={(pointValue) => patchState({ pointValue })}
              pointCurrencyId={state.pointCurrencyId}
              onPointCurrencyIdChange={(pointCurrencyId) =>
                patchState({ pointCurrencyId })
              }
              pointNote={state.pointNote}
              onPointNoteChange={(pointNote) => patchState({ pointNote })}
            />

            <BubbleMessageForm
              name={state.name}
              onNameChange={(name) => patchState({ name })}
              messageType={state.messageType}
              onMessageTypeChange={(messageType) =>
                patchState({ messageType })
              }
              messageText={state.messageText}
              onMessageTextChange={(messageText) =>
                patchState({ messageText })
              }
              bubble={state.bubble}
              onBubbleChange={(bubble) => {
                patchState({ bubble });
                setActiveTemplateId(null);
              }}
              couponImageHint={(() => {
                if (state.rewardMode !== "coupon") return null;
                const imageUrl =
                  typeof selectedCoupon?.image_url === "string"
                    ? selectedCoupon.image_url.trim()
                    : "";
                return imageUrl.startsWith("https://") ? imageUrl : null;
              })()}
              rewardMode={state.rewardMode}
              ctaAutoLinked={ctaAutoLinked}
              onCtaManualEdit={() => setCtaManual(true)}
              showAdvancedExtras
              advancedExtras={advancedToggles}
            />

            {submitError && step === "message" ? (
              <p className="text-sm text-red-100">{submitError}</p>
            ) : null}

            <div
              className={`mt-6 flex items-center gap-3 border-t border-stone-100 pt-4 ${
                isOneOnOne ? "justify-end" : "justify-between"
              }`}
            >
              {!isOneOnOne ? (
                <button
                  type="button"
                  onClick={() => goToStep("audience")}
                  className={SECONDARY_BTN_CLASS}
                >
                  <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                  <span>ย้อนกลับ</span>
                  <span className="font-normal text-stone-400">
                    · กลุ่มเป้าหมาย
                  </span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={goNextFromMessage}
                className={PRIMARY_BTN_CLASS}
              >
                <span>ถัดไป</span>
                <span className="font-normal text-white/75">· ส่งตอนไหน</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </section>
          {livePreview}
        </div>
      ) : null}

      {step === "schedule" ? (
        <div className={layoutClass}>
          <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div>
              <h3 className="text-base font-semibold text-defualt-text">
                ส่งตอนไหน
              </h3>
              <p className="mt-1 text-xs text-gray-100">
                เลือกส่งทันที หรือตั้งเวลาส่งล่วงหน้าหลายรอบ (เวลาไทย UTC+7)
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  patchState({ scheduleMode: "now", scheduledLocalTimes: [] })
                }
                className={`cursor-pointer rounded-2xl border px-4 py-4 text-left transition ${
                  state.scheduleMode === "now"
                    ? "border-brown-100 bg-brown-yellow-5"
                    : "border-gray-200 bg-white hover:border-brown-100"
                }`}
              >
                <p className="text-sm font-semibold text-defualt-text">
                  ส่งทันที
                </p>
                <p className="mt-1 text-xs text-gray-100">
                  ส่ง Broadcast ให้สมาชิกที่ตรงเงื่อนไขทันทีหลังยืนยัน
                </p>
              </button>
              <button
                type="button"
                onClick={enableLaterSchedule}
                className={`cursor-pointer rounded-2xl border px-4 py-4 text-left transition ${
                  state.scheduleMode === "later"
                    ? "border-brown-100 bg-brown-yellow-5"
                    : "border-gray-200 bg-white hover:border-brown-100"
                }`}
              >
                <p className="text-sm font-semibold text-defualt-text">
                  ตั้งเวลาส่งล่วงหน้า
                </p>
                <p className="mt-1 text-xs text-gray-100">
                  จัดคิวหลายรอบ เช่น 15 / 20 / 25 ธ.ค. เวลา 10:00
                </p>
              </button>
            </div>

            {state.scheduleMode === "later" ? (
              <div className="space-y-4 rounded-2xl border border-gray-200 bg-gray-10/50 p-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label className="block text-sm font-medium text-defualt-text">
                      วันและเวลาส่ง (Asia/Bangkok)
                    </label>
                    <p className="text-xs text-gray-100">
                      แก้ไขแถวด้านล่างได้เลย — ไม่ต้องกดยืนยันเพิ่มคิว
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {scheduleQuickPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applySchedulePreset(preset.localValue)}
                        className="inline-flex cursor-pointer items-center rounded-4xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-defualt-text transition hover:border-brown-100 hover:bg-brown-yellow-5"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {state.scheduledLocalTimes.map((value, index) => {
                    const parts = splitDatetimeLocal(value);
                    const preview = formatThaiSchedulePreview(value);
                    const rowIssue = getScheduledTimeRowIssue(
                      value,
                      state.scheduledLocalTimes,
                      index,
                    );
                    return (
                      <div
                        key={`schedule-row-${index}`}
                        className="rounded-2xl border border-gray-200 bg-white p-3 sm:p-4"
                      >
                        <div className="flex flex-wrap items-start gap-3">
                          <span className="mt-1 inline-flex shrink-0 items-center rounded-4xl bg-brown-yellow-5 px-2.5 py-1 text-xs font-semibold text-brown-100">
                            รอบที่ {index + 1}
                          </span>
                          <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                            <label className="block min-w-0">
                              <span className="mb-1 block text-xs text-gray-100">
                                วันที่
                              </span>
                              <input
                                type="date"
                                value={parts.date}
                                onChange={(event) =>
                                  updateScheduledDateAt(
                                    index,
                                    event.target.value,
                                  )
                                }
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brown-100"
                              />
                            </label>
                            <label className="block min-w-0">
                              <span className="mb-1 block text-xs text-gray-100">
                                เวลา
                              </span>
                              <input
                                type="time"
                                step={60}
                                value={parts.time}
                                onChange={(event) =>
                                  updateScheduledClockAt(
                                    index,
                                    event.target.value,
                                  )
                                }
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brown-100"
                              />
                            </label>
                          </div>
                          {state.scheduledLocalTimes.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => removeScheduledTimeAt(index)}
                              className="mt-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200 text-gray-100 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:mt-6"
                              aria-label={`ลบรอบที่ ${index + 1}`}
                            >
                              <Trash2 className="size-4" />
                            </button>
                          ) : null}
                        </div>
                        <div className="mt-2 space-y-1 pl-0 sm:pl-[4.75rem]">
                          {preview ? (
                            <p className="text-xs text-defualt-text">
                              {preview}
                            </p>
                          ) : null}
                          {rowIssue ? (
                            <p className="text-xs font-medium text-rose-600">
                              {rowIssue}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={addScheduledTimeRow}
                  disabled={
                    state.scheduledLocalTimes.length >= MAX_SCHEDULED_TIMES
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-4xl border border-dashed border-brown-100 px-3 py-2 text-xs font-medium text-brown-100 transition hover:bg-brown-yellow-5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="size-3.5" />
                  เพิ่มรอบส่ง
                  {state.scheduledLocalTimes.length > 0 ? (
                    <span className="font-normal text-gray-100">
                      (+1 วัน เวลาเดิม)
                    </span>
                  ) : null}
                </button>
              </div>
            ) : null}

            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <h4 className="text-sm font-semibold text-defualt-text">
                สรุปก่อนส่ง
              </h4>
              <dl className="mt-3 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-gray-100">กลุ่มเป้าหมาย</dt>
                  <dd className="mt-1.5">
                    {isOneOnOne ? (
                      <span className="text-defualt-text">
                        สมาชิกที่เลือกไว้ ({memberIds?.length ?? 0} คน)
                      </span>
                    ) : filterSummaryChips.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5">
                        {filterSummaryChips.map((chip, index) => (
                          <div
                            key={chip.id}
                            className="inline-flex items-center gap-1.5"
                          >
                            {index > 0 ? (
                              <span
                                className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-stone-500"
                                aria-hidden
                              >
                                และ
                              </span>
                            ) : null}
                            <span className="rounded-4xl border border-gray-200 bg-gray-10 px-2.5 py-1 text-xs text-defualt-text">
                              {chip.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-defualt-text">ทุกสมาชิก</span>
                    )}
                    {preview ? (
                      <p className="mt-1.5 text-xs text-gray-100">
                        ประมาณการ{" "}
                        <span className="font-medium text-brown-100">
                          {formatNumber(preview.count)}
                        </span>{" "}
                        คน
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-gray-100">
                        ยังไม่ได้ Preview จำนวนสมาชิก
                      </p>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-100">ของรางวัล</dt>
                  <dd className="mt-1 font-medium text-defualt-text">
                    {rewardSummaryText}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-100">เวลาส่ง</dt>
                  <dd className="mt-1 font-medium text-defualt-text">
                    {state.scheduleMode === "now"
                      ? "ส่งทันที"
                      : state.scheduledLocalTimes.length > 0
                        ? state.scheduledLocalTimes
                            .map((value) =>
                              formatDateTimeDisplay(`${value}:00+07:00`),
                            )
                            .join(" · ")
                        : "ยังไม่ได้เลือกรอบส่ง"}
                  </dd>
                </div>
              </dl>
            </div>

            {blockingSteps.length > 0 ? (
              <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-800">
                {blockingSteps.map((item) => {
                  const issue = stepIssuesById[item.id]?.[0];
                  if (!issue) return null;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <p>
                        ติดอยู่ที่ขั้นตอน {item.number} ({item.label}): {issue}
                      </p>
                      {item.id !== step ? (
                        <button
                          type="button"
                          onClick={() => goToStep(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-rose-700 underline-offset-2 hover:underline"
                        >
                          ไปแก้ไขขั้นตอน {item.number} →
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : submitError ? (
              <p className="text-sm text-red-100">{submitError}</p>
            ) : null}

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
              <button
                type="button"
                onClick={() => goToStep("message")}
                className={SECONDARY_BTN_CLASS}
              >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                <span>ย้อนกลับ</span>
                <span className="font-normal text-stone-400">· ข้อความ</span>
              </button>
              <button
                type="button"
                disabled={
                  isSubmitting || previewLoading || hasBlockingStepIssues
                }
                onClick={() => void handleSubmit()}
                className={PRIMARY_BTN_CLASS}
              >
                {isSubmitting ? "กำลังส่ง..." : resolvedSubmitLabel}
              </button>
            </div>
          </section>
          {livePreview}
        </div>
      ) : null}
    </div>
  );
}
