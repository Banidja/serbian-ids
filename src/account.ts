import { fail, type Failure, type InputErrorReason } from "./shared.js";

export type AccountErrorReason =
  | InputErrorReason
  | "invalid-format"
  | "out-of-range"
  | "invalid-checksum";

export type AccountResult =
  | {
      valid: true;
      value: string;
      formatted: string;
      iban: string;
      bankCode: string;
    }
  | Failure<AccountErrorReason>;

export function controlNumber(digits: string): string {
  let remainder = 0;

  for (const digit of `${digits}00`)
    remainder = (remainder * 10 + Number(digit)) % 97;

  return String(98 - remainder).padStart(2, "0");
}

function normalize(input: unknown): string | Failure<AccountErrorReason> {
  if (typeof input !== "string") return fail("not-a-string");

  const text = input.trim();

  if (text === "") return fail("empty");
  if (/[^0-9-]/.test(text)) return fail("invalid-characters");

  if (!text.includes("-"))
    return text.length === 18 ? text : fail("invalid-length");

  const [bank = "", number = "", control = "", ...rest] = text.split("-");

  if (
    rest.length > 0 ||
    bank.length !== 3 ||
    number.length < 1 ||
    number.length > 13 ||
    control.length !== 2
  )
    return fail("invalid-format");

  return bank + number.padStart(13, "0") + control;
}

export function checkAccount(input: unknown): AccountResult {
  const value = normalize(input);

  if (typeof value !== "string") return value;

  const bankCode = value.slice(0, 3);
  const number = value.slice(3, 16).replace(/^0+/, "");
  const control = value.slice(16);

  if (bankCode === "000" || number === "") return fail("out-of-range");
  if (controlNumber(value.slice(0, 16)) !== control)
    return fail("invalid-checksum");

  return {
    valid: true,
    value,
    formatted: `${bankCode}-${number}-${control}`,
    iban: `RS35${value}`,
    bankCode,
  };
}

export function isValidAccount(input: unknown): boolean {
  return checkAccount(input).valid;
}
