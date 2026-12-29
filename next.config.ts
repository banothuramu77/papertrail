import type { NextConfig } from "next";

const config: NextConfig = {
  // Native module: load it from node_modules instead of bundling it.
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
};

export default config;
