import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/cli.ts", "src/server.ts", "src/app.ts"],
  format: ["esm"],
  dts: true,
  external: ["better-sqlite3"],
  noExternal: ["@axton/db", "@axton/shared-types"],
  sourcemap: true,
  clean: true,
});
