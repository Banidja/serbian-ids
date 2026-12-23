import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  checkAccount,
  checkJmbg,
  checkMb,
  checkPib,
  generateAccount,
  generateJmbg,
  generateMb,
  generatePib,
} from "../src/index.js";
import { account, jmbg, mb, pib } from "./helpers.js";

const generators = {
  generateAccount: [generateAccount, checkAccount],
  generateJmbg: [generateJmbg, checkJmbg],
  generateMb: [generateMb, checkMb],
  generatePib: [generatePib, checkPib],
} as const;

const unit = fc.double({ min: 0, max: 1, noNaN: true });

function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length]!;
}

function complement(digits: string, weights: number[]): number {
  return (
    11 -
    (weights.reduce((sum, weight, i) => sum + weight * Number(digits[i]), 0) % 11)
  );
}

describe.each(Object.entries(generators))("%s", (_name, [generate, check]) => {
  test("returns valid numbers", () => {
    for (let i = 0; i < 5000; i++) {
      const value = generate();
      expect(check(value)).toMatchObject({ valid: true, value });
    }
  });

  test("returns a valid number for any random source", () => {
    fc.assert(
      fc.property(fc.array(unit, { minLength: 4, maxLength: 4 }), (values) => {
        const value = generate({ random: sequence(values) });
        expect(check(value)).toMatchObject({ valid: true, value });
      }),
      { numRuns: 5000 }
    );
  });

  test("returns the same number for the same random source", () => {
    const values = [0.12, 0.34, 0.56, 0.78];
    expect(generate({ random: sequence(values) })).toBe(
      generate({ random: sequence(values) })
    );
  });

  test("returns different numbers", () => {
    const values = new Set(Array.from({ length: 1000 }, () => generate()));
    expect(values.size).toBeGreaterThan(990);
  });

  test.each([-0.1, 1.1, NaN, Infinity])("rejects random value %s", (value) => {
    expect(() => generate({ random: () => value })).toThrow(
      new RangeError("random must return a number between 0 and 1")
    );
  });
});

describe("range ends", () => {
  test("PIB", () => {
    expect(generatePib({ random: () => 0 })).toBe(pib("10000001"));
    expect(generatePib({ random: () => 1 })).toBe(pib("99999999"));
  });

  test("MB", () => {
    expect(generateMb({ random: () => 0 })).toBe(mb("1000000"));
    expect(generateMb({ random: () => 1 })).toBe(mb("9999999"));
  });

  test("bank account", () => {
    expect(generateAccount({ random: () => 0 })).toBe(account("100", "1"));
    expect(generateAccount({ random: () => 1 })).toBe(
      account("999", "9999999999999")
    );
  });

  test("JMBG", () => {
    expect(generateJmbg({ random: () => 0 })).toBe(jmbg(1, 1, 1940, "71", 0));
    expect(generateJmbg({ random: () => 1 })).toBe(
      jmbg(31, 12, 2005, "97", 999)
    );
  });
});

describe("JMBG options", () => {
  test("uses every option", () => {
    const regionCodes = fc.constantFrom("01", "10", "21", "30", "41", "50", "71", "97");
    const dates = fc
      .date({
        min: new Date("1800-01-01"),
        max: new Date("2026-01-01"),
        noInvalidDate: true,
      })
      .map((date) => date.toISOString().slice(0, 10));

    fc.assert(
      fc.property(
        dates,
        fc.constantFrom("male" as const, "female" as const),
        regionCodes,
        unit,
        (birthDate, gender, regionCode, value) => {
          const options = { birthDate, gender, regionCode, random: () => value };
          expect(checkJmbg(generateJmbg(options))).toMatchObject({
            valid: true,
            birthDate,
            gender,
            regionCode,
          });
        }
      ),
      { numRuns: 5000 }
    );
  });

  test("covers both genders and all Serbian regions by default", () => {
    const genders = new Set<string>();
    const regions = new Set<string>();

    for (let i = 0; i < 5000; i++) {
      const result = checkJmbg(generateJmbg());
      if (!result.valid) throw new Error(result.reason);
      genders.add(result.gender);
      regions.add(result.regionCode);
      expect(result.country).toBe("RS");
      expect(result.foreigner).toBe(false);
    }

    expect(genders.size).toBe(2);
    expect(regions.size).toBe(26);
  });

  test.each([
    [{ birthDate: "17.05.1990" }, "birthDate must be written as YYYY-MM-DD"],
    [{ birthDate: "1990-5-17" }, "birthDate must be written as YYYY-MM-DD"],
    [{ birthDate: "1990-05-17T00:00" }, "birthDate must be written as YYYY-MM-DD"],
    [{ birthDate: "x1990-05-17" }, "birthDate must be written as YYYY-MM-DD"],
    [{ birthDate: "2001-02-29" }, "cannot generate a JMBG: invalid-date"],
    [{ birthDate: "2799-01-01" }, "cannot generate a JMBG: future-date"],
    [{ birthDate: "1799-01-01" }, "cannot generate a JMBG: future-date"],
    [{ birthDate: "2800-01-01" }, "birthDate must be in the year 1800 or later"],
    [{ birthDate: "0990-01-01" }, "birthDate must be in the year 1800 or later"],
    [{ regionCode: "7" }, "regionCode must have two digits"],
    [{ regionCode: "711" }, "regionCode must have two digits"],
    [{ regionCode: "20" }, "cannot generate a JMBG: unknown-region"],
  ])("rejects %j", (options, message) => {
    expect(() => generateJmbg(options)).toThrow(new RangeError(message));
  });

  test("rejects an unknown gender", () => {
    expect(() => generateJmbg({ gender: "Male" as "male" })).toThrow(
      new RangeError('gender must be "male" or "female"')
    );
  });
});

describe("account options", () => {
  test("uses the bank code", () => {
    expect(checkAccount(generateAccount({ bankCode: "001" }))).toMatchObject({
      valid: true,
      bankCode: "001",
    });
  });

  test.each(["000", "16", "1600", "abc", ""])("rejects bank code %j", (bankCode) => {
    expect(() => generateAccount({ bankCode })).toThrow(
      new RangeError("bankCode must have three digits and not be 000")
    );
  });
});

test("skips serial numbers whose check digit would be ambiguous", () => {
  for (let i = 0; i < 20000; i++) {
    expect(complement(generateMb(), [2, 7, 6, 5, 4, 3, 2])).not.toBe(10);
    expect(
      complement(generateJmbg(), [7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2])
    ).not.toBe(10);
  }
});
