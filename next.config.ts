import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    staleTimes: {
      dynamic: 60,
      static: 180,
    },
  },
  // Keep Prisma and bcryptjs external on the server bundle
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          "**/node_modules/**",
          "**/.git/**",
          "**/prisma/*.db",
          "**/prisma/*.db-*",
          "**/prisma/*.db-journal",
          "**/prisma/*.db-wal",
          "**/prisma/*.db-shm",
        ],
      };
    }
    return config;
  },
};

export default nextConfig;
