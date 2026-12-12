"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BroadcastDetailModal from "@/components/broadcasts/BroadcastDetailModal";
import {
  broadcastStateClassName,
  broadcastStateLabel,
} from "@/components/broadcasts/broadcastShared";
import { compactTableClassName } from "@/components/util/data-table";
import dialog from "@/components/util/dialog";
import {
  cancelBroadcast,
  getActiveBroadcast,
  getBroadcasts,
} from "@/services/broadcasts/broadcasts";
import type { PortalBroadcast } from "@/services/broadcasts/types";
import { formatDateTime } from "@/utils/datetime";
import { handleError } from "@/utils/errors";
import { formatNumber } from "@/utils/format";

const PAGE_SIZE = 20;
const POLL_MS = 4000;

type BroadcastHistoryPanelProps = {
  refreshKey?: number;
};

export default function BroadcastHistoryPanel({
  refreshKey = 0,
}: BroadcastHistoryPanelProps) {
  const [broadcasts, setBroadcasts] = useState<PortalBroadcast[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<PortalBroadcast | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const loadRequestId = useRef(0);

  const loadHistory = useCallback(async (nextOffset: number) => {
    const requestId = ++loadRequestId.current;
    setLoading(true);
    setError(null);
    try {
      const response = await getBroadcasts({
        source: "manual",
        limit: PAGE_SIZE,
        offset: nextOffset,
      });
      if (requestId !== loadRequestId.current) return;
      setBroadcasts(response.broadcasts);
      setTotal(response.total);
      setOffset(nextOffset);
    } catch (loadError) {
      if (requestId !== loadRequestId.current) return;
      setError(handleError(loadError).message);
      setBroadcasts([]);
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, []);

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
      void loadHistory(0);
      void loadActive();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadHistory, loadActive, refreshKey]);

  useEffect(() => {
    if (!active || (active.state !== "pending" && active.state !== "running")) {
      return;
    }
    const timer = setInterval(() => {
      void (async () => {
        const next = await loadActive();
        if (!next || (next.state !== "pending" && next.state !== "running")) {
          void loadHistory(offset);
        }
      })();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [active, loadActive, loadHistory, offset]);

  const handleCancel = async () => {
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
      await loadHistory(offset);
    } catch (cancelError) {
      setError(handleError(cancelError).message);
    } finally {
      setCancelling(false);
    }
  };

  const rewardSummary = (broadcast: PortalBroadcast) => {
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
  };

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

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
                onClick={() => void handleCancel()}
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

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <table className={`min-w-full text-left ${compactTableClassName}`}>
          <thead className="bg-gray-10 text-gray-100">
            <tr>
              <th className="px-3 py-2 font-medium">ชื่อ</th>
              <th className="px-3 py-2 font-medium">วันเวลา</th>
              <th className="px-3 py-2 font-medium">ผู้รับ</th>
              <th className="px-3 py-2 font-medium">รางวัล</th>
              <th className="px-3 py-2 font-medium">LINE</th>
              <th className="px-3 py-2 font-medium">สถานะ</th>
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
              broadcasts.map((broadcast) => (
                <tr
                  key={broadcast.id}
                  className="cursor-pointer border-t border-gray-200 hover:bg-gray-10/60"
                  onClick={() => setSelectedId(broadcast.id)}
                >
                  <td className="px-3 py-2 font-medium text-defualt-text">
                    {broadcast.name}
                    {broadcast.dry_run ? (
                      <span className="ml-2 text-xs font-normal text-gray-100">
                        ทดสอบส่ง
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 text-gray-100">
                    {formatDateTime(broadcast.create_date)}
                  </td>
                  <td className="px-3 py-2 text-defualt-text">
                    {formatNumber(broadcast.total_recipients)}
                  </td>
                  <td className="px-3 py-2 text-gray-100">
                    {rewardSummary(broadcast)}
                  </td>
                  <td className="px-3 py-2 text-gray-100">
                    {formatNumber(broadcast.line_sent)} /{" "}
                    {formatNumber(broadcast.line_failed)} ไม่สำเร็จ
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${broadcastStateClassName(broadcast.state)}`}
                    >
                      {broadcastStateLabel(broadcast.state)}
                    </span>
                  </td>
                </tr>
              ))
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
            onClick={() => void loadHistory(Math.max(0, offset - PAGE_SIZE))}
            className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            ก่อนหน้า
          </button>
          <button
            type="button"
            disabled={offset + PAGE_SIZE >= total || loading}
            onClick={() => void loadHistory(offset + PAGE_SIZE)}
            className="cursor-pointer rounded-4xl border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            ถัดไป
          </button>
        </div>
      </div>

      <BroadcastDetailModal
        broadcastId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
