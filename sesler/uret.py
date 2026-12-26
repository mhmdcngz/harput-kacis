"""Oyunun altı sesini sıfırdan üretir; hiçbir kayıt ya da örnek kullanılmaz.

Çalıştırma: python3 sesler/uret.py   (numpy ve libmp3lame'li ffmpeg gerekir)
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 44100
KLASOR = Path(__file__).parent
rng = np.random.default_rng(1915)


# ---------- Araçlar ----------
def zaman(sure):
    return np.arange(round(sure * SR)) / SR


def suz(x, alt=0, ust=0, egim=4):
    """Frekans süzgeci. FFT ile çalıştığı için sonu başına sarar; döngüde dikiş bırakmaz."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    k = np.ones_like(f)
    if alt:
        k *= 1 / np.sqrt(1 + (alt / np.maximum(f, 1e-6)) ** egim)
    if ust:
        k *= 1 / np.sqrt(1 + (f / ust) ** egim)
    return np.fft.irfft(np.fft.rfft(x) * k, len(x))


def gurultu(sure, alt=0, ust=0):
    x = suz(rng.standard_normal(round(sure * SR)), alt, ust)
    return x / np.abs(x).max()


def ekle(hedef, parca, an, siddet=1.0, sar=False):
    """Parçayı an saniyesine ekler. sar=True ise taşan kuyruk döngünün başına döner."""
    i = round(an * SR)
    if sar:
        np.add.at(hedef, (i + np.arange(len(parca))) % len(hedef), parca * siddet)
    else:
        parca = parca[:max(0, len(hedef) - i)]
        hedef[i:i + len(parca)] += parca * siddet


def yanki(x, sure, oran, ust=3000, sar=False):
    """Taş mekân yankısı: sönen gürültüyle evrişim."""
    t = zaman(sure)
    d = suz(rng.standard_normal(len(t)) * np.exp(-6.9 * t / sure), 120, ust)
    d /= np.sqrt((d ** 2).sum())
    n = len(x) if sar else len(x) + len(d)
    h = np.zeros(n)
    np.add.at(h, np.arange(len(d)) % n, d)
    islak = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h), n)[:len(x)]
    return x + oran * islak


def cinlama(sure, kismi, sonme):
    """Metal ya da ahşap çınlaması: (frekans, şiddet) listesinden sönen sinüsler."""
    t = zaman(sure)
    return sum(g * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t * sonme * (0.6 + i * 0.25))
               for i, (f, g) in enumerate(kismi))


def davul(sure, f1, f2, sonme, tokat=0.3):
    """Deri davul: perdesi hızla düşen gövde, üst titreşimler ve tokmak sesi."""
    t = zaman(sure)
    faz = 2 * np.pi * np.cumsum(f2 + (f1 - f2) * np.exp(-t * 22)) / SR
    x = np.sin(faz) + 0.45 * np.sin(1.59 * faz) * np.exp(-t * 6) + 0.3 * np.sin(2.3 * faz) * np.exp(-t * 11)
    x *= np.exp(-t * sonme) * np.minimum(1, t / 0.002)
    return x + tokat * gurultu(sure, 180, 1800) * np.exp(-t * 55)


def kenarlar(x, giris=0.001, cikis=0.05):
    x = x.copy()
    g, c = round(giris * SR), round(cikis * SR)
    x[:g] *= np.linspace(0, 1, g)
    x[-c:] *= np.cos(np.linspace(0, np.pi / 2, c)) ** 2
    return x


# ---------- Efektler ----------
def mancinik():
    t = zaman(2.0)
    # Üst katlar, küçük hoparlörlerde de duyulsun diye
    faz = 2 * np.pi * np.cumsum(58 + 75 * np.exp(-t * 9)) / SR
    govde = (np.sin(faz) + 0.7 * np.sin(2.1 * faz) + 0.4 * np.sin(3.3 * faz)) * np.exp(-t * 3.8)
    catirti = gurultu(2.0, 120, 800) * np.exp(-t * 6)
    x = 0.4 * govde + 1.3 * catirti
    for an in np.sort(rng.uniform(0.12, 1.1, 16)):  # yuvarlanan molozlar
        d = zaman(0.12)
        ekle(x, gurultu(0.12, 150, 900) * np.exp(-d * 45), an, 0.32 * np.exp(-1.6 * an))
    x = suz(yanki(np.tanh(1.6 * x), 1.7, 0.7, 900), 60, 1300)
    return kenarlar(x, 0.003, 0.5)


