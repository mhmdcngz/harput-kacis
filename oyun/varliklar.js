// modeller/, sesler/ ve gorseller/ içindeki her dosya derlemeye kendiliğinden girer.
const dosyalar = import.meta.glob(
  ['../modeller/**/*.glb', '../sesler/**/*.{mp3,ogg,wav,m4a}', '../gorseller/**/*.{png,jpg,jpeg,webp,svg,mp4,webm}'],
  { query: '?url', import: 'default', eager: true },
);

// varlikYolu('sesler/kapi.mp3') -> adres; dosya yoksa null (oyun bozulmaz).
export function varlikYolu(ad) {
  return dosyalar[`../${ad}`] ?? null;
}
