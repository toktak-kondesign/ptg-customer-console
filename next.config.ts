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
  trailingSlash: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  // output: 'standalone',
  serverExternalPackages: [], // แก้ไขจาก experimental.serverComponentsExternalPackages
  // ปิดการตรวจสอบ type checking ในขั้นตอน production build
  //swcMinify: true,
  // หากยังมีปัญหา ให้ลองเพิ่ม
  reactStrictMode: false,
};

export default nextConfig;