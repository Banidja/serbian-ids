# serbian-ids

Validate Serbian identification numbers, find out **why** a number is invalid, and generate valid numbers for tests.

- **JMBG**: personal identification number
- **PIB**: tax identification number
- **MB** (matični broj): company registration number
- **Bank account** (tekući račun)

No dependencies. Works in Node.js and browsers, with ESM, CommonJS and TypeScript. Everything runs locally, so no number ever leaves your application.

## Installation

```bash
npm install serbian-ids
```

## Usage

```ts
import { checkPib, isValidPib } from "serbian-ids";

isValidPib("104052135"); // true

checkPib("104052135"); // { valid: true, value: "104052135" }
checkPib("104052136"); // { valid: false, reason: "invalid-checksum" }
```

| Number | Reason or details | Only true or false |
| --- | --- | --- |
| JMBG | `checkJmbg` | `isValidJmbg` |
| PIB | `checkPib` | `isValidPib` |
| MB | `checkMb` | `isValidMb` |
| Bank account | `checkAccount` | `isValidAccount` |

These functions accept any value and never throw. Whitespace around the number is ignored, and `value` holds the cleaned number, ready to be stored.

### JMBG

```ts
checkJmbg("2206880816009");
// {
//   valid: true,
//   value: "2206880816009",
//   birthDate: "1880-06-22",
//   gender: "female",
//   regionCode: "81",
//   country: "RS",
//   foreigner: false,
//   municipalities: ["Apatin", "Odžaci", "Sombor"]
// }

checkJmbg("3002880710000"); // { valid: false, reason: "invalid-date" }
```

- `birthDate` is a plain `YYYY-MM-DD` string, so it never shifts between time zones.
- `country` is the country whose registry the region code belongs to: `RS`, `BA`, `HR`, `ME`, `MK` or `SI`. It is `null` when the code does not identify one.
- `foreigner` is `true` for region codes reserved for foreign citizens.
- `municipalities` lists the municipalities of a Serbian region, as defined by law. It is empty for all other regions.

The region is where the number was registered. It is not proof of birthplace, nationality or residence.

### Bank account

```ts
checkAccount("840-955845-10");
// {
//   valid: true,
//   value: "840000000095584510",
//   formatted: "840-955845-10",
//   iban: "RS35840000000095584510",
//   bankCode: "840"
// }
```

Accounts can be written with dashes, with or without leading zeros, or as 18 digits.

### Test data

Generate valid numbers for tests, seeds and demos:

```ts
import {
  generateAccount,
  generateJmbg,
  generateMb,
  generatePib,
} from "serbian-ids";

generatePib();
generateMb();

generateAccount();
generateAccount({ bankCode: "160" });

generateJmbg();
generateJmbg({ birthDate: "1990-05-17", gender: "female", regionCode: "71" });
```

- Every number is a string of digits and passes the matching check in this package.
- Without options, `generateJmbg` returns a person born between 1940 and 2005 and registered in Serbia.
- An option that cannot produce a valid number, such as `birthDate: "2001-02-29"`, throws a `RangeError`.
- For the same numbers on every run, pass your own `random` function that returns a number from 0 to 1, such as a seeded generator.

The numbers are random, so one may match a real person, company or account. Use them only as test data, and never send money or messages based on them.

## Reasons

| Reason | Meaning | Used by |
| --- | --- | --- |
| `not-a-string` | The value is not a string | all |
| `empty` | Nothing to check | all |
| `invalid-characters` | Contains something other than digits (and dashes, for accounts) | all |
| `invalid-length` | Wrong number of digits | all |
| `invalid-format` | Dashes are in the wrong place | account |
| `invalid-date` | The date does not exist, such as 30 February | JMBG |
| `future-date` | The date of birth is in the future | JMBG |
| `unknown-region` | The region code is not assigned | JMBG |
| `out-of-range` | The number is below the first one that can be issued | PIB, MB, account |
| `invalid-checksum` | The check digit does not match, usually a typo | all |

The first problem found is reported. Each function has its own type, such as `PibErrorReason`, so TypeScript can verify that you handle every reason.

## Limitations

- A valid number is correctly formed. It does not mean that the person, company or account exists.
- A small number of JMBGs are known to have been issued with a wrong check digit. They are reported as `invalid-checksum`, so avoid blocking a person because of that reason alone.
- There is no published rule for the MB check digit. The rule used here matches 58,654 of 58,655 companies in a sample of the open data of the Serbian Business Registers Agency from November 2026. The exception is `00006666`.
- Bank codes are returned but not compared with a list of banks, because banks merge and codes change.
- A JMBG is personal data. Do not log it or store it without a reason.

## Sources

- JMBG: [Zakon o jedinstvenom matičnom broju građana](https://www.paragraf.rs/propisi/zakon-o-jedinstvenom-maticnom-broju-gradjana.html), and [Wikipedia](https://en.wikipedia.org/wiki/Unique_Master_Citizen_Number) for the check digit and for regions outside Serbia
- PIB: [Pravilnik o poreskom identifikacionom broju](https://www.paragraf.rs/propisi_download/pravilnik_o_poreskom_identifikacionom_broju.pdf), ISO 7064 MOD 11,10
- Bank account and IBAN: [National Bank of Serbia](https://nbs.rs/export/sites/NBS_site/documents/propisi/propisi-dev/ds_IBAN_standard.pdf), ISO 7064 MOD 97
- MB: [open data of the Business Registers Agency](https://openapi.apr.gov.rs/api/opendata/companies)

## License

MIT
