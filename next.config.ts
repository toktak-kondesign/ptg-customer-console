import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
  eslint: {
    // ข้ามการตรวจสอบ ESLint ในระหว่างการ build
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
