import {
  fail,
  mod11CheckDigit,
  readDigits,
  type Failure,
  type InputErrorReason,
} from "./shared.js";

export type MbErrorReason =
  | InputErrorReason
  | "out-of-range"
  | "invalid-checksum";

export type MbResult = { valid: true; value: string } | Failure<MbErrorReason>;

export const MB_WEIGHTS = [2, 7, 6, 5, 4, 3, 2];

export function checkMb(input: unknown): MbResult {
  const value = readDigits(input, 8);

  if (typeof value !== "string") return value;
  if (value.startsWith("0000000")) return fail("out-of-range");
  if (mod11CheckDigit(value, MB_WEIGHTS) !== Number(value[7]))
    return fail("invalid-checksum");

  return { valid: true, value };
}

export function isValidMb(input: unknown): boolean {
  return checkMb(input).valid;
}
