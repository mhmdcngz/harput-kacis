# Harput Kalesi'nden Kaçış: İş Bölümü

Takım: LocalHost · 26 Aralık 2026 · Hikâye: `oyun-fikri.md`

**Ana kural:** Önce renkli kutularla baştan sona biten oyun, sonra güzellik.

---

## 1. Önce birlikte (en geç 12:40)

- [x] Hikâyedeki eksikler kapandı (`oyun-fikri.md`, 3. başlık)
- [x] Oyun **3D**
- [ ] Motoru seçin ve boş bir 3D sahnenin web çıktısını hemen Chrome'da deneyin
- [x] Ekran: tarayıcı penceresini doldurur, pencere boyutuna uyar. Tasarım oranı 16:9, yazı ve düğmeler 1280 × 720'de okunur olmalı
- [x] Tuşlar: WASD yürüme, E etkileşim, fare mini oyunlar
- [x] GitHub deposu: https://github.com/mhmdcngz/harput-kacis (birleştirme Muhammed'de)
- [ ] Depo şu an gizli. GitHub Pages kullanılacaksa 16:00'dan önce herkese açın ya da itch.io'ya yükleyin

---

## 2. Kim ne yapıyor?

### Kişi 1: Oyunun iskeleti · Muhammed
- [ ] Karakterin yürümesi ve duvarlara çarpması
- [ ] Bölümler ve aralarındaki geçiş
- [ ] Üç anahtar ve kapılar (3. anahtar çilingir seti)
- [ ] Nöbetçi: sabit yolda yürür, görünce yakalar
- [ ] Geri sayım (10 dakika)
- [ ] Kaybedince siyah ekran ve görev başına dönüş
- [ ] Yayınlama: bağlantı ve ZIP

### Kişi 2: Mini oyunlar ve olaylar · Mali
- [ ] Gardiyandan 1. anahtarı alma
- [ ] Çilingir mini oyunu
- [ ] Kapı kırma mini oyunu (yeşil bar)
- [ ] Kız kardeşin bizi takip etmesi ve yol göstermesi
- [ ] Final: saldırı, kapının kapanması, son sahne
- [ ] "Kurtar ya da kaç" seçimi ve "kaç" sonu
- [ ] 16:00'daki sürpriz kural (Muhammed ile)

### Kişi 3: Görsel, ses ve sunum · Ömer
- [ ] Karakterler: biz, kız kardeş, nöbetçi, mahkûm
- [ ] Mekânlar: zindan, gardiyan odası, surlar, sarnıç
- [ ] Eğri minare ve kale manzarası
- [ ] Başlangıç, kazanma ve kaybetme ekranları
- [ ] Giriş: önce 4–5 sabit çizim ve kısa yazı, vakit kalırsa video
- [ ] Sesler: mancınık, kapı, gardiyan konuşması, müzik
- [ ] Sunum

---

## 3. Birbirinizi beklememek için

- **Görseller:** Herkes renkli kutuyla başlasın. Ömer modeli aynı dosya adıyla koyunca oyunda kendiliğinden değişir.
- **Mini oyunlar:** Her biri ayrı sahne olsun, bitince yalnız `basarili` ya da `basarisiz` desin. Gerisini Muhammed bağlar.
- **Ortak bilgiler (adları değiştirmeyin):**

| Ad | Ne tutar |
|---|---|
| `anahtar1`, `anahtar2`, `anahtar3` | Alındı mı? |
| `kalanSure` | Kalan saniye |
| `kardesYaninda` | Kız kardeş kurtarıldı mı? |
| `sonGorev` | Kaybedince dönülecek yer |

- **Hazır görsel ve ses:** Lisansını kontrol edin, kaynağını bir yere yazın.

---

## 4. Saatler

| Saat | Bitmiş olması gereken |
|---|---|
| **12:40** | Kararlar kapandı, motor seçildi, depo açıldı |
| **13:15** | Karakter yürüyor, boş oyun internetteki bağlantıdan açılıyor |
| **14:00** | Kutularla baştan sona biten oyun: 3 bölüm, 3 anahtar, 1 nöbetçi, süre, başlangıç ve bitiş ekranı, en az 1 mini oyun |
| **14:00–16:00** | Yemek ve oyunlar |
| **16:00** | İlk bağlantı gönderilir, sürpriz kural açıklanır |
| **17:00** | Sürpriz kural oyunda |
| **18:15** | Görseller ve sesler yerinde. **Yeni özellik eklemek yok** |
| **18:45** | Başka bilgisayarda baştan sona denendi, ZIP hazır |
| **19:00** | Teslim: çalışan bağlantı ve ZIP |

