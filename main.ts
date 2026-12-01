// Cutest Cat Picture Showdown — make.fun bounty entry.
//
// The entry is one AI-generated picture of a cat. This program writes
// that picture to /output/entry.png, where a sealed scorer checks it is
// a whole PNG or JPEG, at most 1 MiB and 1024 by 1024 pixels, and an AI
// judge compares it pairwise against the other entries, weighing cuteness
// at a glance, a clear idea in the frame, craft in light and colour, and
// freshness.
//
// The picture itself: a tiny orange tabby kitten caught mid-yawn, wedged
// snugly into a small cardboard box, big round eyes, soft warm morning
// light. The image ships in this repository as cat.jpg (1024 by 1024,
// JPEG); the program copies it to the output path unchanged.

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The picture, beside this file in the repository.
const SOURCE = join(dirname(fileURLToPath(import.meta.url)), "cat.jpg");

// The gate: /output/entry.png must be a whole PNG or JPEG of at most
// 1 MiB (1,048,576 bytes) and 1024 by 1024 pixels. Only a valid entry
// goes before the judge; an invalid one is listed with 0 and no rate, and
// takes no prize. Refuse to write anything that would fail the gate
// instead of shipping it.
// The size guard above is not enough on its own: a file can be small and
// still wider than the gate allows, so read the dimensions out of the
// image itself — the JPEG start-of-frame marker, or the PNG header — and
// refuse anything over 1024 on a side.
function jpegDimensions(bytes: Buffer): [number, number] | null {
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) break;
    const marker = bytes[i + 1];
    const len = bytes.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
    }
    i += 2 + len;
  }
  return null;
}

function validate(bytes: Buffer): void {
  if (bytes.length > 1048576) {
    throw new Error(`Image must be at most 1 MiB, got ${bytes.length} bytes.`);
  }
  // JPEG magic: FF D8 FF. (PNG magic: 89 50 4E 47.)
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (!isJpeg && !isPng) {
    throw new Error("Image must be a whole PNG or JPEG file.");
  }
  let dims: [number, number] | null = null;
  if (isJpeg) dims = jpegDimensions(bytes);
  if (isPng) dims = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (dims && (dims[0] > 1024 || dims[1] > 1024)) {
    throw new Error(`Image must be at most 1024 by 1024, got ${dims[0]} by ${dims[1]}.`);
  }
}

// The grader runs this in a sandbox where /output exists. MAKEFUN_OUTPUT
// only exists so the entry can be tested locally without that sandbox.
const OUTPUT_PATH = process.env.MAKEFUN_OUTPUT ?? "/output/entry.png";

function main(): void {
  const bytes = readFileSync(SOURCE);
  validate(bytes);
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  copyFileSync(SOURCE, OUTPUT_PATH);
  const written = statSync(OUTPUT_PATH).size;
  console.log(`Wrote ${written} bytes to ${OUTPUT_PATH}`);
}

main();
