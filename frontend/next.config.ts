import {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
 
const isDev = process.env.NODE_ENV === 'development';
const forceImageOptimization = process.env.NEXT_PUBLIC_LH === 'true';
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
const usesLocalApi = /localhost|127\\.0\\.0\\.1|\\[::1\\]/.test(apiUrl);
const shouldOptimizeImages = forceImageOptimization || !usesLocalApi;

// Enforced in development so violations show up (and break things visibly) while
// browsing locally. Production stays Report-Only (Chromium logs violations to the
// console; Safari ignores Report-Only without report-to) until you've confirmed
// no page violates it: then set this to true to enforce it there too.
const enforceCsp = isDev;
const CSP_HEADER_NAME = enforceCsp ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only';
const cspApiOrigin = usesLocalApi || !apiUrl ? 'http://localhost:8000' : apiUrl;
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  // frame-ancestors is ignored in Report-Only mode (X-Frame-Options: DENY covers it there).
  ...(enforceCsp ? ["frame-ancestors 'none'"] : []),
  // Next.js injects inline bootstrap scripts, so 'unsafe-inline' is required without nonces.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://www.googletagmanager.com https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.clarity.ms https://scripts.clarity.ms`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https: ${cspApiOrigin}`,
  `media-src 'self' blob: https://cdn.sanity.io ${cspApiOrigin}`,
  "font-src 'self' data:",
  `connect-src 'self' ${cspApiOrigin} https://*.sanity.io https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://www.googleadservices.com https://*.doubleclick.net https://www.google.es https://*.clarity.ms https://c.bing.com${isDev ? ' ws: wss:' : ''}`,
  'frame-src https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://www.youtube-nocookie.com https://www.googletagmanager.com https://td.doubleclick.net',
  "worker-src 'self'",
  "manifest-src 'self'",
].join('; ');

// Client-component pages can't export metadata, so keep these out of the index via header.
const noindexPaths = [
  'verify-email',
  'change-email',
  'reset-password/confirm',
  'reset-password/email-sent',
  'delete_account/confirm',
  'delete_account/email-sent',
  'auth/callback',
];

