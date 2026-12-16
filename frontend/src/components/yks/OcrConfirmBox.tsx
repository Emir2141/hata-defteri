import React from 'react';
import { CheckCircle2, Eye, Sparkles } from 'lucide-react';
import { KatexRenderer } from '../common/KatexRenderer';

interface OcrConfirmBoxProps {
  text: string;
  confirmed: boolean;
  onChange: (nextText: string) => void;
  onConfirm: () => void;
}

export const OcrConfirmBox: React.FC<OcrConfirmBoxProps> = ({
  text,
  confirmed,
  onChange,
  onConfirm,
}) => {
  return (
    <div className="rounded-2xl border border-emerald-500/40 bg-slate-900/90 p-4 shadow-lg shadow-emerald-950/20 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-300 sm:text-base">
          <Sparkles className="h-4 w-4 shrink-0" />
          Soruyu doğru mu okudum?
        </h3>
        {confirmed && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            Onaylandı
          </span>
        )}
      </div>

      {/* Üstte canlı KaTeX önizlemesi */}
      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
          <Eye className="h-3.5 w-3.5 text-indigo-400" />
          Canlı KaTeX Önizleme
        </div>
        {text.trim() ? (
          <KatexRenderer text={text} className="text-sm sm:text-[15px]" />
        ) : (
          <p className="text-xs italic text-slate-500">
            Önizleme için aşağıya soru metni veya $...$ LaTeX formülü girin.
          </p>
        )}
      </div>

      {/* Altta düzenlenebilir textarea */}
      <div className="mt-3">
        <label htmlFor="ocr-confirm-textarea" className="mb-1.5 block text-xs font-medium text-slate-300">
          Okunan Metni Düzenle (LaTeX için $...$ veya $$...$$ kullanabilirsin)
        </label>
        <textarea
          id="ocr-confirm-textarea"
          rows={4}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Örn: $x^2 - 5x + 6 = 0$ denkleminin kökleri toplamı kaçtır?"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-500"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={!text.trim()}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:w-auto ${
            confirmed
              ? 'border border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
              : 'bg-emerald-600 text-white hover:bg-emerald-500'
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Evet, Soruyu Onayla
        </button>
      </div>
    </div>
  );
};
