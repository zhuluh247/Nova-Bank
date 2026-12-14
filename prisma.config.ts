import path from "node:path";
import dotenv from "dotenv";
// Load this project's .env with priority (sandbox/CI shells may export other vars).
dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
