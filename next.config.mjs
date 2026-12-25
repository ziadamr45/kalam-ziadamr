/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  /* حظر التضمين في أي إطار خارجي — مضاد النقر الخفي (يُدعم بـ frame-ancestors 'none' في CSP) */
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  /* طلب موديل الجهاز الحقيقي وإصدار النظام من متصفحات Chromium (Client Hints) لدقة إشعارات الأمان والجلسات */
  { key: "Accept-CH", value: "Sec-CH-UA-Model, Sec-CH-UA-Platform-Version" },
  { key: "Critical-CH", value: "Sec-CH-UA-Model" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: { ignoreDuringBuilds: true },
  /* تطهير حزم الإنتاج من رسائل التصحيح — console.* تُستأصل من bundles
     العميل تلقائيًا ما عدا console.error لرسائل الحارس */
  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production" ? { exclude: ["error"] } : false,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
