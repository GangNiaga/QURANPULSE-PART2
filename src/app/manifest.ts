import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'QuranPulse - App Mengaji AI Malaysia',
    short_name: 'QuranPulse',
    description:
      'Belajar mengaji Iqra 1-6, baca & fahami Al-Quran, Ustaz AI Mazhab Syafie, dan waktu solat JAKIM. 100% bebas iklan.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    background_color: '#0a1f1d',
    theme_color: '#0a1f1d',
    lang: 'ms-MY',
    dir: 'ltr',
    orientation: 'portrait',
    categories: ['education', 'lifestyle', 'books'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
