const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://athlete-development-platform.vercel.app";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/athletes",
          "/player/",
          "/register",
          "/contact",
          "/elite-football",
        ],
        disallow: [
          "/admin/",
          "/coach/",
          "/super-admin/",
          "/management",
          "/api/",
          "/sign-in",
          "/sign-up",
          "/onboarding",
          "/login",
          "/signup",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
