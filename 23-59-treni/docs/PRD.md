# 23.59 Treni: PRD

Tarayıcıda çalışan, hikâye odaklı, sıra tabanlı bir yılbaşı RPG'si. Bu belge, projeyi sıfırdan başlatacak Claude Code oturumu içindir. "(öneri)" yazan sayılar test edilmedi, veri dosyasından kolayca değişebilmeli.

## 1. Özet

Yılbaşı gecesi bütün saatler 23.59'da durur. Sokağın üstündeki ampul telleri raya dönüşür ve çatıların üstünden rengârenk bir tren gelir. Tren, tutulmamış bir yeni yıl sözü olanları toplar. Dev çamın tepesindeki cam nar gece yarısından önce parlamazsa yeni yıl gelmeyecektir. Bütün oyun o son dakikanın içinde geçer.

**Hedef kitle:** proje sahibi ve arkadaşları. Bağlantıya tıklayıp oynarlar, kurulum ve mağaza yok.

## 2. Alınmış kararlar

| Konu | Karar |
|---|---|
| Platform | Web tarayıcısı. Unity ve Steam yok |
| Araçlar | Blender (model, rig, animasyon), Three.js + Vite + TypeScript (oyun) |
| Modlar | Tek kişi, aynı ekranda, uzaktan (oda kodu) |
| Sıra | Önce tek kişi, sonra çok oyunculu |
| Kahramanlar | Proje sahibi ve arkadaşları olacak. Bilgiler gelene kadar Mira, Toprak ve Suna kullanılır |
| Stil | Boyanmış his veren, iri formlu çizgi film. Gerçekçi yüz yok |
| Renkler | Gece `#5a1226`, koyu `#340915`, çam `#1f5c4a`, kırmızı `#e5383b`, altın `#ffc44d`, kar `#fdf4ea` |
| Özgünlük | Yalnızca "gece gelen büyülü tren" fikri ortak bir tür fikridir. Hiçbir filmin karakteri, sahnesi, diyaloğu, treni, nesnesi veya müziği kullanılmaz |

## 3. Karakterler

| Karakter | Rol | Siluet | Can | Hız | Beceriler (ısı bedeli) |
|---|---|---|---|---|---|
| Mira, 13 | Işık taşıyıcısı, oynanabilir | Koni palto, parlayan cam nar | 28 | 6 | Nar Işığı 2: zayıf nokta gösterir. Sıcak Nefes 3: iyileştirir. Söz Veriyorum 0: şimdi güç, sonra borç |
| Toprak, 12 | Makineci, oynanabilir | Kare gövde, dev anahtar | 36 | 4 | Anahtar Darbesi 2: katman kırar. Buhar Kalkanı 3: korur. Uyduruk Makine 4: rastgele etki |
| Suna, 14 | Haritacı, oynanabilir | Uzun çizgi, tek örgü, harita tüpü | 24 | 8 | Rota Çiz 1: sırayı değiştirir. İnce Buz 3: kaydırır. Kestirme 4: iki eylem verir |
| İs | İs kedisi, yol arkadaşı | Yuvarlak gövde, duman kuyruk | 20 | 9 | Tırmala 1: hızlı vuruş. Dumana Karış 2: kaçar. Kor Uykusu 0: 3 ısı üretir |

