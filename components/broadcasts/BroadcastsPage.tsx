"use client";

import Link from "next/link";
import { useState } from "react";
import { getInitialVisibleConditions } from "@/components/broadcasts/AudienceFilters";
import BroadcastComposer from "@/components/broadcasts/BroadcastComposer";
import BroadcastHistoryPanel from "@/components/broadcasts/BroadcastHistoryPanel";
import {
  composerStateFromBroadcast,
  partnerCanBroadcast,
  type BroadcastComposerState,
  type BroadcastWizardStep,
  type ExtraConditionKey,
} from "@/components/broadcasts/broadcastShared";
import FilterGroup, { FilterBar } from "@/components/util/FilterGroup";
import { useApp } from "@/providers/app-provider";
import type { PortalBroadcast } from "@/services/broadcasts/types";
import { Megaphone } from "lucide-react";

type Tab = "create" | "history";

const TABS: { id: Tab; label: string }[] = [
  { id: "create", label: "สร้าง Broadcast" },
  { id: "history", label: "ประวัติ Broadcast" },
];

type ComposerDraft = {
  key: number;
  state: BroadcastComposerState;
  step: BroadcastWizardStep;
  visibleConditions: ExtraConditionKey[];
};

export default function BroadcastsPage() {
  const { me } = useApp();
  const [tab, setTab] = useState<Tab>("create");
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [composerDraft, setComposerDraft] = useState<ComposerDraft | null>(
    null,
  );

  // Token-based readiness only — never gate on line_messaging_enabled.
  const canBroadcast = partnerCanBroadcast(me?.partner);

  if (!canBroadcast) {
    return (
      <div className="p-3 md:p-5">
        <h1 className="text-2xl font-semibold text-defualt-text">Broadcast</h1>
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-brown-yellow-5 text-brown-100">
            <Megaphone className="size-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-defualt-text">
            ยังไม่พร้อมใช้งาน Broadcast
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-gray-100">
            ต้องเชื่อมต่อ LINE ของร้านก่อน จึงจะส่ง Broadcast ได้
          </p>
          <Link
            href="/dashboard/connections"
            className="mt-5 inline-flex cursor-pointer rounded-4xl bg-brown-100 px-4 py-2 text-sm font-medium text-white hover:bg-brown-100/80"
          >
            ไปที่การเชื่อมต่อ
          </Link>
        </div>
      </div>
    );
  }

  const handleCopySchedule = (broadcast: PortalBroadcast) => {
    const state = composerStateFromBroadcast(broadcast, me?.partner.name);
    setComposerDraft({
      key: Date.now(),
      state,
      step: "schedule",
      visibleConditions: getInitialVisibleConditions(state.filters),
    });
    setTab("create");
    setSuccessMessage(
      `คัดลอก “${broadcast.name}” แล้ว — ตั้งเวลารอบส่งใหม่ได้ที่ขั้นตอนส่งตอนไหน`,
    );
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  return (
    <div className="p-3 md:p-5">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-defualt-text">Broadcast</h1>
        <p className="mt-1 text-sm text-gray-100">
          ส่งข้อความ LINE แบบกรองกลุ่มเป้าหมาย พร้อมของรางวัล Coupon หรือ Point
        </p>
      </div>

      {successMessage ? (
        <div className="mb-4 rounded-xl bg-brown-yellow-5 px-3 py-2 text-sm text-brown-100">
          {successMessage}
        </div>
      ) : null}

      <FilterBar>
        <FilterGroup
          ariaLabel="Broadcast tabs"
          options={TABS.map((item) => ({ value: item.id, label: item.label }))}
          value={tab}
          onChange={setTab}
        />
      </FilterBar>

      {tab === "create" ? (
        <BroadcastComposer
          key={composerDraft?.key ?? "new"}
          partnerName={me?.partner.name}
          initialState={composerDraft?.state}
          initialStep={composerDraft?.step}
          initialVisibleConditions={composerDraft?.visibleConditions}
          onSuccess={(broadcast) => {
            setComposerDraft(null);
            setSuccessMessage(
              broadcast.dry_run
                ? `สร้างการทดสอบส่ง “${broadcast.name}” แล้ว`
                : broadcast.scheduled_at
                  ? `ตั้งเวลา Broadcast “${broadcast.name}” แล้ว`
                  : `สร้าง Broadcast “${broadcast.name}” แล้ว ระบบกำลังส่ง`,
            );
            setHistoryRefreshKey((key) => key + 1);
            setTab("history");
            setTimeout(() => setSuccessMessage(null), 4000);
          }}
        />
      ) : (
        <BroadcastHistoryPanel
          refreshKey={historyRefreshKey}
          onCopySchedule={handleCopySchedule}
        />
      )}
    </div>
  );
}
