import { useCallback, useEffect, useState } from 'react';
import { BookMarked, Bot, Clock, HelpCircle, Loader2, Sparkles, X } from 'lucide-react';
import {
  generateMiniQuiz,
  getMistakeDetail,
  getMistakes,
  getStoredGeminiApiKey,
  hasCompletedApiSetup,
} from './api/client';
import { ChronicRiskPanel } from './components/analytics/ChronicRiskPanel';
import { MiniReviewQuiz } from './components/analytics/MiniReviewQuiz';
import { CodeWorkspace } from './components/code/CodeWorkspace';
import { CategoryBadge } from './components/common/CategoryBadge';
import { InteractiveTourModal } from './components/guide/InteractiveTourModal';
import { TutorialGuide } from './components/guide/TutorialGuide';
import { Header } from './components/layout/Header';
import { MobileTabBar } from './components/layout/MobileTabBar';
import { ApiKeySetupModal } from './components/onboarding/ApiKeySetupModal';
import { ProfileSelector } from './components/profile/ProfileSelector';
import { SimilarMistakes } from './components/socratic/SimilarMistakes';
import { SocraticCoach } from './components/socratic/SocraticCoach';
import { YksWorkspace } from './components/yks/YksWorkspace';
import { MODE_LABELS } from './constants/taxonomy';
import { useApp } from './context/AppContext';
import type { GenerateMiniQuizResponse, MistakeDetail, MistakeItem } from './types';