16:00'daki bağlantı için aradan sonra vakit yok, o yüzden 14:00'te hazır olsun.

## 5. Yetişmezse sırayla atın

1. Hareketli giriş videosu (sabit çizimler kalsın)
2. Ek sesler ve süslemeler
3. "Kaç" sonu
4. Çilingir oyununun ayrıntıları (basit hâli kalsın)

**Asla atılmaz:** 3 bölüm, 3 anahtar, nöbetçi, süre, başlangıç ve bitiş ekranı, 3 Harput ögesi.

---

## 6. Nasıl çalışacağız?

### Klasörler: herkes yalnız kendi klasörüne dokunur

| Klasör | Sahibi | İçinde ne var |
|---|---|---|
| `oyun/` | Muhammed | Hareket, bölümler, nöbetçi, süre, ekran geçişleri |
| `mini-oyunlar/` | Mali | Çilingir, kapı kırma, gardiyandan anahtar alma, final |
| `modeller/`, `sesler/`, `gorseller/` | Ömer | 3D modeller, sesler, giriş çizimleri, ekran görselleri |

Başkasının klasöründe değişiklik gerekiyorsa kendiniz yapmayın, sahibine söyleyin.

### GitHub düzeni
1. İşe başlamadan önce: `git pull`
2. Çalışan her küçük parçadan sonra: commit, `git pull --rebase`, `git push`
3. En az 30 dakikada bir gönderin.
4. Açılmayan oyunu göndermeyin. Bozulursa önce o düzeltilir.

### 3D ölçüler
- 1 birim = 1 metre. Karakter 1,8 m, kapı 1,2 × 2,2 m, koridor 3 m genişlikte.
- Modeller `.glb` olsun, sıfır noktası ayakların altında dursun.
- Basit modeller kullanın, oyun tarayıcıda açılacak.
- Dosya adları küçük harf ve Türkçe karaktersiz: `kiz-kardes.glb`, `nobetci.glb`, `zindan-kapisi.glb`

### 12:30–14:00: kim, hangi sırayla?

| Saat | Muhammed | Mali | Ömer |
|---|---|---|---|
| **12:30** | Motoru kur, boş 3D sahneyi Chrome'da aç, depoya gönder | Kapı kırma barını ayrı sahnede yap | Karakter, nöbetçi ve zindan için hazır paketlerden model seç |
| **13:00** | Yürüme, kamera, duvar çarpması; boş oyunu bağlantıdan aç | Çilingir oyununu ayrı sahnede yap | Zindan ve gardiyan odası parçalarını hazırla |
| **13:20** | Kutularla bütün yolu kur: hücre, koridor, oda, surlar, sarnıç | Gardiyandan anahtar alma, kız kardeşin takip etmesi | Surlar, sarnıç, kale ve eğri minare |
| **13:40** | Mini oyunları bağla, nöbetçi ve süreyi ekle | Finali ve "kaç" sonunu kutularla kur | Başlangıç ve bitiş ekranları |
| **13:55** | Üçünüz birlikte baştan sona bir kez oynayın | | |

### 16:00–19:00
- **16:00:** Bağlantıyı gönderin. Sürpriz kuralı 10 dakika konuşun, en küçük çözümü seçin.
- **16:10–17:00:** Muhammed ve Mali sürpriz kuralı ekler. Ömer modelleri kutuların yerine koyar.
- **17:00–18:15:** Mali hataları düzeltir, Muhammed zorluğu ayarlar, Ömer sesleri ve giriş çizimlerini bitirir.
- **18:15:** Yeni özellik eklemek biter. Oyunu bilmeyen birine oynatın, takıldığı yeri düzeltin.
- **18:45:** Muhammed bağlantıyı ve ZIP'i hazırlar, Mali başka bilgisayarda dener, Ömer sunumu prova eder.

### Takılınca
- Bir sorunda 15 dakikadan fazla kalmayın, diğerlerine söyleyin.
- Yapay zekâya önce `oyun-fikri.md` ve bu dosyayı okutun. Yalnız kendi klasörünüzde çalışmasını söyleyin.
- Her saat başı 2 dakika durun: ne bitti, ne takıldı, sırada ne var?
