import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { checkAccount, isValidAccount } from "../src/index.js";
import { account, COMMON_INVALID, pad } from "./helpers.js";

const bank = fc.integer({ min: 1, max: 999 }).map((n) => pad(n, 3));
const number = fc.bigInt({ min: 1n, max: 9999999999999n }).map(String);

const ibanRemainder = (iban: string): bigint => {
  const digits = `${iban.slice(4)}2728${iban.slice(2, 4)}`;
  return BigInt(digits) % 97n;
};

describe("Account", () => {
  const expected = {
    valid: true,
    value: "840000000095584510",
    formatted: "840-955845-10",
    iban: "RS35840000000095584510",
    bankCode: "840",
  };

  test.each([
    "840-955845-10",
    "840-0000000955845-10",
    "840-0955845-10",
    "840000000095584510",
    " 840-955845-10 ",
  ])("accepts the published account written as %j", (input) => {
    expect(checkAccount(input)).toEqual(expected);
    expect(isValidAccount(input)).toBe(true);
  });

  test.each([
    ...COMMON_INVALID,
    ["840 955845 10", "invalid-characters"],
    ["RS35840000000095584510", "invalid-characters"],
    ["840/955845/10", "invalid-characters"],
    ["84095584510", "invalid-length"],
    ["8400000000955845100", "invalid-length"],
    ["84-955845-10", "invalid-format"],
    ["8400-955845-10", "invalid-format"],
    ["840-955845-1", "invalid-format"],
    ["840-955845-100", "invalid-format"],
    ["840--10", "invalid-format"],
    ["840-00000000955845-10", "invalid-format"],
    ["840-955845", "invalid-format"],
    ["840-955845-10-", "invalid-format"],
    ["840-955-845-10", "invalid-format"],
    ["-", "invalid-format"],
    ["840000000955845-10", "invalid-format"],
    [account("000", "955845"), "out-of-range"],
    [account("840", "0"), "out-of-range"],
    ["000000000000000000", "out-of-range"],
    ["840-955845-11", "invalid-checksum"],
    ["841-955845-10", "invalid-checksum"],
  ])("rejects %j with %s", (input, reason) => {
    expect(checkAccount(input)).toEqual({ valid: false, reason });
    expect(isValidAccount(input)).toBe(false);
  });

  test("keeps zeros inside and at the end of the number", () => {
    const value = account("160", "1002000");
    expect(checkAccount(value)).toMatchObject({
      formatted: `160-1002000-${value.slice(16)}`,
    });
  });

  test("rejects control numbers that are only congruent modulo 97", () => {
    const seen = new Set<string>();
    for (let n = 1; seen.size < 5; n++) {
      const value = account("160", String(n));
      const control = Number(value.slice(16));
      for (const other of [control - 97, control + 97])
        if (other >= 0 && other <= 99) {
          seen.add(pad(other, 2) + control);
          expect(isValidAccount(value.slice(0, 16) + pad(other, 2))).toBe(false);
        }
      if (n > 1000) break;
    }
    expect(seen.size).toBe(3);
  });

  test("accepts exactly one control number per account", () => {
    fc.assert(
      fc.property(bank, number, (b, n) => {
        const digits = b + n.padStart(13, "0");
        const valid = [...Array(100).keys()]
          .map((control) => digits + pad(control, 2))
          .filter(isValidAccount);
        expect(valid).toEqual([account(b, n)]);
      })
    );
  });

  test("returns an IBAN with a valid checksum and a formatted value that parses back", () => {
    fc.assert(
      fc.property(bank, number, (b, n) => {
        const result = checkAccount(account(b, n));
        if (!result.valid) throw new Error(result.reason);
        expect(ibanRemainder(result.iban)).toBe(1n);
        expect(checkAccount(result.formatted)).toEqual(result);
      })
    );
  });

  test("detects every single-digit typo and adjacent swap", () => {
    fc.assert(
      fc.property(bank, number, fc.nat(17), fc.integer({ min: 1, max: 9 }), (b, n, i, d) => {
        const typo = [...account(b, n)];
        typo[i] = String((Number(typo[i]) + d) % 10);
        expect(isValidAccount(typo.join(""))).toBe(false);

        const swap = [...account(b, n)];
        const next = (i + 1) % 18;
        fc.pre(next !== 0 && swap[i] !== swap[next]);
        [swap[i], swap[next]] = [swap[next]!, swap[i]!];
        expect(isValidAccount(swap.join(""))).toBe(false);
      })
    );
  });
});
