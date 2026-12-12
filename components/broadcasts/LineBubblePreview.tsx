"use client";

import { useEffect, useState } from "react";
import type { BroadcastBubble } from "@/services/broadcasts/types";
import { getProxiedImageUrl } from "@/utils/image";
import { stripRewardDecorations, type RewardMode } from "./broadcastShared";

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
  // Empty header omits the colored bar entirely — no partner-name fallback.
  const header = bubble.header_text?.trim() || "";
  const title = bubble.title?.trim() || "";
  const body = bubble.body?.trim() || "";
  const ctaLabel = bubble.cta_label?.trim() || "";
  const ctaUrl = bubble.cta_url?.trim() || "";
  const showCta = Boolean(ctaLabel && ctaUrl);
  const hero = bubble.hero_image_url?.trim() || "";
  const [useDirectHero, setUseDirectHero] = useState(false);
  const [heroBroken, setHeroBroken] = useState(false);
  const proxiedHero = hero ? getProxiedImageUrl(hero) : "";
  const heroSrc = hero
    ? useDirectHero
      ? hero
      : proxiedHero || hero
    : "";

  useEffect(() => {
    setUseDirectHero(false);
    setHeroBroken(false);
  }, [hero]);

  const cleanRewardLabel = stripRewardDecorations(rewardLabel);
  const showReward = rewardMode !== "none" && Boolean(cleanRewardLabel);

  return (
    <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-2xl border border-gray-200 bg-[#6B7C8F] shadow-sm">
      <div className="flex items-center gap-2 bg-[#4F6073] px-3 py-2.5 text-white">
        <div className="flex size-7 items-center justify-center rounded-full bg-[#06C755] text-[10px] font-bold tracking-tight text-white">
          LINE
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {partnerName || "Partner"}
          </p>
          <p className="text-[10px] text-white/70">Live Preview</p>
        </div>
      </div>

      <div className="bg-[linear-gradient(180deg,#8798AA_0%,#6B7C8F_100%)] px-3 py-3">
        <div className="ml-auto w-[92%] max-w-[260px]">
          {messageType === "text" ? (
            <div className="rounded-2xl rounded-tr-md bg-white px-3 py-2 text-sm text-defualt-text shadow-sm">
              {messageText?.trim() || "ข้อความ Broadcast"}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              {header ? (
                <div
                  className="px-3 py-2 text-xs font-semibold tracking-wide text-white"
                  style={{ backgroundColor: accent }}
                >
                  {header}
                </div>
              ) : null}

              {/* Match real LINE Flex: omit hero entirely when no image URL / load fails */}
              {heroSrc && !heroBroken ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={useDirectHero ? "direct" : "proxy"}
                  src={heroSrc}
                  alt=""
                  className="aspect-[20/13] w-full bg-gray-10 object-cover"
                  onError={() => {
                    if (!useDirectHero && hero) {
                      setUseDirectHero(true);
                      return;
                    }
                    setHeroBroken(true);
                  }}
                />
              ) : null}

              {title || body || showReward || showCta ? (
                <div className="space-y-2 px-3 py-3">
                  {title ? (
                    <p className="text-base font-bold text-defualt-text">
                      {title}
                    </p>
                  ) : null}

                  {body ? (
                    <p className="whitespace-pre-wrap text-sm leading-5 text-gray-100">
                      {body}
                    </p>
                  ) : null}

                  {showReward ? (
                    <div
                      className="rounded-xl border px-3 py-2 text-sm font-medium"
                      style={{
                        borderColor: `${accent}55`,
                        backgroundColor: `${accent}12`,
                        color: accent,
                      }}
                    >
                      {cleanRewardLabel}
                    </div>
                  ) : null}

                  {showCta ? (
                    <div
                      className="rounded-xl px-3 py-2 text-center text-sm font-semibold text-white"
                      style={{ backgroundColor: accent }}
                    >
                      {ctaLabel}
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="px-3 py-6 text-center text-xs text-gray-100">
                  กรอกหัวข้อหรือข้อความเพื่อดูตัวอย่าง
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
