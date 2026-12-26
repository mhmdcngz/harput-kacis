// Bütün konuşmalar ve son ekran yazıları burada. Kız kardeş oyuncuya her yerde "abi" der.
// sn: ekranda kalma süresi. Konuşmalar sırayla gösterilir, üst üste binmez.
const KARDES = 'Kız kardeşin';
const BIZ = 'Sen';

export const KONUSMA = {
  kapiKirildi: [{ kim: KARDES, soz: 'Abi! Geleceğini biliyordum.', sn: 3.5 }],
  efsane: [
    { kim: KARDES, soz: 'Abi, bu kale yapılırken su yokmuş, harcına süt katmışlar. Derler ki gizli geçide giden duvar geceleri parlarmış.', sn: 8.5 },
    { kim: KARDES, soz: 'Bak... parlıyor!', sn: 3.5 }, // duvar bu sözle parlamaya başlar
  ],
  veda: [
    { kim: KARDES, soz: 'Abi, sen de gel!', sn: 2.8 },
    { kim: BIZ, soz: 'Arkana bakma. Koş.', sn: 3.2 },
  ],
};

const BIR_KISI = 'O gece Harput\'tan bir kişi kaçtı.';
export const SON = {
  feda: {
    ust: 'KAZANDIN',
    baslik: 'Kız kardeşin kurtuldu',
    yazilar: ['Kapıyı arkasından kapattın ve gardiyanları tek başına oyaladın.', BIR_KISI],
  },
  kacis: {
    ust: 'Oyun bitti',
    baslik: 'Kaçtın',
    yazilar: [
      'Surdaki gedikten tek başına çıktın. Kız kardeşin Harput Kalesi\'nde kaldı.',
      BIR_KISI,
      'Cebinde, hangi kapıyı açtığını hiç öğrenemediğin bir anahtar kaldı.',
    ],
  },
};
