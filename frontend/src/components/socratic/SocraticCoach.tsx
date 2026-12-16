import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Eye,
  Lightbulb,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { requestSocraticHint, revealSolution } from '../../api/client';
import type { MistakeDetail } from '../../types';
import { CodeEditorPane } from '../code/CodeEditorPane';
import { CategoryBadge } from '../common/CategoryBadge';
import { KatexRenderer } from '../common/KatexRenderer';

interface SocraticCoachProps {
  mistake: MistakeDetail;
  onMistakeUpdated: (updated: MistakeDetail) => void;
}

export const SocraticCoach: React.FC<SocraticCoachProps> = ({
  mistake,
  onMistakeUpdated,
}) => {
  const [studentInput, setStudentInput] = useState('');
  const [loadingHint, setLoadingHint] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);

  const hints = mistake.hints ?? [];
  const currentLevel = mistake.hint_level ?? hints.length;
  const nextLevel = Math.min(3, currentLevel + 1);

  const handleRequestHint = async (attemptText?: string) => {
    setLoadingHint(true);
    setError(null);
    setSecurityWarning(null);
    try {
      const trimmed = attemptText?.trim();
      const res = await requestSocraticHint(mistake.id, trimmed || undefined);
      if (res.jailbreak_detected) {
        setSecurityWarning(
          'Doğrudan cevabı veya düzeltilmiş kodu paylaşamıyorum; Sokratik kural gereği adım adım yönlendiriyorum.'
        );
      }
      onMistakeUpdated({
        ...mistake,
        hint_level: res.level,
        hints: res.hints,
      });
      if (trimmed) {
        setStudentInput('');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'İpucu alınamadı.';
      if (msg.toLowerCase().includes('jailbreak') || msg.toLowerCase().includes('güvenlik')) {
        setSecurityWarning(msg);
      } else {
        setError(msg);
      }
    } finally {
      setLoadingHint(false);
    }
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleRequestHint(studentInput);
  };

  const handleRevealSolution = async () => {
    setRevealing(true);
    setError(null);
    try {
      const res = await revealSolution(mistake.id);
      onMistakeUpdated({
        ...mistake,
        solution_revealed: res.solution_revealed,
        solution_text: res.solution_text,
        solution_code: res.solution_code ?? mistake.solution_code,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Çözüm açılamadı.');
    } finally {
      setRevealing(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl sm:p-6">
      {/* Üst Bilgi */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
              <Bot className="h-3.5 w-3.5" />
              Sokratik Koç
            </span>
            <CategoryBadge category={mistake.category} />
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
              İpucu: {currentLevel}/3
            </span>
          </div>
          <h3 className="mt-2 truncate text-base font-bold text-white">
            {mistake.title || 'Kayıtlı Hata İncelemesi'}
          </h3>
        </div>
      </div>

      {/* Soru / Problem Özeti */}
      <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Soru / Problem
        </p>
        <KatexRenderer text={mistake.question_text} className="text-sm" />
        {mistake.image_url && (
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <img
              src={mistake.image_url}
              alt="Yüklenen soru görseli"
              className="max-h-56 w-full object-contain"
            />
          </div>
        )}
        {(mistake.user_wrong_choice || mistake.correct_choice) && (
          <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
            {mistake.user_wrong_choice && (
              <span className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 font-medium text-rose-300">
                İşaretlediğin Şık: {mistake.user_wrong_choice}
              </span>
            )}
            {mistake.correct_choice && (
              <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-300">
                Doğru Şık: {mistake.correct_choice}
              </span>
            )}
          </div>
        )}
        {mistake.code_snippet && (
          <div className="mt-3">
            <CodeEditorPane value={mistake.code_snippet} height="160px" readOnly />
          </div>
        )}
      </div>

      {/* Güvenlik / Jailbreak Uyarısı */}
      {securityWarning && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>{securityWarning}</p>
        </div>
      )}

      {/* 3 Kademeli İpucu Akışı */}
      <div className="space-y-3">
        {hints.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-4 text-center text-xs text-slate-400">
            Henüz ipucu istenmedi. Sokratik Koç doğrudan cevabı vermez; 3 kademeli
            yönlendirici sorularla çözümü kendin bulmanı sağlar.
          </div>
        ) : (
          hints.map((h, idx) => (
            <div
              key={`${h.level}-${idx}`}
              className="rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-3.5"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                  <Lightbulb className="h-3 w-3 text-amber-300" />
                  İpucu {h.level}/3
                </span>
                <CategoryBadge category={mistake.category} />
              </div>
              <KatexRenderer text={h.hint} className="text-sm text-slate-100" />
            </div>
          ))
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      {/* Öğrenci Yanıtı & İpucu İste */}
      {!mistake.solution_revealed && (
        <form onSubmit={handleSubmitAttempt} className="mt-4 space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={studentInput}
              onChange={(e) => setStudentInput(e.target.value)}
              placeholder="Düşünceni veya denemeni yaz (opsiyonel)..."
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={loadingHint}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingHint ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Yanıtla / İpucu İste
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {currentLevel < 3 ? (
              <button
                type="button"
                onClick={() => void handleRequestHint()}
                disabled={loadingHint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Sonraki İpucu ({nextLevel}/3)
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="text-xs text-slate-400">
                3/3 ipucu kademesinin tamamı açıldı.
              </span>
            )}

            <button
              type="button"
              onClick={() => void handleRevealSolution()}
              disabled={revealing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-60"
            >
              {revealing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              Çözümü Göster
            </button>
          </div>
        </form>
      )}

      {/* Tam Çözüm (Yalnızca solution_revealed === true ise gösterilir) */}
      {mistake.solution_revealed && (
        <div className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Eye className="h-4 w-4" />
            Tam Çözüm
          </div>
          {mistake.solution_text && (
            <KatexRenderer text={mistake.solution_text} className="text-sm text-slate-100" />
          )}
          {mistake.solution_code && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-medium text-emerald-300">Düzeltilmiş Kod:</p>
              <CodeEditorPane value={mistake.solution_code} height="180px" readOnly />
            </div>
          )}
        </div>
      )}
    </section>
  );
};
