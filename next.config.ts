import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  webpack(config, { dev, isServer }) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    // Reduce memory usage in development
    if (dev && !isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: "async",
          minSize: 20000,
          maxSize: 0,
          minChunks: 1,
        },
      };
    }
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
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '203.151.136.128',
      },
      {
        protocol: 'http',
        hostname: 'ptgpms.com',
      },
      {
        protocol: 'http',
        hostname: 'www.ptgpms.com',
      },
      {
        protocol: 'https',
        hostname: 'ptgpms.com',
      },
      {
        protocol: 'https',
        hostname: 'www.ptgpms.com',
      },
    ],
  },
};

export default nextConfig;
