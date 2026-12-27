import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "*": "src/lib/*.ts",
  },
  attw: true,
  publint: true,
  dts: true,
  exports: true,
  outExtensions: ({ format }) => ({
    js: format === "cjs" ? ".cjs" : ".js",
  }),
});
