# Harput Kalesi'nden Kaçış

LocalHost takımının game jam oyunu. Tarayıcıda oynanan, 3 bölümlük 3D kaçış oyunu.

- [Oyun fikri](docs/oyun-fikri.md)
- [İş bölümü](docs/is-bolumu.md)

## Şu an ne durumda?

Oyun baştan sona oynanıyor: 3 bölüm, 3 anahtar, nöbetçiler, 10 dakikalık süre, ışığın sonunda "Kaç / Kurtar" seçimi, iki son. Kale, şehir ve minare gerçek Harput'a bakılarak yapıldı. Dört mini oyun ve kız kardeşin takibi oyuna bağlı. Sürpriz kural (3. anahtar alınınca alarm): davullar, yanan meşaleler, ayak sesleri ve hızlanan nöbetçiler `oyun/alarm.js` içinde.

Tuşlar: WASD koş, Shift yavaş yürü, C eğil (nöbetçi daha yakından görür), Boşluk zıpla, fare ya da ok tuşları bak, E etkileşim ve açılmış kapıyı açıp kapatma.

## Başlamadan önce (bir kez)

1. GitHub'dan gelen depo davetini kabul et. Depo gizli, kabul etmeden indiremezsin.
2. [Git](https://git-scm.com) ve [Node.js](https://nodejs.org) (22 ya da üstü) kur.
3. Terminalde sırayla çalıştır:

```
git clone https://github.com/mhmdcngz/harput-kacis
cd harput-kacis
npm install
npm run dev
```

4. Chrome'da http://localhost:5173 adresini aç. Dosyayı kaydedince sayfa kendiliğinden yenilenir.

PowerShell `npm` için "running scripts is disabled" derse aynı komutları Komut İstemi'nde (cmd) çalıştır.

## Kim ne yapacak?

### Mali: `mini-oyunlar/`

Sıra:
1. `sifre.js`: gardiyan odasının şifreli kilidi. Sırayı kız kardeş söyler, üçüncü yanlışta `basarisiz`. (Eski `kapi-kirma.js` yedekte: `oyun/ortulu-gecit.js` içinde `SIFRELI_KAPI = false` yapınca geri gelir.)
2. `cilingir.js`: 3 deneme hakkı. Hak bitince maymuncuk kırılır, `basarisiz`.
3. `gardiyan-anahtari.js`: demirliklerin arasından gardiyanın anahtarını alma.
4. `final.js`: gardiyanlar saldırırken kapıyı tutma.

**Mini oyunlar 3D sahnede geçer, yazı ve gösterge üstte ince durur.** Kamera, kapı ve oyuncu sana hazır verilir.

Kız kardeşin takip etmesi, ışığın sonundaki "Kaç / Kurtar" seçimi, parlayan duvar ve kısa son sahneler hazır, yeniden yazma. Nasıl ekleneceği aşağıda: [Mini oyun ekleme](#mini-oyun-ekleme-mali).

### Ömer: `modeller/`, `sesler/`, `gorseller/`

Sıra:
1. Karakterler: `oyuncu`, `kiz-kardes`, `nobetci`, `gardiyan`, `mahkum`
2. Surlardan görünen manzara: `egri-minare`, `ev`, `cadir`, `mancinik`
3. Kapılar, masa, kandil, anahtar, çilingir seti
4. Ekran görselleri ve sesler
5. Sunum

Modeller oyunun içine gömülüyor, **küçük tut**: denemede üç model oyunu 10 MB'a çıkardı. KayKit karakterleri bütün silahlarıyla geliyor, gereksizleri sil. Adlar aşağıda: [Model, ses, görsel ekleme](#model-ses-görsel-ekleme-ömer).

### Muhammed: `oyun/`

Yürüme, kamera, nöbetçi ve süre ayarı, parçaları birleştirme, bağlantı ve ZIP.

## İşini gönderme

En az 30 dakikada bir, oyun açılıyorken, sırayla:

```
git add -A
git commit -m "Ne yaptığını yaz"
git pull --rebase
git push
```

- Yalnız kendi klasöründe değişiklik yap. Başka yerde değişiklik gerekiyorsa sahibine söyle.
- `--force` kullanma.
- Başkasının işini almak için `git pull` yeter. Arkasından bir hata çıkarsa `npm install` çalıştır.
- Çakışma (conflict) çıkarsa silme, Muhammed'e haber ver.

**Yapay zekâ kullanıyorsan** ilk mesajın şu olsun: "README.md, docs/oyun-fikri.md ve docs/is-bolumu.md dosyalarını oku. Yalnız `mini-oyunlar/` klasöründe çalış." (Ömer kendi klasörlerini yazar.)

## Teslim çıktısı

`npm run build`, sonuç `dist/` klasöründe. `npm run preview` ile denenir (http://localhost:4173). `dist/` klasörü ZIP yapılınca `index.html` çift tıklayarak da açılır.

İnternetteki sürüm `npm run build:web` ile `dist-web/` klasörüne derlenir: modeller küçültülmüş ayrı dosyalardır, kesilen indirme yeniden denenir. Bu klasör çift tıklayarak açılmaz, ZIP için `dist/` kullanın.

## Hangi klasör kimin?

| Klasör | Sahibi |
|---|---|
| `oyun/` ve kökteki ayar dosyaları | Muhammed |
| `mini-oyunlar/` | Mali |
| `modeller/`, `sesler/`, `gorseller/` | Ömer |

## Model, ses, görsel ekleme (Ömer)

Dosyayı doğru adla klasöre koy, başka bir şey gerekmez. Örnek: `modeller/nobetci.glb` konunca nöbetçi kutusunun yerine model gelir. Dosya yoksa kutu kalır.

- 1 birim = 1 metre. Karakter 1,8 m, kapı 1,2 × 2,2 m, koridor 3 m.
- Oyun modeli kutunun boyuna göre kendisi ölçekler ve yere oturtur. Yüzü +Z yönüne baksın.
- Modelin içinde adında `idle` ve `walk` geçen animasyonlar varsa dururken ve yürürken oynar.
- Tek parça `.glb` olsun (doku içinde). `.gltf` + `.bin` çalışmaz.
- Dosya adı küçük harf ve Türkçe karaktersiz.

Ad listesi:

| Dosya | Ne |
|---|---|
| `oyuncu.glb` | Biz |
| `kiz-kardes.glb` | Kız kardeş |
| `nobetci.glb` | Nöbetçi (koridor, avlu ve surlardakiler) |
| `gardiyan.glb` | Hücre önünde boğuşan gardiyan |
| `mahkum.glb` | Gardiyanı boğan mahkûm |
| `hucre-kapisi.glb` | Hücre kapısı |
| `zindan-kapisi.glb` | Zindan çıkış kapısı |
| `oda-kapisi.glb` | Gardiyan odası kapısı |
| `gecit-kapisi.glb` | Sarnıçtaki gizli geçit kapısı |
| `anahtar.glb` | 2. anahtar |
| `cilingir-seti.glb` | 3. anahtar |
| `masa.glb` | Nöbetçi masası (0,8 m yüksek) |
| `kandil.glb` | Sönük kandil |
| `mancinik.glb` | Mancınık |
| `egri-minare.glb` | Eğri minare, yaklaşık 40 m (yalnız manzarada). Düz modelle, eğimi oyun verir |
| `ev.glb` | Şehirdeki taş ev, yaklaşık 5 m yüksek. Bir model bütün evlere uygulanır; 2.000 üçgenin altında tut |
| `cadir.glb` | Kuşatma çadırı. Bir model bütün çadırlara uygulanır; basit tut |

Ekranların arka planı (`gorseller/`, png, jpg ya da webp): `baslangic`, `son-feda`, `son-kacis`, `kaybetme`.

`gorseller/giris.mp4`: başlangıç videosu, H.264 mp4, en çok 1280x720, en çok 60 saniye ve 6 MB; "Kolay" ya da "Zor" seçilince sesli oynar, geçilebilir. Dosya yoksa, inmezse ya da takılırsa oyun doğrudan başlar. `gorseller/giris.vtt` altyazısıdır (isteğe bağlı).

Oyunun kendiliğinden çaldığı sesler (`sesler/`, mp3, ogg ya da wav): `muzik` (döngü), `mancinik`, `kapi`, `anahtar`, `ayak-sesi`, `yakalandi`. Dosya yoksa ses çıkmaz.

Kodda ses ya da görsel kullanmak için:

```js
import { varlikYolu } from '../oyun/varliklar.js';
const adres = varlikYolu('sesler/kapi.mp3'); // dosya yoksa null
if (adres) new Audio(adres).play();
```

## Mini oyun ekleme (Mali)

Her mini oyun `mini-oyunlar/` içinde bir dosyadır ve tek bir işlev dışa verir. Dosyanın içini değiştirmen yeter, adı aynı kalsın. Kız kardeşin yürüyüşü `kiz-kardes.js` içindedir; mesafe, hız ve sözleri dosyanın başındadır.

| Dosya | Ne zaman açılır |
|---|---|
| `gardiyan-anahtari.js` | Hücrede, 1. anahtar alınırken |
| `cilingir.js` | Zindan kapısında (3 hak mini oyunun içinde sayılır) |
| `sifre.js` | Gardiyan odasının kapısında |
| `final.js` | Gizli geçitte, son sahneden önce. Yalnız kurtarma yolunda açılır |
| `harc-kilidi.js` | Kaçış yolunun sonunda, gediğin yanındaki odada (şifre 4-2-1). `oyun/sut-odasi.js` içinde `IKINCI_SIFRE = false` yapınca oda kalkar, eskisi gibi gedikten çıkılır |

Mini oyunlar düz ekran değildir, **oyunun 3D sahnesinde geçer**. Kamerayı kapıya yaklaştırırsın, parçaları sahneye koyarsın; yazı ve gösterge üstte ince durur. Çalışan örnek (denemek için `cilingir.js` içine yapıştır):

```js
// mini-oyunlar/cilingir.js
export default function baslat({ kap, iptal, THREE, kamera, grup, hedef, oyuncu, herKare, nesne }) {
  return new Promise((bitir) => {
    // Kapının ortasını bul, kamerayı önüne al (zindan kapısının önü batı: -x)
    const orta = new THREE.Box3().setFromObject(hedef).getCenter(new THREE.Vector3());
    oyuncu.visible = false; // kameranın önünde durmasın
    const yer = orta.clone().add(new THREE.Vector3(-1.6, 0.2, 0));

    // Sahneye bir parça koy: modeller/maymuncuk.glb varsa model, yoksa kutu
    const maymuncuk = nesne('maymuncuk', [0.06, 0.06, 0.7], 0xc8d0d8);
    maymuncuk.position.copy(orta).add(new THREE.Vector3(-0.4, 0, 0));
    grup.add(maymuncuk);

    kap.innerHTML = '<p style="position:absolute;bottom:8%;width:100%;text-align:center">Maymuncuk düzken <b>Boşluk</b>\'a bas</p>';

    let sure = 0;
    herKare((dt) => {
      sure += dt;
      kamera.position.lerp(yer, Math.min(1, 6 * dt));
      kamera.lookAt(orta);
      maymuncuk.rotation.x = Math.sin(sure * 2) * 0.6;
    });

    addEventListener('keydown', (olay) => {
      if (olay.code !== 'Space' || olay.repeat) return;
      bitir(Math.abs(maymuncuk.rotation.x) < 0.15 ? 'basarili' : 'basarisiz');
    }, { signal: iptal });
  });
}
```

Sana verilenler:

| Ad | Ne |
|---|---|
| `THREE` | Three.js kütüphanesi, ayrıca `import` gerekmez |
| `kamera` | Mini oyun sürerken senin. Bitince oyun kendi kamerasına yumuşak döner |
| `grup` | Sahneye eklenmiş boş grup. Bütün nesnelerini buraya koy, bitince oyun kaldırır |
| `hedef` | İlgili 3D nesne: çilingirde zindan kapısı, şifreli kilitte oda kapısı, gardiyan anahtarında gardiyan, finalde geçit kapısı |
| `oyuncu` | Oyuncunun 3D nesnesi |
| `herKare(fn)` | `fn(dt)` her karede çağrılır (`dt` saniye). Bitince kendiliğinden durur |
| `nesne(ad, [en, boy, derinlik], renk)` | `modeller/ad.glb` varsa modeli, yoksa kutuyu verir. Sıfır noktası tabanının ortasıdır |
| `kap` | Sahnenin üstünde saydam `div`. Yalnız ince yazı ve gösterge için (yeşil bar, kalan hak). Arka plan verme, sahneyi örter |
| `durum` | Ortak bilgiler (`anahtar1`, `anahtar2`, `anahtar3`, `kalanSure`, `kardesYaninda`, `sonGorev`, `sifre`: gardiyan odasının şifresi (0-2), `secim`: `null`, `'kurtar'` ya da `'kac'`). Yalnız oku |
| `iptal` | Mini oyun bitince ya da süre dolunca tetiklenir. Dinleyicilere `{ signal: iptal }` ver |

- `hedef` ve `oyuncu` ile istediğin gibi oyna (salla, döndür, gizle); bitince oyun ikisini de eski hâline getirir, sonra kapıyı kendisi açar.
- Kapıların sıfır noktası ortası değil menteşesidir. Ortasını örnekteki gibi `Box3` ile bul.
- Kameranın duracağı yön: zindan ve geçit kapısının önü batı (`-x`), oda kapısının önü güney (`+z`), gardiyana hücrenin içinden bakılır (`+z`).
- Yalnız `'basarili'` ya da `'basarisiz'` döndür. Kapıyı açmayı, anahtarı vermeyi ve başa dönüşü oyun yapar.
- Mini oyun açıkken karakter durur ama geri sayım sürer.
- Mini oyun hata verirse oyun kilitlenmesin diye geçilmiş sayılır ve hata konsola yazılır. O yüzden denerken konsola bak.

Süreyi kısaltarak denemek için (yalnız `npm run dev`): http://localhost:5173/?sure=20
