"use client";

import type { BroadcastBubble } from "@/services/broadcasts/types";
import {
  ACCENT_PRESETS,
  inputClassName,
  labelClassName,
} from "./broadcastShared";

type BubbleMessageFormProps = {
  name: string;
  onNameChange: (value: string) => void;
  messageType: "bubble" | "text";
  onMessageTypeChange: (value: "bubble" | "text") => void;
  messageText: string;
  onMessageTextChange: (value: string) => void;
  bubble: BroadcastBubble;
  onBubbleChange: (next: BroadcastBubble) => void;
  couponImageHint?: string | false | null;
};

export default function BubbleMessageForm({
  name,
  onNameChange,
  messageType,
  onMessageTypeChange,
  messageText,
  onMessageTextChange,
  bubble,
  onBubbleChange,
  couponImageHint,
}: BubbleMessageFormProps) {
  const updateBubble = <K extends keyof BroadcastBubble>(
    key: K,
    value: BroadcastBubble[K],
  ) => {
    onBubbleChange({ ...bubble, [key]: value });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClassName}>ชื่อ Broadcast</label>
        <input
          type="text"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="เช่น July Promo"
          className={inputClassName}
        />
      </div>

      <div>
        <label className={labelClassName}>ประเภทข้อความ</label>
        <div className="inline-flex gap-0.5 rounded-md border border-gray-200 bg-white p-0.5">
          {(
            [
              { value: "bubble", label: "Bubble Card" },
              { value: "text", label: "Text" },
            ] as const
          ).map((option) => {
            const selected = messageType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onMessageTypeChange(option.value)}
                className={`cursor-pointer rounded-sm px-3.5 py-1.5 text-sm font-medium transition ${
                  selected
                    ? "bg-brown-100 text-white"
                    : "bg-white text-defualt-text hover:bg-gray-10"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {messageType === "text" ? (
        <div>
          <label className={labelClassName}>ข้อความ</label>
          <textarea
            value={messageText}
            onChange={(event) => onMessageTextChange(event.target.value)}
            rows={5}
            placeholder="พิมพ์ข้อความที่จะส่งผ่าน LINE"
            className={inputClassName}
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClassName}>Header / Badge</label>
              <input
                type="text"
                value={bubble.header_text ?? ""}
                onChange={(event) =>
                  updateBubble("header_text", event.target.value)
                }
                placeholder="ชื่อ Partner"
                className={inputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>Accent / Theme color</label>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`เลือกสี ${color}`}
                    onClick={() => updateBubble("accent_color", color)}
                    className={`size-7 cursor-pointer rounded-full border-2 transition ${
                      bubble.accent_color === color
                        ? "border-defualt-text"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <input
                  type="color"
                  value={bubble.accent_color || "#E85D04"}
                  onChange={(event) =>
                    updateBubble("accent_color", event.target.value.toUpperCase())
                  }
                  className="size-8 cursor-pointer rounded border border-gray-200 bg-white p-0.5"
                />
                <input
                  type="text"
                  value={bubble.accent_color ?? ""}
                  onChange={(event) =>
                    updateBubble("accent_color", event.target.value)
                  }
                  placeholder="#E85D04"
                  className={`${inputClassName} max-w-28`}
                />
              </div>
            </div>
          </div>

          <div>
            <label className={labelClassName}>Hero image URL</label>
            <input
              type="url"
              value={bubble.hero_image_url ?? ""}
              onChange={(event) =>
                updateBubble("hero_image_url", event.target.value)
              }
              placeholder="https://..."
              className={inputClassName}
            />
            {couponImageHint ? (
              <button
                type="button"
                onClick={() => updateBubble("hero_image_url", couponImageHint)}
                className="mt-2 cursor-pointer text-xs font-medium text-brown-100 hover:underline"
              >
                ใช้รูปจาก Coupon ที่เลือก
              </button>
            ) : (
              <p className="mt-1 text-xs text-gray-100">
                แนะนำใช้รูป https จาก Coupon หรือ CDN ของ Partner
              </p>
            )}
          </div>

          <div>
            <label className={labelClassName}>Title</label>
            <input
              type="text"
              value={bubble.title ?? ""}
              onChange={(event) => updateBubble("title", event.target.value)}
              placeholder="ของขวัญพิเศษ"
              className={inputClassName}
            />
          </div>

          <div>
            <label className={labelClassName}>Body</label>
            <textarea
              value={bubble.body ?? ""}
              onChange={(event) => updateBubble("body", event.target.value)}
              rows={3}
              placeholder="รายละเอียดสั้น ๆ"
              className={inputClassName}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClassName}>CTA Button Label</label>
              <input
                type="text"
                value={bubble.cta_label ?? ""}
                onChange={(event) =>
                  updateBubble("cta_label", event.target.value)
                }
                placeholder="เปิดเลย"
                className={inputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>CTA Action URL</label>
              <input
                type="url"
                value={bubble.cta_url ?? ""}
                onChange={(event) =>
                  updateBubble("cta_url", event.target.value)
                }
                placeholder="https://..."
                className={inputClassName}
              />
            </div>
          </div>

          <div>
            <label className={labelClassName}>Notification Alt Text</label>
            <input
              type="text"
              value={bubble.alt_text ?? ""}
              onChange={(event) => updateBubble("alt_text", event.target.value)}
              placeholder="ถ้าเว้นว่างจะใช้ Title อัตโนมัติ"
              className={inputClassName}
            />
          </div>
        </>
      )}
    </div>
  );
}
