export const COMMON_INVALID: [unknown, string][] = [
  [undefined, "not-a-string"],
  [null, "not-a-string"],
  [123456789, "not-a-string"],
  [["123456789"], "not-a-string"],
  [{}, "not-a-string"],
  ["", "empty"],
  [" \t\n", "empty"],
];

export const pad = (value: number, length: number): string =>
  String(value).padStart(length, "0");

export function mod11(digits: string, weights: number[]): string {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) sum += Number(digits[i]) * weights[i]!;
  const remainder = sum % 11;
  return remainder < 2 ? "0" : String(11 - remainder);
}

export function jmbg(
  day: number,
  month: number,
  year: number,
  region: string,
  serial = 0
): string {
  const base =
    pad(day, 2) + pad(month, 2) + pad(year % 1000, 3) + region + pad(serial, 3);
  return base + mod11(base, [7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2]);
}

export function mb(serial: string): string {
  return serial + mod11(serial, [2, 7, 6, 5, 4, 3, 2]);
}

export function account(bank: string, number: string): string {
  const digits = bank + number.padStart(13, "0");
  return digits + pad(Number(98n - ((BigInt(digits) * 100n) % 97n)), 2);
}

export function pib(serial: string): string {
  for (let digit = 0; digit < 10; digit++) {
    let check = 5;
    for (const d of serial + digit)
      check = ((((check || 10) * 2) % 11) + Number(d)) % 10;
    if (check === 1) return serial + digit;
  }
  throw new Error("unreachable");
}