def kapi():
    x = np.zeros(round(1.0 * SR))
    demir = [(310, 1), (742, 0.7), (1180, 0.5), (1930, 0.35), (2870, 0.2)]
    ekle(x, cinlama(0.25, demir, 22), 0, 0.5)  # sürgü
    # Menteşe: takılıp kayan sürtünmenin darbeleri ahşabı çınlatır
    darbe = np.zeros_like(x)
    an = 0.07
    while an < 0.86:
        u = (an - 0.07) / 0.79
        darbe[round(an * SR)] = np.sin(np.pi * u) ** 0.6 * rng.uniform(0.7, 1)
        an += rng.normal(1, 0.05) / (75 + 95 * np.sin(np.pi * u ** 0.75) + 22 * np.sin(17 * u))
    ahsap = cinlama(0.09, [(390, 1), (815, 0.9), (1240, 0.7), (1890, 0.45), (2650, 0.25)], 55)
    gicirti = np.fft.irfft(np.fft.rfft(darbe, 2 * len(x)) * np.fft.rfft(ahsap, 2 * len(x)))[:len(x)]
    x += 0.8 * gicirti / np.abs(gicirti).max()
    ekle(x, davul(0.2, 150, 85, 22, 0.5), 0.8, 0.7)  # kapı yerine oturur
    return kenarlar(yanki(x, 0.6, 0.3), 0.001, 0.08)


def metal_tik(sure, taban, sonme):
    return cinlama(sure, [(taban * k * rng.uniform(0.98, 1.02), g) for k, g in
                          [(1, 1), (1.52, 0.8), (2.17, 0.6), (2.93, 0.35), (3.6, 0.2)]], sonme)


def anahtar():
    x = np.zeros(round(0.7 * SR))
    for an, siddet in [(0, 0.8), (0.065, 0.55), (0.13, 1), (0.215, 0.6), (0.31, 0.4)]:
        ekle(x, metal_tik(0.35, rng.uniform(2100, 2900), 20), an, siddet)
        ekle(x, gurultu(0.012, 2500, 8000), an, 0.4 * siddet)
    return kenarlar(yanki(x, 0.4, 0.18, 6000), 0.001, 0.15)


def ayak_sesi():
    sure, x = 3.0, np.zeros(round(3.0 * SR))
    uzak = np.zeros_like(x)
    an, i = 0.05, 0
    while an < sure - 0.2:
        yakin = an / sure
        siddet = 0.16 + 0.84 * yakin ** 1.5
        adim = davul(0.16, 170 + 25 * (i % 2), 95, 34, 0)
        t = zaman(0.16)
        adim += 0.8 * gurultu(0.16, 500, 3200) * np.exp(-t * 60)  # taşa değen taban
        for _ in range(5):  # zırh ve zincir
            ekle(adim, metal_tik(0.07, rng.uniform(1500, 3000), 70), rng.uniform(0, 0.08), 0.11)
        ekle(x, adim, an, siddet * yakin)
        ekle(uzak, adim, an, siddet * (1 - yakin))
        an += 0.33 + rng.uniform(-0.012, 0.012)
        i += 1
    x += suz(uzak, 0, 900)  # uzaktayken boğuk
    return kenarlar(yanki(x, 1.0, 0.35), 0.001, 0.12)


def yakalandi():
    x = davul(1.5, 190, 84, 4.2, 0.9)
    x += 0.6 * gurultu(1.5, 120, 700) * np.exp(-zaman(1.5) * 9)
    return kenarlar(yanki(np.tanh(1.8 * x), 1.4, 0.45, 1500), 0.001, 0.5)


