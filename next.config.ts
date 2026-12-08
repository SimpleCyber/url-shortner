import type { NextConfig } from 'next';

const firebaseProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'mychatapp-d76ff';

const nextConfig: NextConfig = {
  serverExternalPackages: ['firebase-admin'],
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: '/__/auth/:path*',
        destination: `https://${firebaseProjectId}.firebaseapp.com/__/auth/:path*`,
      },
      {
        source: '/__/firebase/:path*',
        destination: `https://${firebaseProjectId}.firebaseapp.com/__/firebase/:path*`,
      },
    ];
  },
};

export default nextConfig;
