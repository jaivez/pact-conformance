#!/usr/bin/env node
/**
 * extract-from-ts-parser.mjs
 *
 * Generates the four Paper XV v2 fixture artifacts for pact-conformance:
 *   fixtures/paper-xv-v2/events.json
 *   fixtures/paper-xv-v2/state.json
 *   fixtures/paper-xv-v2/trace.json
 *   fixtures/paper-xv-v2/hashes.json
 *
 * It does this by importing the built pact-parser-ts and running it
 * against an events array you provide. The parser is authoritative for
 * hashes; this script only harnesses it and writes files.
 *
 * Usage:
 *   node scripts/extract-from-ts-parser.mjs \
 *     --events /path/to/events.json \
 *     --ts-parser /Users/wiardvasen/pact-parser-ts \
 *     --out fixtures/paper-xv-v2
 *
 * Defaults:
 *   --ts-parser   ~/pact-parser-ts
 *   --out         fixtures/paper-xv-v2   (relative to cwd)
 *
 * Requirement: `npm run build` must have been run inside the ts-parser
 * repository, so that `dist/index.js` exists and exports:
 *   parse, computeStateHash, computeTraceHash
 *
 * The --events JSON file must be an array of event objects in the shape
 * the parser accepts. If you don't have that file yet, see the note
 * titled "Producing events.json" at the bottom of this file.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, isAbsolute } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';

// --- args ---------------------------------------------------------------

const args = process.argv.slice(2);
const opts = {
  events: null,
  tsParser: resolve(homedir(), 'pact-parser-ts'),
  out: 'fixtures/paper-xv-v2',
};

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--events') opts.events = args[++i];
  else if (a === '--ts-parser') opts.tsParser = args[++i];
  else if (a === '--out') opts.out = args[++i];
  else if (a === '--help' || a === '-h') {
    console.log(`Usage: node extract-from-ts-parser.mjs --events <path> [--ts-parser <path>] [--out <dir>]`);
    process.exit(0);
  }
}

if (!opts.events) {
  console.error('ERROR: --events is required.');
  console.error('Provide a path to a JSON file containing an array of events.');
  console.error('See "Producing events.json" in the script header.');
  process.exit(2);
}

const eventsPath = isAbsolute(opts.events) ? opts.events : resolve(process.cwd(), opts.events);
const outDir     = isAbsolute(opts.out)    ? opts.out    : resolve(process.cwd(), opts.out);

// --- load parser --------------------------------------------------------

const distEntry = resolve(opts.tsParser, 'dist', 'index.js');

if (!existsSync(distEntry)) {
  console.error(`ERROR: parser build not found at ${distEntry}`);
  console.error(`Run \`npm run build\` inside ${opts.tsParser} first.`);
  process.exit(2);
}

const parserUrl = pathToFileURL(distEntry).href;
const parserMod = await import(parserUrl);

const { parse, computeStateHash, computeTraceHash } = parserMod;

for (const [name, fn] of [
  ['parse', parse],
  ['computeStateHash', computeStateHash],
  ['computeTraceHash', computeTraceHash],
]) {
  if (typeof fn !== 'function') {
    console.error(`ERROR: parser at ${distEntry} does not export ${name}.`);
    console.error('This extractor assumes Paper XV v2 public API.');
    process.exit(2);
  }
}

console.error(`[parser] loaded from ${distEntry}`);

// --- load events --------------------------------------------------------

const eventsRaw = await readFile(eventsPath, 'utf8');
const events    = JSON.parse(eventsRaw);

if (!Array.isArray(events)) {
  console.error(`ERROR: ${eventsPath} must contain a JSON array of events.`);
  process.exit(2);
}

console.error(`[events] ${events.length} event(s) loaded from ${eventsPath}`);

// --- run parser ---------------------------------------------------------

const result = parse(events);

if (!result || typeof result !== 'object' || !('state' in result) || !('trace' in result)) {
  console.error('ERROR: parse(events) did not return { state, trace }.');
  console.error('This extractor expects Paper XV v2 shape.');
  process.exit(2);
}

const { state, trace } = result;
const stateHash = computeStateHash(state);
const traceHash = computeTraceHash(trace);

console.error(`[hash] StateHash = ${stateHash}`);
console.error(`[hash] TraceHash = ${traceHash}`);

// --- write outputs ------------------------------------------------------

await mkdir(outDir, { recursive: true });

// pretty-print for human readability; the parser's canonical_json is what
// matters for hashing, not the formatting of these JSON files.
async function writeJson(name, value) {
  const path = resolve(outDir, name);
  await writeFile(path, JSON.stringify(value, null, 2) + '\n', 'utf8');
  console.error(`[write] ${path}`);
}

await writeJson('events.json', events);
await writeJson('state.json', state);
await writeJson('trace.json', trace);
await writeJson('hashes.json', {
  spec: 'https://bitronaut.io/parser_pact_v2.pdf',
  version: 'paper-xv-v2',
  stateHash,
  traceHash,
});

console.error('');
console.error('Done. Review the files in', outDir);
console.error('If the hashes differ from the published fixtures, one of:');
console.error('  - your events.json contents are different');
console.error('  - your parser has drifted from Paper XV v2');
console.error('  - the specification has moved (check commit history)');

/* ========================================================================
 * Producing events.json
 * ========================================================================
 *
 * The ts-parser's test fixture at
 *   ~/pact-parser-ts/test/fixtures/provenExamples.ts
 * contains the event stream used to compute the frozen v2 hashes.
 *
 * To emit it as a standalone JSON array, add a tiny script to your
 * ts-parser repository. Create the file
 *   ~/pact-parser-ts/scripts/emit-events.mjs
 * with these contents:
 *
 *   import { events } from '../dist/test/fixtures/provenExamples.js';
 *   import { writeFile } from 'node:fs/promises';
 *   await writeFile('events.json', JSON.stringify(events, null, 2) + '\n');
 *   console.error('wrote events.json');
 *
 * Then in the ts-parser repo:
 *
 *   npm run build
 *   node scripts/emit-events.mjs
 *
 * This produces ~/pact-parser-ts/events.json. Pass that path to this
 * extractor.
 *
 * If your fixture does not export an `events` array by that name, look
 * at provenExamples.ts and change the import accordingly. The shape of
 * each event is whatever `parse()` accepts; there is no canonical
 * schema for the input beyond what Paper XV v2 describes.
 * ======================================================================== */
