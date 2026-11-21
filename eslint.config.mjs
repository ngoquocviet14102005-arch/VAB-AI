import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "coverage/**",
    "playwright-report/**",
    ".venv*/**",
    "tmp/**",
    "docs/**",
    "project-management/**",
    ".data/**",
    // Local run artifacts and scratch space (not part of the shipped source; `work/` is large).
    "work/**",
    ".staging/**",
    "scratch/**",
    ".artifact-runtime/**",
    ".vitest/**",
    "Prompt/**"
  ])
]);
