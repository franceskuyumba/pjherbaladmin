import type { MetadataRoute } from 'next';

const SITE_URL = 'https://www.pjherbalclinic.online';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin-login',
          '/overview-dashboard',
          '/orders-management',
          '/customer-dashboard',
          '/checkout',
          '/order-success',
          '/cart',
          '/login',
          '/register',
          '/forgot-password',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
