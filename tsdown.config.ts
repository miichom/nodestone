import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "schemas/*": "src/schemas/*.ts",
  },
  attw: true,
  publint: true,
  dts: true,
  exports: true,
  outExtensions: ({ format }) => ({
    js: format === "cjs" ? ".cjs" : ".js",
  }),
});
