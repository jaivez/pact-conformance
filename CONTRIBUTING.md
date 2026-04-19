# Contributing

## Adding a conforming implementation to the registry

Conforming implementations are listed in `IMPLEMENTATIONS.md`. To add
yours:

1. Run the conformance test locally. Both `StateHash` and `TraceHash`
   must match for every fixture under `fixtures/paper-xv-v2/`.
2. Open a pull request that:
   - Adds a row to `IMPLEMENTATIONS.md` with language, repository URL,
     and the commit hash at which conformance was verified.
   - Includes the output of your local verification run in the PR
     description.

No judgment is made about code quality, idiom, or license. Conformance
is measured only against the fixtures.

## Reporting an ambiguity

If your implementation diverges from the fixtures and you believe the
specification is unclear:

1. Open an issue titled `Ambiguity: <section reference>`.
2. Quote the exact passage from Paper XV v2.
3. State the interpretation your implementation chose and why.
4. State the interpretation the reference seems to have chosen.
5. Provide a minimal event set that distinguishes the two.

Ambiguities that are accepted as real result in a revised paper and
a new fixture set (e.g. `fixtures/paper-xv-v3/`). Old fixtures are
retained.

## Reporting a fixture error

If you believe a fixture is wrong with respect to Paper XV v2:

1. Open an issue titled `Fixture error: <fixture name>`.
2. Quote the specification passage the fixture violates.
3. Show the field of the fixture that disagrees with the
   specification.

Fixtures can be regenerated. Specifications are the anchor.

## What this repository is not

- It is not a parser. Implementations live elsewhere.
- It is not a forum. Discussion belongs on GitHub issues scoped to
  concrete specification or fixture questions.
- It is not a marketing site. The README stays factual.

## License

All contributions are accepted under CC0 1.0 Universal. By submitting
a pull request you agree to release your contribution into the public
domain.
