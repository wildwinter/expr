# @wildwinter/expr

## 1.1.0

### Added

- **`@wildwinter/expr/specificity`, a second entry point**, holding what was the package `@wildwinter/expr-specificity`
  (`matchedSpecificity`, `CHECK_FLAGS_COUNTING_CALL`, and the types `EvalTruthy`, `CountingCall` and
  `MatchedSpecificityOptions`), under the same names and with the same behaviour. It's a subpath rather than part of
  the main entry, so the main entry's size and surface don't change, and it imports the main entry rather than
  bundling its own copy. A game now installs one package for both. To move across, change the import from
  `@wildwinter/expr-specificity` to `@wildwinter/expr/specificity` and drop the old dependency. That package takes no
  more releases; its last version stays installable. The native kernels' specificity sources don't change.

## 1.0.1

### Fixed

- **`+` takes two numbers only; the evaluators no longer join strings.** The checker always refused `+` on strings,
  but the evaluators joined them, so the language disagreed with itself. Joining is now refused everywhere, because
  text built from pieces fixes its word order in the expression and can't be translated: put the value into the text
  itself. The evaluator, in TypeScript and every native kernel, throws `'+' cannot join text: put the value into the
  text itself, so it can be translated` when either side is a string, and the checker reports the same message as one
  `operand-type-mismatch` (it said "requires a number" before). A non-string mix, such as two booleans, reads
  `'+' requires numeric operands`, as `-`, `*` and `/` do. Content that passed the checker is unaffected. The parity
  corpus case "addition concatenates two strings" is now "addition rejects two strings". C++ kernel id `ke14a776a`.

## 1.0.0

The 1.0 release: the API of 0.6.0, unchanged, declared settled. From here the version follows semver: a patch fixes, a minor adds, and a major removes or
changes a meaning (patterkit `design/release-1-0-readiness-2026-11.md`, section F).

## 0.6.0

Qualities' shared logic, moved here from both product families so it exists once (the
qualities brief of 2026-10-18; patterkit design/proposals/patter-qualities.md).

### Added

- **`valueFits(decl, value, { noneChosen? })`**: does a value fit its declaration? The type
  first (`text`, `multiline` and `string` are strings), then the declaration's vocabulary: an
  enum's values, a flags value's allowed flags, a quality's stages. A declaration listing no
  vocabulary constrains nothing past its type, and a type this build does not know constrains
  nothing. An enum may hold `""` (none chosen) only with `noneChosen`. For compilers checking
  a field's value or a given default, and for loads checking an older save. The native
  kernel has the same check (C# `ValueFit.Fits`, C++ `ValueFits`, GDScript `value_fits`),
  pinned by the registry corpus.
- **`validateAssignment(target, value, schema, dialect)`**: an effect's value assigned to a
  quality must be one of its stages (`unknown-stage`) and, when it is a quality's own value or
  `advance` of one, of the same ladder (`operand-type-mismatch`). A name off the ladder used to
  compile, then fail at the first gate that ordered the quality.
- **`renameStageInExpression` and `stageGateCount`**, for editors: a stage literal renamed
  wherever an expression compares it with the quality (or assigns it, whole), keeping the
  author's text where that says exactly the rewritten expression, quoted or bare; and the
  number of gates that order the quality, which a reorder changes. Both families had a copy,
  already drifting (one handled several quoted literals, the other bare words); this one does
  both.
- **`stagesEitherSide(ladder, stage)`**: the stage with its neighbours, in ladder order, for a
  coverage driver proposing both sides of a gate and an editor offering the nearest stages;
  the whole ladder for a name that is not a stage, which has no position.

### Fixed

- **`unparse` never writes a keyword bare.** A string literal `true`, `false`, `and`, `or` or
  `not` was written without quotes, and read back as the keyword. (`@wildwinter/expr-editor`'s
  value wizard had the same slip, fixed with it.)

## 0.5.2

### Added

- **`qualityDeclarationProblems(stages, default?)`**, the family's one rule for declaring a
  quality: at least two stages, none empty, none listed twice; a default is optional, and
  when given it must be a stage. It returns structured problems (`too-few-stages`,
  `empty-stage`, `duplicate-stage`, `default-not-a-stage`) for each caller to word.
  Patter wanted two stages and the Storylet compiler one; both now call this.
- **`stageIndex`, `compareStages` and `nextStage`**, a quality's order outside an expression,
  for a host comparing a field's stage with a property's or stepping one. Each takes a ladder
  or a declaration with `stages`; `compareStages` and `nextStage` throw the evaluator's own
  error for a value that is not a stage, and `nextStage` stays on the top rung as `advance()`
  does. The native kernel has the same three (C# `Stages`, C++ `StageIndex` / `CompareStages`
  / `NextStage`, GDScript `stage_index` / `compare_stages` / `next_stage`), and the expr
  corpus (version 4) gains a `qualities` family and a `stages` family that pin both.

## 0.5.1

### Fixed

- **Names an author writes are looked up as own entries only** (October 2026 kernel review).
  Every lookup by name read a plain object, which also answers the names every JavaScript
  object inherits. The tokeniser read `constructor` and `__proto__` as something other than
  identifiers, so `@world.constructor` would not parse; a static scope bag answered such a
  name with a built-in value instead of "missing"; and a dialect's function table offered
  `Object` (as `constructor`) and `toString` as functions to call. The parser, evaluator and
  validator now read own entries only, through one helper.

## 0.5.0

Three additions and one behaviour change, all of them things both consuming
product families were carrying their own copies of.

### Changed

- **Flags compare as a SET.** `==` and `!=` on a flags value now ignore order:
  `["red","blue"]` equals `["blue","red"]`. They are compared as multisets, so a
  duplicate still counts.

  Order was significant before, and that was a bug rather than a decision: a
  flags value IS a set, and its stored order is an artefact of the order
  somebody happened to add things in, which no author can see and none intends.
  `set_flags(@f, +red)` then `+blue` compared UNEQUAL to the same two flags added
  the other way round. One consumer papered over it by sorting on write, which
  only holds while every producer sorts, and a declared default or a host-supplied
  list does not.

  **Migration**: none for most content. An expression relying on two equal-membered
  flag values comparing unequal will change answer, which is the point.

### Added

- **`makePrng` / `toUint32` / `shuffleInPlace`** (`prng.ts`): mulberry32, the
  contractual PRNG behind `random()` and every shuffle. It existed thirteen times
  across the two consuming families. `toUint32` is ECMA-262 7.1.6, spelled out
  because it is the obligation a port in a language without JavaScript's shift
  semantics has to reproduce.
- **`latchOf` / `terms` / `disjuncts` / `scopedRef`** (`latches.ts`): the latch
  grammar behind a monotonic-latch reachability check. Which shapes assert a
  latch (`@x`, `@x == true`, `check_flags(@x, +f)`) is a fact about this language,
  and was written twice, character for character.
- **`propertyNameify` / `isValidPropertyName` / `isCaseOnlyPropertyName` /
  `RESERVED_PROPERTY_NAMES` / `KEYWORD_NAMES`** (`names.ts`): what makes a name
  legal in an expression. `RESERVED_PROPERTY_NAMES` is DERIVED from the
  tokeniser's own keyword table, so a keyword added here cannot leave a stale
  hand-written copy downstream, which is what both families had.

### Notes

There is now a cross-language conformance corpus for this package
(`packages/conformance`), run by six native hand ports across two product
families as well as by the reference runtime here. It pins seed coercion, the
PRNG draw and state sequence, operator typing, short-circuiting, value equality
and the comparison rules.
