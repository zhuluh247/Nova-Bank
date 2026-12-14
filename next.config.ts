import path from "node:path";
import dotenv from "dotenv";
// Ensure the project's own .env wins over any pre-exported shell variables.
dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
};

export default nextConfig;
