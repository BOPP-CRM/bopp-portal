"use client";

import { useEffect, useMemo, useState } from "react";
import AudienceFilters from "@/components/broadcasts/AudienceFilters";
import BubbleMessageForm from "@/components/broadcasts/BubbleMessageForm";
import LineBubblePreview from "@/components/broadcasts/LineBubblePreview";
import RewardSelector from "@/components/broadcasts/RewardSelector";
import {
  BUBBLE_TEMPLATES,
  buildApiFilters,
  buildBubblePayload,
  buildRewardPayload,
  createDefaultComposerState,
  createDefaultBubble,
  formatCouponRewardLabel,
  formatPointsRewardLabel,
  isInvalidHeroImageUrl,
  partnerCanBroadcast,
  pickDefaultRewardCta,
  type BroadcastComposerState,
  type BubbleTemplate,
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
  DefaultRewardCtaMap,
  PortalBroadcast,
} from "@/services/broadcasts/types";
import { getCoupons } from "@/services/coupons/coupons";
import type { PortalCoupon } from "@/services/coupons/types";
import { getCurrencies } from "@/services/currencies/currencies";
import type { PortalCurrency } from "@/services/currencies/types";
import { getTiers } from "@/services/tiers/tiers";
import type { PortalTier } from "@/services/tiers/types";
import { formatDateTimeDisplay } from "@/utils/datetime";
import { handleError } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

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
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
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
    // Never show a false "not connected" warning when partner.can_broadcast is true.
    if (canBroadcast) {
      return "ส่งไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
    }
    return "ยังไม่ได้เชื่อมต่อ LINE กรุณาไปที่การเชื่อมต่อเพื่อตั้งค่าก่อน";
  }
  return appError.message;
}

type BroadcastComposerProps = {
  partnerName?: string;
  memberIds?: number[];
  memberSummary?: React.ReactNode;
  submitLabel?: string;
  onSuccess?: (broadcast: PortalBroadcast) => void;
  compact?: boolean;
};

