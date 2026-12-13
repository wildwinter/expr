# @wildwinter/expr

A small, **agnostic expression engine** - parse, unparse, evaluate, and serialise a
condition/effect expression language. The grammar, operators, and evaluator are fixed and
generic; the **scope tokens and built-in functions are injected via a `Dialect`**, so the same
core powers different host projects.

It was extracted from [Storylet Studio](https://github.com/storylet-studio)'s expression engine
and generalised so that both Storylet Studio and [Patter](https://patterkit.com) can share it.
Zero runtime dependencies; ESM + CJS + types.

```ts
import { parse, evaluate, unparse, compile, type Dialect } from "@wildwinter/expr";

const dialect: Dialect = {
  defaultScope: "shared",                 // bare @name -> @shared.name
  scopes: [{ token: "shared" }, { token: "scene" }, { token: "flow" }],
  functions: {
    max: {
      minArgs: 2, maxArgs: 2, returnType: "number",
      eval: (args, h) => Math.max(h.evaluate(args[0]) as number, h.evaluate(args[1]) as number),
    },
  },
};

const node = parse("@hp < 10 and @scene.alarm", dialect);
evaluate(node, { scopes: { shared: { hp: 5 }, scene: { alarm: true } } }, dialect); // true
unparse(node, { defaultScope: "shared" });            // "@hp < 10 and @scene.alarm"
compile("@hp > 0", dialect);                          // { src, ast: ["bin", ">", ...] }  (bundle form)
```

## The language

- **Literals:** `true` / `false`, numbers (`42`, `3.14`), strings (`'x'` or `"x"`). A bare
  identifier with no `(` is sugar for a string (`@season == winter`).
- **Property refs:** `@name` (the dialect's default scope) or `@scope.name`. Names are lowercased.
- **Operators:** `and` `or` `not` (short-circuit; aliases `&&` `||` `!`), comparisons
  `== != > >= < <=` (`=` is an alias for `==`), arithmetic `+ - * /` on numbers only. `+` does not join strings: text built from pieces
  can't be translated, so put the value into the text itself.
- **Functions:** dialect-supplied. A function may declare `flagDeltaArgs` so its trailing args
  parse as `+flag` / `-flag` (reaching `eval` as `flagdelta` nodes).

## API

- `parse(src, dialect): ExprNode` - text to AST (throws `ParseError`).
- `unparse(node, { defaultScope? }): string` - AST to canonical text (round-trip stable).
- `evaluate(node, ctx, dialect): ScalarValue` - walk the AST against `ctx.scopes` + `ctx.host`.
- `serialiseAst(node) / deserialiseAst(node)` - to/from the compact tagged-tuple bundle form.
- `compile(src, dialect): { src, ast }` - parse + serialise (the publish/compile step).

### Dialect

```ts
interface ScopeDef    { token: string; missing?: "false" | "throw" }   // missing-prop policy; default "false"
interface FunctionDef {
  minArgs: number; maxArgs?: number;
  returnType: "boolean" | "number" | "string" | "flags" | "unknown";
  flagDeltaArgs?: boolean;
  eval(rawArgs: ExprNode[], h: { evaluate; ctx }): ScalarValue;         // raw args; call h.evaluate(arg) as needed
}
interface Dialect     { scopes: ScopeDef[]; defaultScope: string; functions: Record<string, FunctionDef> }
```

A scope absent from the context resolves to `false`. A property missing from a *present* scope
follows that scope's `missing` policy.

## Specificity

`@wildwinter/expr/specificity` scores **how many atomic constraints in a condition are actively holding it true**
against the current state. It's evaluation-aware, not a static clause count: an `or` scores its branch that's
matching, and an `and` sums the constraints that must all hold. It's the primitive behind Storylet Studio's storylet
draw priority and Patter's dialogue best-match.

It knows nothing of evaluation. You pass an `ExprNode` and an `evalTruthy` closure that says whether a subtree holds
now, so your eval context, dialect, and truthiness rule stay yours.

```ts
import { evaluate, deserialiseAst } from "@wildwinter/expr";
import { matchedSpecificity } from "@wildwinter/expr/specificity";

const node = deserialiseAst(condition.ast);
const score = matchedSpecificity(node, (n) => conditionPasses(evaluate(n, ctx, dialect)));
// `@x == 5 and @y > 3` with both holding: 2
// `@a == 1 or @b == 1` with either holding: 1
```

The walk carries a polarity `want` (the truth value a subtree must have for the whole to hold), `true` at the root,
and applies De Morgan as it descends:

| Node | Score |
|---|---|
| atom (comparison, property, literal, ordinary call) | `1` if its truth matches `want`, else `0` |
| `and` | under `want`, both must hold: `left + right`, else `0`; under `!want`, as `or` |
| `or` | under `want`, the strongest branch: `max(left, right)`; under `!want`, as `and` |
| `not` | the operand, with `want` flipped |
| counting call (by default `check_flags`) | its operand count when it must hold and does, else as a negated atom |

`check_flags(v, f1..fN)` counts as N constraints (at least 1).

- `matchedSpecificity(node, evalTruthy, opts?): number`
- `opts.want`: the root polarity (default `true`).
- `opts.countingCalls`: calls scored by operand count (default `[CHECK_FLAGS_COUNTING_CALL]`).
- `CHECK_FLAGS_COUNTING_CALL`: the built-in `check_flags` rule.
- Types: `EvalTruthy`, `CountingCall`, `MatchedSpecificityOptions`.

It was its own package, `@wildwinter/expr-specificity`, until expr 1.1.0; the names are unchanged.

## License

MIT (c) Ian Thomas.
