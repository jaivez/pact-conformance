# pact-conformance

Conformance test kit for the PACT canonical parser specification.

This repository is the single source of truth for verifying that an
implementation of PACT's canonical parser conforms to the normative
specification published at <https://bitronaut.io/parser_pact_v2.pdf>
(Paper XV v2).

If your parser, written in any language, matches the hashes published
here on the same frozen event fixtures, it is a **conforming**
implementation of PACT.

## What is PACT

PACT (Permanent Anchored Computation Theory) derives canonical,
verifiable state from Bitcoin events. The parser is the rule set that
maps raw on-chain inscriptions into canonical state and trace. Two
parsers that agree on canonical output agree on meaning. Two parsers
that disagree are not two interpretations — one is non-conforming.

See <https://bitronaut.io/pact.pdf> for the conceptual foundation and
<https://bitronaut.io/parser_pact_v2.pdf> for the parser specification.

## Layout

```
fixtures/
  paper-xv-v2/
    events.json      frozen event stream (parser input)
    hashes.json      expected StateHash + TraceHash (normative)
    state.json       expected canonical state (debugging aid)
    trace.json       expected canonical trace (debugging aid)

runners/
  verify-hashes.mjs  reference verifier (Node, no dependencies)
  README.md          how to run the verifier against your parser

scripts/
  extract-from-ts-parser.mjs   regenerates fixtures from pact-parser-ts

SPECIFICATION.md     what conformance means, exact rules
CONTRIBUTING.md      how to submit a conforming implementation
LICENSE              CC0 1.0 Universal (public domain)
```

## Quick start for implementers

1. Read <https://bitronaut.io/parser_pact_v2.pdf>.
2. Implement `parse(events) -> { state, trace }` and
   `computeStateHash`, `computeTraceHash` in your language.
3. Feed your parser the contents of `fixtures/paper-xv-v2/events.json`.
4. Compute the two hashes.
5. Compare against `fixtures/paper-xv-v2/hashes.json`.

If both hashes match, your implementation is conforming.

If either hash differs, one of the following is true:
- Your parser has a bug.
- You read Paper XV v2 differently than the reference did.
  In that case, open an issue quoting the exact section that is
  unclear. The specification gets tightened; the fixtures do not
  move.

## Versioning

Fixtures are namespaced by the specification version they target.
`fixtures/paper-xv-v2/` fixes Paper XV v2. Future specification
versions (Paper XV v3, Paper XVII for reorg handling, etc.) will
add sibling directories. Old fixtures are retained so that
implementations can prove conformance to any version.

## Status

Paper XV v2 fixtures are generated from
<https://github.com/jaivez/pact-parser-ts>, the first v2-conforming
implementation. A second conforming implementation
(`pact-parser`, the reference Node parser) is in migration.

## License

CC0 1.0 Universal. See `LICENSE`. No attribution required. This kit
exists to be used.
