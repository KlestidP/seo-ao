import type { NextConfig } from 'next';
import { resolve } from 'path';

const nextConfig: NextConfig = {
  transpilePackages: ['@seo-ao/types'],
  outputFileTracingRoot: resolve(__dirname, '../../'),
};

export default nextConfig;
