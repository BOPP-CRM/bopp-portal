const THAI_TIMEZONE = "Asia/Bangkok";
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function parseApiDate(
  value: string | false | null | undefined,
): Date | null {
  if (!value) return null;

  const normalized = value.trim().replace(" ", "T");
  const hasTimezone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(normalized);
  const date = new Date(hasTimezone ? normalized : `${normalized}Z`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateInTimezone(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

export function formatDateTime(value: string | false | null | undefined) {
  const date = parseApiDate(value);
  if (!date) return "-";

  const { year, month, day, hour, minute } = formatDateInTimezone(
    date,
    THAI_TIMEZONE,
  );
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

/** Bangkok display for shop owners: `dd/mm/yyyy HH:mm`, or `-` when missing. */
export function formatDateTimeDisplay(
  value: string | false | null | undefined,
) {
  const date = parseApiDate(value);
  if (!date) return "-";

  const { year, month, day, hour, minute } = formatDateInTimezone(
    date,
    THAI_TIMEZONE,
  );
  return `${day}/${month}/${year} ${hour}:${minute}`;
}

/** Bangkok calendar date: `dd/mm/yyyy`, or `-` when missing. */
export function formatDateDisplay(value: string | false | null | undefined) {
  const date = parseApiDate(value);
  if (!date) return "-";

  const { year, month, day } = formatDateInTimezone(date, THAI_TIMEZONE);
  return `${day}/${month}/${year}`;
}

/**
 * Day + short Thai month in Bangkok timezone, e.g. `15 มี.ค.`.
 * Returns null when the value cannot be parsed (caller may fall back).
 */
export function formatThaiDayMonth(
  value: string | false | null | undefined,
): string | null {
  const date = parseApiDate(value);
  if (!date) return null;

  const { day, month } = formatDateInTimezone(date, THAI_TIMEZONE);
  const monthIndex = Number(month);
  const shortMonths = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ] as const;
  const short = shortMonths[monthIndex - 1];
  if (!short) return null;
  return `${Number(day)} ${short}`;
}

export function toDatetimeLocalValue(value: string | false | null | undefined) {
  const date = parseApiDate(value);
  if (!date) return "";

  const { year, month, day, hour, minute } = formatDateInTimezone(
    date,
    THAI_TIMEZONE,
  );
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function toApiDateTime(value: string) {
  if (!value) return "";

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return "";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const utcMs = Date.UTC(year, month - 1, day, hour, minute) - BANGKOK_OFFSET_MS;
  const date = new Date(utcMs);

  if (Number.isNaN(date.getTime())) return "";

  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
}

/**
 * Convert a Bangkok `datetime-local` value (`YYYY-MM-DDTHH:mm`) to ISO-8601
 * with an explicit `+07:00` offset for Broadcast scheduling payloads.
 */
export function toBangkokIsoDateTime(value: string) {
  if (!value) return "";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return "";
  const [, year, month, day, hour, minute] = match;
  return `${year}-${month}-${day}T${hour}:${minute}:00+07:00`;
}

/** Current Bangkok wall-clock as `YYYY-MM-DDTHH:mm` for datetime-local inputs. */
export function getThaiDatetimeLocalValue(date = new Date()) {
  const { year, month, day, hour, minute } = formatDateInTimezone(
    date,
    THAI_TIMEZONE,
  );
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function getThaiDateInputValue(date = new Date()) {
  const { year, month, day } = formatDateInTimezone(date, THAI_TIMEZONE);
  return `${year}-${month}-${day}`;
}

/** Max queued scheduled send times accepted by the broadcast create API. */
export const MAX_SCHEDULED_TIMES = 50;

const THAI_WEEKDAY_SHORT = [
  "อา.",
  "จ.",
  "อ.",
  "พ.",
  "พฤ.",
  "ศ.",
  "ส.",
] as const;

const THAI_MONTH_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
] as const;

/**
 * Default first schedule row: tomorrow 10:00 Asia/Bangkok as `YYYY-MM-DDTHH:mm`.
 */
export function getDefaultScheduledLocalTime(date = new Date()) {
  const today = getThaiDateInputValue(date);
  const tomorrow = addDaysToThaiDateInput(today, 1);
  return tomorrow ? `${tomorrow}T10:00` : "";
}

/** Split `YYYY-MM-DDTHH:mm` into date + time parts for separate inputs. */
export function splitDatetimeLocal(value: string): {
  date: string;
  time: string;
} {
  const match = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!match) return { date: "", time: "" };
  return { date: match[1], time: match[2] };
}

/** Join `<input type="date">` + `<input type="time">` into Bangkok local value. */
export function joinDatetimeLocal(date: string, time: string): string {
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const timeMatch = time.match(/^(\d{2}):(\d{2})/);
  if (!dateOk || !timeMatch) return "";
  return `${date}T${timeMatch[1]}:${timeMatch[2]}`;
}

/** Add calendar days to a Bangkok `YYYY-MM-DD` date string. */
export function addDaysToThaiDateInput(dateInput: string, days: number) {
  const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  if (Number.isNaN(next.getTime())) return "";
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

/**
 * Friendly Thai preview for a Bangkok local schedule value, e.g.
 * `อา. 13 ธ.ค. 2026 เวลา 10:00 น.`
 */
export function formatThaiSchedulePreview(localValue: string): string {
  const match = localValue.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/,
  );
  if (!match) return "";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4];
  const minute = match[5];
  if (month < 1 || month > 12) return "";

  // Interpret as Bangkok noon-safe calendar date via UTC midday, then weekday
  // from the same civil date (Bangkok is fixed UTC+7; weekday matches UTC noon).
  const weekdayDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (Number.isNaN(weekdayDate.getTime())) return "";
  const weekday = THAI_WEEKDAY_SHORT[weekdayDate.getUTCDay()];
  const monthLabel = THAI_MONTH_SHORT[month - 1];
  if (!weekday || !monthLabel) return "";

  return `${weekday} ${day} ${monthLabel} ${year} เวลา ${hour}:${minute} น.`;
}

/**
 * Round a Date up to the next `stepMinutes` boundary in Asia/Bangkok wall time,
 * then return `YYYY-MM-DDTHH:mm`. Used by the "อีก 1 ชม." quick preset.
 */
export function getThaiLocalRoundedUp(
  date: Date,
  stepMinutes: number,
): string {
  const step = Math.max(1, Math.floor(stepMinutes));
  const { year, month, day, hour, minute } = formatDateInTimezone(
    date,
    THAI_TIMEZONE,
  );
  let y = Number(year);
  let m = Number(month);
  let d = Number(day);
  let h = Number(hour);
  let min = Number(minute);

  const remainder = min % step;
  if (remainder !== 0) {
    min += step - remainder;
  }
  if (min >= 60) {
    min -= 60;
    h += 1;
  }
  if (h >= 24) {
    h -= 24;
    const nextDate = addDaysToThaiDateInput(
      `${y}-${pad(m)}-${pad(d)}`,
      1,
    );
    const parts = nextDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (parts) {
      y = Number(parts[1]);
      m = Number(parts[2]);
      d = Number(parts[3]);
    }
  }

  return `${y}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(min)}`;
}

/** Bangkok local value for now + `hours`, rounded up to the next 5 minutes. */
export function getThaiLocalPlusHoursRounded(
  hours: number,
  date = new Date(),
  stepMinutes = 5,
): string {
  const target = new Date(date.getTime() + hours * 60 * 60 * 1000);
  return getThaiLocalRoundedUp(target, stepMinutes);
}

export type ScheduleQuickPreset = {
  id: string;
  label: string;
  localValue: string;
};

/**
 * Compact quick-time presets for the scheduled broadcast picker (Asia/Bangkok).
 * Omits "today" options that are already past.
 */
export function getScheduleQuickPresets(
  date = new Date(),
): ScheduleQuickPreset[] {
  const nowLocal = getThaiDatetimeLocalValue(date);
  const today = getThaiDateInputValue(date);
  const tomorrow = addDaysToThaiDateInput(today, 1);
  const presets: ScheduleQuickPreset[] = [
    {
      id: "plus-1h",
      label: "อีก 1 ชม.",
      localValue: getThaiLocalPlusHoursRounded(1, date, 5),
    },
  ];

  const today1800 = `${today}T18:00`;
  const today2000 = `${today}T20:00`;
  if (today1800 > nowLocal) {
    presets.push({
      id: "today-1800",
      label: "วันนี้ 18:00",
      localValue: today1800,
    });
  } else if (today2000 > nowLocal) {
    presets.push({
      id: "today-2000",
      label: "วันนี้ 20:00",
      localValue: today2000,
    });
  }

  if (tomorrow) {
    presets.push(
      {
        id: "tomorrow-1000",
        label: "พรุ่งนี้ 10:00",
        localValue: `${tomorrow}T10:00`,
      },
      {
        id: "tomorrow-1200",
        label: "พรุ่งนี้ 12:00",
        localValue: `${tomorrow}T12:00`,
      },
      {
        id: "tomorrow-1800",
        label: "พรุ่งนี้ 18:00",
        localValue: `${tomorrow}T18:00`,
      },
    );
  }

  return presets;
}

/**
 * Next schedule row default: previous row's time + 1 calendar day (same clock time).
 * Falls back to tomorrow 10:00 when the previous value is incomplete.
 */
export function getNextScheduledLocalTime(previousLocal: string): string {
  const { date, time } = splitDatetimeLocal(previousLocal);
  if (date && time) {
    const nextDate = addDaysToThaiDateInput(date, 1);
    if (nextDate) return `${nextDate}T${time}`;
  }
  return getDefaultScheduledLocalTime();
}

/** Bangkok calendar date N days before today, as `YYYY-MM-DD` for `<input type="date">`. */
export function getThaiDateDaysAgo(days: number, date = new Date()) {
  const today = getThaiDateInputValue(date);
  const match = today.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const cutoff = new Date(Date.UTC(year, month - 1, day - days));

  return `${cutoff.getUTCFullYear()}-${pad(cutoff.getUTCMonth() + 1)}-${pad(cutoff.getUTCDate())}`;
}

export function toApiDateStartFromDateInput(date: string) {
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - BANGKOK_OFFSET_MS;
  const parsed = new Date(utcMs);

  if (Number.isNaN(parsed.getTime())) return "";

  return `${parsed.getUTCFullYear()}-${pad(parsed.getUTCMonth() + 1)}-${pad(parsed.getUTCDate())} ${pad(parsed.getUTCHours())}:${pad(parsed.getUTCMinutes())}:${pad(parsed.getUTCSeconds())}`;
}

export function toApiDateEndFromDateInput(date: string) {
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day, 23, 59, 59) - BANGKOK_OFFSET_MS;
  const parsed = new Date(utcMs);

  if (Number.isNaN(parsed.getTime())) return "";

  return `${parsed.getUTCFullYear()}-${pad(parsed.getUTCMonth() + 1)}-${pad(parsed.getUTCDate())} ${pad(parsed.getUTCHours())}:${pad(parsed.getUTCMinutes())}:${pad(parsed.getUTCSeconds())}`;
}

export function formatChartPeriodLabel(period: string) {
  const dateOnly = period.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}`;

  const parsed = parseApiDate(period);
  if (!parsed) return period;

  const { day, month } = formatDateInTimezone(parsed, THAI_TIMEZONE);
  return `${day}/${month}`;
}

export function isApiDateAfterNow(value: string | false | null | undefined) {
  const date = parseApiDate(value);
  if (!date) return true;
  return date.getTime() > Date.now();
}