**Diğerleri:** Makinist Nevbahar (görev verir, yıllar önce bir yolcuyu peronda bıraktı), Çaycı Rıfkı (dükkân, Söz Defteri'ni tutar), İlyas Dede (Mira'nın ölen dedesi, cam ustası, anılarda görünür), Kırağı (karşıt güç, tutulmamış sözlerden oluşur, çekirdeğinde İlyas'ın sözü vardır).

Karakter adı, görünüşü, huyu ve becerileri tamamen veri dosyasından gelmeli. Böylece gerçek kişilerin bilgileri gelince kod değişmez.

## 4. Oyun kuralları

- **Ana döngü:** trende hazırlan → kara in → keşfet, söz ver → Donuklarla karşılaş → sözü tut ya da boz → treni güçlendir.
- **Isı:** ekip tek havuz paylaşır, 20 ile başlar (öneri). Yürümek, beceri ve alışveriş harcar. Söz vermek ısı kazandırır.
- **Söz Defteri:** verilen, tutulan ve bozulan sözleri kaydeder. Bozulan söz Kırağı'yı güçlendirir.
- **Savaş:** sıra hıza göre belirlenir. Eylem seç, ritim vuruşunda doğru anda bas, 1 ya da 2 buz katmanı erit. Düşman ölmez, çözülür ve anısını gösterir. Isı biterse ekip trende uyanır ve bir söz bozulur.
- **Oylama:** 10 saniyelik sayaç. Eşitlikte seçilen karakter karar verir. Azınlıkta kalan bir "ben demiştim" hakkı kazanır ve ileride tek bir oylamayı bozabilir. Tek kişilik modda yol arkadaşları huylarına göre oy verir.
- **Sonlar** (oranlar öneri):
  - Mutlu Yıllar: sözlerin en az %70'i tutuldu, yeni yıl gelir.
  - Yarım Gece: %40–69, çam parlar ama tren kaybolur.
  - Yeni Usta: %40'ın altı, seçilen kahraman tepede kalır.
- **Yılbaşı öğeleri:** nar kırmak (kayıt ve iyileşme), tombala (mini oyun), kestane ve salep (ısı), cam süsler (donanım), havai fişek (ortak saldırı), geri sayım (final).

**Vagonlar:** Lokomotif (rota), Çay (dükkân, dinlenme, tombala), Sera (iyileştiren nar), Atölye (parça), Harita (kestirme), Boş vagon (oyuncunun odası).

## 5. Bölümler ve kararlar

**Karlı Mahalle.** Saat durur, tren çatı katının balkonuna yanaşır.

| Karar | A | B | Sonuç |
|---|---|---|---|
| Donmuş sofra: tek bir şeye dokunabilirsin | Kardeşinin düşen bardağını kurtar | Sobadan kor al | A: kardeşin finalde arar. B: +5 ısı |
| Anı yakıtı: tren bir anını ister | Güzel anı | Utandığın anı | A: tren hızlanır. B: anı Donuk olarak döner |
| Ailene not | Doğruyu yaz | Bahane uydur | A: yeni söz. B: finalde açıklama |

**Yılbaşı Pazarı.** Trenin çalınan dişlisi aranır, Toprak katılır.

| Karar | A | B | Sonuç |
|---|---|---|---|
| Geçen yılın treni 23.59'da takılı kalmış | Dur ve çek | Geç git | A: −4 sn, finalde +10 sn. B: Kırağı +1 katman |
| Aç dişli hırsızı | Affet | Dişliyi geri al | A: pazar dost. B: zaman kazanılır, fiyat artar |
| Çaycının iyi niyetli tombala hilesi | Herkese söyle | Sus | A: büyük ödül. B: gizli tarif |
| Söz tüccarı 10 ısı teklif eder | Sat | Reddet | A: Kırağı o sözü finalde kullanır |

**Kar Küresi.** Suna'nın eski mahallesi, yer çekimi değişen bulmacalar. Suna katılır.

| Karar | A | B | Sonuç |
|---|---|---|---|
| Küredekiler hep aynı mutlu geceyi yaşıyor | Küreyi kır | Rahat bırak | A: özgürler, bazıları kızgın. B: küre haritadan silinir |
| Hiç gitmemiş diğer Suna | Kalmasına izin ver | Birlikte çıkın | B: iki Suna becerileri paylaşır |
| Isı tek eve yeter | Suna'nın evi | Komşunun evi | A: yeni beceri. B: yeni müttefik |

**Fısıltı Fırtınası.** Raylar söner, ekip birbirinden şüphelenir, Kırağı'nın kökeni açılır.

| Karar | A | B | Sonuç |
|---|---|---|---|
| Bir vagon kalıcı sönecek | Sera ya da atölye | Kendi odan | B: anılar gider, güven en üste çıkar |
| Arkadaşının defter sayfası | Okumadan ver | Oku | B: sırrı söyleme kararı açılır |
| Makinistin sırrı | Ekibe söyle | Sakla | A: güven artar, makinist küser. B: sır borç olur |
| Kırağı'nın üşüyen parçası kapıda | İçeri al | Kilitle | A: her durakta ısı yer, finalde Kırağı'yla konuşur |

**Nar Tepesi.** Donmuş çama tırmanış, Kırağı ve geri sayım.

| Karar | A | B | Sonuç |
|---|---|---|---|
| Çatlak cam nar | Herkesin süsünden parça iste | Çatlak bırak | B: ışık zayıf, dedenin notu okunur |
| Yorulan Kırağı | Çöz | Yeni yıla davet et | B için onun önünde bir söz tutulmuş olmalı |
| Son on saniye | Eşit böl | Birini seç | Saniye almayanlar başka bir yerde uyanır |

## 6. Teknik gereksinimler

- Oyun kuralları ekrandan bağımsız, saf TypeScript modülü olmalı. Tek kişide tarayıcıda, uzaktan modda sunucuda aynı kod çalışır.
- Akış: girdi → oda (yerel ya da sunucu) → oyun durumu → sahne ve arayüz.
- Karakter, beceri, düşman, diyalog ve kararlar JSON dosyalarında durur.
- Rastgelelik tohumlu olmalı ki testler ve odalar aynı sonucu versin.
- Kayıt: tek kişide tarayıcıda, uzaktan modda odada.
- Uzaktan mod: dört harfli kod, WebSocket, gizli oylar, kopan oyuncunun yerini yapay arkadaş alır, oyuncu geri dönebilir.
- Modeller: `.glb`, 1 birim = 1 metre, üç çocukta aynı kemik adları.
- Bütçe (öneri): kahraman 8–15 bin üçgen ve 1K doku, yan karakter 5–8 bin, vagon 10–15 bin, ilk açılış en çok 10 MB. Hedef dizüstünde 60, telefonda 30 kare.
- Klavye, oyun kolu ve dokunma desteklenir. Hareketi azaltma ve ritim vuruşunu kolaylaştırma ayarı bulunur.

## 7. Yapılacaklar

| Aşama | İş | Bitti sayılması için |
|---|---|---|
| 0. Kurulum | Vite, Three.js, TypeScript, test altyapısı, Blender MCP | Blender'da yapılan küp tarayıcıda dönüyor |
| 1. Gri kutu | Karlı sokak, yürüme, kamera, ısı göstergesi, 23.59 anı, trenin gelişi, ilk karar | Sahne baştan sona oynanıyor, basit şekiller yeterli |
| 2. Savaş taslağı | Mira ve Toprak, tek düşman, ritim vuruşu | Kazanma ve kaybetme çalışıyor, kurallar testli |
| 3. Dikey dilim | Çay vagonu, pazar köşesi, son kalite model, ışık, ses, diyalog | Oyunu bilmeyen biri yardımsız bitiriyor |
| 4. Birlikte oyun | Aynı ekran, oda kodu, oylama, geri dönme | İki farklı evden dikey dilim bitiyor |
| 5. Üretim | Beş bölüm, 17 karar, bütün kadro, üç son | Oyun baştan sona oynanıyor |
| 6. Cila | Denge, hız, erişilebilirlik | Bütçe ve kare hızı tutuyor |

**Şimdilik kapsam dışı:** Steam, mobil uygulama, hesap sistemi, sesli sohbet, uygulama içi satın alma.

## 8. Çalışma kuralları

1. Aşamalar sırayla yapılır. Her aşamanın sonunda dur, oynanabilir sonucu göster ve onay al.
2. Model işinde önce dokusuz blokaj yap, önden, yandan ve arkadan görüntü göster, onaydan sonra devam et.
3. Kural değişikliklerine test yaz. Çalışmayan ya da denenmeyen şeyi açıkça söyle.
4. Oyuncuya görünen bütün metinler Türkçe olur.
5. Gerçek kişilerin yalnızca adı ya da lakabı kullanılır. Soyadı, adres ve fotoğraf depoya girmez.

## 9. Açık sorular

- Kaç gerçek oyuncu karakteri olacak? Her biri için ad ya da lakap, görünüş, huy, güçlü yan, korku ve tutulmamış bir söz gerekiyor.
- Oyun ve oda sunucusu nerede barındırılacak? 4. aşamadan önce karar verilmeli.
- Müzik ve sesleri kim yapacak?

## 10. İlk oturum için komut

> Bu PRD'yi oku. 0. ve 1. aşamayı yap: Vite, Three.js ve TypeScript projesini kur, sonra Karlı Mahalle'nin basit şekillerden oluşan oynanabilir sürümünü hazırla. Blender MCP bağlı değilse modelleri Three.js şekilleriyle yap ve bunu belirt. 1. aşama bitince dur ve bana oynat.

> Not: Karakterler sonra değişecek.
