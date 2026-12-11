import { defineConfig } from "vitest/config";
import tsconfig from "./tsconfig.json";

export default defineConfig({
  ...tsconfig,
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    globals: true,
  },
});
