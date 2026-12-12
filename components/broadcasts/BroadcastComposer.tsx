"use client";

import { useEffect, useMemo, useState } from "react";
import AudienceFilters from "@/components/broadcasts/AudienceFilters";
import BubbleMessageForm from "@/components/broadcasts/BubbleMessageForm";
import LineBubblePreview from "@/components/broadcasts/LineBubblePreview";
import RewardSelector from "@/components/broadcasts/RewardSelector";
import {
  buildApiFilters,
  buildBubblePayload,
  buildRewardPayload,
  createDefaultComposerState,
  type BroadcastComposerState,
  type RewardMode,
} from "@/components/broadcasts/broadcastShared";
import dialog from "@/components/util/dialog";
import {
  createBroadcast,
  previewBroadcast,
} from "@/services/broadcasts/broadcasts";
import type {
  BroadcastPreviewResponse,
  PortalBroadcast,
} from "@/services/broadcasts/types";
import { getCoupons } from "@/services/coupons/coupons";
import type { PortalCoupon } from "@/services/coupons/types";
import { getCurrencies } from "@/services/currencies/currencies";
import type { PortalCurrency } from "@/services/currencies/types";
import { getTiers } from "@/services/tiers/tiers";
import type { PortalTier } from "@/services/tiers/types";
import { handleError } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

function friendlyBroadcastError(error: unknown): string {
  const appError = handleError(error);
  if (
    appError.message === "line_channel_access_token_required" ||
    (typeof appError.raw === "object" &&
      appError.raw !== null &&
      "response" in appError.raw &&
      (appError.raw as { response?: { data?: { error?: string } } }).response
        ?.data?.error === "line_channel_access_token_required")
  ) {
    return "ต้องตั้งค่า LINE Channel Access Token ก่อนจึงจะส่ง Broadcast ได้";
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
  const [state, setState] = useState<BroadcastComposerState>(() =>
    createDefaultComposerState(partnerName),
  );
  const [tiers, setTiers] = useState<PortalTier[]>([]);
  const [coupons, setCoupons] = useState<PortalCoupon[]>([]);
  const [currencies, setCurrencies] = useState<PortalCurrency[]>([]);
  const [preview, setPreview] = useState<BroadcastPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resourcesError, setResourcesError] = useState<string | null>(null);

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
      return `Coupon: ${selectedCoupon.name}`;
    }
    if (state.rewardMode === "points" && state.pointValue) {
      const currency =
        currencies.find((item) => item.id === state.pointCurrencyId)?.name ??
        "Point";
      return `+${state.pointValue} ${currency}`;
    }
    return null;
  }, [
    currencies,
    selectedCoupon,
    state.pointCurrencyId,
    state.pointValue,
    state.rewardMode,
  ]);

  const patchState = (patch: Partial<BroadcastComposerState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const handleRewardModeChange = (mode: RewardMode) => {
    patchState({
      rewardMode: mode,
      couponId: mode === "coupon" ? state.couponId : 0,
    });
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
    } catch (error) {
      setPreview(null);
      setPreviewError(friendlyBroadcastError(error));
    } finally {
      setPreviewLoading(false);
    }
  };

  const validateBeforeSend = (): string | null => {
    if (!state.name.trim()) return "กรุณาระบุชื่อ Broadcast";
    if (state.messageType === "bubble") {
      if (!state.bubble.title?.trim()) return "กรุณาระบุ Title ของ Bubble";
      if (state.bubble.cta_url?.trim() && !state.bubble.cta_url.startsWith("https://")) {
        return "CTA URL ต้องขึ้นต้นด้วย https://";
      }
      if (
        state.bubble.hero_image_url?.trim() &&
        !state.bubble.hero_image_url.startsWith("https://")
      ) {
        return "Hero image URL ต้องขึ้นต้นด้วย https://";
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
      } catch (error) {
        setSubmitError(friendlyBroadcastError(error));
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
        ? `จะแจก Coupon ให้เฉพาะ ${formatNumber(latestPreview.count)} สมาชิกที่ match`
        : reward?.type === "points"
          ? `จะแจก Point ให้เฉพาะ ${formatNumber(latestPreview.count)} สมาชิกที่ match`
          : "ไม่มีการแจกของรางวัล";

    const result = await dialog.fire({
      title: state.dryRun ? "ยืนยัน Dry run?" : "ยืนยันส่ง Broadcast?",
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
              Dry run: จะไม่ส่ง LINE และไม่มอบของรางวัลจริง
            </p>
          ) : null}
        </div>
      ),
      confirmText: state.dryRun ? "รัน Dry run" : "ส่งเลย",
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
      setPreview(null);
    } catch (error) {
      setSubmitError(friendlyBroadcastError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={compact ? "space-y-5" : "space-y-6"}>
      {memberSummary}

      {resourcesError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-100">
          {resourcesError}
        </div>
      ) : null}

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
            lastActiveDefinition={preview?.last_active_definition}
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
            Coupon pool: เหลือ {formatNumber(preview.coupon_pool.available)} โค้ด
            {preview.coupon_pool.sufficient
              ? " · พอสำหรับสมาชิกที่ match"
              : ` · ไม่พอสำหรับ ${formatNumber(preview.count)} คน`}
          </div>
        ) : null}
        {preview && preview.sample.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-xl border border-gray-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-gray-10 text-gray-100">
                <tr>
                  <th className="px-3 py-2 font-medium">ชื่อ</th>
                  <th className="px-3 py-2 font-medium">Tier</th>
                  <th className="px-3 py-2 font-medium">เบอร์</th>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <div
        className={
          compact
            ? "space-y-5"
            : "grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]"
        }
      >
        <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-defualt-text">
            ข้อความ LINE
          </h3>
          <BubbleMessageForm
            name={state.name}
            onNameChange={(name) => patchState({ name })}
            messageType={state.messageType}
            onMessageTypeChange={(messageType) => patchState({ messageType })}
            messageText={state.messageText}
            onMessageTextChange={(messageText) => patchState({ messageText })}
            bubble={state.bubble}
            onBubbleChange={(bubble) => patchState({ bubble })}
            couponImageHint={
              state.rewardMode === "coupon" ? selectedCoupon?.image_url : null
            }
          />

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

          <div className="flex flex-wrap gap-4 border-t border-gray-200 pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-defualt-text">
              <input
                type="checkbox"
                checked={state.sendLine}
                onChange={(event) =>
                  patchState({ sendLine: event.target.checked })
                }
                className="accent-brown-100"
              />
              ส่งข้อความ LINE
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-defualt-text">
              <input
                type="checkbox"
                checked={state.dryRun}
                onChange={(event) =>
                  patchState({ dryRun: event.target.checked })
                }
                className="accent-brown-100"
              />
              Dry run (ทดสอบโดยไม่ส่งจริง)
            </label>
          </div>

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

        <aside className={compact ? "" : "xl:sticky xl:top-4 xl:self-start"}>
          <div className="mb-3 flex items-center justify-between">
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
            Preview เป็น mockup ใน Portal — ข้อความจริงจะถูกแปลงเป็น LINE Flex
            Bubble ฝั่ง backend
          </p>
        </aside>
      </div>
    </div>
  );
}
