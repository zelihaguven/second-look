# 23.59 Treni

Tarayıcıda çalışan, hikâye odaklı yılbaşı RPG'si. Kapsam ve kararlar: [docs/PRD.md](docs/PRD.md).

**Durum:** 0. ve 1. aşama hazır, onay bekliyor. Karlı Mahalle basit şekillerle baştan sona oynanıyor.

## Çalıştır

```bash
npm install
npm run dev
```

- `/` oyun
- `/kadro.html` bütün karakterler önden, yandan, arkadan. Yanlarında Blender'dan gelen deneme küpü.

`npm test` kuralları, `npm run build` tip denetimi ve derlemeyi çalıştırır.

## Karakter değiştir

Yalnızca `src/veri/karakterler.json` değişir, kod değişmez.

- Kimle oynanacağı: `src/veri/ayarlar.json` içinde `kahraman`.
- Görünüş: `govde` (koni, kare, uzun, kedi), `boy`, `en`, renkler, `sac`, `baslik`, `esya`.
- Trende söylediği söz: `tutulmamisSoz`. Sofradaki ailesi: `aile` (yazılmazsa dosyadaki ilk aile oturur).
- Metinlerde ad yerine `{kahraman}` yazılır. Ek getirme ("Mira'nın"), ad değişince bozulur.
- Bir ad başka dosyaya sızarsa `npm test` hata verir.

## Yapı

| Yer | İş |
|---|---|
| `src/kurallar` | Ekrandan bağımsız kurallar. Sunucuda da çalışabilir |
| `src/oda.ts` | Girdi ile durum arasındaki kapı. Uzaktan modda yerine sunucu odası gelir |
| `src/veri` | Karakterler, kararlar, metinler, sayılar |
| `src/sahne` | Three.js şekilleri |
| `src/main.ts` | Kamera, ara sahneler, oyun döngüsü |
| `blender` | Blender'dan `.glb` üreten betikler |
