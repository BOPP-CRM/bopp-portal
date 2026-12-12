"use client";

import type { BroadcastBubble } from "@/services/broadcasts/types";
import type { RewardMode } from "./broadcastShared";

type LineBubblePreviewProps = {
  bubble: BroadcastBubble;
  messageType: "bubble" | "text";
  messageText?: string;
  rewardMode: RewardMode;
  rewardLabel?: string | null;
  partnerName?: string;
};

export default function LineBubblePreview({
  bubble,
  messageType,
  messageText,
  rewardMode,
  rewardLabel,
  partnerName,
}: LineBubblePreviewProps) {
  const accent = bubble.accent_color?.trim() || "#E85D04";
  const header = bubble.header_text?.trim() || partnerName || "Broadcast";
  const title = bubble.title?.trim() || "หัวข้อข้อความ";
  const body = bubble.body?.trim() || "รายละเอียดสั้น ๆ จะแสดงตรงนี้";
  const cta = bubble.cta_label?.trim() || "เปิดเลย";
  const hero = bubble.hero_image_url?.trim();

  return (
    <div className="overflow-hidden rounded-3xl border border-gray-200 bg-[#748295] shadow-sm">
      <div className="flex items-center gap-2 bg-[#516073] px-4 py-3 text-white">
        <div className="flex size-8 items-center justify-center rounded-full bg-white/15 text-xs font-semibold">
          LINE
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {partnerName || "Partner"}
          </p>
          <p className="text-[11px] text-white/70">Live Preview</p>
        </div>
      </div>

      <div className="space-y-3 bg-[linear-gradient(180deg,#8b9aab_0%,#748295_100%)] px-3 py-4">
        <div className="ml-auto w-[88%] max-w-[280px]">
          {messageType === "text" ? (
            <div className="rounded-2xl rounded-tr-md bg-white px-3 py-2 text-sm text-defualt-text shadow-sm">
              {messageText?.trim() || "ข้อความ Broadcast"}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div
                className="px-3 py-2 text-xs font-semibold tracking-wide text-white"
                style={{ backgroundColor: accent }}
              >
                {header}
              </div>

              {hero ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={hero}
                  alt=""
                  className="aspect-[20/13] w-full object-cover bg-gray-10"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="flex aspect-[20/13] items-center justify-center bg-gray-10 text-xs text-gray-100">
                  Hero image
                </div>
              )}

              <div className="space-y-2 px-3 py-3">
                <p className="text-base font-bold text-defualt-text">{title}</p>
                <p className="whitespace-pre-wrap text-sm leading-5 text-gray-100">
                  {body}
                </p>

                {rewardMode !== "none" && rewardLabel ? (
                  <div
                    className="rounded-xl border px-3 py-2 text-sm font-medium"
                    style={{
                      borderColor: `${accent}55`,
                      backgroundColor: `${accent}12`,
                      color: accent,
                    }}
                  >
                    {rewardLabel}
                  </div>
                ) : null}

                <div
                  className="rounded-xl px-3 py-2 text-center text-sm font-semibold text-white"
                  style={{ backgroundColor: accent }}
                >
                  {cta}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
