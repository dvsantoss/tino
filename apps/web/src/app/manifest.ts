import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'tino',
    short_name: 'tino',
    description: 'Gestão financeira pessoal, minimalista e com foco em dashboards.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F2F1EE',
    theme_color: '#F2F1EE',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
