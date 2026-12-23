export type InputErrorReason =
  | "not-a-string"
  | "empty"
  | "invalid-characters"
  | "invalid-length";

export type Failure<Reason extends string> = { valid: false; reason: Reason };

export function fail<Reason extends string>(reason: Reason): Failure<Reason> {
  return { valid: false, reason };
}

export function readDigits(
  input: unknown,
  length: number
): string | Failure<InputErrorReason> {
  if (typeof input !== "string") return fail("not-a-string");

  const value = input.trim();

  if (value === "") return fail("empty");
  if (/[^0-9]/.test(value)) return fail("invalid-characters");
  if (value.length !== length) return fail("invalid-length");

  return value;
}

export function mod11Complement(
  digits: string,
  weights: readonly number[]
): number {
  const sum = weights.reduce(
    (total, weight, index) => total + weight * Number(digits[index]),
    0
  );

  return 11 - (sum % 11);
}

export function mod11CheckDigit(
  digits: string,
  weights: readonly number[]
): number {
  const digit = mod11Complement(digits, weights);

  return digit > 9 ? 0 : digit;
}
