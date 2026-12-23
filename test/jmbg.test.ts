import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { checkJmbg, isValidJmbg } from "../src/index.js";
import { COMMON_INVALID, jmbg, pad } from "./helpers.js";

const reasonOf = (input: unknown): string | undefined => {
  const result = checkJmbg(input);
  return result.valid ? undefined : result.reason;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T09:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("JMBG", () => {
  test("decodes a valid number", () => {
    const value = jmbg(22, 6, 1880, "81", 600);
    expect(checkJmbg(value)).toEqual({
      valid: true,
      value,
      birthDate: "1880-06-22",
      gender: "female",
      regionCode: "81",
      country: "RS",
      foreigner: false,
      municipalities: ["Apatin", "Odžaci", "Sombor"],
    });
    expect(isValidJmbg(value)).toBe(true);
  });

  test("accepts the published Slovenian example", () => {
    expect(checkJmbg("0101006500006")).toMatchObject({
      birthDate: "2006-01-01",
      gender: "male",
      country: "SI",
    });
  });

  test.each([
    ...COMMON_INVALID,
    ["010188071000x", "invalid-characters"],
    ["0101880 710008", "invalid-characters"],
    ["010188071000", "invalid-length"],
    ["01018807100080", "invalid-length"],
    ["0000000000000", "invalid-date"],
    [jmbg(0, 1, 1880, "71"), "invalid-date"],
    [jmbg(1, 0, 1880, "71"), "invalid-date"],
    [jmbg(1, 13, 1880, "71"), "invalid-date"],
    [jmbg(1, 1, 1880, "99"), "unknown-region"],
  ])("rejects %j with %s", (input, reason) => {
    expect(checkJmbg(input)).toEqual({ valid: false, reason });
    expect(isValidJmbg(input)).toBe(false);
  });

  test("trims surrounding whitespace", () => {
    const value = jmbg(1, 1, 1880, "71");
    expect(checkJmbg(`\t${value} `)).toMatchObject({ valid: true, value });
  });

  test("agrees with the calendar for every day from 1800 to 2026", () => {
    for (let year = 1800; year <= 2026; year++)
      for (let month = 1; month <= 12; month++)
        for (let day = 1; day <= 32; day++) {
          const date = new Date(Date.UTC(year, month - 1, day));
          const exists = date.getUTCMonth() === month - 1;
          const iso = `${year}-${pad(month, 2)}-${pad(day, 2)}`;
          const expected = !exists
            ? "invalid-date"
            : iso > "2026-06-15"
              ? "future-date"
              : undefined;
          const result = checkJmbg(jmbg(day, month, year, "71"));
          const actual = result.valid ? undefined : result.reason;
          if (actual !== expected) expect([iso, actual]).toEqual([iso, expected]);
          if (result.valid && result.birthDate !== iso)
            expect(result.birthDate).toBe(iso);
        }
  });

  test("reads 800 as 1800 and 799 as 2799", () => {
    expect(checkJmbg(jmbg(1, 1, 1800, "71"))).toMatchObject({
      birthDate: "1800-01-01",
    });
    expect(reasonOf(jmbg(1, 1, 2799, "71"))).toBe("future-date");
  });

  test("accepts today's date in every time zone and rejects the day after", () => {
    vi.setSystemTime(new Date("2026-06-15T09:59:59.999Z"));
    expect(reasonOf(jmbg(15, 6, 2026, "71"))).toBeUndefined();
    expect(reasonOf(jmbg(16, 6, 2026, "71"))).toBe("future-date");
    vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
    expect(reasonOf(jmbg(16, 6, 2026, "71"))).toBeUndefined();
    expect(reasonOf(jmbg(17, 6, 2026, "71"))).toBe("future-date");
  });

  test.each([
    [0, "male"],
    [499, "male"],
    [500, "female"],
    [999, "female"],
  ])("serial %i is %s", (serial, gender) => {
    expect(checkJmbg(jmbg(1, 1, 1880, "71", serial))).toMatchObject({ gender });
  });

  test("classifies all 100 region codes", () => {
    const summary = [...Array(100).keys()].map((code) => {
      const regionCode = pad(code, 2);
      const result = checkJmbg(jmbg(1, 1, 1880, regionCode));
      if (!result.valid) return `${regionCode} ${result.reason}`;
      expect(result.regionCode).toBe(regionCode);
      expect(result.municipalities.length > 0).toBe(
        code >= 71 && code <= 97 && code !== 90
      );
      return `${regionCode} ${result.country}${result.foreigner ? " foreigner" : ""}`;
    });
    const range = (from: number, to: number, label: string): string[] =>
      Array.from({ length: to - from + 1 }, (_, i) => `${pad(from + i, 2)} ${label}`);
    expect(summary).toEqual([
      "00 null",
      "01 BA foreigner",
      "02 ME foreigner",
      "03 HR foreigner",
      "04 MK foreigner",
      "05 SI foreigner",
      "06 RS foreigner",
      "07 RS foreigner",
      "08 RS foreigner",
      "09 null",
      ...range(10, 19, "BA"),
      "20 unknown-region",
      ...range(21, 29, "ME"),
      ...range(30, 39, "HR"),
      "40 unknown-region",
      ...range(41, 49, "MK"),
      ...range(50, 59, "SI"),
      ...range(60, 65, "null foreigner"),
      "66 RS foreigner",
      ...range(67, 69, "null foreigner"),
      ...range(70, 89, "RS"),
      "90 unknown-region",
      ...range(91, 97, "RS"),
      "98 unknown-region",
      "99 unknown-region",
    ]);
  });

  test("lists the municipalities of every Serbian region", () => {
    const regions = Object.fromEntries(
      [...Array(27).keys()]
        .map((n) => String(n + 71))
        .filter((code) => code !== "90")
        .map((code) => {
          const result = checkJmbg(jmbg(1, 1, 1880, code));
          return [code, result.valid ? result.municipalities : null];
        })
    );
    expect(regions).toMatchSnapshot();
  });

  test("results cannot corrupt later results", () => {
    const value = jmbg(1, 1, 1880, "81");
    const first = checkJmbg(value);
    if (first.valid) (first.municipalities as string[]).push("x");
    expect(checkJmbg(value)).toMatchObject({
      municipalities: ["Apatin", "Odžaci", "Sombor"],
    });
  });

  test("accepts exactly one check digit per number", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 28 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1800, max: 2025 }),
        fc.nat(999),
        (day, month, year, serial) => {
          const value = jmbg(day, month, year, "71", serial);
          const valid = [...Array(10).keys()]
            .map((digit) => value.slice(0, 12) + digit)
            .filter(isValidJmbg);
          expect(valid).toEqual([value]);
          expect(
            [...Array(10).keys()].filter(
              (digit) => reasonOf(value.slice(0, 12) + digit) === "invalid-checksum"
            )
          ).toHaveLength(9);
        }
      )
    );
  });
});
