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
