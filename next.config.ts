import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  env: {
    NEXT_PUBLIC_ENV: process.env.NEXT_PUBLIC_ENV || 'production'
  },
  /* ตั้งค่าการ redirect */
  async redirects() {
    return [
      {
        // ดักจับทุก path ที่เข้ามา
        source: '/:path*', 
        has: [
          {
            type: 'host',
            // ระบุ domain เต็มที่ต้องการให้เกิด redirect เท่านั้น
            value: 'www.kdsdev.ptgpms.com', 
          },
        ],
        // ปลายทางที่ต้องการให้ไป (ลบ www. ออก)
        destination: 'https://kdsdev.ptgpms.com*', 
        // permanent: true จะใช้ status code 308 (ถาวร) 
        // ถ้าต้องการทดสอบก่อนให้ใช้ false (307)
        permanent: true, 
      },
    ]
  },
  turbopack: {},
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
    unoptimized: true, // Skip image optimization to prevent timeouts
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
        protocol: 'http',
        hostname: 'kdsdev.ptgpms.com',
      },
      {
        protocol: 'https',
        hostname: 'ptgpms.com',
      },
      {
        protocol: 'https',
        hostname: 'www.ptgpms.com',
      },
      {
        protocol: 'https',
        hostname: 'kdsdev.ptgpms.com',
      },
    ],
    // Increase timeouts to prevent upstream timeout issues
    minimumCacheTTL: 60, // Cache images for at least 60 seconds
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840], // Responsive image sizes
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384], // Image sizes for srcset
    formats: ['image/webp'], // Serve images in WebP format where supported
  },
};

export default nextConfig;
