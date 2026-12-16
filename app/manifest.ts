import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Money Khata', short_name: 'Money Khata', start_url: '/', scope: '/',
    description: 'A workspace ledger for customers, loans and payments.',
    prefer_related_applications: false,
    display: 'standalone', background_color: '#f7f7fc', theme_color: '#1b1730',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
