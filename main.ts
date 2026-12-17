import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Fastest bulk IBAN checksum validator (ISO 13616 mod-97), one pass.
//
// Input: one candidate IBAN per line. In the grader the lines come from
// /input/<id>.in and answers go to /output/<id>.out; with no such file
// the program reads stdin and writes stdout (the public sample's mode),
// and a file path argument reads that file to stdout.
//
// Per line: strip spaces, uppercase, then the IBAN is valid iff its
// length is 15..34, it matches /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and moving
// the first four characters to the end and replacing A-Z with 10..35
// gives an integer congruent to 1 mod 97. The answer line is
// "<CC> VALID" or "<CC> INVALID", where CC is the first two stripped
// characters when both are ASCII letters, else "XX".
//
// Speed: the whole input is read once as a Buffer and scanned byte by
// byte in a single pass -- no regex per line, no BigInt, no giant
// digit string. A 256-entry table maps each byte to its mod-97 value
// (digits 0..9, letters of either case 10..35, anything else invalid),
// so case folding and classification are one lookup. The remainder is
// accumulated incrementally over the body (characters from the fifth
// on); the four head characters expand to exactly six digits, so they
// are folded in at the end of the line as (body * 10^6 + head) mod 97,
// with 10^6 mod 97 = 27. A line that is already known invalid (illegal
// character, wrong head pattern, longer than 34) skips to its newline
// with the native Buffer.indexOf instead of scanning byte by byte.
// Answers are written as bytes into a preallocated buffer and flushed
// with a single write. A carriage return is treated as part of a CRLF
// line ending; a final newline does not create a phantom empty line,
// while a genuinely empty line answers "XX INVALID".

const table = new Uint8Array(256).fill(255);
for (let d = 0; d <= 9; d++) table[48 + d] = d;
for (let l = 0; l < 26; l++) {
  table[65 + l] = 10 + l;
  table[97 + l] = 10 + l;
}

function validate(buf) {
  let out = Buffer.allocUnsafe(Math.max(64, buf.length));
  let o = 0;
  const n = buf.length;
  let i = 0;
  while (i < n) {
    // One line: the four head characters first (two country letters,
    // two check digits), then the body, so the body loop -- where most
    // characters are -- carries no position branches.
    let pos = 0; // stripped characters seen on this line
    let cc0 = 88; // 'X'
    let cc1 = 88;
    let head = 0; // first four characters, expanded to six digits
    let rem = 0; // mod-97 remainder of the body so far
    let bad = false;
    let eol = false;
    while (pos < 4 && !bad && !eol) {
      if (i >= n) { eol = true; break; }
      const b = buf[i++];
      if (b === 10) { eol = true; break; } // newline ends the line
      if (b === 32) continue; // spaces are stripped
      if (b === 13 && (i >= n || buf[i] === 10)) continue; // CRLF ending
      const v = table[b];
      if (pos < 2) {
        if (v < 10 || v === 255) { bad = true; break; } // letters only
        if (pos === 0) cc0 = v + 55; else cc1 = v + 55;
        head = head * 100 + v;
      } else {
        if (v >= 10) { bad = true; break; } // check digits are digits
        head = head * 10 + v;
      }
      pos++;
    }
    while (!bad && !eol && i < n) {
      const b = buf[i++];
      if (b === 10) break;
      if (b === 32) continue;
      if (b === 13 && (i >= n || buf[i] === 10)) continue;
      const v = table[b];
      if (v === 255) { bad = true; break; }
      rem = v < 10 ? (rem * 10 + v) % 97 : (rem * 100 + v) % 97;
      if (++pos > 34) { bad = true; break; }
    }
    if (bad) {
      // Already invalid: jump straight to the newline.
      const nl = buf.indexOf(10, i);
      i = nl === -1 ? n : nl + 1;
    }
    // The country code is only known once two leading letters were
    // seen; with fewer than two, the answer is XX INVALID.
    if (pos < 2) { cc0 = 88; cc1 = 88; }
    const valid = !bad && pos >= 15 && (rem * 27 + head) % 97 === 1;
    if (o + 11 > out.length) {
      const bigger = Buffer.allocUnsafe(out.length * 2);
      out.copy(bigger);
      out = bigger;
    }
    out[o++] = cc0;
    out[o++] = cc1;
    out[o++] = 32;
    if (valid) {
      out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    } else {
      out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
      out[o++] = 76; out[o++] = 73; out[o++] = 68;
    }
    out[o++] = 10;
  }
  return out.subarray(0, o);
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let name = null;
try {
  name = readdirSync(inputDir).find((f) => f.endsWith('.in')) || null;
} catch {
  name = null;
}

if (name !== null) {
  const buf = readFileSync(inputDir + '/' + name);
  writeFileSync(outputDir + '/' + name.slice(0, -3) + '.out', validate(buf));
} else if (process.argv[2]) {
  writeFileSync(1, validate(readFileSync(process.argv[2])));
} else {
  writeFileSync(1, validate(readFileSync(0)));
}
