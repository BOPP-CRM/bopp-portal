"use client";

import Select from "@/components/util/Select";
import type { PortalCoupon } from "@/services/coupons/types";
import type { PortalCurrency } from "@/services/currencies/types";
import {
  inputClassName,
  labelClassName,
  type RewardMode,
} from "./broadcastShared";

type RewardSelectorProps = {
  rewardMode: RewardMode;
  onRewardModeChange: (mode: RewardMode) => void;
  coupons: PortalCoupon[];
  currencies: PortalCurrency[];
  couponId: number;
  onCouponIdChange: (id: number) => void;
  pointValue: string;
  onPointValueChange: (value: string) => void;
  pointCurrencyId: number;
  onPointCurrencyIdChange: (id: number) => void;
  pointNote: string;
  onPointNoteChange: (value: string) => void;
};

export default function RewardSelector({
  rewardMode,
  onRewardModeChange,
  coupons,
  currencies,
  couponId,
  onCouponIdChange,
  pointValue,
  onPointValueChange,
  pointCurrencyId,
  onPointCurrencyIdChange,
  pointNote,
  onPointNoteChange,
}: RewardSelectorProps) {
  const couponOptions = [
    { value: 0, label: "เลือก Coupon" },
    ...coupons.map((coupon) => ({
      value: coupon.id,
      label: `${coupon.name} · เหลือ ${coupon.available_code_count} โค้ด`,
    })),
  ];

  const currencyOptions = currencies.map((currency) => ({
    value: currency.id,
    label: currency.is_default
      ? `${currency.name} · ค่าเริ่มต้น`
      : currency.name,
  }));

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClassName}>ของรางวัล (ถ้ามี)</label>
        <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md border border-gray-200 bg-white p-0.5">
          {(
            [
              { value: "none", label: "ไม่มีของรางวัล" },
              { value: "coupon", label: "แจก Coupon" },
              { value: "points", label: "แจก Point" },
            ] as const
          ).map((option) => {
            const selected = rewardMode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onRewardModeChange(option.value)}
                className={`cursor-pointer rounded-sm px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition ${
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
        <p className="mt-2 text-xs text-gray-100">
          Coupon และ Point เลือกได้อย่างใดอย่างหนึ่งเท่านั้น
          และจะมอบให้เฉพาะสมาชิกที่อยู่ในกลุ่มเป้าหมายของ Broadcast นี้
        </p>
      </div>

      {rewardMode === "coupon" ? (
        <div>
          <label className={labelClassName}>Coupon</label>
          <Select
            value={couponId}
            options={couponOptions}
            onChange={onCouponIdChange}
            placeholder="เลือก Coupon"
          />
        </div>
      ) : null}

      {rewardMode === "points" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClassName}>จำนวน Point</label>
            <input
              type="number"
              min="1"
              step="1"
              value={pointValue}
              onChange={(event) => onPointValueChange(event.target.value)}
              placeholder="50"
              className={inputClassName}
            />
          </div>
          <div>
            <label className={labelClassName}>สกุล Point</label>
            <Select
              value={pointCurrencyId}
              options={currencyOptions}
              onChange={onPointCurrencyIdChange}
              placeholder="เลือกสกุล Point"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClassName}>หมายเหตุ (optional)</label>
            <input
              type="text"
              value={pointNote}
              onChange={(event) => onPointNoteChange(event.target.value)}
              placeholder="Broadcast gift"
              className={inputClassName}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
