import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Camera,
  Code2,
  HelpCircle,
  Play,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ShareInstallPanel } from './ShareInstallPanel';

interface TutorialGuideProps {
  onStartTour: () => void;
}

export const TutorialGuide: React.FC<TutorialGuideProps> = ({ onStartTour }) => {
  const { setActiveMode, setActiveTab } = useApp();

  const jumpTo = (tab: 'workspace' | 'analytics', mode?: 'code' | 'yks') => {
    if (mode) setActiveMode(mode);
    setActiveTab(tab);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Üst Karşılama Kartı */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/35 p-5 shadow-xl sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
              <BookOpen className="h-3.5 w-3.5" />
              Kullanıcı Öğreticisi &amp; Paylaşım Merkezi
            </span>
            <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">
              Hata Defteri’ne Hoş Geldin! 2 Dakikada Öğren
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Hata Defteri; çözdüğün ama yanlış yaptığın YKS veya Python kodlama sorularını
              biriktirip aynı hatayı bir daha yapmaman için tasarlanmış kişisel koçundur.
              Aşağıdaki 5 adımı takip ederek tüm özellikleri hemen kullanabilirsin.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onStartTour}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500"
            >
              <Play className="h-4 w-4" />
              1 Dakikalık Hızlı Turu Başlat
            </button>
            <button
              type="button"
              onClick={() => jumpTo('workspace')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              Çalışma Alanına Dön
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 5 Adımlı Sade Öğretici */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white sm:text-base">
          <Sparkles className="h-4 w-4 text-amber-400" />
          Adım Adım Nasıl Kullanılır?
        </h3>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {/* Adım 1 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-300">
                  1
                </span>
                Profil Seçimi &amp; İkili Mod
              </span>
              <UserCheck className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              Giriş ekranında şifresiz kendi profilini seç. Arkadaşların da kendi adıyla profil
              açabilir; herkesin kayıtları ve risk puanları ayrı kalır. Üst menüden{' '}
              <strong>Üniversite / Kod</strong> veya <strong>YKS (TYT - AYT)</strong> modunu
              istediğin zaman değiştirebilirsin.
            </p>
          </div>

          {/* Adım 2 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-xs font-bold text-emerald-300">
                  2
                </span>
                YKS Modu: Fotoğraf Çek &amp; Onayla
              </span>
              <Camera className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              Telefondan soru fotoğrafını yüklediğinde yapay zeka metni ve formülleri (KaTeX)
              çıkarıp <strong>&quot;Soruyu doğru mu okudum?&quot;</strong> kutusunu açar. Eksik bir
              yer varsa düzelt, yanlış yaptığın A–E şıkkını ve hata türünü seçip kaydet.
            </p>
            <button
              type="button"
              onClick={() => jumpTo('workspace', 'yks')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
            >
              YKS Modunu Dene <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Adım 3 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-xs font-bold text-cyan-300">
                  3
                </span>
                Kod Modu: Editör &amp; Tarayıcıda Python
              </span>
              <Code2 className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              Hatalı Python kodunu editöre yapıştır ve{' '}
              <strong>&quot;Kodu Tarayıcıda Test Et&quot;</strong> butonuna bas. Kodun sunucuya
              değil, tamamen kendi tarayıcındaki güvenli Python motorunda (Pyodide) çalışır.
              Aldığın hatayı kaydedip koça sor.
            </p>
            <button
              type="button"
              onClick={() => jumpTo('workspace', 'code')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              Kod Modunu Dene <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Adım 4 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/20 text-xs font-bold text-violet-300">
                  4
                </span>
                Sokratik 3 Kademeli İpucu
              </span>
              <Bot className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              Koç asla ilk mesajda cevabı söylemez; <strong>1/3 → 2/3 → 3/3</strong> şeklinde adım
              adım seni düşündürür. Ayrıca daha önce yaptığın benzer hataları da yanında listeler.
              Tam çözümü görmek istediğinde <strong>&quot;Çözümü Göster&quot;</strong> butonuna
              basman yeterli.
            </p>
          </div>
        </div>

        {/* Adım 5 Tam Genişlik */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-xs font-bold text-amber-300">
                5
              </span>
              Kronik Risk Puanı &amp; 5 Soruluk Mini Pekiştirme Testi
            </span>
            <BarChart3 className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
            Yaptığın her hata ilgili kategorinin risk puanını artırır (örneğin{' '}
            <em>Döngü Sınırı</em> veya <em>Formül Eksikliği</em>).{' '}
            <strong>Kronik Analiz</strong> sekmesinde en zayıf 3 konunu görürsün. Tek tıkla bu 3
            konudan oluşan <strong>5 soruluk mini testi</strong> çöz; doğru cevap verdikçe risk
            puanının kalıcı olarak düştüğünü izle!
          </p>
          <button
            type="button"
            onClick={() => jumpTo('analytics')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
          >
            Kronik Analiz Paneline Git <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Telefona İndir & Arkadaşla Paylaş */}
      <ShareInstallPanel />

      {/* Sık Sorulan Sorular */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white sm:text-base">
          <HelpCircle className="h-4 w-4 text-indigo-400" />
          Sık Sorulan Sorular
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-xs font-semibold text-white">
              Arkadaşımın hataları benimkilerle karışır mı?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Hayır. Her profil kendi kullanıcı kimliğiyle saklanır; hata geçmişi, benzer hata
              aramaları ve kronik risk puanları tamamen ayrıdır.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Yazdığım Python kodu bilgisayara zarar verir mi?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Hayır. Python kodları sunucuda değil, tarayıcının içindeki izole Pyodide (WebAssembly)
              alanında çalışır ve 5 saniyelik sonsuz döngü korumasına sahiptir.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-xs font-semibold text-white">
              Gemini API anahtarı olmadan da çalışır mı?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Evet. <code className="text-slate-200">GEMINI_API_KEY</code> tanımlı değilse akıllı
              yerel Sokratik koç ve soru havuzu otomatik devreye girer; tüm özellikler sorunsuz
              çalışır.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-xs font-semibold text-white">
              Telefonuma uygulama olarak nasıl indiririm?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Yukarıdaki QR kodu telefonunla okut; Android Chrome&apos;da{' '}
              <strong>&quot;Uygulamayı yükle&quot;</strong>, iPhone Safari&apos;de{' '}
              <strong>&quot;Paylaş → Ana Ekrana Ekle&quot;</strong> demen yeterli.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