export function App() {
  const {
    activeUser,
    activeMode,
    activeTab,
    setActiveTab,
    selectedMistake,
    setSelectedMistake,
    refreshAnalytics,
  } = useApp();

  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [loadingMistakes, setLoadingMistakes] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [activeQuiz, setActiveQuiz] = useState<GenerateMiniQuizResponse | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => Boolean(getStoredGeminiApiKey()));
  const [apiModalOpen, setApiModalOpen] = useState<boolean>(
    () => !hasCompletedApiSetup() && !getStoredGeminiApiKey()
  );

  useEffect(() => {
    if (!activeUser) {
      setShowWelcomeBanner(false);
      return;
    }
    try {
      const key = `hata_defteri_welcome_dismissed_${activeUser.id}`;
      setShowWelcomeBanner(localStorage.getItem(key) !== '1');
    } catch {
      setShowWelcomeBanner(true);
    }
  }, [activeUser]);

  const dismissWelcomeBanner = () => {
    setShowWelcomeBanner(false);
    if (activeUser) {
      try {
        localStorage.setItem(`hata_defteri_welcome_dismissed_${activeUser.id}`, '1');
      } catch {
        // ignore
      }
    }
  };

  const fetchMistakes = useCallback(async () => {
    if (!activeUser) {
      setMistakes([]);
      return;
    }
    setLoadingMistakes(true);
    try {
      const list = await getMistakes({ mode: activeMode });
      setMistakes(list);
    } catch {
      // Liste alınamazsa mevcut durumu koru
    } finally {
      setLoadingMistakes(false);
    }
  }, [activeUser, activeMode]);

  useEffect(() => {
    void fetchMistakes();
  }, [fetchMistakes]);

  useEffect(() => {
    setActiveQuiz(null);
    setQuizError(null);
  }, [activeUser?.id, activeTab]);

  const handleMistakeCreated = (detail: MistakeDetail) => {
    setSelectedMistake(detail);
    setMistakes((prev) => [detail, ...prev.filter((m) => m.id !== detail.id)]);
  };

  const handleMistakeUpdated = (updated: MistakeDetail) => {
    setSelectedMistake(updated);
    setMistakes((prev) =>
      prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
    );
  };

  const handleSelectMistakeById = async (mistakeId: number) => {
    setLoadingDetail(true);
    try {
      const detail = await getMistakeDetail(mistakeId);
      setSelectedMistake(detail);
    } catch {
      // Detay yüklenemezse sessizce geç
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleStartQuiz = async () => {
    setQuizLoading(true);
    setQuizError(null);
    try {
      const quiz = await generateMiniQuiz(activeMode);
      setActiveQuiz(quiz);
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : 'Mini tekrar testi oluşturulamadı.'
      );
    } finally {
      setQuizLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-950 text-slate-100">
      <Header
        onOpenTour={() => setTourOpen(true)}
        onOpenApiModal={() => setApiModalOpen(true)}
        hasApiKey={hasApiKey}
      />

      {!activeUser ? (
        <main className="mx-auto w-full max-w-7xl">
          <ProfileSelector onOpenTour={() => setTourOpen(true)} />
        </main>
      ) : (
        <main className="mx-auto w-full max-w-7xl px-3 py-4 pb-24 sm:px-6 sm:py-6 md:pb-8">
          {showWelcomeBanner && activeTab !== 'guide' && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-500/30 bg-indigo-950/30 px-4 py-2.5 text-xs text-indigo-100">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-indigo-300" />
                <span>
                  <strong>Hoş geldin!</strong> Uygulamayı 1 dakikada öğrenmek ister misin?
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTourOpen(true)}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-500"
                >
                  Hızlı Tur
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('guide')}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/30 bg-slate-900/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 transition hover:bg-slate-800"
                >
                  <HelpCircle className="h-3 w-3" />
                  Rehber &amp; QR
                </button>
                <button
                  type="button"
                  onClick={dismissWelcomeBanner}
                  aria-label="Karşılama şeridini kapat"
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'guide' ? (
            <TutorialGuide onStartTour={() => setTourOpen(true)} />
          ) : activeTab === 'workspace' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Sol Sütun: Aktif Çalışma Modu + Geçmiş Hatalar */}
              <div className="min-w-0 space-y-6 lg:col-span-6">
                {activeMode === 'code' ? (
                  <CodeWorkspace onMistakeCreated={handleMistakeCreated} />
                ) : (
                  <YksWorkspace onMistakeCreated={handleMistakeCreated} />
                )}

                {/* Geçmiş Hatalar Listesi */}
                <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                      <BookMarked className="h-4 w-4 text-indigo-400" />
                      Geçmiş Hatalarım ({MODE_LABELS[activeMode]})
                    </h3>
                    <span className="text-xs text-slate-400">{mistakes.length} kayıt</span>
                  </div>

                  {loadingMistakes ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Hatalar yükleniyor...
                    </div>
                  ) : mistakes.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-4 text-center text-xs text-slate-400">
                      Bu modda henüz kayıtlı hata yok. Yukarıdan ilk hatanı ekleyebilirsin.
                    </p>
                  ) : (
                    <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                      {mistakes.map((item) => {
                        const isSelected = selectedMistake?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => void handleSelectMistakeById(item.id)}
                            className={`w-full rounded-xl border p-3 text-left transition ${
                              isSelected
                                ? 'border-indigo-500 bg-indigo-500/15'
                                : 'border-slate-800 bg-slate-950/75 hover:border-slate-700 hover:bg-slate-900'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <CategoryBadge category={item.category} />
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                <Clock className="h-3 w-3" />
                                {item.solution_revealed
                                  ? 'Çözüm Açık'
                                  : `İpucu ${item.hint_level}/3`}
                              </span>
                            </div>
                            <p className="mt-1.5 line-clamp-2 text-xs font-medium text-slate-200">
                              {item.title || item.question_text}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* Sağ Sütun: Sokratik Koç + Benzer Hatalar */}
              <div className="min-w-0 space-y-6 lg:col-span-6">
                {loadingDetail ? (
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-sm text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                    Hata detayı yükleniyor...
                  </div>
                ) : selectedMistake ? (
                  <>
                    <SocraticCoach
                      mistake={selectedMistake}
                      onMistakeUpdated={handleMistakeUpdated}
                    />
                    <SimilarMistakes
                      similarMistakes={selectedMistake.similar_mistakes ?? []}
                      onSelectMistake={(id) => void handleSelectMistakeById(id)}
                    />
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center sm:p-12">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                      <Bot className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-white">
                      Sokratik Koç Hazır
                    </h3>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
                      Sol taraftan yeni bir hata kaydet veya geçmiş hatalarından birini seç.
                      Sokratik Koç doğrudan cevabı vermeden 3 kademeli ipucuyla seni çözüme
                      ulaştıracak ve benzer hataları listeleyecek.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-4xl space-y-4">
              {quizError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                  {quizError}
                </div>
              )}
              {activeQuiz ? (
                <MiniReviewQuiz
                  quiz={activeQuiz}
                  onQuizCompleted={() => void refreshAnalytics()}
                  onClose={() => setActiveQuiz(null)}
                />
              ) : (
                <ChronicRiskPanel
                  onStartQuiz={() => void handleStartQuiz()}
                  quizLoading={quizLoading}
                />
              )}
            </div>
          )}
        </main>
      )}

      <MobileTabBar />
      <InteractiveTourModal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onGoToGuide={activeUser ? () => setActiveTab('guide') : undefined}
      />
      <ApiKeySetupModal
        open={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        onKeyChanged={() => setHasApiKey(Boolean(getStoredGeminiApiKey()))}
      />
    </div>
  );
}

export default App;
