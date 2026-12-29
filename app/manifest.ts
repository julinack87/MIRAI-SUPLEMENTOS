import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Controle de Estoque Mirai',
    short_name: 'Mirai Estoque',
    description: 'Controle de estoque, clientes, lucro e dízimo da Mirai Suplementos.',
    start_url: '/estoque',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#7f1d1d',
    icons: [
      { src: '/icon?v=logo2', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon?v=logo2', sizes: '180x180', type: 'image/png' },
    ],
  };
}
