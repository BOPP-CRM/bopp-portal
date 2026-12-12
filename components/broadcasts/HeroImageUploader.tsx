"use client";

import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { uploadBroadcastImage } from "@/services/broadcasts/broadcasts";
import { handleError } from "@/utils/errors";
import { readFileAsDataUrl } from "@/utils/file";
import { getProxiedImageUrl } from "@/utils/image";
import {
  HERO_IMAGE_ACCEPT,
  HERO_IMAGE_MAX_BYTES,
  labelClassName,
} from "./broadcastShared";

type HeroImageUploaderProps = {
  value?: string;
  onChange: (url: string) => void;
  couponImageHint?: string | false | null;
  disabled?: boolean;
};

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function validateHeroFile(file: File): string | null {
  const type = file.type.toLowerCase();
  const byExt = /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!ALLOWED_TYPES.has(type) && !byExt) {
    return "รองรับเฉพาะไฟล์ JPEG, PNG หรือ WEBP";
  }
  if (file.size > HERO_IMAGE_MAX_BYTES) {
    return "ขนาดรูปภาพต้องไม่เกิน 5 MB";
  }
  return null;
}

export default function HeroImageUploader({
  value,
  onChange,
  couponImageHint,
  disabled = false,
}: HeroImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Prefer /media/proxy-image for S3 (same as other uploads). Fall back to the
  // raw https URL when the proxy rejects the host or fails to fetch — matching
  // Live Preview, which already uses the raw hero_image_url.
  const [useDirectUrl, setUseDirectUrl] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  const trimmedValue = value?.trim() || "";
  const proxiedUrl = trimmedValue ? getProxiedImageUrl(trimmedValue) : "";
  const previewUrl = trimmedValue
    ? useDirectUrl
      ? trimmedValue
      : proxiedUrl || trimmedValue
    : "";

  useEffect(() => {
    setUseDirectUrl(false);
    setImageBroken(false);
  }, [trimmedValue]);

  const uploadFile = async (file: File | null | undefined) => {
    if (!file || disabled) return;
    const validationError = validateHeroFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const url = await uploadBroadcastImage(dataUrl);
      onChange(url);
    } catch (err) {
      setError(handleError(err).message);
    } finally {
      setUploading(false);
    }
  };

  const openPicker = () => {
    if (!disabled && !uploading) inputRef.current?.click();
  };

  return (
    <div>
      <label className={labelClassName}>รูปภาพ (Hero)</label>
      <input
        ref={inputRef}
        type="file"
        accept={HERO_IMAGE_ACCEPT}
        hidden
        disabled={disabled || uploading}
        onChange={(event) => {
          void uploadFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {previewUrl ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="relative aspect-[20/13] bg-gray-10">
            {imageBroken ? (
              <div className="flex size-full flex-col items-center justify-center gap-1 px-4 text-center">
                <ImagePlus className="size-6 text-gray-100" />
                <p className="text-xs text-gray-100">
                  โหลดรูปไม่สำเร็จ — URL อาจยังเข้าถึงไม่ได้
                </p>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={useDirectUrl ? "direct" : "proxy"}
                src={previewUrl}
                alt="Hero preview"
                className="size-full object-cover"
                onError={() => {
                  if (!useDirectUrl && trimmedValue) {
                    setUseDirectUrl(true);
                    return;
                  }
                  setImageBroken(true);
                }}
              />
            )}
            {uploading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <Loader2 className="size-6 animate-spin text-white" />
              </div>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-gray-200 px-3 py-2">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={openPicker}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gray-10 px-3 py-1.5 text-xs font-medium text-defualt-text transition hover:bg-gray-10/80 disabled:opacity-60"
            >
              <Upload className="size-3.5" />
              เปลี่ยนรูป
            </button>
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => {
                setError(null);
                setImageBroken(false);
                setUseDirectUrl(false);
                onChange("");
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gray-10 px-3 py-1.5 text-xs font-medium text-red-100 transition hover:bg-gray-10/80 disabled:opacity-60"
            >
              <Trash2 className="size-3.5" />
              ลบรูป
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={openPicker}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragOver(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            void uploadFile(event.dataTransfer.files?.[0]);
          }}
          className={`flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-8 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
            dragOver
              ? "border-brown-100 bg-brown-yellow-5"
              : "border-gray-200 bg-white hover:border-brown-100 hover:bg-gray-10"
          }`}
        >
          {uploading ? (
            <>
              <Loader2 className="size-6 animate-spin text-brown-100" />
              <span className="text-sm font-medium text-defualt-text">
                กำลังอัปโหลด...
              </span>
            </>
          ) : (
            <>
              <ImagePlus className="size-6 text-brown-100" />
              <span className="text-sm font-medium text-defualt-text">
                ลากวางหรือคลิกเพื่ออัปโหลดรูป
              </span>
              <span className="text-xs text-gray-100">
                JPEG, PNG, WEBP · ไม่เกิน 5 MB
              </span>
            </>
          )}
        </button>
      )}

      {couponImageHint ? (
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => {
            setError(null);
            onChange(couponImageHint);
          }}
          className="mt-2 cursor-pointer text-xs font-medium text-brown-100 hover:underline disabled:opacity-60"
        >
          ใช้รูปจาก Coupon ที่เลือก
        </button>
      ) : null}

      <p className="mt-1.5 text-xs text-gray-100">
        ไม่บังคับ — ถ้าไม่มีรูป ข้อความจะส่งเป็น Flex card แบบไม่มีภาพ
      </p>

      {error ? <p className="mt-2 text-sm text-red-100">{error}</p> : null}
    </div>
  );
}
