---
name: test-and-verify
description: >-
  Hata Defteri uygulamasının backend (FastAPI, SQLite WAL, sqlite-vec, 0.0.0.0 LAN/CORS)
  ve frontend (React Vite --host, mobil uyumlu karanlık mod, KaTeX, Monaco Editor,
  Pyodide WASM, Sokratik 3 kademeli ipucu, profil/mod seçimi ve kronik risk puanı)
  bileşenlerinin tarayıcıda sıfır konsol ve ağ hatasıyla çalıştığını otomatik test etmek
  ve doğrulamak için bu beceriyi kullan.
---

# Test ve Doğrulama Beceri Rehberi (`test-and-verify`)

Bu beceri, **Hata Defteri** uygulamasının uçtan uca hatasız çalıştığını otomatik olarak doğrulamak için izlenecek adımları tanımlar.

## 1. Ön Hazırlık ve Servisleri Başlatma

1. **Backend'i Başlat (`backend/`):**
   - Sanal ortamı veya Python bağımlılıklarını kontrol et.
   - Sunucuyu yerel ağa açık olacak şekilde `0.0.0.0` hostunda başlat (ör. port `8000`):
     `uvicorn app.main:app --host 0.0.0.0 --port 8000`
2. **Frontend'i Başlat (`frontend/`):**
   - Bağımlılıkların kurulu olduğunu kontrol et.
   - Vite geliştirme sunucusunu `--host` bayrağıyla başlat (ör. port `5173`):
     `npm run dev -- --host`
3. **Erişim Notu (Windows / Sandbox):**
   - Tarayıcı alt ajanı (`browser` subagent) veya yerel tarayıcı testinin yerel sunuculara erişebilmesi için gerekiyorsa sunucuları uygun erişim modunda başlat ve kapanışta temizle.

## 2. Backend, SQLite WAL, `sqlite-vec` ve LAN/CORS Doğrulaması

Tarayıcı testine geçmeden önce aşağıdaki API ve veri katmanı kontrollerini doğrula:

1. **Sağlık Kontrolü:** Backend sağlık uç noktasının `200 OK` döndürdüğünü doğrula.
2. **SQLite WAL ve `sqlite-vec`:**
   - Veritabanı bağlantısında `PRAGMA journal_mode;` sonucunun `wal` olduğunu doğrula.
   - `sqlite-vec` eklentisinin yüklü olduğunu (ör. `SELECT vec_version();` veya vektör tablo sorgusu ile) doğrula.
3. **CORS ve Yerel Ağ:**
   - Farklı bir yerel ağ origin'i (`Origin: http://192.168.1.50:5173` gibi) ile gönderilen `OPTIONS` / `GET` isteğinde `Access-Control-Allow-Origin` başlığının döndüğünü doğrula.
4. **Sabit Hata Taksonomisi:**
   - Kod modu kategorilerinin (`Döngü Sınırı`, `İşaret Hatası`, `Sözdizimi`, `Mantık/Algoritma`) ve YKS modu kategorilerinin (`İşlem Hatası`, `Formül Eksikliği`, `Soruyu Yanlış Okuma`, `Kavram Yanılgısı`) eksiksiz döndüğünü, geçersiz kategori adlarının reddedildiğini (`400`/`422`) doğrula.

## 3. Otomatik Tarayıcı Doğrulama Senaryoları

Aşağıdaki senaryoları `browser` alt ajanı (veya mevcutsa Playwright) üzerinden çalıştır.

> **Sıfır Hata Kuralı:** Tüm senaryolar boyunca tarayıcı konsolunda `console.error`, yakalanmamış `pageerror` ve beklenmeyen başarısız ağ isteği (`4xx`/`5xx`, CORS engeli) sayısı **0** olmalıdır.

### Senaryo 1: Profil Seçimi, Karanlık Mod ve Mobil Uyum

