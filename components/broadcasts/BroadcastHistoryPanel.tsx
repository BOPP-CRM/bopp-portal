"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BroadcastDetailModal from "@/components/broadcasts/BroadcastDetailModal";
import {
  audienceSummaryFromBroadcast,
  broadcastScheduleDisplayValue,
  broadcastStateClassName,
  broadcastStateLabel,
  isScheduledBroadcast,
  isSentBroadcast,
  messageTitleFromBroadcast,
} from "@/components/broadcasts/broadcastShared";
import { compactTableClassName } from "@/components/util/data-table";
import dialog from "@/components/util/dialog";
import FilterGroup, { FilterBar } from "@/components/util/FilterGroup";
import {
  cancelBroadcast,
  getActiveBroadcast,
  getBroadcasts,
  updateBroadcast,
} from "@/services/broadcasts/broadcasts";
import type { PortalBroadcast } from "@/services/broadcasts/types";
import {
  formatDateTimeDisplay,
  getThaiDatetimeLocalValue,
  toBangkokIsoDateTime,
  toDatetimeLocalValue,
} from "@/utils/datetime";
import { handleError } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

const PAGE_SIZE = 20;
const POLL_MS = 4000;

type StatusTab = "all" | "scheduled" | "sent" | "cancelled";

type BroadcastHistoryPanelProps = {
  refreshKey?: number;
  onCopySchedule?: (broadcast: PortalBroadcast) => void;
};

function matchesStatusTab(
  broadcast: PortalBroadcast,
  tab: StatusTab,
): boolean {
  if (tab === "all") return true;
  if (tab === "scheduled") return isScheduledBroadcast(broadcast);
  if (tab === "cancelled") return broadcast.state === "cancelled";
  if (tab === "sent") return isSentBroadcast(broadcast);
  return true;
}

function rewardSummary(broadcast: PortalBroadcast) {
  const reward =
    broadcast.reward && typeof broadcast.reward === "object"
      ? broadcast.reward
      : null;
  if (reward?.type === "coupon") {
    return `Coupon: ${reward.coupon.name}`;
  }
  if (reward?.type === "points") {
    return `Point: ${reward.points.value} ${reward.points.currency || ""}`.trim();
  }
  if (broadcast.include_coupon && broadcast.coupon) {
    return `Coupon: ${broadcast.coupon.name}`;
  }
  if (broadcast.include_points) {
    return `Point × ${formatNumber(broadcast.points_granted ?? 0)}`;
  }
  return "-";
}