# ---------- Müzik ----------
VURUS = 60 / 72
OLCU = 4 * VURUS
OLCU_SAYISI = 24  # 80 saniye
RE = 146.83
PERDE = {'re': 0, 'mib': 1, 'fad': 4, 'sol': 5, 'la': 7, 'sib': 8, 'do': 10, 're2': 12}  # hicaz


def frekans(ad, oktav=0):
    return RE * 2 ** (PERDE[ad] / 12 + oktav)


def ney(notalar):
    """Tek nefeste, perdeden perdeye kayarak çalınan cümle: [(perde, vuruş), ...]"""
    sure = sum(v for _, v in notalar) * VURUS
    t = zaman(sure)
    basla = np.cumsum([0] + [v for _, v in notalar[:-1]]) * VURUS
    f = np.array([frekans(ad, 1) for ad, _ in notalar])[np.searchsorted(basla, t, side='right') - 1]
    # Perde geçişlerini 60 ms'ye yay, titreşimi nefes oturunca aç
    n = round(0.06 * SR)
    f = np.convolve(np.pad(f, (n, n), 'edge'), np.hanning(n) / np.hanning(n).sum(), 'same')[n:-n]
    f = f * (1 + 0.006 * np.clip((t - 0.8) / 1.2, 0, 1) * np.sin(2 * np.pi * 4.7 * t))
    faz = 2 * np.pi * np.cumsum(f) / SR
    ton = np.sin(faz) + 0.32 * np.sin(2 * faz) + 0.16 * np.sin(3 * faz) + 0.04 * np.sin(4 * faz)
    nefes = gurultu(sure, 500, 2600) * 0.22
    zarf = np.minimum(1, t / 0.35) * np.minimum(1, (sure - t) / 0.9)
    return (ton + nefes) * np.sin(np.pi / 2 * zarf) ** 2 * (0.88 + 0.12 * np.sin(2 * np.pi * 0.31 * t))


