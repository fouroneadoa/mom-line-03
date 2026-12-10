import * as fs from "node:fs";
import * as path from "node:path";

const LINE =
  "Don't make that face - Grandma told Mom in 1987, Mom tells me, and my face is still stuck like this at 31.";

const MAX_CHARS = 200;
const MIN_CHARS = 1;
const ENTRY_FILE = "entry.txt";

function validateLength(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    throw new Error(
      `entry must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${line.length}`,
    );
  }
  if (line.trim().length === 0) {
    throw new Error("entry must not be whitespace-only");
  }
}

function validateSingleLine(line: string): void {
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
}

function validateAscii(line: string): void {
  for (let i = 0; i < line.length; i++) {
    if (line.charCodeAt(i) > 127) {
      throw new Error(`entry must be ASCII-only, non-ASCII at index ${i}`);
    }
  }
}

function validateEnding(line: string): void {
  if (!line.endsWith(".")) {
    throw new Error('entry must end with "."');
  }
}

function resolveOutDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? process.env.OUT_DIR ?? "/output";
}

function writeEntry(outDir: string, line: string): string {
  fs.mkdirSync(outDir, { recursive: true });
  const target = path.join(outDir, ENTRY_FILE);
  fs.writeFileSync(target, line, "utf8");
  return target;
}

function verifyEntry(target: string, line: string): void {
  const bytes = fs.readFileSync(target);
  if (bytes.length !== line.length) {
    throw new Error(
      `byte length mismatch: file ${bytes.length} vs entry ${line.length}`,
    );
  }
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    throw new Error("entry.txt must not start with a BOM");
  }
  if (bytes.includes(0x0a) || bytes.includes(0x0d)) {
    throw new Error("entry.txt must not contain a newline byte");
  }
  const text = bytes.toString("utf8");
  if (text !== line) {
    throw new Error("entry.txt content does not match the entry");
  }
}

function main(): void {
  validateLength(LINE);
  validateSingleLine(LINE);
  validateAscii(LINE);
  validateEnding(LINE);
  const outDir = resolveOutDir();
  const target = writeEntry(outDir, LINE);
  verifyEntry(target, LINE);
  console.log(`wrote ${target} (${LINE.length} chars)`);
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
