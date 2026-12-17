# iban-checksum-validator-20261217

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/chnasa/iban-checksum-validator-20261217/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/chnasa/iban-checksum-validator-20261217/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Single-pass byte scanner IBAN mod-97 validator in pure Node: a 256-entry
lookup table folds case and classifies each byte, the remainder is
accumulated incrementally over the body with the four head characters
folded in at the end of the line, lines already known invalid skip to
their newline natively, and all answers leave in one write. No regex per
line, no BigInt, no giant digit string. Locally it validates 200,000
mixed lines (5.2 MB) in about 37-41 ms in-process, roughly 11x faster
than a per-line regex + BigInt implementation on the same input, and it
matched a literal regex + BigInt oracle on 60,000 fuzzed lines with zero
mismatches.

Each input line is one candidate IBAN. Spaces are stripped and the line
is uppercased; it is valid iff its length is 15..34, it matches
`/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and moving the first four characters to
the end and replacing A-Z with 10..35 gives an integer congruent to
1 mod 97. The answer per line is `<CC> VALID` or `<CC> INVALID`, with
`XX` when fewer than two leading ASCII letters are present.

## Run it

In the grader, `main.ts` reads `/input/<id>.in` and writes
`/output/<id>.out`. Locally it reads stdin (or a file path argument)
and writes stdout:

```sh
printf 'GB82 WEST 1234 5698 7654 32\nDE89 3704 0044 0532 0130 01\n12345\n' | node main.ts
# GB VALID
# DE INVALID
# XX INVALID
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=gtbx7haj&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
