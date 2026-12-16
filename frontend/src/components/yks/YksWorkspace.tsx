import React, { useState } from 'react';
import { Loader2, PenLine, Send, Tag } from 'lucide-react';
import { createMistake } from '../../api/client';
import { YKS_CATEGORIES, YksCategory } from '../../constants/taxonomy';
import { useApp } from '../../context/AppContext';
import type { MistakeDetail, OcrUploadResponse, YksChoice } from '../../types';
import { KatexRenderer } from '../common/KatexRenderer';
import { ChoiceSelector } from './ChoiceSelector';
import { OcrConfirmBox } from './OcrConfirmBox';
import { PhotoUploadCard } from './PhotoUploadCard';

interface YksWorkspaceProps {
  onMistakeCreated: (detail: MistakeDetail) => void;
}

export const YksWorkspace: React.FC<YksWorkspaceProps> = ({ onMistakeCreated }) => {
  const { refreshAnalytics } = useApp();

  const [questionText, setQuestionText] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [ocrBoxOpen, setOcrBoxOpen] = useState(false);
  const [ocrConfirmed, setOcrConfirmed] = useState(false);
  const [manualMode, setManualMode] = useState(false);

  const [wrongChoice, setWrongChoice] = useState<YksChoice | undefined>(undefined);
  const [correctChoice, setCorrectChoice] = useState<YksChoice | undefined>(undefined);
  const [category, setCategory] = useState<YksCategory>(YKS_CATEGORIES[0]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOcrSuccess = (result: OcrUploadResponse, _previewUrl: string) => {
    setQuestionText(result.extracted_text || '');
    setImageUrl(result.image_url);
    setOcrBoxOpen(true);
    setOcrConfirmed(false);
    setManualMode(false);
    setError(null);

    if (
      result.suggested_category &&
      (YKS_CATEGORIES as readonly string[]).includes(result.suggested_category)
    ) {
      setCategory(result.suggested_category as YksCategory);
    }
  };

  const handleSwitchToManual = () => {
    setManualMode(true);
    setOcrBoxOpen(false);
    setOcrConfirmed(true);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionText.trim();
    if (!trimmed) {
      setError('Lütfen soru metnini yükleyin veya elle yazın.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const detail = await createMistake({
        mode: 'yks',
        category,
        question_text: trimmed,
        image_url: imageUrl,
        user_wrong_choice: wrongChoice,
        correct_choice: correctChoice,
      });

      onMistakeCreated(detail);
      void refreshAnalytics();

      // Formu temizle
      setQuestionText('');
      setImageUrl(undefined);
      setOcrBoxOpen(false);
      setOcrConfirmed(false);
      setWrongChoice(undefined);
      setCorrectChoice(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata kaydı oluşturulamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-4">
      {/* 1. Fotoğraf Yükleme (OCR) */}
      <PhotoUploadCard
        onOcrSuccess={handleOcrSuccess}
        onSwitchToManual={handleSwitchToManual}
      />

      {/* 2. OCR Onay Kutusu (Fotoğraf sonrası) */}
      {ocrBoxOpen && (
        <OcrConfirmBox
          text={questionText}
          confirmed={ocrConfirmed}
          onChange={(val) => {
            setQuestionText(val);
            setOcrConfirmed(false);
          }}
          onConfirm={() => setOcrConfirmed(true)}
        />
      )}

      {/* 2b. Elle Yazma Alanı */}
      {manualMode && !ocrBoxOpen && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <PenLine className="h-4 w-4 text-indigo-400" />
              Soruyu Elle Yaz
            </h3>
            <span className="text-[11px] text-slate-400">LaTeX: $...$ veya $$...$$</span>
          </div>
          <textarea
            rows={4}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Örn: $\int_0^2 (3x^2 + 2)\,dx$ integralinin değeri kaçtır?"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
          />
          {questionText.trim() && (
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950 p-3">
              <p className="mb-1 text-[11px] font-medium text-slate-400">KaTeX Önizleme</p>
              <KatexRenderer text={questionText} className="text-sm" />
            </div>
          )}
        </div>
      )}

      {/* 3. A-E Şık Seçimi */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
        <ChoiceSelector
          wrongChoice={wrongChoice}
          correctChoice={correctChoice}
          onSelectWrong={setWrongChoice}
          onSelectCorrect={setCorrectChoice}
        />
      </div>

      {/* 4. Sabit 4 YKS Hata Kategorisi */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Tag className="h-4 w-4 text-amber-400" />
          Hata Kategorisi Seç
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {YKS_CATEGORIES.map((cat) => {
            const selected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${
                  selected
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 shadow-sm'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* 5. Kaydet & Sokratik Koçu Başlat */}
      <button
        type="submit"
        disabled={submitting || !questionText.trim()}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/40 transition hover:from-emerald-500 hover:to-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        Hata Defterine Kaydet &amp; Sokratik Koçu Başlat
      </button>
    </form>
  );
};
