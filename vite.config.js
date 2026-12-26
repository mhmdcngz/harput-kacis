import { defineConfig } from 'vite';

// Derlenen oyun bağlantıdan da, ZIP'ten çift tıklayarak da açılsın diye
// tek bir klasik betik üretilir (Chrome, file:// altında module betiklerini engeller).
const klasikBetik = {
  name: 'klasik-betik',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => html.replace(/<script type="module" crossorigin/g, '<script defer')
      .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"'),
  },
};

export default defineConfig({
  base: './',
  plugins: [klasikBetik],
  server: { port: 5173 },
  build: {
    chunkSizeWarningLimit: 100000,
    modulePreload: false,
    // Modeller betiğin içine gömülür (file:// altında fetch çalışmaz).
    // Ses ve görseller ayrı dosya olarak dist/assets içine girer.
    assetsInlineLimit: (yol) => /\.glb(\?|$)/i.test(yol),
    rollupOptions: { output: { format: 'iife' } },
  },
});
