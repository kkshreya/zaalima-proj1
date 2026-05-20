/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.externals = [...(config.externals || []), { 'html2pdf.js': 'html2pdf.js' }];
    return config;
  },
};

export default nextConfig;