1. Uygulamayı tarayıcıda aç (`http://localhost:5173`).
2. Giriş ekranında şifre istemeden yeni bir profil oluştur ve bu profili seçerek oturumu aç.
3. Karanlık modun aktif olduğunu (koyu arka plan / açık metin kontrastı) kontrol et.
4. Sayfayı hem masaüstü (`1280x800`) hem mobil (`390x844`) görünüm boyutunda kontrol et; yatay taşma (`document.documentElement.scrollWidth <= document.documentElement.clientWidth`) olmadığını doğrula.

### Senaryo 2: YKS (TYT - AYT) Modu, Taksonomi ve KaTeX

1. **"YKS (TYT - AYT)"** moduna geç.
2. Yalnızca şu 4 sabit kategorinin listelendiğini doğrula:
   `İşlem Hatası`, `Formül Eksikliği`, `Soruyu Yanlış Okuma`, `Kavram Yanılgısı`.
3. LaTeX formülü içeren (ör. `$\int_0^1 x^2 \, dx = \frac{1}{3}$`) bir hata/soru kaydı oluştur veya aç.
4. DOM içinde `.katex` öğesinin oluştuğunu ve hiçbir `.katex-error` öğesi bulunmadığını doğrula.

### Senaryo 3: Üniversite / Kod Modu, Monaco Editor ve Pyodide (WASM)

1. **"Üniversite / Kod"** moduna geç.
2. Yalnızca şu 4 sabit kategorinin listelendiğini doğrula:
   `Döngü Sınırı`, `İşaret Hatası`, `Sözdizimi`, `Mantık/Algoritma`.
3. Kod editörü alanında `.monaco-editor` bileşeninin hatasız yüklendiğini doğrula.
4. Editöre basit bir Python kodu yaz (ör. `print(2 + 3)`) ve çalıştır butonuna bas.
5. Çıktı alanında `5` sonucunun göründüğünü ve bu çalıştırma sırasında backend sunucusuna kod yürütme isteği atılmadığını (Pyodide WASM ile istemci içi çalıştığını) doğrula.

### Senaryo 4: Sokratik 3 Kademeli İpucu ve "Çözümü Göster"

1. Hatalı bir kod veya YKS sorusu için yapay zeka rehberliğini başlat.
2. **İlk mesaj kontrolü:** Yapay zeka yanıtında doğrudan nihai cevabın veya düzeltilmiş tam kodun verilmediğini; yönlendirici 1. kademe ipucu/soru sunulduğunu doğrula.
3. 2. ve 3. kademe ipuçlarını sırayla iste ve her kademenin görünür biçimde ilerlediğini doğrula.
4. **"Çözümü Göster"** butonuna tıkla ve yalnızca bu işlemden sonra tam çözümün/düzeltilmiş kodun açıldığını doğrula.

### Senaryo 5: Tekrar Sorusu ve Kronik Risk Puanı Düşüşü

1. Bir hata kategorisinin mevcut kronik risk puanını oku (gerekirse önce o kategoride bir hata ekleyerek risk puanının sıfırdan büyük olmasını sağla).
2. İlgili kategorideki bir tekrar sorusunu doğru olarak çöz ve sonucu gönder.
3. İlgili kategorinin kronik risk puanının azaldığını arayüzde doğrula.
4. Sayfayı yenile (`reload`) ve düşen risk puanının SQLite veritabanında kalıcı olduğunu doğrula.

## 4. Temizlik ve Doğrulama Raporu

1. Test amacıyla başlatılan geçici backend ve frontend süreçlerini sonlandır.
2. Sonuçları aşağıdaki biçimde raporla:
   - **Genel Durum:** `GEÇTİ` / `KALDI`
   - **Konsol ve Ağ Hataları:** `console.error` sayısı, `pageerror` sayısı, başarısız istek sayısı (`0` olmalı)
   - **Senaryo Sonuçları:** Backend/WAL/`sqlite-vec`/CORS + Senaryo 1–5 için tek tek `GEÇTİ` veya `KALDI`
   - **Başarısızlık Özeti (varsa):** Hangi adımda, hangi hata mesajı veya ağ yanıtıyla kaldığı.
