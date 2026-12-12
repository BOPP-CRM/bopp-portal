"use client";

import { useEffect, useState } from "react";
import LineBubblePreview from "@/components/broadcasts/LineBubblePreview";
import {
  broadcastStateClassName,
  broadcastStateLabel,
  formatCouponRewardLabel,
  formatPointsRewardLabel,
  isScheduledBroadcast,
} from "@/components/broadcasts/broadcastShared";
import { getBroadcast } from "@/services/broadcasts/broadcasts";
import type {
  BroadcastBubble,
  PortalBroadcast,
} from "@/services/broadcasts/types";
import { formatDateTime } from "@/utils/datetime";
import { handleError } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

const MODAL_EXIT_MS = 250;
const PAGE_SIZE = 50;

type BroadcastDetailModalProps = {
  broadcastId: number | null;
  onClose: () => void;
  onReschedule?: (broadcast: PortalBroadcast) => void;
  onCancelScheduled?: (broadcast: PortalBroadcast) => void | Promise<void>;
  onCopySchedule?: (broadcast: PortalBroadcast) => void;
  actionBusy?: boolean;
};

export default function BroadcastDetailModal({
  broadcastId,
  onClose,
  onReschedule,
  onCancelScheduled,
  onCopySchedule,
  actionBusy = false,
}: BroadcastDetailModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [broadcast, setBroadcast] = useState<PortalBroadcast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (broadcastId != null) {
      const openTimer = window.setTimeout(() => {
        setIsMounted(true);
        setIsClosing(false);
      }, 0);
      return () => window.clearTimeout(openTimer);
    }
    if (!isMounted) return;
    const closeStart = window.setTimeout(() => setIsClosing(true), 0);
    const timer = window.setTimeout(() => {
      setIsMounted(false);
      setIsClosing(false);
      setBroadcast(null);
      setError(null);
      setOffset(0);
    }, MODAL_EXIT_MS);
    return () => {
      window.clearTimeout(closeStart);
      window.clearTimeout(timer);
    };
  }, [broadcastId, isMounted]);

  useEffect(() => {
    if (broadcastId == null) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getBroadcast(broadcastId, {
          recipients: true,
          limit: PAGE_SIZE,
          offset,
        });
        if (!cancelled) setBroadcast(data);
      } catch (loadError) {
        if (!cancelled) setError(handleError(loadError).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [broadcastId, offset]);

  useEffect(() => {
    if (broadcastId == null) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [broadcastId, onClose]);

  if (!isMounted) return null;

  const bubble =
    broadcast?.bubble && typeof broadcast.bubble === "object"
      ? (broadcast.bubble as BroadcastBubble)
      : {};
  const reward =
    broadcast?.reward && typeof broadcast.reward === "object"
      ? broadcast.reward
      : null;
  const rewardMode = reward?.type ?? "none";
  const rewardLabel =
    reward?.type === "coupon"
      ? formatCouponRewardLabel(
          reward.coupon.name,
          reward.coupon.value,
          typeof reward.coupon.currency === "string"
            ? reward.coupon.currency
            : null,
        )
      : reward?.type === "points"
        ? formatPointsRewardLabel(
            reward.points.value,
            typeof reward.points.currency === "string"
              ? reward.points.currency
              : "Points",
          )
        : null;

  const recipientsTotal = broadcast?.recipients_total ?? 0;
  const canPrev = offset > 0;
  const canNext = offset + PAGE_SIZE < recipientsTotal;
  const scheduled = broadcast ? isScheduledBroadcast(broadcast) : false;
  const showScheduledActions =
    scheduled &&
    (onReschedule != null ||
      onCancelScheduled != null ||
      onCopySchedule != null);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-gray-300/50 p-4 ${
        isClosing
          ? "opacity-0 transition-opacity duration-250 ease-in"
          : "animate-dialog-backdrop-in"
      }`}
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="broadcast-detail-title"
        className={`max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-4xl bg-white p-6 shadow-[0_4px_10px_0_rgba(0,0,0,0.1)] ${
          isClosing
            ? "opacity-0 scale-95 translate-y-2 transition-all duration-250 ease-in"
            : "animate-dialog-pop-in"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="broadcast-detail-title"
              className="text-xl font-bold text-defualt-text"
            >
              {broadcast?.name ?? "รายละเอียด Broadcast"}
            </h2>
            {broadcast ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${broadcastStateClassName(broadcast.state)}`}
                >
                  {broadcastStateLabel(broadcast.state)}
                </span>
                <span className="text-sm text-gray-100">
                  {formatDateTime(broadcast.create_date)}
                </span>
                {broadcast.dry_run ? (
                  <span className="rounded-full bg-gray-10 px-2.5 py-0.5 text-xs text-gray-100">
                    ทดสอบส่ง
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {showScheduledActions && broadcast ? (
              <>
                {onReschedule ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={(event) => {
                      event.stopPropagation();
                      onReschedule(broadcast);
                    }}
                    className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1.5 text-sm font-medium text-defualt-text hover:bg-gray-10 disabled:opacity-60"
                  >
                    เลื่อนเวลา
                  </button>
                ) : null}
                {onCopySchedule ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={(event) => {
                      event.stopPropagation();
                      onCopySchedule(broadcast);
                    }}
                    className="cursor-pointer rounded-4xl border border-brown-100 px-3 py-1.5 text-sm font-medium text-brown-100 hover:bg-brown-yellow-5 disabled:opacity-60"
                  >
                    คัดลอกตั้งเวลาใหม่
                  </button>
                ) : null}
                {onCancelScheduled ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={(event) => {
                      event.stopPropagation();
                      void onCancelScheduled(broadcast);
                    }}
                    className="cursor-pointer rounded-4xl border border-red-200 px-3 py-1.5 text-sm font-medium text-red-100 hover:bg-red-50 disabled:opacity-60"
                  >
                    {actionBusy ? "กำลังยกเลิก..." : "ยกเลิก"}
                  </button>
                ) : null}
              </>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-4xl bg-gray-10 px-3 py-1.5 text-sm text-gray-100 hover:bg-gray-10/80"
            >
              ปิด
            </button>
          </div>
        </div>

        {loading && !broadcast ? (
          <p className="mt-6 text-sm text-gray-100">กำลังโหลด...</p>
        ) : null}
        {error ? <p className="mt-6 text-sm text-red-100">{error}</p> : null}

        {broadcast ? (
          <div className="mt-6 space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="ผู้รับ" value={formatNumber(broadcast.total_recipients)} />
              <Stat label="LINE ส่งแล้ว" value={formatNumber(broadcast.line_sent)} />
              <Stat label="LINE ล้มเหลว" value={formatNumber(broadcast.line_failed)} />
              <Stat
                label="ของรางวัล"
                value={
                  broadcast.include_coupon
                    ? `Coupon ${formatNumber(broadcast.coupon_granted)}`
                    : broadcast.include_points
                      ? `Point ${formatNumber(broadcast.points_granted ?? 0)}`
                      : "-"
                }
              />
            </div>

            {(broadcast.preflight_error || broadcast.last_error) && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-100">
                {broadcast.preflight_error || broadcast.last_error}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-defualt-text">
                  ตัวกรองที่ใช้
                </h3>
                <FilterSummary broadcast={broadcast} />
              </div>
              <div>
                <h3 className="mb-3 text-sm font-semibold text-defualt-text">
                  Preview
                </h3>
                <LineBubblePreview
                  bubble={bubble}
                  messageType={
                    broadcast.message_type === "text" ? "text" : "bubble"
                  }
                  messageText={
                    typeof broadcast.message_text === "string"
                      ? broadcast.message_text
                      : ""
                  }
                  rewardMode={rewardMode === "points" ? "points" : rewardMode === "coupon" ? "coupon" : "none"}
                  rewardLabel={rewardLabel}
                />
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-defualt-text">
                  ผู้รับ ({formatNumber(recipientsTotal)})
                </h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!canPrev || loading}
                    onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                    className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1 text-xs disabled:opacity-50"
                  >
                    ก่อนหน้า
                  </button>
                  <button
                    type="button"
                    disabled={!canNext || loading}
                    onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                    className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1 text-xs disabled:opacity-50"
                  >
                    ถัดไป
                  </button>
                </div>
              </div>
              <div className="overflow-hidden rounded-xl border border-gray-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-gray-10 text-gray-100">
                    <tr>
                      <th className="px-3 py-2 font-medium">สมาชิก</th>
                      <th className="px-3 py-2 font-medium">LINE</th>
                      <th className="px-3 py-2 font-medium">Coupon</th>
                      <th className="px-3 py-2 font-medium">Point</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(broadcast.recipients ?? []).length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-6 text-center text-gray-100"
                        >
                          ไม่มีรายชื่อผู้รับ
                        </td>
                      </tr>
                    ) : (
                      (broadcast.recipients ?? []).map((recipient) => (
                        <tr
                          key={recipient.id}
                          className="border-t border-gray-200"
                        >
                          <td className="px-3 py-2 text-defualt-text">
                            {recipient.display_name ?? `#${recipient.user_id}`}
                          </td>
                          <td className="px-3 py-2 text-gray-100">
                            {recipient.line_status ?? "-"}
                            {recipient.line_error ? (
                              <span className="mt-0.5 block text-xs text-red-100">
                                {recipient.line_error}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-gray-100">
                            {recipient.coupon_status ?? "-"}
                            {recipient.coupon_code ? (
                              <span className="mt-0.5 block text-xs">
                                {recipient.coupon_code}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-gray-100">
                            {recipient.point_status ?? "-"}
                            {recipient.point_value ? (
                              <span className="mt-0.5 block text-xs">
                                {recipient.point_value}
                              </span>
                            ) : null}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-10 px-3 py-3">
      <p className="text-xs text-gray-100">{label}</p>
      <p className="mt-1 text-lg font-semibold text-defualt-text">{value}</p>
    </div>
  );
}

function FilterSummary({ broadcast }: { broadcast: PortalBroadcast }) {
  const filters = broadcast.filters;
  if (!filters) {
    return <p className="text-sm text-gray-100">ไม่มีข้อมูลตัวกรอง</p>;
  }

  const rows: { label: string; value: string }[] = [];
  if (filters.member_ids && filters.member_ids.length > 0) {
    rows.push({
      label: "สมาชิกที่เลือก",
      value: `${filters.member_ids.length} คน`,
    });
  }
  if (filters.tiers && filters.tiers.length > 0) {
    rows.push({
      label: "Tier",
      value: filters.tiers.map((tier) => tier.name).join(", "),
    });
  }
  if (filters.inactive_days) {
    rows.push({
      label: "ไม่ได้ใช้งานเกิน",
      value: `${filters.inactive_days} วัน`,
    });
  }
  if (filters.last_active_from || filters.last_active_to) {
    rows.push({
      label: "Last active",
      value: `${filters.last_active_from || "-"} → ${filters.last_active_to || "-"}`,
    });
  }
  if (filters.gender && filters.gender !== "any") {
    rows.push({ label: "เพศ", value: filters.gender });
  }
  if (filters.birth_month) {
    rows.push({ label: "เดือนเกิด", value: String(filters.birth_month) });
  }
  if (filters.age_min || filters.age_max) {
    rows.push({
      label: "อายุ",
      value: `${filters.age_min || "-"} ถึง ${filters.age_max || "-"}`,
    });
  }
  if (filters.signup_from || filters.signup_to) {
    rows.push({
      label: "สมัคร",
      value: `${filters.signup_from || "-"} → ${filters.signup_to || "-"}`,
    });
  }

  if (rows.length === 0) {
    return <p className="text-sm text-gray-100">ไม่ได้ตั้งตัวกรองพิเศษ</p>;
  }

  return (
    <dl className="space-y-2 text-sm">
      {rows.map((row) => (
        <div key={row.label}>
          <dt className="text-gray-100">{row.label}</dt>
          <dd className="break-all font-medium text-defualt-text">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
