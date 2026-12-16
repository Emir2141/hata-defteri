import React, { useState } from 'react';
import { Code2, Loader2, Play, Send, Sparkles } from 'lucide-react';
import { createMistake } from '../../api/client';
import { CODE_CATEGORIES, CodeCategory } from '../../constants/taxonomy';
import { useApp } from '../../context/AppContext';
import { usePyodide } from '../../hooks/usePyodide';
import type { MistakeDetail } from '../../types';
import { CodeEditorPane } from './CodeEditorPane';
import { PyodideConsole } from './PyodideConsole';

interface CodeWorkspaceProps {
  onMistakeCreated: (detail: MistakeDetail) => void;
}

const DEFAULT_PYTHON_SNIPPET = `def toplam_hesapla(sayilar):
    toplam = 0
    # Örnek: Döngü sınırını kontrol et
    for i in range(1, len(sayilar)):
        toplam += sayilar[i]
    return toplam

print(toplam_hesapla([10, 20, 30]))
`;

export const CodeWorkspace: React.FC<CodeWorkspaceProps> = ({ onMistakeCreated }) => {
  const { refreshAnalytics } = useApp();
  const { status, stdout, stderr, durationMs, error: pyError, runCode } = usePyodide();

  const [title, setTitle] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [category, setCategory] = useState<CodeCategory>(CODE_CATEGORIES[0]);
  const [codeSnippet, setCodeSnippet] = useState(DEFAULT_PYTHON_SNIPPET);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleTestInBrowser = async () => {
    if (!codeSnippet.trim()) return;
    await runCode(codeSnippet);
  };

  const handleSaveMistake = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuestion = questionText.trim();
    if (!trimmedQuestion) {
      setFormError('Lütfen problem açıklamasını veya karşılaştığın hatayı yaz.');
      return;
    }
    if (!codeSnippet.trim()) {
      setFormError('Lütfen analiz edilecek Python kodunu gir.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const execOut = [stdout, stderr, pyError].filter(Boolean).join('\n').trim();
      const detail = await createMistake({
        mode: 'code',
        category,
        title: title.trim() || undefined,
        question_text: trimmedQuestion,
        code_snippet: codeSnippet,
        user_answer_code: codeSnippet,
        expected_output: execOut || undefined,
      });
      onMistakeCreated(detail);
      void refreshAnalytics();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Hata kaydedilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-xl sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <Code2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Üniversite / Kod Çalışma Alanı
            </h2>
            <p className="text-xs text-slate-400">
              Kodunu tarayıcıda (Pyodide WASM) güvenle test et ve Sokratik koçla hatanı çöz.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSaveMistake} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="code-title" className="mb-1.5 block text-xs font-medium text-slate-300">
              Başlık (Opsiyonel)
            </label>
            <input
              id="code-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Liste toplamı ilk elemanı atlıyor"
              maxLength={120}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="code-category"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Hata Kategorisi
            </label>
            <select
              id="code-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CodeCategory)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none transition focus:border-indigo-500"
            >
              {CODE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="code-problem"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Problem Açıklaması / Beklenen Davranış
          </label>
          <textarea
            id="code-problem"
            rows={3}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Fonksiyonun ne yapması gerekiyordu, hangi çıktıyı veya hatayı aldın?"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
          />
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">Python Kodu (Monaco Editor)</span>
            <button
              type="button"
              onClick={() => void handleTestInBrowser()}
              disabled={status === 'running' || status === 'loading'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === 'running' || status === 'loading' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Kodu Tarayıcıda Test Et (Pyodide)
            </button>
          </div>
          <CodeEditorPane value={codeSnippet} onChange={setCodeSnippet} height="250px" />
        </div>

        <PyodideConsole
          status={status}
          stdout={stdout}
          stderr={stderr}
          durationMs={durationMs}
          error={pyError}
        />

        {formError && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>Hata Defterine Kaydet &amp; Sokratik Koçu Başlat</span>
          <Send className="h-3.5 w-3.5 opacity-80" />
        </button>
      </form>
    </section>
  );
};
