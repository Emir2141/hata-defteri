import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getStoredGeminiApiKey,
  markApiSetupCompleted,
  setStoredGeminiApiKey,
} from '../../api/client';

interface ApiKeySetupModalProps {
  open: boolean;
  onClose: () => void;
  onKeyChanged: () => void;
}

const GOOGLE_AI_STUDIO_URL = 'https://aistudio.google.com/apikey';

export const ApiKeySetupModal: React.FC<ApiKeySetupModalProps> = ({
  open,
  onClose,
  onKeyChanged,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasExistingKey, setHasExistingKey] = useState(false);

  useEffect(() => {
    if (!open) return;
    const existing = getStoredGeminiApiKey();
    setApiKeyInput(existing);
    setHasExistingKey(Boolean(existing));
    setShowKey(false);
    setError(null);
  }, [open]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      setError('Lütfen bir API anahtarı yapıştır veya "Normal Devam Et" butonunu kullan.');
      return;
    }
    setStoredGeminiApiKey(trimmed);
    onKeyChanged();
    onClose();
  };

  const handleSkip = () => {
    markApiSetupCompleted();
    onClose();
  };

  const handleRemove = () => {
    setStoredGeminiApiKey('');
    setApiKeyInput('');
    setHasExistingKey(false);
    onKeyChanged();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-setup-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 id="api-setup-title" className="text-base font-bold text-white sm:text-lg">
                Kendi Gemini API Anahtarını Ekle
              </h2>
              <p className="text-xs text-indigo-300">İsteğe Bağlı · 30 Saniyede Ücretsiz</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            aria-label="Kapat ve normal devam et"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Ne işe yarar? */}
        <div className="mt-4 rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-3.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-white">
            <Sparkles className="h-4 w-4 text-amber-300" />
            Anahtar eklersen ne değişir?
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Çektiğin YKS soru fotoğraflarını yapay zeka <strong>gerçekten okuyup</strong>{' '}
            formüle çevirir, koduna ve soruna özel ipuçları üretir.{' '}
            <strong className="text-emerald-300">
              İstemezsen anahtar girmeden de normal modda ücretsiz kullanabilirsin!
            </strong>
          </p>
        </div>

        {/* 3 Adımda Nasıl Alınır? */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
          <p className="text-xs font-semibold text-white">Ücretsiz Anahtar Nasıl Alınır?</p>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-relaxed text-slate-300">
            <li>Aşağıdaki butona basıp Google hesabınla giriş yap.</li>
            <li>
              <strong>&quot;Create API key&quot;</strong> butonuna basıp çıkan anahtarı kopyala.
            </li>
            <li>Aşağıdaki kutuya yapıştır ve <strong>Kaydet</strong> de.</li>
          </ol>

          <a
            href={GOOGLE_AI_STUDIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-600/20 px-4 py-2.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-600/30"
          >
            <ExternalLink className="h-4 w-4" />
            Ücretsiz API Anahtarı Al (Google AI Studio)
          </a>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label htmlFor="gemini-api-key-input" className="mb-1.5 block text-xs font-medium text-slate-300">
              Gemini API Anahtarın
            </label>
            <div className="relative flex items-center">
              <input
                id="gemini-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setError(null);
                }}
                placeholder="AIza..."
                autoComplete="off"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-3.5 pr-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                aria-label={showKey ? 'Anahtarı gizle' : 'Anahtarı göster'}
                className="absolute right-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-200"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>
              Anahtarın yalnızca kendi tarayıcında/telefonunda saklanır; sunucu veritabanına
              kaydedilmez.
            </span>
          </p>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Kaydet ve Başla
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              İstemiyorum, Normal Devam Et
            </button>
          </div>

          {hasExistingKey && (
            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Kayıtlı Anahtarı Kaldır (Normal Moda Dön)
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
