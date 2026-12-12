"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Select from "@/components/util/Select";
import type { PortalCurrency } from "@/services/currencies/types";
import type { PortalTier } from "@/services/tiers/types";
import { getThaiDateDaysAgo } from "@/utils/datetime";
import {
  BIRTH_MONTH_SHORT_OPTIONS,
  DATE_OPERATOR_OPTIONS,
  EXTRA_CONDITION_OPTIONS,
  GENDER_CONDITION_OPTIONS,
  INACTIVE_DAY_PRESETS,
  RANGE_OPERATOR_OPTIONS,
  VERIFIED_CONDITION_OPTIONS,
  clearExtraCondition,
  inferDateOperator,
  inferRangeOperator,
  inputClassName,
  labelClassName,
  type BroadcastFiltersForm,
  type DateOperator,
  type ExtraConditionKey,
  type RangeOperator,
} from "./broadcastShared";

type AudienceFiltersProps = {
  value: BroadcastFiltersForm;
  onChange: (next: BroadcastFiltersForm) => void;
  tiers: PortalTier[];
  currencies: PortalCurrency[];
  lockedMemberIds?: number[];
  visibleConditions: ExtraConditionKey[];
  onVisibleConditionsChange: (next: ExtraConditionKey[]) => void;
};

const compactSelectClassName =
  "min-w-[7.5rem] max-w-[11rem] shrink-0 [&_button]:rounded-lg [&_button]:px-2.5 [&_button]:py-1.5 [&_button]:text-xs";
const compactInputClassName =
  "w-24 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brown-100";
const compactDateClassName =
  "w-[9.5rem] rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brown-100";

function pillClassName(selected: boolean): string {
  return `cursor-pointer rounded-4xl px-3 py-1.5 text-xs font-medium transition ${
    selected
      ? "bg-brown-100 text-white"
      : "border border-gray-200 bg-white text-defualt-text hover:bg-gray-10"
  }`;
}

function conditionHasValue(
  form: BroadcastFiltersForm,
  key: ExtraConditionKey,
): boolean {
  switch (key) {
    case "points":
      return (
        form.pointsCurrencyId > 0 ||
        form.pointsMin.trim() !== "" ||
        form.pointsMax.trim() !== ""
      );
    case "birthMonth":
      return form.birthMonth > 0;
    case "age":
      return form.ageMin.trim() !== "" || form.ageMax.trim() !== "";
    case "gender":
      return form.gender !== "any";
    case "signup":
      return Boolean(form.signupFrom || form.signupTo);
    case "phoneVerified":
      return form.phoneVerified !== "any";
    case "emailVerified":
      return form.emailVerified !== "any";
    default:
      return false;
  }
}

export function getInitialVisibleConditions(
  form: BroadcastFiltersForm,
): ExtraConditionKey[] {
  return EXTRA_CONDITION_OPTIONS.map((option) => option.key).filter((key) =>
    conditionHasValue(form, key),
  );
}

