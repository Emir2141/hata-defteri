import React from 'react';
import {
  BarChart3,
  BookOpen,
  Code2,
  Download,
  GraduationCap,
  HelpCircle,
  KeyRound,
  LogOut,
} from 'lucide-react';
import { MODE_LABELS, StudyMode } from '../../constants/taxonomy';
import { useApp } from '../../context/AppContext';
import { usePwaInstall } from '../../hooks/usePwaInstall';

interface HeaderProps {
  onOpenTour?: () => void;
  onOpenApiModal?: () => void;
  hasApiKey?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenTour,
  onOpenApiModal,
  hasApiKey = false,
}) => {
  const { activeUser, activeMode, setActiveMode, activeTab, setActiveTab, logoutProfile } =
    useApp();
  const { canInstall, promptInstall } = usePwaInstall();

  const handleModeChange = (mode: StudyMode) => {
    setActiveMode(mode);
    if (activeTab !== 'workspace') {
      setActiveTab('workspace');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        {/* Marka */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-500/20">
            HD
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
              Hata Defteri
            </h1>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Sokratik Öğrenme &amp; Kronik Risk Koçu
            </p>
          </div>
        </div>

        {/* Mod Seçici (Üniversite / Kod <-> YKS) */}
        {activeUser && (
          <div
            className="order-3 flex w-full items-center justify-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1 sm:order-2 sm:w-auto"
            role="group"
            aria-label="Çalışma Modu Seçimi"
          >
            <button
              type="button"
              onClick={() => handleModeChange('code')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:flex-initial sm:px-3 ${
                activeMode === 'code'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Code2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{MODE_LABELS.code}</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('yks')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:flex-initial sm:px-3 ${
                activeMode === 'yks'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{MODE_LABELS.yks}</span>
            </button>
          </div>
        )}

        {/* Giriş yapılmamışken "API Ekle", "Nasıl Kullanılır?" & Yükle */}
        {!activeUser && (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {onOpenApiModal && (
              <button
                type="button"
                onClick={onOpenApiModal}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
                  hasApiKey
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-indigo-500 hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                {hasApiKey ? 'API Aktif' : 'API Ekle'}
              </button>
            )}
            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <Download className="h-3.5 w-3.5" />
                Uygulamayı Yükle
              </button>
            )}
            {onOpenTour && (
              <button
                type="button"
                onClick={onOpenTour}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-indigo-500 hover:text-white"
              >
                <HelpCircle className="h-3.5 w-3.5 text-indigo-400" />
                Nasıl Kullanılır?
              </button>
            )}
          </div>
        )}

        {/* Sağ Kontrol: Sekmeler (Masaüstü) + Yükle + Aktif Profil */}
        {activeUser && (
          <div className="order-2 flex items-center gap-2 sm:order-3">
            <nav className="hidden items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1 md:flex">
              <button
                type="button"
                onClick={() => setActiveTab('workspace')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === 'workspace'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Çalışma Alanı
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === 'analytics'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Kronik Analiz
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === 'guide'
                    ? 'bg-indigo-600/25 text-indigo-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Rehber
              </button>
            </nav>

            {onOpenApiModal && (
              <button
                type="button"
                onClick={onOpenApiModal}
                title="Gemini API Anahtarını Ayarla"
                className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-semibold transition sm:px-2.5 ${
                  hasApiKey
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-indigo-500 hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{hasApiKey ? 'API Aktif' : 'API Ekle'}</span>
              </button>
            )}

            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                title="Uygulamayı Cihaza Yükle"
                className="hidden items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5" />
                Yükle
              </button>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 py-1 pl-2 pr-1.5">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: activeUser.avatar_color || '#6366f1' }}
              >
                {activeUser.name.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[90px] truncate text-xs font-medium text-slate-200 sm:max-w-[130px]">
                {activeUser.name}
              </span>
              <button
                type="button"
                onClick={logoutProfile}
                title="Profil Değiştir"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
