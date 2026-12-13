import { defineConfig } from "tsup";

export default defineConfig({
  // Two entry points: the language, and `@wildwinter/expr/specificity`. The second imports the
  // first by its package name, kept external so it isn't bundled in again.
  entry: ["src/index.ts", "src/specificity.ts"],
  external: ["@wildwinter/expr"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
});
