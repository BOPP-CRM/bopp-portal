"use client";

import { useEffect, useState } from "react";
import BroadcastComposer from "@/components/broadcasts/BroadcastComposer";
import { partnerCanBroadcast } from "@/components/broadcasts/broadcastShared";
import MemberAvatar from "@/components/members/MemberAvatar";
import { useApp } from "@/providers/app-provider";
import type { PortalUser } from "@/services/members/types";

const MODAL_EXIT_MS = 250;

type SendBroadcastModalProps = {
  user: PortalUser;
  onSuccess?: () => void;
};

export default function SendBroadcastModal({
  user,
  onSuccess,
}: SendBroadcastModalProps) {
  const { me } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Token-based readiness only — never gate on line_messaging_enabled.
  const canBroadcast = partnerCanBroadcast(me?.partner);
  const hasLineUserId = Boolean(user.line_user_id?.trim());

  useEffect(() => {
    if (isOpen) {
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
    }, MODAL_EXIT_MS);
    return () => {
      window.clearTimeout(closeStart);
      window.clearTimeout(timer);
    };
  }, [isOpen, isMounted]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  if (!canBroadcast) return null;

  return (
    <>
      <span
        className="inline-flex"
        title={!hasLineUserId ? "สมาชิกนี้ยังไม่ได้เชื่อมต่อ LINE" : undefined}
      >
        <button
          type="button"
          disabled={!hasLineUserId}
          onClick={() => setIsOpen(true)}
          className="cursor-pointer rounded-4xl border border-brown-100 px-3.5 py-1.5 text-sm font-medium text-brown-100 transition hover:bg-brown-yellow-5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ส่ง Broadcast
        </button>
      </span>

      {isMounted ? (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-gray-300/50 p-3 md:p-4 ${
            isClosing
              ? "opacity-0 transition-opacity duration-250 ease-in"
              : "animate-dialog-backdrop-in"
          }`}
          onClick={() => setIsOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="send-broadcast-title"
            className={`flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-4xl bg-white shadow-[0_4px_10px_0_rgba(0,0,0,0.1)] ${
              isClosing
                ? "opacity-0 scale-95 translate-y-2 transition-all duration-250 ease-in"
                : "animate-dialog-pop-in"
            }`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-5 py-4 md:px-6">
              <div>
                <h2
                  id="send-broadcast-title"
                  className="text-xl font-bold text-defualt-text"
                >
                  ส่ง Broadcast รายคน
                </h2>
                <p className="mt-1 text-sm text-gray-100">
                  ส่งข้อความ LINE และของรางวัลเฉพาะสมาชิกคนนี้
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="cursor-pointer rounded-4xl bg-gray-10 px-3 py-1.5 text-sm text-gray-100 hover:bg-gray-10/80"
              >
                ปิด
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-5 md:px-6">
              <BroadcastComposer
                partnerName={me?.partner.name}
                memberIds={[user.id]}
                compact
                submitLabel="ส่ง Broadcast รายคน"
                memberSummary={
                  <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-gray-10 px-4 py-3">
                    <MemberAvatar
                      name={user.display_name}
                      pictureUrl={user.picture_url}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-defualt-text">
                        {user.display_name}
                      </p>
                      <p className="text-sm text-gray-100">
                        {user.tier.name} ({user.tier.code})
                      </p>
                      {user.line_user_id ? (
                        <p className="truncate text-xs text-gray-100">
                          เชื่อมต่อ LINE แล้ว
                        </p>
                      ) : null}
                    </div>
                  </div>
                }
                onSuccess={() => {
                  setIsOpen(false);
                  onSuccess?.();
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