export default function AudienceFilters({
  value,
  onChange,
  tiers,
  currencies,
  lockedMemberIds,
  visibleConditions,
  onVisibleConditionsChange,
}: AudienceFiltersProps) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const addMenuRef = useRef<HTMLDivElement>(null);

  const [pointsOperator, setPointsOperator] = useState<RangeOperator>(() =>
    inferRangeOperator(value.pointsMin, value.pointsMax),
  );
  const [ageOperator, setAgeOperator] = useState<RangeOperator>(() =>
    inferRangeOperator(value.ageMin, value.ageMax),
  );
  const [signupOperator, setSignupOperator] = useState<DateOperator>(() =>
    inferDateOperator(value.signupFrom, value.signupTo),
  );

  useEffect(() => {
    if (!addMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        addMenuRef.current &&
        !addMenuRef.current.contains(event.target as Node)
      ) {
        setAddMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAddMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [addMenuOpen]);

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

  const availableConditions = useMemo(
    () =>
      EXTRA_CONDITION_OPTIONS.filter(
        (option) => !visibleConditions.includes(option.key),
      ),
    [visibleConditions],
  );

  const addCondition = (key: ExtraConditionKey) => {
    if (!visibleConditions.includes(key)) {
      onVisibleConditionsChange([...visibleConditions, key]);
    }
    setAddMenuOpen(false);

    let next = value;
    if (key === "points" && next.pointsCurrencyId <= 0) {
      const preferred =
        currencies.find((currency) => currency.is_default) ?? currencies[0];
      if (preferred) {
        next = { ...next, pointsCurrencyId: preferred.id };
      }
    }
    if (key === "gender" && next.gender === "any") {
      next = { ...next, gender: "M" };
    }
    if (key === "phoneVerified" && next.phoneVerified === "any") {
      next = { ...next, phoneVerified: "yes" };
    }
    if (key === "emailVerified" && next.emailVerified === "any") {
      next = { ...next, emailVerified: "yes" };
    }
    if (key === "birthMonth" && next.birthMonth <= 0) {
      next = { ...next, birthMonth: 1 };
    }
    if (next !== value) {
      onChange(next);
    }
  };

  const removeCondition = (key: ExtraConditionKey) => {
    onVisibleConditionsChange(
      visibleConditions.filter((item) => item !== key),
    );
    onChange(clearExtraCondition(value, key));
    if (key === "points") setPointsOperator("min");
    if (key === "age") setAgeOperator("min");
    if (key === "signup") setSignupOperator("from");
  };

  const applyPointsOperator = (operator: RangeOperator) => {
    setPointsOperator(operator);
    if (operator === "min") {
      onChange({ ...value, pointsMax: "" });
    } else if (operator === "max") {
      onChange({ ...value, pointsMin: "" });
    }
  };

  const applyAgeOperator = (operator: RangeOperator) => {
    setAgeOperator(operator);
    if (operator === "min") {
      onChange({ ...value, ageMax: "" });
    } else if (operator === "max") {
      onChange({ ...value, ageMin: "" });
    }
  };

  const applySignupOperator = (operator: DateOperator) => {
    setSignupOperator(operator);
    if (operator === "from") {
      onChange({ ...value, signupTo: "" });
    } else if (operator === "to") {
      onChange({ ...value, signupFrom: "" });
    }
  };

  if (lockedMemberIds && lockedMemberIds.length > 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-gray-10 px-4 py-3 text-sm text-gray-100">
        ส่งเฉพาะสมาชิกที่เลือกไว้ ({lockedMemberIds.length} คน) — ไม่ใช้ตัวกรองกลุ่ม
      </div>
    );
  }

  const currencyOptions = currencies.map((currency) => ({
    value: currency.id,
    label: currency.name,
  }));
  const singleCurrency = currencies.length === 1 ? currencies[0] : null;
  const pointsCurrencyName =
    singleCurrency?.name ??
    currencies.find((currency) => currency.id === value.pointsCurrencyId)
      ?.name ??
    "Point";

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-medium text-defualt-text">
          Last active / ไม่ได้ใช้งาน
        </label>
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
            className={pillClassName(
              value.inactiveDays === 0 &&
                !value.lastActiveFrom &&
                !value.lastActiveTo,
            )}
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
                  // inactive > N days => last_active <= today - N (Bangkok)
                  lastActiveFrom: "",
                  lastActiveTo: getThaiDateDaysAgo(preset.value),
                })
              }
              className={pillClassName(value.inactiveDays === preset.value)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClassName}>Last active จากวันที่</label>
          <input
            type="date"
            value={value.lastActiveFrom}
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
                  className={pillClassName(selected)}
                >
                  {tier.name}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-defualt-text">เงื่อนไขเพิ่มเติม</p>

        {visibleConditions.length > 0 ? (
          <div className="space-y-2">
            {visibleConditions.map((key) => (
              <div
                key={key}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2"
              >
                {key === "points" ? (
                  <>
                    <span className="shrink-0 text-xs font-medium text-defualt-text">
                      แต้มสะสม
                    </span>
                    {singleCurrency ? (
                      <span className="shrink-0 text-xs text-gray-100">
                        {singleCurrency.name}
                      </span>
                    ) : currencyOptions.length > 0 ? (
                      <div className={compactSelectClassName}>
                        <Select
                          value={value.pointsCurrencyId || currencyOptions[0].value}
                          options={currencyOptions}
                          onChange={(next) => update("pointsCurrencyId", next)}
                          placeholder="เลือก Point"
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-gray-100">ไม่มี Point</span>
                    )}
                    <div className={compactSelectClassName}>
                      <Select
                        value={pointsOperator}
                        options={[...RANGE_OPERATOR_OPTIONS]}
                        onChange={applyPointsOperator}
                      />
                    </div>
                    {pointsOperator === "between" ? (
                      <>
                        <input
                          type="number"
                          min="0"
                          value={value.pointsMin}
                          onChange={(event) =>
                            update("pointsMin", event.target.value)
                          }
                          className={compactInputClassName}
                          placeholder="ตั้งแต่"
                          aria-label="แต้มสะสมตั้งแต่"
                        />
                        <span className="text-xs text-gray-100">–</span>
                        <input
                          type="number"
                          min="0"
                          value={value.pointsMax}
                          onChange={(event) =>
                            update("pointsMax", event.target.value)
                          }
                          className={compactInputClassName}
                          placeholder="ถึง"
                          aria-label="แต้มสะสมถึง"
                        />
                      </>
                    ) : (
                      <input
                        type="number"
                        min="0"
                        value={
                          pointsOperator === "min"
                            ? value.pointsMin
                            : value.pointsMax
                        }
                        onChange={(event) =>
                          update(
                            pointsOperator === "min" ? "pointsMin" : "pointsMax",
                            event.target.value,
                          )
                        }
                        className={compactInputClassName}
                        placeholder={pointsCurrencyName}
                        aria-label="จำนวนแต้มสะสม"
                      />
                    )}
                  </>
                ) : null}

                {key === "age" ? (
                  <>
                    <span className="shrink-0 text-xs font-medium text-defualt-text">
                      อายุ
                    </span>
                    <div className={compactSelectClassName}>
                      <Select
                        value={ageOperator}
                        options={[...RANGE_OPERATOR_OPTIONS]}
                        onChange={applyAgeOperator}
                      />
                    </div>
                    {ageOperator === "between" ? (
                      <>
                        <input
                          type="number"
                          min="0"
                          value={value.ageMin}
                          onChange={(event) =>
                            update("ageMin", event.target.value)
                          }
                          className={compactInputClassName}
                          placeholder="ตั้งแต่"
                          aria-label="อายุตั้งแต่"
                        />
                        <span className="text-xs text-gray-100">–</span>
                        <input
                          type="number"
                          min="0"
                          value={value.ageMax}
                          onChange={(event) =>
                            update("ageMax", event.target.value)
                          }
                          className={compactInputClassName}
                          placeholder="ถึง"
                          aria-label="อายุถึง"
                        />
                      </>
                    ) : (
                      <input
                        type="number"
                        min="0"
                        value={
                          ageOperator === "min" ? value.ageMin : value.ageMax
                        }
                        onChange={(event) =>
                          update(
                            ageOperator === "min" ? "ageMin" : "ageMax",
                            event.target.value,
                          )
                        }
                        className={compactInputClassName}
                        placeholder="ปี"
                        aria-label="อายุ"
                      />
                    )}
                  </>
                ) : null}

                {key === "signup" ? (
                  <>
                    <span className="shrink-0 text-xs font-medium text-defualt-text">
                      วันที่สมัคร
                    </span>
                    <div className={compactSelectClassName}>
                      <Select
                        value={signupOperator}
                        options={[...DATE_OPERATOR_OPTIONS]}
                        onChange={applySignupOperator}
                      />
                    </div>
                    {signupOperator === "between" ? (
                      <>
                        <input
                          type="date"
                          value={value.signupFrom}
                          onChange={(event) =>
                            update("signupFrom", event.target.value)
                          }
                          className={compactDateClassName}
                          aria-label="สมัครตั้งแต่"
                        />
                        <span className="text-xs text-gray-100">–</span>
                        <input
                          type="date"
                          value={value.signupTo}
                          onChange={(event) =>
                            update("signupTo", event.target.value)
                          }
                          className={compactDateClassName}
                          aria-label="สมัครถึง"
                        />
                      </>
                    ) : (
                      <input
                        type="date"
                        value={
                          signupOperator === "from"
                            ? value.signupFrom
                            : value.signupTo
                        }
                        onChange={(event) =>
                          update(
                            signupOperator === "from"
                              ? "signupFrom"
                              : "signupTo",
                            event.target.value,
                          )
                        }
                        className={compactDateClassName}
                        aria-label="วันที่สมัคร"
                      />
                    )}
                  </>
                ) : null}

                {key === "birthMonth" ? (
                  <>
                    <span className="shrink-0 text-xs font-medium text-defualt-text">
                      เดือนเกิด
                    </span>
                    <div className={compactSelectClassName}>
                      <Select
                        value={value.birthMonth > 0 ? value.birthMonth : 1}
                        options={[...BIRTH_MONTH_SHORT_OPTIONS]}
                        onChange={(next) => update("birthMonth", next)}
                      />
                    </div>
                  </>
                ) : null}

                {key === "gender" ? (
                  <>
                    <span className="shrink-0 text-xs font-medium text-defualt-text">
                      เพศ
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {GENDER_CONDITION_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => update("gender", option.value)}
                          className={pillClassName(value.gender === option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}

                {key === "phoneVerified" ? (
                  <>
                    <span className="shrink-0 text-xs font-medium text-defualt-text">
                      ยืนยันเบอร์โทร
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {VERIFIED_CONDITION_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => update("phoneVerified", option.value)}
                          className={pillClassName(
                            value.phoneVerified === option.value,
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}

                {key === "emailVerified" ? (
                  <>
                    <span className="shrink-0 text-xs font-medium text-defualt-text">
                      ยืนยันอีเมล
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {VERIFIED_CONDITION_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => update("emailVerified", option.value)}
                          className={pillClassName(
                            value.emailVerified === option.value,
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}

                <button
                  type="button"
                  onClick={() => removeCondition(key)}
                  className="ml-auto inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-100 transition hover:bg-gray-10 hover:text-defualt-text"
                  aria-label="ลบเงื่อนไข"
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {availableConditions.length > 0 ? (
          <div ref={addMenuRef} className="relative inline-block">
            <button
              type="button"
              onClick={() => setAddMenuOpen((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-4xl border border-dashed border-brown-100 px-3 py-1.5 text-xs font-medium text-brown-100 transition hover:bg-brown-yellow-5"
            >
              <Plus className="size-3.5" />
              เพิ่มเงื่อนไข
            </button>
            {addMenuOpen ? (
              <ul
                role="listbox"
                className="absolute left-0 z-20 mt-2 min-w-[12rem] overflow-hidden rounded-2xl border border-gray-200 bg-white py-1.5 shadow-[0_8px_24px_0_rgba(0,0,0,0.12)]"
              >
                {availableConditions.map((option) => (
                  <li key={option.key} role="option">
                    <button
                      type="button"
                      onClick={() => addCondition(option.key)}
                      className="flex w-full cursor-pointer px-3 py-2 text-left text-sm text-defualt-text transition hover:bg-gray-10"
                    >
                      {option.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
