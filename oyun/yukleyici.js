// Web derlemesinde index.html'e gömülür (vite.config.js). Oyunun betiğini küçük parçalar hâlinde indirir:
// uzun indirmeyi yarıda kesen ağlarda yalnız kesilen parça yeniden istenir.
(() => {
  const BETIK = '__BETIK__', SAYI = __SAYI__;
  const AYNI_ANDA = 3, DENEME = 12, SURE = 20000;
  const perde = document.createElement('div');
  perde.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:center;gap:1.1em;padding:1em;text-align:center;background:#14110d;color:#f2e8d5;font:18px system-ui,sans-serif';
  perde.innerHTML = '<h1 style="margin:0;color:#f2c66d;font-size:2em">Harput Kalesi\'nden Kaçış</h1>'
    + '<div style="width:min(70vw,20em);height:.6em;background:#3a3026;border-radius:.3em;overflow:hidden"><div style="height:100%;width:0;background:#f2c66d;transition:width .3s"></div></div>'
    + '<div role="status"></div>';
  document.body.append(perde);
  const arayuz = document.getElementById('arayuz');
  arayuz.inert = true; // yüklenirken klavyeyle 'Başla'ya basılamasın
  const cubuk = perde.children[1].firstChild, yazi = perde.children[2];

  const BETIK_PAYI = 0.2; // çubuğun betiğe ayrılan bölümü, kalanı ilk modeller
  function goster(oran) {
    const yuzde = Math.floor(oran * 100);
    cubuk.style.width = `${yuzde}%`;
    yazi.textContent = `Yükleniyor… %${yuzde}`;
  }

  function hataGoster(hata, yeniden) {
    console.error('Oyun yüklenemedi:', hata);
    yazi.textContent = 'Bağlantı kesildi. ';
    const dugme = document.createElement('button');
    dugme.textContent = 'Yeniden dene';
    dugme.style.cssText = 'font:inherit;padding:.5em 1.2em;cursor:pointer';
    dugme.onclick = () => { yazi.textContent = 'Yükleniyor…'; yeniden(); };
    yazi.append(dugme);
  }

  // Oyun (oyun/varliklar.js) ilk bölümün modelleri indikçe buraya bildirir.
  const inen = new Set();
  window.harputYukleme = {
    modelIndi(ad, toplam) { inen.add(ad); goster(BETIK_PAYI + (1 - BETIK_PAYI) * (inen.size / toplam)); },
    bitti() {
      perde.remove();
      arayuz.inert = false;
      arayuz.querySelector('button')?.focus();
      // Konuşma sesleri sayfanın 'load' olayıyla iner; oyun sonradan başladığı için yeniden bildirilir.
      if (document.readyState === 'complete') dispatchEvent(new Event('load'));
    },
    hata: hataGoster,
  };

  async function parca(i) {
    const adres = BETIK.replace(/\.js$/, `.p${String(i).padStart(2, '0')}.js`);
    for (let n = 1; ; n++) {
      const dur = new AbortController();
      const sayac = setTimeout(() => dur.abort(), SURE);
      try {
        const yanit = await fetch(adres, { signal: dur.signal });
        if (!yanit.ok) throw new Error(`${adres}: ${yanit.status}`);
        return await yanit.arrayBuffer();
      } catch (hata) {
        if (n === DENEME) throw hata;
        await new Promise((r) => setTimeout(r, Math.min(300 * n, 2000)));
      } finally {
        clearTimeout(sayac);
      }
    }
  }

  async function yukle() {
    const parcalar = new Array(SAYI);
    let siradaki = 0, biten = 0;
    goster(0);
    await Promise.all(Array.from({ length: AYNI_ANDA }, async () => {
      while (siradaki < SAYI) {
        const i = siradaki++;
        parcalar[i] = await parca(i);
        goster(++biten / SAYI * BETIK_PAYI);
      }
    }));
    const betik = document.createElement('script');
    betik.textContent = await new Blob(parcalar).text();
    // Oyun ses dosyalarının yerini kendi betiğinin adresinden bulur.
    Object.defineProperty(betik, 'src', { value: new URL(BETIK, document.baseURI).href });
    document.body.append(betik);
  }

  const basla = () => yukle().catch((hata) => hataGoster(hata, basla));
  basla();
})();
