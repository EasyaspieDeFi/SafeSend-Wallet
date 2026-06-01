/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Hide the floating dev badge so it doesn't overlap the bottom nav.
  devIndicators: false,
  // `EXPORT=1 npm run build` emits a fully static site to web/out for hosting
  // anywhere (Vercel/Netlify/GitHub Pages/S3). Normal dev/start are unaffected.
  ...(process.env.EXPORT ? { output: "export", images: { unoptimized: true } } : {}),
};

module.exports = nextConfig;
