// Bütün konuşmalar ve son ekran yazıları burada. Kız kardeş oyuncuya her yerde "abi" der.
// sn: ekranda kalma süresi. Konuşmalar sırayla gösterilir, üst üste binmez.
// siddet: sesin yüksekliği (yazılmazsa 1); uzaktan gelen sesler kısık.
const KARDES = 'Kız kardeşin';
const BIZ = 'Sen';
const NOBETCI = 'Nöbetçi';

export const KONUSMA = {
  bogusma: [
    { kim: 'Mahkûm', soz: 'Anahtarı al! Çabuk, tutamıyorum!', sn: 3.6 },
    { kim: 'Gardiyan', soz: 'Bırak... seni öldürürüm!', sn: 3 },
  ],
  sonNobetci: [{ kim: NOBETCI, soz: 'Surlara! Herkes surlara!', sn: 2.8, siddet: 0.55 }],
  alarm: [{ kim: NOBETCI, soz: 'Çilingir takımı kayıp! Zindanı arayın!', sn: 3.4, siddet: 0.8 }],
  uymadi: [{ kim: BIZ, soz: 'Buranın anahtarı değil bu.', sn: 2.4 }],
  secim: [{ kim: BIZ, soz: 'Kardeşim... o da burada.', sn: 2.6 }], // seçim ekranı bu bitince açılır
  suphe: [{ kim: NOBETCI, soz: 'Kim var orada?', sn: 2 }],
  yakalandi: [{ kim: NOBETCI, soz: 'Yakaladım seni!', sn: 1.9 }],
  // Gardiyan odasının şifresi; sıra durum.sifre ile, tıklar mini-oyunlar/sifre.js'teki SIRALAR ile aynı
  sifre: [
    { kim: KARDES, soz: 'Abi! Kapıyı her açtıklarında saydım: iki sağa, bir sola, üç sağa.', sn: 6 },
    { kim: KARDES, soz: 'Abi! Kapıyı her açtıklarında saydım: bir sola, üç sağa, iki sola.', sn: 6 },
    { kim: KARDES, soz: 'Abi! Kapıyı her açtıklarında saydım: üç sağa, iki sola, bir sağa.', sn: 6 },
  ],
  kapiKirildi: [{ kim: KARDES, soz: 'Abi! Geleceğini biliyordum.', sn: 3.5 }],
  efsane: [
    { kim: KARDES, soz: 'Abi, bu kale yapılırken su yokmuş, harcına süt katmışlar. Derler ki gizli geçide giden duvar geceleri parlarmış.', sn: 8.5 },
    { kim: KARDES, soz: 'Bak... parlıyor!', sn: 3.5 }, // duvar bu sözle parlamaya başlar
  ],
  veda: [
    { kim: KARDES, soz: 'Abi, sen de gel!', sn: 2.8 },
    { kim: BIZ, soz: 'Arkana bakma. Koş.', sn: 3.2 },
  ],
  baskin: [{ kim: 'Gardiyanlar', soz: 'Oradalar! Durdurun!', sn: 2.2 }],
  kacis: [{ kim: BIZ, soz: 'Affet beni.', sn: 2.4 }],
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
