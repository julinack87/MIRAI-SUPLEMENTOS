import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
    ],
  },
  // Sem "output: export": a área /estoque usa rotas de API, login por
  // cookie e banco de dados no servidor (Vercel). A página inicial
  // continua a mesma.
  // distDir padrão (.next) para o deploy na Vercel reconhecer o build.
  transpilePackages: ['motion'],
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
      };
    }
    return config;
  },
};

export default nextConfig;
