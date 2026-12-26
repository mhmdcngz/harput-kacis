// YER TUTUCU. Gerçek finali Mali yazacak; arayüz README'de.
import { yerTutucu } from './yer-tutucu.js';

export default function baslat(secenekler) {
  const aciklama = secenekler.durum.kardesYaninda
    ? 'Gardiyanlar arkadan saldırıyor! Kız kardeşini geçir, kapıyı kapat.'
    : 'Gardiyanlar yaklaşıyor! Geçitten kaç.';
  return yerTutucu(secenekler, 'Gizli geçit', aciklama);
}
