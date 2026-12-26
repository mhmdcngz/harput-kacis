// Boşluk = basarili, X = basarisiz. Gerçek mini oyunlar gelince bu dosya silinebilir.
export function yerTutucu({ kap, iptal }, baslik, aciklama) {
  return new Promise((bitir) => {
    kap.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:#000b;font-size:22px">
      <h2 style="margin:0">${baslik}</h2><p>${aciklama}</p>
      <p><b>Boşluk</b>: başar &nbsp;·&nbsp; <b>X</b>: başaramazsın</p></div>`;
    addEventListener('keydown', (olay) => {
      if (olay.repeat) return;
      if (olay.code === 'Space') bitir('basarili');
      if (olay.code === 'KeyX') bitir('basarisiz');
    }, { signal: iptal });
  });
}