def ud(f, sure=2.6):
    """Tel: Karplus-Strong. Gecikme hattı bir periyotluk bloklarla işlenir."""
    p = round(SR / f - 0.5)
    tel = suz(rng.standard_normal(p), 0, 1800)
    tel -= tel.mean()
    bloklar = []
    for _ in range(round(sure * SR) // p + 1):
        bloklar.append(tel)
        tel = 0.994 * 0.5 * (tel + np.roll(tel, 1))
    x = np.concatenate(bloklar)[:round(sure * SR)]
    return kenarlar(x / np.abs(x).max(), 0.002, 0.4)


def muzik():
    n = round(OLCU_SAYISI * OLCU * SR)
    t = np.arange(n) / SR
    boy = n / SR
    iz = {ad: np.zeros(n) for ad in ('dem', 'davul', 'ney', 'ud')}

    # Dem sesi: döngüye tam sığan frekanslar. Her sekiz ölçünün sonunda nefes alır,
    # böylece tarayıcının döngü başına dönüşü de sessiz bir ana denk gelir.
    for f, g in [(RE / 2, 1), (RE / 2 * 1.004, 0.7), (RE * 0.75, 0.35), (RE, 0.4), (RE * 1.003, 0.25), (RE * 2, 0.08)]:
        iz['dem'] += g * np.sin(2 * np.pi * round(f * boy) / boy * t + rng.uniform(0, 6.28))
    soluk = np.sin(np.pi * ((t / (8 * OLCU)) % 1)) ** 0.5
    iz['dem'] *= 0.06 + 0.94 * soluk

    vur = lambda ad, parca, olcu, vurus, g: ekle(iz[ad], parca, (olcu * 4 + vurus) * VURUS, g, sar=True)
    for o in range(OLCU_SAYISI):
        vur('davul', davul(1.1, 125, 68, 4.5, 0.15), o, 0, 1.0)
        if o % 2:
            vur('davul', davul(0.8, 120, 72, 6, 0.1), o, 2.5, 0.5)
        if o % 8 == 3:
            vur('davul', davul(0.4, 210, 150, 14, 0.25), o, 3, 0.28)
            vur('davul', davul(0.4, 210, 150, 14, 0.25), o, 3.5, 0.2)

    for olcu, notalar in [
        (1, [('re', 5), ('mib', 2), ('re', 5)]),
        (5, [('fad', 3), ('mib', 2), ('re', 5)]),
        (9, [('la', 5), ('sol', 2), ('fad', 5)]),
        (13, [('sol', 2), ('fad', 2), ('mib', 2), ('re', 4)]),
        (17, [('sib', 3), ('la', 5), ('sol', 3)]),
        (20, [('fad', 3), ('mib', 3), ('re', 6)]),
    ]:
        vur('ney', ney(notalar), olcu, 0, 1)

    for olcu, vurus, ad, oktav in [
        (0, 1, 're', -1), (0, 2, 'la', -1), (4, 1, 're', -1), (4, 2, 'mib', 0), (4, 3, 're', 0),
        (7, 2, 'la', -1), (8, 1, 're', -1), (8, 2, 'fad', 0), (12, 1, 're', -1), (12, 2, 'sol', 0), (12, 3, 'fad', 0),
        (15, 2, 'la', -1), (16, 1, 'sol', -1), (16, 2, 're', 0), (19, 3, 'la', -1), (23, 1, 'mib', 0), (23, 2, 're', 0),
    ]:
        vur('ud', ud(frekans(ad, oktav)), olcu, vurus, 1)

    # Sağ ve sol yalnız yankıda ayrılır; davul ve ney ortada kalır.
    kuru = 0.16 * iz['dem'] + 0.42 * iz['davul'] + 0.12 * iz['ney'] + 0.2 * iz['ud']
    gonder = 0.05 * iz['dem'] + 0.12 * iz['davul'] + 0.13 * iz['ney'] + 0.12 * iz['ud']
    kanallar = [kuru + yanki(gonder, 2.8, 0.8, 2200, sar=True) - gonder for _ in range(2)]
    x = np.stack([suz(k, 45, 4500) for k in kanallar], axis=1)
    # Tarayıcı döngüde başa dönerken kısa bir boşluk bırakabilir; son nefes tam sessizliğe iner
    # ki boşluk kesinti gibi değil, bir sonraki davul vuruşundan önceki es gibi duyulsun.
    return np.stack([kenarlar(k, 0, 0.6) for k in x.T], axis=1)


# ---------- Düzey ve kayıt ----------
def k_agirlikli_guc(x):
    """BS.1770 K ağırlığına yakın süzgeçten sonra anlık güç (400 ms pencere)."""
    x = x.reshape(len(x), -1)
    toplam = 0
    for k in x.T:
        k = np.concatenate([np.zeros(SR), k, np.zeros(SR)])
        y = suz(k, 60) + 0.58 * suz(k, 1500)
        c = np.cumsum(np.concatenate([[0], y ** 2]))
        w = round(0.4 * SR)
        toplam = toplam + (c[w:] - c[:-w]) / w
    return 10 * np.log10(np.maximum(toplam, 1e-12)) - 0.691


def duzeyle(x, hedef, tavan=0.8):
    """En yüksek anlık düzeyi hedefe (LUFS) getirir, tepeleri yumuşakça tavana sıkıştırır."""
    x = x / np.abs(x).max()
    for _ in range(12):
        x = x * 10 ** ((hedef - k_agirlikli_guc(x).max()) / 20)
        diz = 0.6 * tavan
        a = np.abs(x)
        x = np.where(a > diz, np.sign(x) * (diz + (tavan - diz) * np.tanh((a - diz) / (tavan - diz))), x)
    return x


def kaydet(ad, x, hiz):
    x = x.reshape(len(x), -1)
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-',
         '-c:a', 'libmp3lame', '-b:a', hiz, '-map_metadata', '-1', str(KLASOR / f'{ad}.mp3')],
        input=x.astype('<f4').tobytes(), check=True)


if __name__ == '__main__':
    for ad, uret in [('mancinik', mancinik), ('kapi', kapi), ('anahtar', anahtar),
                     ('ayak-sesi', ayak_sesi), ('yakalandi', yakalandi)]:
        kaydet(ad, duzeyle(uret(), -15), '112k')
    kaydet('muzik', duzeyle(muzik(), -17), '128k')
