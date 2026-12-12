"use client";

import { ChevronDown, Info } from "lucide-react";
import { useState } from "react";
import Select from "@/components/util/Select";
import type { PortalCurrency } from "@/services/currencies/types";
import type { PortalTier } from "@/services/tiers/types";
import {
  BIRTH_MONTH_OPTIONS,
  GENDER_OPTIONS,
  INACTIVE_DAY_PRESETS,
  VERIFIED_OPTIONS,
  inputClassName,
  labelClassName,
  type BroadcastFiltersForm,
} from "./broadcastShared";

type AudienceFiltersProps = {
  value: BroadcastFiltersForm;
  onChange: (next: BroadcastFiltersForm) => void;
  tiers: PortalTier[];
  currencies: PortalCurrency[];
  lastActiveDefinition?: string | null;
  lockedMemberIds?: number[];
};

export default function AudienceFilters({
  value,
  onChange,
  tiers,
  currencies,
  lastActiveDefinition,
  lockedMemberIds,
}: AudienceFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const update = <K extends keyof BroadcastFiltersForm>(
    key: K,
    nextValue: BroadcastFiltersForm[K],
  ) => {
    onChange({ ...value, [key]: nextValue });
  };

  const toggleTier = (tierId: number) => {
    const exists = value.tierIds.includes(tierId);
    update(
      "tierIds",
      exists
        ? value.tierIds.filter((id) => id !== tierId)
        : [...value.tierIds, tierId],
    );
  };

  if (lockedMemberIds && lockedMemberIds.length > 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-gray-10 px-4 py-3 text-sm text-gray-100">
        ส่งเฉพาะสมาชิกที่เลือกไว้ ({lockedMemberIds.length} คน) — ไม่ใช้ตัวกรองกลุ่ม
      </div>
    );
  }

  const currencyOptions = [
    { value: 0, label: "ไม่กรองตาม Point" },
    ...currencies.map((currency) => ({
      value: currency.id,
      label: currency.name,
    })),
  ];

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center gap-2">
          <label className="text-sm font-medium text-defualt-text">
            Last active / ไม่ได้ใช้งาน
          </label>
          {lastActiveDefinition ? (
            <span
              className="inline-flex items-center gap-1 text-xs text-gray-100"
              title={lastActiveDefinition}
            >
              <Info className="size-3.5" />
              คำนิยาม backend
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                inactiveDays: 0,
                lastActiveFrom: "",
                lastActiveTo: "",
              })
            }
            className={`cursor-pointer rounded-4xl px-3 py-1.5 text-xs font-medium transition ${
              value.inactiveDays === 0 &&
              !value.lastActiveFrom &&
              !value.lastActiveTo
                ? "bg-brown-100 text-white"
                : "border border-gray-200 bg-white text-defualt-text hover:bg-gray-10"
            }`}
          >
            ไม่จำกัด
          </button>
          {INACTIVE_DAY_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  inactiveDays: preset.value,
                  lastActiveFrom: "",
                  lastActiveTo: "",
                })
              }
              className={`cursor-pointer rounded-4xl px-3 py-1.5 text-xs font-medium transition ${
                value.inactiveDays === preset.value
                  ? "bg-brown-100 text-white"
                  : "border border-gray-200 bg-white text-defualt-text hover:bg-gray-10"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        {lastActiveDefinition ? (
          <p className="mt-2 text-xs text-gray-100">
            last_active = {lastActiveDefinition}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClassName}>Last active จากวันที่</label>
          <input
            type="date"
            value={value.lastActiveFrom}
            disabled={value.inactiveDays > 0}
            onChange={(event) =>
              onChange({
                ...value,
                inactiveDays: 0,
                lastActiveFrom: event.target.value,
              })
            }
            className={inputClassName}
          />
        </div>
        <div>
          <label className={labelClassName}>Last active ถึงวันที่</label>
          <input
            type="date"
            value={value.lastActiveTo}
            disabled={value.inactiveDays > 0}
            onChange={(event) =>
              onChange({
                ...value,
                inactiveDays: 0,
                lastActiveTo: event.target.value,
              })
            }
            className={inputClassName}
          />
        </div>
      </div>

      <div>
        <label className={labelClassName}>Member Tier</label>
        <div className="flex flex-wrap gap-2">
          {tiers.length === 0 ? (
            <p className="text-sm text-gray-100">ยังไม่มี Tier</p>
          ) : (
            tiers.map((tier) => {
              const selected = value.tierIds.includes(tier.id);
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => toggleTier(tier.id)}
                  className={`cursor-pointer rounded-4xl px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "bg-brown-100 text-white"
                      : "border border-gray-200 bg-white text-defualt-text hover:bg-gray-10"
                  }`}
                >
                  {tier.name}
                </button>
              );
            })
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowAdvanced((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-brown-100 hover:underline"
      >
        ตัวกรองเพิ่มเติม
        <ChevronDown
          className={`size-4 transition ${showAdvanced ? "rotate-180" : ""}`}
        />
      </button>

      {showAdvanced ? (
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-gray-10/60 p-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClassName}>เพศ</label>
              <Select
                value={value.gender}
                options={[...GENDER_OPTIONS]}
                onChange={(next) => update("gender", next)}
              />
            </div>
            <div>
              <label className={labelClassName}>ยืนยันเบอร์โทร</label>
              <Select
                value={value.phoneVerified}
                options={[...VERIFIED_OPTIONS]}
                onChange={(next) => update("phoneVerified", next)}
              />
            </div>
            <div>
              <label className={labelClassName}>ยืนยันอีเมล</label>
              <Select
                value={value.emailVerified}
                options={[...VERIFIED_OPTIONS]}
                onChange={(next) => update("emailVerified", next)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClassName}>เดือนเกิด</label>
              <Select
                value={value.birthMonth}
                options={[...BIRTH_MONTH_OPTIONS]}
                onChange={(next) => update("birthMonth", next)}
              />
            </div>
            <div>
              <label className={labelClassName}>อายุต่ำสุด</label>
              <input
                type="number"
                min="0"
                value={value.ageMin}
                onChange={(event) => update("ageMin", event.target.value)}
                className={inputClassName}
                placeholder="เช่น 18"
              />
            </div>
            <div>
              <label className={labelClassName}>อายุสูงสุด</label>
              <input
                type="number"
                min="0"
                value={value.ageMax}
                onChange={(event) => update("ageMax", event.target.value)}
                className={inputClassName}
                placeholder="เช่น 45"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClassName}>สมัครตั้งแต่</label>
              <input
                type="date"
                value={value.signupFrom}
                onChange={(event) => update("signupFrom", event.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>สมัครถึง</label>
              <input
                type="date"
                value={value.signupTo}
                onChange={(event) => update("signupTo", event.target.value)}
                className={inputClassName}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClassName}>สกุล Point</label>
              <Select
                value={value.pointsCurrencyId}
                options={currencyOptions}
                onChange={(next) => update("pointsCurrencyId", next)}
              />
            </div>
            <div>
              <label className={labelClassName}>Point ต่ำสุด</label>
              <input
                type="number"
                min="0"
                value={value.pointsMin}
                disabled={value.pointsCurrencyId <= 0}
                onChange={(event) => update("pointsMin", event.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>Point สูงสุด</label>
              <input
                type="number"
                min="0"
                value={value.pointsMax}
                disabled={value.pointsCurrencyId <= 0}
                onChange={(event) => update("pointsMax", event.target.value)}
                className={inputClassName}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
