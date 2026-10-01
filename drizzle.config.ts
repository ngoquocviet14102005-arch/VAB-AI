import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/modules/database/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  strict: true,
  verbose: true
});
