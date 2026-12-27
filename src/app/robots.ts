import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/', '/*.webmanifest*'], /* Protege el panel y las rutas de backend de Google */
    },
    sitemap: 'https://rasuady.com/sitemap.xml',
  }
}