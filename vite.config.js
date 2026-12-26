import { readFileSync } from 'node:fs';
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

// Web sürümü (npm run build:web): modeller küçültülmüş ayrı dosyalardır, betik parçalar hâlinde iner,
// index.html'deki yükleyici kesilen indirmeyi yeniden dener. Çıktı dist-web/.
const PARCA = 400_000; // bayt
const webSurumu = {
  name: 'web-surumu',
  enforce: 'post',
  async generateBundle(_, paket) {
    const { modelKucult } = await import('./araclar/model-kucult.js');
    for (const dosya of Object.values(paket)) {
      if (dosya.type === 'asset' && dosya.fileName.endsWith('.glb')) dosya.source = await modelKucult(Buffer.from(dosya.source));
    }
    const betik = Object.values(paket).find((d) => d.type === 'chunk' && d.isEntry);
    const kod = Buffer.from(betik.code);
    const sayi = Math.ceil(kod.length / PARCA);
    for (let i = 0; i < sayi; i++) {
      this.emitFile({
        type: 'asset',
        fileName: betik.fileName.replace(/\.js$/, `.p${String(i).padStart(2, '0')}.js`),
        source: kod.subarray(i * PARCA, (i + 1) * PARCA),
      });
    }
    delete paket[betik.fileName];
    const sayfa = paket['index.html'];
    const etiket = `<script defer src="./${betik.fileName}"></script>`;
    if (sayfa.source.split(etiket).length !== 2) throw new Error('index.html beklenen biçimde değil');
    const yukleyici = readFileSync(new URL('./oyun/yukleyici.js', import.meta.url), 'utf8')
      .replace('__BETIK__', betik.fileName).replace('__SAYI__', sayi);
    sayfa.source = sayfa.source.replace(etiket, '<style>html{background:#14110d}</style>')
      .replace('</body>', () => `<script>\n${yukleyici}</script>\n</body>`);
  },
};

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'web' ? [klasikBetik, webSurumu] : [klasikBetik],
  server: { port: 5173 },
  build: {
    outDir: mode === 'web' ? 'dist-web' : 'dist',
    chunkSizeWarningLimit: 100000,
    modulePreload: false,
    // ZIP sürümünde modeller betiğin içine gömülür (file:// altında fetch çalışmaz).
    // Ses ve görseller ayrı dosya olarak dist/assets içine girer.
    assetsInlineLimit: (yol) => mode !== 'web' && /\.glb(\?|$)/i.test(yol),
    rollupOptions: {
      output: {
        format: 'iife',
        // Adın sonundaki özet asıl dosyadandır; küçültme ayarı değişirse 'k1' de değişsin ki eski kopya önbellekten gelmesin.
        ...(mode === 'web' && { assetFileNames: (d) => `assets/[name]${/\.glb$/i.test(d.names[0] ?? '') ? '-k1' : ''}-[hash][extname]` }),
      },
    },
  },
}));
