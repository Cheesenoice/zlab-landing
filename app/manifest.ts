import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ZLAB — Học hết mình. Bật chất riêng bạn.',
    short_name: 'ZLAB',
    description: 'Nền tảng học tiếng Anh và luyện thi IELTS tại ZLAB.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fffef9',
    theme_color: '#2449e8',
    icons: [
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
      { src: '/assets/logo.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
