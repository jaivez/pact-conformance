# Runners

Language-specific test harnesses that verify your parser against the
fixtures in this repository.

## Node

```bash
node runners/verify-hashes.mjs --parser /path/to/your/parser-entry.js
```

Your parser entry point must export three functions:

```js
export function parse(events)         { /* -> { state, trace } */ }
export function computeStateHash(s)   { /* -> string */ }
export function computeTraceHash(t)   { /* -> string */ }
```

Exit code `0` means conforming, `1` means non-conforming.

## Other languages

No bundled runner is shipped for languages other than Node. You have
two options:

1. **Write a thin Node shim** that spawns your parser as a subprocess
   (or via FFI) and exposes the three functions. Then use the Node
   runner above.
2. **Write your own runner in your target language.** It needs to
   load `fixtures/paper-xv-v2/events.json`, run your parser, compute
   the two hashes, and compare against `fixtures/paper-xv-v2/hashes.json`.
   This is usually fewer than 50 lines.

If you write a runner for a new language and are willing to release it
under CC0, open a pull request adding it to this directory.

## What conformance proves

See `../SPECIFICATION.md` for the full conformance contract and its
limits.
