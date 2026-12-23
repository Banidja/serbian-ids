import { fail, readDigits, type Failure, type InputErrorReason } from "./shared.js";

export type PibErrorReason =
  | InputErrorReason
  | "out-of-range"
  | "invalid-checksum";

export type PibResult =
  | { valid: true; value: string }
  | Failure<PibErrorReason>;

export const FIRST_SERIAL_NUMBER = 10000001;

export function checkDigit(serial: string): number {
  let product = 10;

  for (const digit of serial) {
    const sum = (product + Number(digit)) % 10 || 10;
    product = (sum * 2) % 11;
  }

  return (11 - product) % 10;
}

export function checkPib(input: unknown): PibResult {
  const value = readDigits(input, 9);

  if (typeof value !== "string") return value;

  const serial = value.slice(0, 8);

  if (Number(serial) < FIRST_SERIAL_NUMBER) return fail("out-of-range");
  if (checkDigit(serial) !== Number(value[8])) return fail("invalid-checksum");

  return { valid: true, value };
}

export function isValidPib(input: unknown): boolean {
  return checkPib(input).valid;
}
