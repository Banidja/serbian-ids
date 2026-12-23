import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { checkPib, isValidPib } from "../src/index.js";
import { COMMON_INVALID, pib } from "./helpers.js";

const serial = fc.integer({ min: 10000001, max: 99999999 }).map(String);

describe("PIB", () => {
  test.each(["104052135", "100002887", "103920327", "101134702"])(
    "accepts the published number %s",
    (value) => {
      expect(checkPib(value)).toEqual({ valid: true, value });
      expect(isValidPib(value)).toBe(true);
    }
  );

  test.each([
    ...COMMON_INVALID,
    ["10405213a", "invalid-characters"],
    ["RS104052135", "invalid-characters"],
    ["104 052 135", "invalid-characters"],
    ["-04052135", "invalid-characters"],
    ["1040521.5", "invalid-characters"],
    ["١٠٤٠٥٢١٣٥", "invalid-characters"],
    ["10405213", "invalid-length"],
    ["1040521350", "invalid-length"],
    ["000000000", "out-of-range"],
    [pib("09999999"), "out-of-range"],
    [pib("10000000"), "out-of-range"],
    ["104052134", "invalid-checksum"],
    ["104052136", "invalid-checksum"],
  ])("rejects %j with %s", (input, reason) => {
    expect(checkPib(input)).toEqual({ valid: false, reason });
    expect(isValidPib(input)).toBe(false);
  });

  test("accepts both ends of the range", () => {
    expect(isValidPib(pib("10000001"))).toBe(true);
    expect(isValidPib(pib("99999999"))).toBe(true);
  });

  test("trims surrounding whitespace", () => {
    expect(checkPib(" 104052135\n")).toEqual({ valid: true, value: "104052135" });
  });

  test("accepts exactly one check digit per serial number", () => {
    fc.assert(
      fc.property(serial, (digits) => {
        const valid = [...Array(10).keys()]
          .map((digit) => digits + digit)
          .filter(isValidPib);
        expect(valid).toEqual([pib(digits)]);
      })
    );
  });

  test("detects every single-digit typo", () => {
    fc.assert(
      fc.property(serial, fc.nat(8), fc.integer({ min: 1, max: 9 }), (s, i, d) => {
        const digits = [...pib(s)];
        digits[i] = String((Number(digits[i]) + d) % 10);
        expect(isValidPib(digits.join(""))).toBe(false);
      })
    );
  });
});
