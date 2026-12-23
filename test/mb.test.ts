import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { checkMb, isValidMb } from "../src/index.js";
import { COMMON_INVALID, mb, pad } from "./helpers.js";

const WEIGHTS = [2, 7, 6, 5, 4, 3, 2];
const weightedSum = (digits: string): number =>
  WEIGHTS.reduce((sum, weight, i) => sum + weight * Number(digits[i]), 0);

describe("MB", () => {
  test.each(["20084693", "17162543", "17204106", "08774633", "00003506"])(
    "accepts the registered number %s",
    (value) => {
      expect(checkMb(value)).toEqual({ valid: true, value });
      expect(isValidMb(value)).toBe(true);
    }
  );

  test.each([
    ...COMMON_INVALID,
    ["2008469x", "invalid-characters"],
    ["2008-469", "invalid-characters"],
    ["8774633", "invalid-length"],
    ["200846930", "invalid-length"],
    ["00000000", "out-of-range"],
    ["00000005", "out-of-range"],
    ["20084690", "invalid-checksum"],
    ["20084694", "invalid-checksum"],
    ["00006666", "invalid-checksum"],
  ])("rejects %j with %s", (input, reason) => {
    expect(checkMb(input)).toEqual({ valid: false, reason });
    expect(isValidMb(input)).toBe(false);
  });

  test("accepts the smallest serial number", () => {
    expect(isValidMb(mb("0000001"))).toBe(true);
  });

  test("trims surrounding whitespace", () => {
    expect(checkMb(" 20084693 ")).toEqual({ valid: true, value: "20084693" });
  });

  test("uses 0 when the remainder is 0 or 1", () => {
    const serials = [...Array(2000).keys()].map((n) => pad(n + 1000000, 7));
    for (const remainder of [0, 1]) {
      const serial = serials.find((s) => weightedSum(s) % 11 === remainder)!;
      expect(isValidMb(`${serial}0`)).toBe(true);
    }
  });

  test("accepts exactly one check digit per serial number", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 9999999 }), (n) => {
        const serial = pad(n, 7);
        const valid = [...Array(10).keys()]
          .map((digit) => serial + digit)
          .filter(isValidMb);
        expect(valid).toEqual([mb(serial)]);
      })
    );
  });
});
