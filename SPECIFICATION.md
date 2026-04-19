# Conformance specification

This document defines what it means for an implementation to be
**conforming** with respect to this conformance kit.

## Authoritative source

The single authoritative source is Paper XV v2:

  <https://bitronaut.io/parser_pact_v2.pdf>
  <https://bitronaut.io/parser_pact_v2.md> (machine-readable)

This document does not add rules. It only defines how conformance is
tested.

## Conformance contract

An implementation that claims to be PACT Paper XV v2 conforming must
expose three functions (naming may differ per language; semantics may
not):

```
parse(events)          -> { state, trace }
computeStateHash(state) -> string
computeTraceHash(trace) -> string
```

where `events` is a list of objects with the shape defined in
`fixtures/paper-xv-v2/events.json`.

## Test procedure

For each fixture set under `fixtures/<version>/`:

1. Load `events.json` verbatim. Do not normalize. Do not reorder.
2. Pass the event list to your parser's `parse` function.
3. Compute `computeStateHash(state)` and `computeTraceHash(trace)`.
4. Compare the two hashes to the values in `hashes.json`.

Both hashes must match byte-exactly. Hexadecimal casing is lowercase.

If both hashes match, the implementation is conforming **with respect
to this fixture set**. To claim conformance to Paper XV v2 as a whole,
the implementation must match **every** fixture set under
`fixtures/paper-xv-v2/`.

## Debugging aids

`state.json` and `trace.json` contain the expected canonical
structures field-by-field. They are not part of the conformance
contract. They exist so that an implementer whose hashes don't match
can compare structures directly and locate the divergence without
bisecting.

If your state matches `state.json` byte-exactly under `canonical_json`
but your `StateHash` doesn't match, the bug is in your
`computeStateHash` — specifically in your `canonical_json`
implementation. Paper XV v2 §6 is the relevant section.

## What conformance does not guarantee

Conformance proves that your implementation produces the same
canonical output as the reference on the frozen event set. It does
not prove:

- That your parser handles events beyond the fixture.
- That your parser handles malformed events gracefully.
- That your parser is performant.
- That your parser's source code is readable, idiomatic, or
  well-licensed.

These are quality concerns. Conformance is a correctness concern.

## When specifications collide with fixtures

If you believe the fixtures contradict Paper XV v2, the specification
is authoritative and the fixtures must be regenerated. Open an issue
quoting the exact section of Paper XV v2 and the conflicting fixture
field. Fixtures do not move independently of the specification.

If you believe the specification is ambiguous, open an issue in
<https://github.com/jaivez/pact-parser-ts/issues> or contact the
specification author directly. Ambiguities surfaced by independent
implementations are how specifications get tightened.

## Version history

- **paper-xv-v2** — first public conformance fixture set. Generated
  from `pact-parser-ts` commit `55f4646`.
