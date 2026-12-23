import { findRegion, type JmbgCountry } from "./regions.js";
import {
  fail,
  mod11CheckDigit,
  readDigits,
  type Failure,
  type InputErrorReason,
} from "./shared.js";

export type JmbgErrorReason =
  | InputErrorReason
  | "invalid-date"
  | "future-date"
  | "unknown-region"
  | "invalid-checksum";

export type JmbgResult =
  | {
      valid: true;
      value: string;
      birthDate: string;
      gender: "male" | "female";
      regionCode: string;
      country: JmbgCountry | null;
      foreigner: boolean;
      municipalities: readonly string[];
    }
  | Failure<JmbgErrorReason>;

export const JMBG_WEIGHTS = [7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
const MAX_UTC_OFFSET_MS = 14 * 60 * 60 * 1000;

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }

  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function checkJmbg(input: unknown): JmbgResult {
  const value = readDigits(input, 13);

  if (typeof value !== "string") return value;

  const day = Number(value.slice(0, 2));
  const month = Number(value.slice(2, 4));
  const shortYear = Number(value.slice(4, 7));
  const year = shortYear + (shortYear >= 800 ? 1000 : 2000);

  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month))
    return fail("invalid-date");

  const birthDate = `${year}-${value.slice(2, 4)}-${value.slice(0, 2)}`;
  const latestDate = new Date(Date.now() + MAX_UTC_OFFSET_MS)
    .toISOString()
    .slice(0, 10);

  if (birthDate > latestDate) return fail("future-date");

  const regionCode = value.slice(7, 9);
  const region = findRegion(regionCode);

  if (!region) return fail("unknown-region");
  if (mod11CheckDigit(value, JMBG_WEIGHTS) !== Number(value[12]))
    return fail("invalid-checksum");

  return {
    valid: true,
    value,
    birthDate,
    gender: Number(value.slice(9, 12)) < 500 ? "male" : "female",
    regionCode,
    ...region,
  };
}

export function isValidJmbg(input: unknown): boolean {
  return checkJmbg(input).valid;
}