export default function BroadcastComposer({
  partnerName,
  memberIds,
  memberSummary,
  submitLabel = "ส่ง Broadcast",
  onSuccess,
  compact = false,
}: BroadcastComposerProps) {
  const { me } = useApp();
  const canBroadcast = partnerCanBroadcast(me?.partner);
  const partnerRewardCta = me?.partner.default_reward_cta;

  const [state, setState] = useState<BroadcastComposerState>(() =>
    createDefaultComposerState(partnerName),
  );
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
  const [previewRewardCta, setPreviewRewardCta] =
    useState<DefaultRewardCtaMap | null>(null);
  const rewardCtaMap = previewRewardCta ?? partnerRewardCta ?? null;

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
    if (state.rewardMode === "points" && state.pointValue) {
      const currency =
        currencies.find((item) => item.id === state.pointCurrencyId)?.name ??
        "Points";
      return formatPointsRewardLabel(state.pointValue, currency);
    }
    return null;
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
      if (
        previousAuto &&
        next.cta_url?.trim() === previousAuto.cta_url
      ) {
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
      // Never prefill header from partner name; templates may set it explicitly.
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

  const validateBeforeSend = (): string | null => {
    if (!state.name.trim()) return "กรุณาระบุชื่อ Broadcast";
    if (state.messageType === "bubble") {
      if (!state.bubble.title?.trim()) return "กรุณาระบุ Title ของ Bubble";
      const ctaUrl = state.bubble.cta_url?.trim() || "";
      if (ctaUrl && !ctaUrl.startsWith("https://")) {
        return "CTA URL ต้องขึ้นต้นด้วย https://";
      }
      // Hero is optional — only validate https when a non-empty URL is present.
      if (isInvalidHeroImageUrl(state.bubble.hero_image_url)) {
        return "รูป Hero ต้องเป็น URL แบบ https";
      }
      if (state.bubble.cta_label?.trim() && !state.bubble.cta_url?.trim()) {
        return "กรุณาระบุ CTA URL เมื่อมีข้อความปุ่มกด หรือเลือกของรางวัลเพื่อใช้ลิงก์อัตโนมัติ";
      }
    } else if (!state.messageText.trim()) {
      return "กรุณาระบุข้อความ";
    }
    if (state.rewardMode === "coupon" && state.couponId <= 0) {
      return "กรุณาเลือก Coupon";
    }
    if (state.rewardMode === "points") {
      const value = Number(state.pointValue);
      if (!value || value <= 0) return "กรุณาระบุจำนวน Point ที่ถูกต้อง";
      if (state.pointCurrencyId <= 0) return "กรุณาเลือกสกุล Point";
    }
    return null;
  };

  const handleSubmit = async () => {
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

    if (
      latestPreview.coupon_pool &&
      !latestPreview.coupon_pool.sufficient
    ) {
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

    const result = await dialog.fire({
      title: state.dryRun ? "ยืนยันทดสอบส่ง?" : "ยืนยันส่ง Broadcast?",
      description: (
        <div className="space-y-2 text-left text-sm text-gray-100">
          <p>
            ชื่อ: <span className="font-medium text-defualt-text">{state.name}</span>
          </p>
          <p>
            จำนวนผู้รับ:{" "}
            <span className="font-medium text-defualt-text">
              {formatNumber(latestPreview.count)} คน
            </span>
          </p>
          <p>{rewardNotice}</p>
          {state.dryRun ? (
            <p className="text-brown-100">
              โหมดทดสอบ: จะไม่ส่ง LINE และไม่มอบของรางวัลจริง
            </p>
          ) : null}
        </div>
      ),
      confirmText: state.dryRun ? "ทดสอบส่ง" : "ส่งเลย",
      cancelText: "ยกเลิก",
      confirmVariant: "primary",
    });

    if (!result.isConfirmed) return;

    setIsSubmitting(true);
    try {
      const payloadBubble = buildBubblePayload(state.bubble);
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
      });
      onSuccess?.(broadcast);
      setState(createDefaultComposerState(partnerName));
      setCtaManual(false);
      setActiveTemplateId(null);
      setPreview(null);
    } catch (error) {
      setSubmitError(friendlyBroadcastError(error, canBroadcast));
    } finally {
      setIsSubmitting(false);
    }
  };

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

  // 1-on-1 composer (member detail modal) already shows the selected member card.
  const isOneOnOne = Boolean(memberIds && memberIds.length > 0);

  const layoutClass = compact
    ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,300px)]"
    : "grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]";

  return (
    <div className={compact ? "space-y-5" : "space-y-6"}>
      {memberSummary}

      {resourcesError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-100">
          {resourcesError}
        </div>
      ) : null}

      {!isOneOnOne ? (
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
            />
          </div>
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
                    <th className="px-3 py-2 font-medium">ชื่อ</th>
                    <th className="px-3 py-2 font-medium">Tier</th>
                    <th className="px-3 py-2 font-medium">เบอร์</th>
                    <th className="px-3 py-2 font-medium">ใช้งานล่าสุด</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.sample.map((sample) => (
                    <tr key={sample.id} className="border-t border-gray-200">
                      <td className="px-3 py-2 text-defualt-text">
                        {sample.display_name}
                      </td>
                      <td className="px-3 py-2 text-gray-100">
                        {sample.tier || "-"}
                      </td>
                      <td className="px-3 py-2 text-gray-100">
                        {sample.phone_masked || "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-gray-100">
                        {formatDateTimeDisplay(
                          sample.last_active ?? sample.last_active_at,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className={layoutClass}>
        <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-defualt-text">
              ข้อความ LINE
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
            onMessageTypeChange={(messageType) => patchState({ messageType })}
            messageText={state.messageText}
            onMessageTextChange={(messageText) => patchState({ messageText })}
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

          {submitError ? (
            <p className="text-sm text-red-100">{submitError}</p>
          ) : null}

          <button
            type="button"
            disabled={isSubmitting || previewLoading}
            onClick={() => void handleSubmit()}
            className="cursor-pointer rounded-4xl bg-brown-100 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brown-100/80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "กำลังส่ง..." : submitLabel}
          </button>
        </section>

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
      </div>
    </div>
  );
}
