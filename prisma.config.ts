import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// CLI config (migrate, validate, studio). Migrations use the direct, non-pooled URL.
// The app itself connects through src/lib/db.ts with DATABASE_URL.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Used by `prisma migrate reset`. Base seed only, never the demo seed.
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
