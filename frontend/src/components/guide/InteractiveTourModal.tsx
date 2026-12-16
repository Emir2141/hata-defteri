import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  Camera,
  ChevronLeft,
  ChevronRight,
  Code2,
  QrCode,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface InteractiveTourModalProps {
  open: boolean;
  onClose: () => void;
  onGoToGuide?: () => void;
}

interface TourStep {
  badge: string;
  title: string;
  summary: string;
  bullets: string[];
  icon: React.ReactNode;
  accent: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    badge: 'Adım 1 / 5',
    title: 'Kendi Profilini Seç & Modunu Belirle',
    summary:
      'Şifre veya kayıt zahmeti yok. Girişte adını seç ya da yeni profil oluştur; arkadaşlarınla aynı bilgisayardan veya Wi-Fi’dan bağlansan bile herkesin defteri ayrı tutulur.',
    bullets: [
      'Üst çubuktan tek tıkla "Üniversite / Kod" veya "YKS (TYT - AYT)" moduna geç.',
      'Her profil kendi hata geçmişini ve kronik risk puanlarını bağımsız saklar.',
    ],
    icon: <Users className="h-6 w-6 text-indigo-300" />,
    accent: 'from-indigo-500/20 to-violet-500/10 border-indigo-500/30',
  },
  {
    badge: 'Adım 2 / 5',
    title: 'YKS’de Fotoğraf Çek, Kodda Tarayıcıda Çalıştır',
    summary:
      'Hangi moddaysan arayüz sana özel sadeleşir; YKS modunda kod editörü gizlenir, Kod modunda Python kodunu tarayıcıda güvenle test edersin.',
    bullets: [
      'YKS Modu: Telefondan soru fotoğrafı yükle, "Soruyu doğru mu okudum?" kutusunda KaTeX formülünü kontrol et ve A–E şıkkını seç.',
      'Kod Modu: Monaco Editör’e Python kodunu yaz, Pyodide (WASM) ile tarayıcı içinde anında çalıştırıp hatayı gör.',
    ],
    icon: (
      <div className="flex items-center gap-1.5">
        <Camera className="h-5 w-5 text-emerald-300" />
        <Code2 className="h-5 w-5 text-indigo-300" />
      </div>
    ),
    accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30',
  },
  {
    badge: 'Adım 3 / 5',
    title: 'Sokratik Koç: Önce Düşündürür, Sonra Çözümü Açar',
    summary:
      'Yapay zeka ilk mesajda asla direkt cevabı veya düzeltilmiş tam kodu vermez. Amacımız hatayı senin keşfetmeni sağlamak.',
    bullets: [
      '1/3 İlk İpucu: Hatanın olduğu bölgeye dikkat çeker.',
      '2/3 ve 3/3 İpuçları: Formüle veya algoritma mantığına yaklaştırır.',
      'Takılırsan istediğin an "Çözümü Göster" butonuna basıp tam çözümü açabilirsin.',
    ],
    icon: <Bot className="h-6 w-6 text-violet-300" />,
    accent: 'from-violet-500/20 to-fuchsia-500/10 border-violet-500/30',
  },
  {
    badge: 'Adım 4 / 5',
    title: 'Kronik Risk Paneli & 5 Soruluk Mini Test',
    summary:
      'Hata yaptığın kategorilerin risk puanı artar. "Kronik Analiz" sekmesi en zayıf 3 konunu otomatik tespit eder.',
    bullets: [
      'Tek tıkla en zayıf 3 konundan 5 soruluk mini pekiştirme testi başlat.',
      'Doğru çözdüğün her tekrar sorusunda o kategorinin risk puanı kalıcı olarak düşer.',
    ],
    icon: <BarChart3 className="h-6 w-6 text-amber-300" />,
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/30',
  },
  {
    badge: 'Adım 5 / 5',
    title: 'Telefonuna İndir & Arkadaşlarına Gönder',
    summary:
      'Hata Defteri bir PWA (web uygulaması) olarak çalışır; mağaza gerekmeden hem telefona hem PC’ye ikon olarak kurulur.',
    bullets: [
      '"Rehber" sekmesindeki QR kodu telefon kameranla okutup "Ana Ekrana Ekle" de.',
      'Arkadaşlarına ZIP paketini veya bulut/Wi-Fi bağlantısını gönder, birlikte çözün!',
    ],
    icon: <QrCode className="h-6 w-6 text-cyan-300" />,
    accent: 'from-cyan-500/20 to-indigo-500/10 border-cyan-500/30',
  },
];

export const InteractiveTourModal: React.FC<InteractiveTourModalProps> = ({
  open,
  onClose,
  onGoToGuide,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const current = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            {current.badge}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Turu kapat"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`mt-4 rounded-2xl border bg-gradient-to-br p-4 sm:p-5 ${current.accent}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-950/70">
              {current.icon}
            </div>
            <h2 id="tour-modal-title" className="text-base font-bold text-white sm:text-lg">
              {current.title}
            </h2>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-200 sm:text-sm">
            {current.summary}
          </p>
          <ul className="mt-3 space-y-2">
            {current.bullets.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 rounded-xl bg-slate-950/50 px-3 py-2 text-xs leading-relaxed text-slate-200"
              >
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Adım noktaları */}
        <div className="mt-4 flex items-center justify-center gap-1.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.badge}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Adım ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === stepIndex ? 'w-6 bg-indigo-500' : 'w-2 bg-slate-700 hover:bg-slate-600'
              }`}
            />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
          >
            Atla
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Geri
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                İleri
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {onGoToGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToGuide();
                    }}
                    className="rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                  >
                    Rehbere Git
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  Hadi Başlayalım!
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
