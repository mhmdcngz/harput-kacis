# Harput Kalesi'nden Kaçış

LocalHost takımının game jam oyunu. Tarayıcıda oynanan, 3 bölümlük 3D kaçış oyunu.

- [Oyun fikri](docs/oyun-fikri.md)
- [İş bölümü](docs/is-bolumu.md)

## Kurulum

Node.js 22 ya da üstü gerekir.

```
git clone https://github.com/mhmdcngz/harput-kacis
cd harput-kacis
npm install
npm run dev
```

Sonra Chrome'da http://localhost:5173 adresini aç. Dosyayı kaydedince sayfa kendiliğinden yenilenir.

Teslim çıktısı: `npm run build`, sonuç `dist/` klasöründe. `npm run preview` ile denenir (http://localhost:4173). `dist/` klasörü ZIP yapılınca `index.html` çift tıklayarak da açılır.

## Hangi klasör kimin?

| Klasör | Sahibi |
|---|---|
| `oyun/` ve kökteki ayar dosyaları | Muhammed |
| `mini-oyunlar/` | Mali |
| `modeller/`, `sesler/`, `gorseller/` | Ömer |

Göndermeden önce: commit, `git pull --rebase`, `git push`. `--force` kullanma. Açılmayan oyunu gönderme.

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
| `nobetci.glb` | Nöbetçi (koridordaki ve surlardaki) |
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
| `egri-minare.glb` | Eğri minare (yalnız manzarada) |

Ekranların arka planı (`gorseller/`, png, jpg ya da webp): `baslangic`, `son-feda`, `son-kacis`, `kaybetme`.

Oyunun kendiliğinden çaldığı sesler (`sesler/`, mp3, ogg ya da wav): `muzik` (döngü), `mancinik`, `kapi`, `anahtar`, `ayak-sesi`, `yakalandi`. Dosya yoksa ses çıkmaz.

Kodda ses ya da görsel kullanmak için:

```js
import { varlikYolu } from '../oyun/varliklar.js';
const adres = varlikYolu('sesler/kapi.mp3'); // dosya yoksa null
if (adres) new Audio(adres).play();
```

## Mini oyun ekleme (Mali)

Her mini oyun `mini-oyunlar/` içinde bir dosyadır ve tek bir işlev dışa verir. Şu an hepsi yer tutucu: **Boşluk** başarır, **X** başaramaz. Dosyanın içini değiştirmen yeter, adı aynı kalsın.

| Dosya | Ne zaman açılır |
|---|---|
| `gardiyan-anahtari.js` | Hücrede, 1. anahtar alınırken |
| `cilingir.js` | Zindan kapısında (3 hak mini oyunun içinde sayılır) |
| `kapi-kirma.js` | Gardiyan odasının kapısında |
| `final.js` | Gizli geçitte, son sahneden önce |

```js
// mini-oyunlar/cilingir.js
export default function baslat({ kap, durum, iptal }) {
  return new Promise((bitir) => {
    kap.innerHTML = '<button style="margin:40vh auto;display:block">Aç</button>';
    kap.querySelector('button').addEventListener('click', () => bitir('basarili'), { signal: iptal });
    // başaramazsa: bitir('basarisiz')
  });
}
```

- `kap`: ekranı kaplayan boş kutu (`div`). İçine HTML ya da `canvas` koy. Bitince oyun kendisi temizler.
- `durum`: ortak bilgiler (`anahtar1`, `anahtar2`, `anahtar3`, `kalanSure`, `kardesYaninda`, `sonGorev`). Yalnız oku, değiştirme.
- `iptal`: mini oyun bitince ya da süre dolunca tetiklenir. Dinleyicilere `{ signal: iptal }` ver; `requestAnimationFrame` döngüsünde `if (iptal.aborted) return;` yaz.
- Yalnız `'basarili'` ya da `'basarisiz'` döndür. Kapıyı açmayı, anahtarı vermeyi ve başa dönüşü oyun yapar.
- Mini oyun açıkken karakter durur ama geri sayım sürer.
- Mini oyun hata verirse oyun kilitlenmesin diye geçilmiş sayılır ve hata konsola yazılır. O yüzden denerken konsola bak.

Süreyi kısaltarak denemek için (yalnız `npm run dev`): http://localhost:5173/?sure=20
