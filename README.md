# Hata Defteri — Sokratik Öğrenme Koçu & Kronik Risk Takipçisi

**Hata Defteri**, YKS (TYT - AYT) ve Üniversite / Python kodlama hatalarını kaydeden, benzer hataları vektör aramasıyla (`sqlite-vec`) eşleştiren, **ilk mesajda doğrudan cevap vermeden 3 kademeli Sokratik ipucu** sunan ve tekrar testleriyle zayıf konularını güçlendiren ücretsiz, çok kullanıcılı bir öğrenme uygulamasıdır.

---

## 1. Bilgisayarda (PC / Mac) Tek Tıkla Çalıştırma

### Windows
1. Klasördeki **`baslat.bat`** dosyasına çift tıkla.
2. İlk açılışta gerekli Python paketleri otomatik kurulur ve tarayıcı **`http://localhost:8000`** adresinde otomatik açılır.
3. Yapay zeka için gerçek Gemini API kullanmak istersen `backend\.env.example` dosyasını `backend\.env` olarak kopyalayıp içine `GEMINI_API_KEY=...` yazabilirsin. (Anahtar olmadan da yerleşik akıllı koç ile tam çalışır.)

### macOS / Linux
```bash
chmod +x baslat.sh
./baslat.sh
```

---

## 2. Kendi Telefonuna Uygulama Olarak İndirme (PWA)

Bilgisayarında `baslat.bat` (veya `baslat.sh`) açıkken telefonunla **aynı Wi-Fi ağına** bağlan:
1. Bilgisayarda açılan uygulamada üst menüden (veya alt çubuktan) **`Rehber`** sekmesine tıkla.
2. En alttaki **Telefona İndir & Arkadaşla Paylaş** bölümündeki **QR kodu** telefon kameranla okut (veya ekrandaki `http://192.168.x.x:8000` adresini telefondan aç).
3. **Android (Chrome):** Sağ üst **⋮ Menü → "Uygulamayı yükle"** (veya *"Ana ekrana ekle"*).
4. **iPhone / iPad (Safari):** Alt ortadaki **Paylaş → "Ana Ekrana Ekle"**.

Artık Hata Defteri telefonunun ana ekranında kendi ikonuyla tam ekran uygulama gibi açılır!

---

## 3. Arkadaşlarına Gönderme (2 Kolay Yol)

### Yol A — Hazır ZIP Paketi Gönder (Node.js gerektirmez)
1. PowerShell'de şu komutu çalıştır:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\paketle.ps1
   ```
2. Oluşan **`hata-defteri-paylasim.zip`** dosyasını arkadaşlarına gönder (kişisel veritabanın ve API anahtarın pakete **dahil edilmez**).
3. Arkadaşların ZIP'i klasöre çıkarıp yalnızca **`baslat.bat`** (Mac/Linux: `baslat.sh`) çalıştırır.

### Yol B — İnternetten Tek Linkle Yayınla (Ücretsiz Bulut)
Projede hazır **`Dockerfile`** ve **`render.yaml`** bulunur:
1. Projeyi GitHub'a yükle ve [Render.com](https://render.com) üzerinde **New Blueprint** seçip bu repoyu bağla.
2. Render sana `https://hata-defteri-xxx.onrender.com` şeklinde ücretsiz **HTTPS** linki verir.
3. Bu linki arkadaşlarına WhatsApp/Telegram'dan gönderdiğinde herkes hem telefonuna PWA olarak indirebilir hem kendi şifresiz profilini açıp kullanabilir.

---

## 4. Uygulama İçi Öğretici

Uygulamayı ilk kez açan herkes için iki yardımcı alan bulunur:
- **1 Dakikalık Hızlı Tur:** Giriş ekranındaki *"Öğretici Turu Aç"* veya üst çubuktaki *"Nasıl Kullanılır?"* butonundan 5 slaytlık özet tur.
- **Rehber Sekmesi:** Adım adım YKS fotoğraf yükleme + KaTeX onay kutusu, Kod modunda Pyodide kullanımı, Sokratik 3 kademe kuralı, Kronik Risk 5 soruluk mini test ve QR kod paylaşımı.
