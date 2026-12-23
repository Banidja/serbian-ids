import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import * as api from "../src/index.js";

const checks = {
  checkAccount: api.checkAccount,
  checkJmbg: api.checkJmbg,
  checkMb: api.checkMb,
  checkPib: api.checkPib,
};

test("exports only the documented functions", () => {
  expect(Object.keys(api).sort()).toEqual([
    "checkAccount",
    "checkJmbg",
    "checkMb",
    "checkPib",
    "generateAccount",
    "generateJmbg",
    "generateMb",
    "generatePib",
    "isValidAccount",
    "isValidJmbg",
    "isValidMb",
    "isValidPib",
  ]);
});

describe.each(Object.entries(checks))("%s", (_name, check) => {
  test("never throws, whatever the input", () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.anything(), fc.string(), fc.stringMatching(/^[0-9 -]{0,20}$/)),
        (input) => {
          expect(typeof check(input).valid).toBe("boolean");
        }
      ),
      { numRuns: 2000 }
    );
  });

  test("handles very long input quickly", () => {
    for (const text of ["1", "-", " ", "1-", " 1"]) {
      const input = `${text.repeat(500_000)}!`;
      const start = performance.now();
      expect(check(input).valid).toBe(false);
      expect(performance.now() - start).toBeLessThan(1000);
    }
  });
});
