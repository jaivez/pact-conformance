#!/usr/bin/env node
/**
 * verify-hashes.mjs
 *
 * Reference conformance verifier for the Paper XV v2 fixtures in this
 * repository.
 *
 * What it does:
 *   1. Loads fixtures/paper-xv-v2/events.json
 *   2. Loads fixtures/paper-xv-v2/hashes.json (the expected hashes)
 *   3. Calls your parser's parse(events) and computeStateHash/computeTraceHash
 *   4. Compares and reports
 *
 * Who it's for:
 *   Anyone who has implemented a PACT parser and wants to verify
 *   conformance without writing their own comparison harness.
 *
 * Usage:
 *   node runners/verify-hashes.mjs --parser /path/to/your/parser-entrypoint.js
 *
 * The --parser argument points to a Node-loadable module that exports:
 *   parse              (events) => { state, trace }
 *   computeStateHash   (state) => string
 *   computeTraceHash   (trace) => string
 *
 * If your parser is written in a language other than JavaScript, wrap
 * it in a thin Node shim that exposes those three functions, or run
 * the comparison in your own language using fixtures/paper-xv-v2/
 * directly.
 *
 * Exit codes:
 *   0  conforming
 *   1  non-conforming (hashes differ)
 *   2  setup error (module won't load, fixtures missing, etc.)
 */

import { readFile } from 'node:fs/promises';
import { resolve, isAbsolute, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);
const repoRoot   = resolve(__dirname, '..');

// --- args ---------------------------------------------------------------

const args = process.argv.slice(2);
let parserPath = null;
let fixtureDir = resolve(repoRoot, 'fixtures', 'paper-xv-v2');

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--parser') parserPath = args[++i];
  else if (a === '--fixtures') fixtureDir = args[++i];
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node runners/verify-hashes.mjs --parser <path> [--fixtures <dir>]');
    process.exit(0);
  }
}

if (!parserPath) {
  console.error('ERROR: --parser <path> is required.');
  console.error('Provide a Node-loadable module that exports parse,');
  console.error('computeStateHash, and computeTraceHash.');
  process.exit(2);
}

// --- load parser --------------------------------------------------------

const parserAbs = isAbsolute(parserPath) ? parserPath : resolve(process.cwd(), parserPath);

if (!existsSync(parserAbs)) {
  console.error(`ERROR: parser entry point not found at ${parserAbs}`);
  process.exit(2);
}

let parserMod;
try {
  parserMod = await import(pathToFileURL(parserAbs).href);
} catch (err) {
  console.error(`ERROR: failed to import parser at ${parserAbs}`);
  console.error(err.message || err);
  process.exit(2);
}

const { parse, computeStateHash, computeTraceHash } = parserMod;

for (const [name, fn] of [
  ['parse', parse],
  ['computeStateHash', computeStateHash],
  ['computeTraceHash', computeTraceHash],
]) {
  if (typeof fn !== 'function') {
    console.error(`ERROR: parser module does not export ${name}.`);
    process.exit(2);
  }
}

// --- load fixtures ------------------------------------------------------

const eventsPath = resolve(fixtureDir, 'events.json');
const hashesPath = resolve(fixtureDir, 'hashes.json');

for (const p of [eventsPath, hashesPath]) {
  if (!existsSync(p)) {
    console.error(`ERROR: missing fixture file ${p}`);
    console.error('Run scripts/extract-from-ts-parser.mjs first, or pass --fixtures <dir>.');
    process.exit(2);
  }
}

const events = JSON.parse(await readFile(eventsPath, 'utf8'));
const expected = JSON.parse(await readFile(hashesPath, 'utf8'));

// --- run and compare ----------------------------------------------------

let result;
try {
  result = parse(events);
} catch (err) {
  console.error('ERROR: parser threw while parsing fixture events.');
  console.error(err.message || err);
  process.exit(1);
}

if (!result || !('state' in result) || !('trace' in result)) {
  console.error('ERROR: parse(events) did not return { state, trace }.');
  process.exit(1);
}

const actualStateHash = computeStateHash(result.state);
const actualTraceHash = computeTraceHash(result.trace);

const stateMatch = actualStateHash === expected.stateHash;
const traceMatch = actualTraceHash === expected.traceHash;

// --- report -------------------------------------------------------------

console.log('');
console.log('PACT Paper XV v2 conformance check');
console.log('==================================');
console.log(`events:        ${events.length}`);
console.log(`spec:          ${expected.spec || '(unspecified)'}`);
console.log(`version:       ${expected.version || '(unspecified)'}`);
console.log('');
console.log(`StateHash expected: ${expected.stateHash}`);
console.log(`StateHash actual:   ${actualStateHash}`);
console.log(`StateHash:          ${stateMatch ? 'MATCH' : 'MISMATCH'}`);
console.log('');
console.log(`TraceHash expected: ${expected.traceHash}`);
console.log(`TraceHash actual:   ${actualTraceHash}`);
console.log(`TraceHash:          ${traceMatch ? 'MATCH' : 'MISMATCH'}`);
console.log('');

if (stateMatch && traceMatch) {
  console.log('RESULT: CONFORMING');
  process.exit(0);
}

console.log('RESULT: NON-CONFORMING');
console.log('');
console.log('For debugging, compare your parser output to fixtures/paper-xv-v2/state.json');
console.log('and fixtures/paper-xv-v2/trace.json field-by-field. See SPECIFICATION.md');
console.log('for the conformance contract.');
process.exit(1);
