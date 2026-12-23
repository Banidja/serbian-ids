import { controlNumber } from "./account.js";
import { checkJmbg, JMBG_WEIGHTS } from "./jmbg.js";
import { MB_WEIGHTS } from "./mb.js";
import { checkDigit, FIRST_SERIAL_NUMBER } from "./pib.js";
import { SERBIAN_REGION_CODES } from "./regions.js";
import { mod11CheckDigit, mod11Complement } from "./shared.js";

export type GenerateOptions = {
  random?: () => number;
};

export type GenerateJmbgOptions = GenerateOptions & {
  birthDate?: string;
  gender?: "male" | "female";
  regionCode?: string;
};

export type GenerateAccountOptions = GenerateOptions & {
  bankCode?: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST_BIRTH_DAY = Date.UTC(1940, 0, 1) / DAY_MS;
const LAST_BIRTH_DAY = Date.UTC(2005, 11, 31) / DAY_MS;

function pick(min: number, max: number, random = Math.random): number {
  const value = random();

  if (!(value >= 0 && value <= 1))
    throw new RangeError("random must return a number between 0 and 1");

  return Math.min(min + Math.floor(value * (max - min + 1)), max);
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

function withMod11(
  prefix: string,
  serial: number,
  serialLength: number,
  weights: readonly number[]
): string {
  const digits = prefix + pad(serial, serialLength);

  if (mod11Complement(digits, weights) === 10)
    return withMod11(prefix, serial ^ 1, serialLength, weights);

  return digits + mod11CheckDigit(digits, weights);
}

export function generateJmbg(options: GenerateJmbgOptions = {}): string {
  const { random } = options;
  const birthDate =
    options.birthDate ??
    new Date(pick(FIRST_BIRTH_DAY, LAST_BIRTH_DAY, random) * DAY_MS)
      .toISOString()
      .slice(0, 10);
  const regionCode =
    options.regionCode ??
    SERBIAN_REGION_CODES[pick(0, SERBIAN_REGION_CODES.length - 1, random)]!;
  const gender =
    options.gender ?? (pick(0, 1, random) === 0 ? "male" : "female");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate))
    throw new RangeError("birthDate must be written as YYYY-MM-DD");
  if (!/^\d{2}$/.test(regionCode))
    throw new RangeError("regionCode must have two digits");
  if (gender !== "male" && gender !== "female")
    throw new RangeError('gender must be "male" or "female"');

  const [year = "", month = "", day = ""] = birthDate.split("-");
  const serial = pick(0, 499, random) + (gender === "male" ? 0 : 500);
  const value = withMod11(
    day + month + year.slice(1) + regionCode,
    serial,
    3,
    JMBG_WEIGHTS
  );
  const result = checkJmbg(value);

  if (!result.valid)
    throw new RangeError(`cannot generate a JMBG: ${result.reason}`);
  if (result.birthDate !== birthDate)
    throw new RangeError("birthDate must be in the year 1800 or later");

  return value;
}

export function generatePib({ random }: GenerateOptions = {}): string {
  const serial = String(pick(FIRST_SERIAL_NUMBER, 99999999, random));

  return serial + checkDigit(serial);
}

export function generateMb({ random }: GenerateOptions = {}): string {
  return withMod11("", pick(1000000, 9999999, random), 7, MB_WEIGHTS);
}

export function generateAccount(options: GenerateAccountOptions = {}): string {
  const { random } = options;
  const bankCode = options.bankCode ?? String(pick(100, 999, random));

  if (!/^\d{3}$/.test(bankCode) || bankCode === "000")
    throw new RangeError("bankCode must have three digits and not be 000");

  const digits = bankCode + pad(pick(1, 9999999999999, random), 13);

  return digits + controlNumber(digits);
}
