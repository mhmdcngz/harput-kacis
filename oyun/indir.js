// Dosyayı indirir. Bağlantı kesilirse kaldığı yerden sürdürür, en çok DENEME kez uğraşır.
// iptal: isteğe bağlı AbortSignal; verilirse indirme yarıda bırakılabilir.
const DENEME = 10;
const SESSIZLIK = 12000; // bu kadar süre hiç veri gelmezse kesilmiş sayılır (ms)

export async function indir(yol, iptal) {
  let parcalar = [], alinan = 0;
  for (let n = 1; ; n++) {
    const dur = new AbortController();
    const birak = () => dur.abort();
    iptal?.addEventListener('abort', birak);
    let sayac = setTimeout(() => dur.abort(), SESSIZLIK);
    let sikisik = true;
    try {
      const yanit = await fetch(yol, { signal: dur.signal, headers: alinan ? { Range: `bytes=${alinan}-` } : {} });
      if (!yanit.ok) throw new Error(`${yol}: ${yanit.status}`);
      if (yanit.status !== 206) { parcalar = []; alinan = 0; }
      sikisik = yanit.headers.has('content-encoding');
      const okuyucu = yanit.body.getReader();
      for (;;) {
        const { done, value } = await okuyucu.read();
        if (done) break;
        clearTimeout(sayac);
        sayac = setTimeout(() => dur.abort(), SESSIZLIK);
        parcalar.push(value);
        alinan += value.length;
      }
      return await new Blob(parcalar).arrayBuffer();
    } catch (hata) {
      if (n === DENEME || iptal?.aborted) throw hata;
      if (sikisik) { parcalar = []; alinan = 0; } // sıkıştırılmış yanıtın ortasından sürdürülemez
      await new Promise((r) => setTimeout(r, Math.min(300 * n, 2000)));
    } finally {
      clearTimeout(sayac);
      iptal?.removeEventListener('abort', birak);
    }
  }
}
