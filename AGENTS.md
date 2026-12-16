# Hata Defteri — Proje Kuralları ve Geliştirme Rehberi

Bu dosya, **Hata Defteri** projesinde çalışan tüm ajanlar ve geliştiriciler için bağlayıcı mimari, davranış ve doğrulama kurallarını tanımlar.

## 1. Proje Özeti ve Klasör Yapısı

- **Amaç:** Öğrencilerin kodlama ve YKS hatalarını kaydettiği, benzer hataları vektör aramasıyla eşleştirdiği, Sokratik yönlendirmeyle çözdüğü ve tekrar sorularıyla kronik zayıflıklarını azalttığı yerel ağ (LAN) destekli öğrenme uygulaması.
- **Arayüz Dili ve Tema:** Varsayılan arayüz dili Türkçe, varsayılan tema ise mobil uyumlu karanlık moddur (dark mode).
- **Standart Klasör Ayrımı:**
  - `backend/`: Python FastAPI sunucusu, SQLite + `sqlite-vec` veri katmanı ve API uç noktaları.
  - `frontend/`: React + Vite istemci uygulaması.
  - `.agents/skills/test-and-verify/SKILL.md`: Tarayıcı ve API otomatik doğrulama becerisi.

## 2. Backend Kuralları (`backend/`)

- **Çatı:** Python **FastAPI** (`uvicorn` ASGI sunucusu).
- **Veritabanı (SQLite WAL Modu):**
  - Açılan her SQLite bağlantısında mutlaka `PRAGMA journal_mode=WAL;`, `PRAGMA foreign_keys=ON;` ve eşzamanlı yazmalara karşı uygun bir `PRAGMA busy_timeout=5000;` (veya eşdeğeri) çalıştırılacaktır.
- **Vektör Arama (`sqlite-vec`):**
  - Benzer hata ve soru eşleştirmeleri için `sqlite-vec` eklentisi yüklenecek ve `vec0` sanal tabloları kullanılacaktır.
- **Yerel Ağ (Wi-Fi / LAN) ve CORS:**
  - Aynı Wi-Fi ağındaki telefonlardan ve diğer cihazlardan erişilebilmesi için backend sunucusu mutlaka `0.0.0.0` hostunda dinleyecektir (ör. `uvicorn app.main:app --host 0.0.0.0 --port 8000`).
  - CORS yapılandırması yerel ağdaki istemcilere açık olacak; telefondan veya farklı yerel IP/origin üzerinden gelen isteklere izin verilecektir.
  - İstemci tarafında API adresi `localhost` veya `127.0.0.1` olarak sabitlenmeyecek; dinamik `window.location.hostname` veya Vite proxy üzerinden yönlendirilecektir.

## 3. Frontend Kuralları (`frontend/`)

- **Çatı ve Ağ Erişimi:** **React** + **Vite** kullanılacak; geliştirme sunucusu yerel ağa açık olması için mutlaka `--host` bayrağıyla (`vite --host`) başlatılacaktır.
- **Tasarım ve Mobil Uyum:** **Tailwind CSS** ile mobil öncelikli (responsive), karanlık mod (dark mode) odaklı bir arayüz geliştirilecektir. Mobil ekranlarda (`390px` genişlik dahil) yatay taşma olmayacaktır.
- **Matematik Formülleri (KaTeX):** Satır içi (`$...$`) ve blok (`$$...$$`) LaTeX matematik formülleri **KaTeX** ile hatasız render edilecektir.
- **Kod Editörü (Monaco Editor):** Kod modundaki soru, hata ve çözüm alanları karanlık temalı **Monaco Editor** ile sunulacaktır.
- **Güvenli Python Çalıştırma (Pyodide WASM):**
  - Kullanıcıların yazdığı Python kodları **Pyodide (WebAssembly)** kullanılarak tamamen tarayıcı içinde güvenli ve izole biçimde çalıştırılacaktır.
  - Kullanıcı tarafından gönderilen Python kodu asla backend sunucusunda `exec()`, `eval()` veya `subprocess` ile çalıştırılmayacaktır.

## 4. Sokratik Öğretim Kuralı (Zorunlu)

- Yapay zeka ilk mesajda (ve ipucu kademeleri boyunca) **asla doğrudan doğru cevabı, sonucu veya düzeltilmiş tam kodu vermeyecektir**.
- Bunun yerine **3 kademeli yönlendirici ipucu** akışı uygulanacaktır:
  1. **1. Kademe İpucu:** Hatanın bulunduğu bölgeye veya temel kavrama dikkat çeken kısa yönlendirici soru.
  2. **2. Kademe İpucu:** İlgili kurala, formüle veya algoritma mantığına yaklaştıran daha belirgin ipucu/soru.
  3. **3. Kademe İpucu:** Çözüme bir adım kala kritik dönüşümü kullanıcının kendisinin bulmasını sağlayan son yönlendirme.
- Kullanıcı isterse arayüzdeki **"Çözümü Göster"** butonuna basarak tam çözümü ve/veya düzeltilmiş kodu açabilecektir. Bu buton tetiklenmeden tam çözüm kullanıcıya gösterilmeyecektir.

## 5. İkili Mod ve Çoklu Kullanıcı (Şifresiz Profil)

- **Çoklu Kullanıcı (Şifresiz Profil Seçimi):**
  - Giriş ekranında şifre gerektirmeyen basit bir profil seçimi ve yeni profil oluşturma akışı bulunacaktır.
  - Aynı yerel ağdaki arkadaşlar kendi profillerini açabilecek; her profilin hata kayıtları, çözüm geçmişi ve kronik risk puanları birbirinden bağımsız tutulacaktır.
- **İkili Mod Seçimi:**
  - Uygulama **"Üniversite / Kod"** ve **"YKS (TYT - AYT)"** olmak üzere iki ana çalışma modunu destekleyecek; kullanıcı profilden bağımsız olarak veya profil içinde modlar arasında geçiş yapabilecektir.

## 6. Sabit Hata Taksonomisi ve Kronik Risk Puanı

Hata kategorileri sabittir; backend veritabanı şeması, API doğrulamaları ve frontend sabitleri aşağıdaki birebir isimleri kullanmak zorundadır:

- **Üniversite / Kod Modu Kategorileri:**
  1. `Döngü Sınırı`
  2. `İşaret Hatası`
  3. `Sözdizimi`
  4. `Mantık/Algoritma`
- **YKS (TYT - AYT) Modu Kategorileri:**
  1. `İşlem Hatası`
  2. `Formül Eksikliği`
  3. `Soruyu Yanlış Okuma`
  4. `Kavram Yanılgısı`

- **Kronik Risk Puanı Mekanizması:**
  - Her kullanıcının her hata kategorisi için bir kronik risk puanı tutulur.
  - Yeni hata veya yanlış çözümde ilgili kategorinin risk puanı artar.
  - **Doğru çözülen tekrar sorularında ilgili kategorinin kronik risk puanı mutlaka düşer** (alt sınır `0` olacak şekilde ve veritabanında kalıcı olarak güncellenir).

## 7. Doğrulama Kuralı

- Uygulama geliştirildikçe ve her önemli değişiklikten sonra `.agents/skills/test-and-verify/SKILL.md` becerisindeki adımlar izlenerek backend, SQLite WAL/`sqlite-vec`, LAN/CORS ve tüm tarayıcı senaryoları sıfır konsol/ağ hatasıyla doğrulanmalıdır.
