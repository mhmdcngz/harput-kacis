// Ortak bilgiler. Adları değiştirmeyin; mini oyunlar bunları yalnız okur.
export const TOPLAM_SURE = 600;

export const durum = {
  anahtar1: false,
  anahtar2: false,
  anahtar3: false,
  kalanSure: TOPLAM_SURE,
  kardesYaninda: false,
  sonGorev: 'hucre',
  sifre: Math.floor(Math.random() * 3), // gardiyan odasının şifresi (0-2); yakalanınca değişmez
  secim: null, // null | 'kurtar' | 'kac'; ışığın sonunda seçilir, bir daha değişmez
};

export function durumuSifirla(sure = TOPLAM_SURE) {
  Object.assign(durum, {
    anahtar1: false, anahtar2: false, anahtar3: false,
    kalanSure: sure, kardesYaninda: false, sonGorev: 'hucre', secim: null,
    sifre: Math.floor(Math.random() * 3),
  });
}