export default function BroadcastHistoryPanel({
  refreshKey = 0,
  onCopySchedule,
}: BroadcastHistoryPanelProps) {
  const [broadcasts, setBroadcasts] = useState<PortalBroadcast[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<PortalBroadcast | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [counts, setCounts] = useState({
    all: 0,
    scheduled: 0,
    sent: 0,
    cancelled: 0,
  });
  const [rescheduleId, setRescheduleId] = useState<number | null>(null);
  const [rescheduleValue, setRescheduleValue] = useState("");
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [rowBusyId, setRowBusyId] = useState<number | null>(null);
  const loadRequestId = useRef(0);

  const apiStateForTab = (tab: StatusTab): string | undefined => {
    if (tab === "scheduled") return "scheduled";
    if (tab === "cancelled") return "cancelled";
    if (tab === "sent") return "done,sent,completed,running,failed,pending";
    return undefined;
  };

  const loadCounts = useCallback(async () => {
    try {
      const [allRes, scheduledRes, sentRes, cancelledRes] = await Promise.all([
        getBroadcasts({ source: "manual", limit: 1, offset: 0 }),
        getBroadcasts({
          source: "manual",
          limit: 1,
          offset: 0,
          state: "scheduled",
        }),
        getBroadcasts({
          source: "manual",
          limit: 1,
          offset: 0,
          state: "done,sent,completed,running,failed,pending",
        }),
        getBroadcasts({
          source: "manual",
          limit: 1,
          offset: 0,
          state: "cancelled",
        }),
      ]);
      setCounts({
        all: allRes.total,
        scheduled: scheduledRes.total,
        sent: sentRes.total,
        cancelled: cancelledRes.total,
      });
    } catch {
      // Counts are best-effort; list load will surface errors.
    }
  }, []);

  const loadHistory = useCallback(
    async (nextOffset: number, tab: StatusTab = statusTab) => {
      const requestId = ++loadRequestId.current;
      setLoading(true);
      setError(null);
      try {
        const response = await getBroadcasts({
          source: "manual",
          limit: PAGE_SIZE,
          offset: nextOffset,
          state: apiStateForTab(tab),
        });
        if (requestId !== loadRequestId.current) return;
        const filtered = response.broadcasts.filter((item) =>
          matchesStatusTab(item, tab),
        );
        setBroadcasts(filtered);
        setTotal(response.total);
        setOffset(nextOffset);
      } catch (loadError) {
        if (requestId !== loadRequestId.current) return;
        setError(handleError(loadError).message);
        setBroadcasts([]);
      } finally {
        if (requestId === loadRequestId.current) setLoading(false);
      }
    },
    [statusTab],
  );

  const loadActive = useCallback(async () => {
    try {
      const broadcast = await getActiveBroadcast();
      setActive(broadcast);
      return broadcast;
    } catch {
      setActive(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadHistory(0, statusTab);
      void loadActive();
      void loadCounts();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadHistory, loadActive, loadCounts, refreshKey, statusTab]);

  useEffect(() => {
    if (!active || (active.state !== "pending" && active.state !== "running")) {
      return;
    }
    const timer = setInterval(() => {
      void (async () => {
        const next = await loadActive();
        if (!next || (next.state !== "pending" && next.state !== "running")) {
          void loadHistory(offset, statusTab);
          void loadCounts();
        }
      })();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [active, loadActive, loadHistory, loadCounts, offset, statusTab]);

  const handleCancelActive = async () => {
    if (!active) return;
    const result = await dialog.fire({
      title: "ยกเลิก Broadcast?",
      description: `ต้องการยกเลิก “${active.name}” ที่กำลังทำงานอยู่หรือไม่`,
      confirmText: "ยกเลิกงาน",
      cancelText: "ปิด",
      confirmVariant: "danger",
    });
    if (!result.isConfirmed) return;

    setCancelling(true);
    try {
      await cancelBroadcast(active.id);
      await loadActive();
      await loadHistory(offset, statusTab);
      await loadCounts();
    } catch (cancelError) {
      setError(handleError(cancelError).message);
    } finally {
      setCancelling(false);
    }
  };

  const handleCancelScheduled = async (broadcast: PortalBroadcast) => {
    const result = await dialog.fire({
      title: "ยกเลิก Broadcast ที่รอส่ง?",
      description: `ต้องการยกเลิก “${broadcast.name}” ที่ตั้งเวลาไว้หรือไม่`,
      confirmText: "ยกเลิก",
      cancelText: "ปิด",
      confirmVariant: "danger",
    });
    if (!result.isConfirmed) return;

    setRowBusyId(broadcast.id);
    try {
      await cancelBroadcast(broadcast.id);
      await loadHistory(offset, statusTab);
      await loadCounts();
    } catch (cancelError) {
      setError(handleError(cancelError).message);
    } finally {
      setRowBusyId(null);
    }
  };

  const openReschedule = (broadcast: PortalBroadcast) => {
    setRescheduleId(broadcast.id);
    setRescheduleValue(
      toDatetimeLocalValue(broadcast.scheduled_at) ||
        getThaiDatetimeLocalValue(),
    );
  };

  const saveReschedule = async () => {
    if (!rescheduleId) return;
    const iso = toBangkokIsoDateTime(rescheduleValue);
    if (!iso) {
      setError("รูปแบบวันเวลาไม่ถูกต้อง");
      return;
    }
    setRescheduleSaving(true);
    try {
      await updateBroadcast(rescheduleId, { scheduled_at: iso });
      setRescheduleId(null);
      await loadHistory(offset, statusTab);
      await loadCounts();
    } catch (saveError) {
      setError(handleError(saveError).message);
    } finally {
      setRescheduleSaving(false);
    }
  };

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const statusOptions: { value: StatusTab; label: string }[] = [
    { value: "all", label: `ทั้งหมด (${formatNumber(counts.all)})` },
    {
      value: "scheduled",
      label: `รอส่ง (${formatNumber(counts.scheduled)})`,
    },
    { value: "sent", label: `ส่งแล้ว (${formatNumber(counts.sent)})` },
    {
      value: "cancelled",
      label: `ยกเลิกแล้ว (${formatNumber(counts.cancelled)})`,
    },
  ];

  return (
    <div className="space-y-4">
      {active && (active.state === "pending" || active.state === "running") ? (
        <div className="rounded-2xl border border-brown-100 bg-brown-yellow-5 px-4 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-brown-100">
                มี Broadcast กำลังทำงาน
              </p>
              <p className="mt-1 text-sm text-defualt-text">
                {active.name} · {broadcastStateLabel(active.state)} · ประมวลผล{" "}
                {formatNumber(active.processed)}/
                {formatNumber(active.total_recipients)}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedId(active.id)}
                className="cursor-pointer rounded-4xl border border-brown-100 px-3 py-1.5 text-sm font-medium text-brown-100 hover:bg-white"
              >
                ดูรายละเอียด
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleCancelActive()}
                className="cursor-pointer rounded-4xl bg-red-100 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-100/80 disabled:opacity-60"
              >
                {cancelling ? "กำลังยกเลิก..." : "Cancel"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-100">
          {error}
        </div>
      ) : null}

      <FilterBar>
        <FilterGroup
          ariaLabel="สถานะ Broadcast"
          options={statusOptions}
          value={statusTab}
          onChange={(next) => {
            setStatusTab(next);
            setOffset(0);
          }}
        />
      </FilterBar>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <table className={`min-w-full text-left ${compactTableClassName}`}>
          <thead className="bg-gray-10 text-gray-100">
            <tr>
              <th className="px-3 py-2 font-medium">ชื่อ / ข้อความ</th>
              <th className="px-3 py-2 font-medium">วันเวลา</th>
              <th className="px-3 py-2 font-medium">กลุ่มเป้าหมาย</th>
              <th className="px-3 py-2 font-medium">รางวัล</th>
              <th className="px-3 py-2 font-medium">สถานะ</th>
              <th className="px-3 py-2 font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-gray-100">
                  กำลังโหลด...
                </td>
              </tr>
            ) : broadcasts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-gray-100">
                  ยังไม่มีประวัติ Broadcast
                </td>
              </tr>
            ) : (
              broadcasts.map((broadcast) => {
                const scheduled = isScheduledBroadcast(broadcast);
                return (
                  <tr
                    key={broadcast.id}
                    className="border-t border-gray-200 hover:bg-gray-10/60"
                  >
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => setSelectedId(broadcast.id)}
                        className="cursor-pointer text-left"
                      >
                        <p className="font-medium text-defualt-text">
                          {broadcast.name}
                          {broadcast.dry_run ? (
                            <span className="ml-2 text-xs font-normal text-gray-100">
                              ทดสอบส่ง
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-100">
                          {messageTitleFromBroadcast(broadcast)}
                        </p>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-gray-100">
                      <p>
                        {formatDateTimeDisplay(
                          broadcastScheduleDisplayValue(broadcast),
                        )}
                      </p>
                      {scheduled ? (
                        <p className="mt-0.5 text-xs text-amber-800">รอส่ง</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-100">
                      {audienceSummaryFromBroadcast(broadcast)}
                      <p className="mt-0.5">
                        ผู้รับ {formatNumber(broadcast.total_recipients)}
                      </p>
                    </td>
                    <td className="px-3 py-2 text-gray-100">
                      {rewardSummary(broadcast)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${broadcastStateClassName(broadcast.state)}`}
                      >
                        {broadcastStateLabel(broadcast.state)}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {scheduled ? (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReschedule(broadcast)}
                            className="cursor-pointer rounded-4xl border border-gray-200 px-2.5 py-1 text-xs font-medium text-defualt-text hover:bg-gray-10"
                          >
                            แก้เวลา
                          </button>
                          {onCopySchedule ? (
                            <button
                              type="button"
                              onClick={() => onCopySchedule(broadcast)}
                              className="cursor-pointer rounded-4xl border border-brown-100 px-2.5 py-1 text-xs font-medium text-brown-100 hover:bg-brown-yellow-5"
                            >
                              คัดลอกตั้งเวลาใหม่
                            </button>
                          ) : null}
                          <button
                            type="button"
                            disabled={rowBusyId === broadcast.id}
                            onClick={() => void handleCancelScheduled(broadcast)}
                            className="cursor-pointer rounded-4xl border border-red-200 px-2.5 py-1 text-xs font-medium text-red-100 hover:bg-red-50 disabled:opacity-60"
                          >
                            {rowBusyId === broadcast.id
                              ? "กำลังยกเลิก..."
                              : "ยกเลิก"}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedId(broadcast.id)}
                          className="cursor-pointer text-xs font-medium text-brown-100 hover:underline"
                        >
                          ดูรายละเอียด
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-100">
          หน้า {page} / {pageCount} · ทั้งหมด {formatNumber(total)} รายการ
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={offset <= 0 || loading}
            onClick={() =>
              void loadHistory(Math.max(0, offset - PAGE_SIZE), statusTab)
            }
            className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            ก่อนหน้า
          </button>
          <button
            type="button"
            disabled={offset + PAGE_SIZE >= total || loading}
            onClick={() => void loadHistory(offset + PAGE_SIZE, statusTab)}
            className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            ถัดไป
          </button>
        </div>
      </div>

      {rescheduleId !== null ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-lg">
            <h3 className="text-base font-semibold text-defualt-text">
              แก้เวลาส่ง
            </h3>
            <p className="mt-1 text-xs text-gray-100">
              เวลาไทย Asia/Bangkok (UTC+7)
            </p>
            <input
              type="datetime-local"
              value={rescheduleValue}
              onChange={(event) => setRescheduleValue(event.target.value)}
              className="mt-4 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brown-100"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleId(null)}
                className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1.5 text-sm"
              >
                ปิด
              </button>
              <button
                type="button"
                disabled={rescheduleSaving}
                onClick={() => void saveReschedule()}
                className="cursor-pointer rounded-4xl bg-brown-100 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {rescheduleSaving ? "กำลังบันทึก..." : "บันทึกเวลา"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <BroadcastDetailModal
        broadcastId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
