import { defineConfig } from "tsdown";

export default defineConfig({
  entry: "src/index.ts",
  attw: true,
  publint: true,
  dts: true,
  exports: true,
  outExtensions: ({ format }) => ({
    js: format === "cjs" ? ".cjs" : ".js",
  }),
});
