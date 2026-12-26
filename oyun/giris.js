import { varlikYolu } from './varliklar.js';

const GEC_TUSLARI = ['Space', 'Enter', 'NumpadEnter', 'Escape'];
let oynatildi = false;

// gorseller/giris.mp4 varsa bir kez oynatır; her durumda (bitti, geçildi, bozuk) çözülür.
export function girisOynat() {
  const yol = varlikYolu('gorseller/giris.mp4');
  if (!yol || oynatildi) return Promise.resolve();
  oynatildi = true;

  return new Promise((coz) => {
    const kat = document.createElement('div');
    kat.id = 'giris';
    const video = document.createElement('video');
    video.playsInline = true;
    video.preload = 'auto';
    const gec = document.createElement('button');
    gec.type = 'button';
    gec.textContent = 'Geç';
    kat.append(video, gec);

    const dinleyiciler = new AbortController();
    const { signal } = dinleyiciler;
    const acilis = performance.now();
    let bitti = false;
    let sayac = setTimeout(bitir, 3000); // hiç başlamazsa

    function bitir() {
      if (bitti) return;
      bitti = true;
      clearTimeout(sayac);
      dinleyiciler.abort();
      video.pause();
      kat.classList.add('karar'); // görüntü 0,5 sn'de kararır
      setTimeout(() => {
        coz();
        kat.classList.add('sonen');
        setTimeout(() => {
          video.removeAttribute('src');
          video.load();
          kat.remove();
        }, 600);
      }, 500);
    }

    // Oynarken 6 sn ilerlemezse de biter.
    const ilerledi = () => {
      if (video.currentTime <= 0) return;
      clearTimeout(sayac);
      sayac = setTimeout(bitir, 6000);
    };
    video.addEventListener('playing', () => {
      clearTimeout(sayac);
      sayac = setTimeout(bitir, 6000);
    }, { signal });
    video.addEventListener('timeupdate', ilerledi, { signal });
    video.addEventListener('ended', bitir, { signal });
    video.addEventListener('error', bitir, { signal });
    gec.addEventListener('click', bitir, { signal });

    // Geçme tuşları oyuna ulaşmaz. Oyunu başlatan Enter'ın tekrarı videoyu geçmez.
    addEventListener('keydown', (olay) => {
      if (!GEC_TUSLARI.includes(olay.code)) return;
      olay.preventDefault();
      olay.stopImmediatePropagation();
      if (!olay.repeat && performance.now() - acilis >= 300) bitir();
    }, { capture: true, signal });

    document.body.append(kat);
    video.src = yol;
    video.play().catch(() => {
      if (bitti) return;
      video.muted = true;
      video.play().catch(bitir);
    });
  });
}