const nextConfig: NextConfig = {
  // External packages for server components
  productionBrowserSourceMaps: false,
  serverExternalPackages: ['@tsparticles/engine', '@tsparticles/slim'],
  
  // Enable experimental features for better performance
  experimental: {
    optimizeCss: true,
    // Enable optimizePackageImports for better tree shaking
    optimizePackageImports: ['lucide-react', 'framer-motion', '@radix-ui/react-label', '@radix-ui/react-slot'],
  },
  
  // Turbopack configuration (moved from experimental)
  turbopack: {
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },
  
  // Bundle analyzer for production builds
  ...(process.env.ANALYZE === 'true' && {
    webpack: (config, { isServer }) => {
      if (!isServer) {
        config.resolve.fallback = {
          ...config.resolve.fallback,
          fs: false,
        };
      }

      // Optimize bundle splitting
      config.optimization.splitChunks.cacheGroups = {
        ...config.optimization.splitChunks.cacheGroups,
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all',
          maxSize: 244000, // 244KB
        },
        common: {
          name: 'common',
          minChunks: 2,
          chunks: 'all',
          maxSize: 244000,
        }
      };
      
      return config;
    },
  }),
  
  // Image optimization
  images: {
    // Enable modern formats
    formats: ['image/webp', 'image/avif'],
    // Add image optimization
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
    // Enable responsive images
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [35, 45, 60, 65, 70, 75],
    // Loader optimization
    loader: 'default',
    // Disable optimization in dev unless explicitly running Lighthouse.
    unoptimized: isDev ? !forceImageOptimization : false,
    // Allow images from localhost for development
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: '**', // Allow any HTTPS hostname for production
      },
    ],
  },
  
  // Enable compression
  compress: true,
  
  // Enable React compiler optimizations
  reactStrictMode: true,
  
  // Power optimizations
  poweredByHeader: false,
  
  // Output optimization
  output: 'standalone',
  
  // Headers for performance and security
  async headers() {
    return [
      // LLM-friendly content endpoints — allow all bots, no restrictive headers
      {
        source: '/llms.txt',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' },
          { key: 'X-Robots-Tag', value: 'all' },
        ],
      },
      {
        source: '/llms-full.txt',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' },
          { key: 'X-Robots-Tag', value: 'all' },
        ],
      },
      {
        source: '/.well-known/llms.txt',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' },
          { key: 'X-Robots-Tag', value: 'all' },
        ],
      },
      ...noindexPaths.flatMap((path) => [`/${path}`, `/:locale(en|es)/${path}`]).map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
      {
        source: '/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
// Sanity Studio needs a much looser policy (eval, websockets, many origins), so it is excluded.
      {
        source: '/((?!studio).*)',
        headers: [{ key: CSP_HEADER_NAME, value: contentSecurityPolicy }],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ]
      }
    ];
  },
  
  // Enable logging for production debugging
  logging: {
    fetches: {
      fullUrl: process.env.NODE_ENV === 'development',
    },
  },

  async redirects() {
    return [
      { source: '/services', destination: '/servicios', permanent: true },
      { source: '/contact', destination: '/contacto', permanent: true },
      { source: '/en/services', destination: '/en/servicios', permanent: true },
      { source: '/en/contact', destination: '/en/contacto', permanent: true },
      { source: '/formation/:slug*', destination: '/formacion/:slug*', permanent: true },
      { source: '/es/formation/:slug*', destination: '/formacion/:slug*', permanent: true },
      { source: '/en/formation/:slug*', destination: '/en/formacion/:slug*', permanent: true },
      { source: '/automatizacion-n8n-sevilla', destination: '/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/en/automatizacion-n8n-sevilla', destination: '/en/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/automatizacion-inteligente', destination: '/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/en/automatizacion-inteligente', destination: '/en/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/automatizacion-n8n', destination: '/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/en/automatizacion-n8n', destination: '/en/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/automatizaciones-personalizadas', destination: '/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/en/automatizaciones-personalizadas', destination: '/en/automatizaciones-personalizadas-empresas-n8n', permanent: true },
      { source: '/empresa-inteligencia-artificial', destination: '/', permanent: true },
      { source: '/en/empresa-inteligencia-artificial', destination: '/en', permanent: true },
      { source: '/inteligencia-artificial-empresas', destination: '/', permanent: true },
      { source: '/en/inteligencia-artificial-empresas', destination: '/en', permanent: true },
      { source: '/inteligencia-artificial-sevilla', destination: '/', permanent: true },
      { source: '/en/inteligencia-artificial-sevilla', destination: '/en', permanent: true },
      { source: '/chatbots-personalizados-para-empresas', destination: '/agente-de-llamadas-ia', permanent: true },
      { source: '/en/chatbots-personalizados-para-empresas', destination: '/en/agente-de-llamadas-ia', permanent: true },
      { source: '/automatizaciones-chatbots', destination: '/agente-de-llamadas-ia', permanent: true },
      { source: '/en/automatizaciones-chatbots', destination: '/en/agente-de-llamadas-ia', permanent: true },
      // Legacy /services/[slug] paths (moved from netlify.toml)
      { source: '/services/:slug', destination: '/:slug', permanent: true },
      { source: '/es/services/:slug', destination: '/:slug', permanent: true },
      { source: '/en/services/:slug', destination: '/en/:slug', permanent: true },
      { source: '/es/chatbots-empresas-sevilla', destination: '/chatbots-empresas-sevilla', permanent: true },
    ];
  },
};
 
const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);

// Exposes Cloudflare bindings (R2, D1, Images...) to `next dev`.
initOpenNextCloudflareForDev();
