import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  // Enable Turbopack (Next.js 16 default)
  turbopack: {},

  // Configure headers to allow necessary scripts for Firebase
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.gstatic.com https://*.firebaseio.com https://*.googleapis.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com https://r2cdn.perplexity.ai data:",
              "img-src 'self' data: https: blob:",
              "connect-src 'self' https://*.firebaseio.com https://*.googleapis.com https://identitytoolkit.googleapis.com wss://*.firebaseio.com",
              "frame-src 'self' https://*.firebaseapp.com",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
