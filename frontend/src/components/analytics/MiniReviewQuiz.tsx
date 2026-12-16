import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  TrendingDown,
  Trophy,
  XCircle,
} from 'lucide-react';
import { submitMiniQuiz } from '../../api/client';
import {
  GenerateMiniQuizResponse,
  MiniQuizQuestion,
  SubmitMiniQuizResponse,
  YKS_CHOICES,
  YksChoice,
} from '../../types';
import { CategoryBadge } from '../common/CategoryBadge';
import { KatexRenderer } from '../common/KatexRenderer';

interface MiniReviewQuizProps {
  quiz: GenerateMiniQuizResponse;
  onQuizCompleted: () => void;
  onClose: () => void;
}

function getChoiceEntries(choices: MiniQuizQuestion['choices']): Array<[YksChoice, string]> {
  if (Array.isArray(choices)) {
    return choices.slice(0, 5).map((text, idx) => [YKS_CHOICES[idx], text]);
  }
  return YKS_CHOICES.filter((c) => choices[c] !== undefined).map((c) => [c, choices[c]]);
}

export const MiniReviewQuiz: React.FC<MiniReviewQuizProps> = ({
  quiz,
  onQuizCompleted,
  onClose,
}) => {
  const [answers, setAnswers] = useState<Record<string, YksChoice>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitMiniQuizResponse | null>(null);

  const totalQuestions = quiz.questions.length;
  const answeredCount = quiz.questions.filter(
    (q) => answers[String(q.question_id)] !== undefined
  ).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;

  const handleSelectChoice = (questionId: string | number, choice: YksChoice) => {
    if (result) return;
    setAnswers((prev) => ({
      ...prev,
      [String(questionId)]: choice,
    }));
  };

  const handleSubmit = async () => {
    if (!allAnswered) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        quiz_id: quiz.quiz_id,
        answers: quiz.questions.map((q) => ({
          question_id: q.question_id,
          selected_choice: answers[String(q.question_id)],
        })),
      };
      const res = await submitMiniQuiz(payload);
      setResult(res);
      onQuizCompleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mini test gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="flex min-w-0 flex-col gap-5">
        {/* Sonuç Özeti */}
        <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-slate-900 to-emerald-950/25 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white sm:text-xl">
                  Mini Tekrar Testi Tamamlandı!
                </h2>
                <p className="text-xs text-slate-300 sm:text-sm">
                  Başarı Oranı: <strong>%{Math.round(result.score_percent)}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Analiz Paneline Dön
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/30 bg-slate-950/70 p-3">
              <span className="text-[11px] text-slate-400">Doğru</span>
              <p className="text-xl font-bold text-emerald-400">{result.correct_count}</p>
            </div>
            <div className="rounded-xl border border-rose-500/30 bg-slate-950/70 p-3">
              <span className="text-[11px] text-slate-400">Yanlış</span>
              <p className="text-xl font-bold text-rose-400">{result.wrong_count}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:col-span-1">
              <span className="text-[11px] text-slate-400">Toplam Soru</span>
              <p className="text-xl font-bold text-white">{result.total_questions}</p>
            </div>
          </div>
        </div>

        {/* Kategori Risk Değişimleri (Önce -> Sonra) */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white sm:text-base">
            <TrendingDown className="h-4 w-4 text-emerald-400" />
            Kategori Bazlı Kronik Risk Değişimi
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.risk_updates.map((upd) => {
              const dropped = upd.after_risk < upd.before_risk;
              const delta = Math.round(upd.after_risk - upd.before_risk);
              return (
                <div
                  key={upd.category}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge category={upd.category} />
                    <span
                      className={`text-xs font-bold ${
                        dropped ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta} puan
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-sm font-semibold">
                    <span className="text-slate-400">{Math.round(upd.before_risk)}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    <span className={dropped ? 'text-emerald-400' : 'text-rose-400'}>
                      {Math.round(upd.after_risk)}
                    </span>
                    <span className="ml-auto text-xs font-normal text-slate-400">
                      {upd.correct_count}/{upd.total_count} doğru
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Soru Bazlı İnceleme */}
        <section className="flex flex-col gap-3">
          {result.results.map((item, idx) => (
            <div
              key={String(item.question_id)}
              className={`rounded-xl border p-4 ${
                item.is_correct
                  ? 'border-emerald-500/30 bg-emerald-950/10'
                  : 'border-rose-500/30 bg-rose-950/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {item.is_correct ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-400" />
                  )}
                  <span className="text-xs font-semibold text-white">Soru {idx + 1}</span>
                  <CategoryBadge category={item.category} />
                </div>
                <div className="text-xs text-slate-300">
                  Senin cevabın: <strong>{item.selected_choice}</strong> • Doğru:{' '}
                  <strong className="text-emerald-300">{item.correct_choice}</strong>
                </div>
              </div>
              {item.explanation && (
                <div className="mt-2 text-xs text-slate-300">
                  <KatexRenderer text={item.explanation} />
                </div>
              )}
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-white sm:text-lg">
            5 Soruluk Kronik Zayıflık Tekrar Testi
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            İlerleme: {answeredCount} / {totalQuestions} soru işaretlendi
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Vazgeç
        </button>
      </div>

      {/* Sorular */}
      {quiz.questions.map((q, idx) => {
        const selected = answers[String(q.question_id)];
        const choiceEntries = getChoiceEntries(q.choices);

        return (
          <div
            key={String(q.question_id)}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-indigo-300">
                Soru {idx + 1} / {totalQuestions}
              </span>
              <CategoryBadge category={q.category} />
            </div>

            <KatexRenderer text={q.question_text} className="text-sm sm:text-[15px]" />

            {q.code_snippet && (
              <pre className="mt-3 max-w-full overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-cyan-200">
                <code>{q.code_snippet}</code>
              </pre>
            )}

            <div className="mt-4 flex flex-col gap-2">
              {choiceEntries.map(([letter, label]) => {
                const isSelected = selected === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleSelectChoice(q.question_id, letter)}
                    className={`flex min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/15 text-white'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {letter}
                    </span>
                    <div className="min-w-0 flex-1 text-xs sm:text-sm">
                      <KatexRenderer text={label} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!allAnswered || submitting}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:from-emerald-500 hover:to-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        Testi Bitir ve Risk Puanlarını Güncelle ({answeredCount}/{totalQuestions})
      </button>
    </div>
  );
};
