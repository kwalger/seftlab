import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.APP_URL || 'https://seftlab.com';
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard/',
        '/student/',
        '/teacher/',
        '/company/',
        '/admin/',
        '/unauthorized',
      ],
    },
    sitemap: [`${baseUrl}/sitemap.xml`, `${baseUrl}/students/sitemap.xml`, `${baseUrl}/blog/sitemap.xml`],
  };
}
