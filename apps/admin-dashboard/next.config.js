/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    '@med-rescue/shared-types',
    '@med-rescue/api-client',
    '@med-rescue/design-tokens',
    '@med-rescue/validation',
  ],
};

module.exports = nextConfig;
