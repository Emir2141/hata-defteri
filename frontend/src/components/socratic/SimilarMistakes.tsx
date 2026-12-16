import React from 'react';
import { ArrowUpRight, GitCompare } from 'lucide-react';
import type { SimilarMistake } from '../../types';
import { CategoryBadge } from '../common/CategoryBadge';

interface SimilarMistakesProps {
  similarMistakes: SimilarMistake[];
  onSelectMistake: (mistakeId: number) => void;
}

function formatSimilarityLabel(item: SimilarMistake): string | null {
  if (typeof item.similarity === 'number') {
    const pct = Math.max(0, Math.min(100, Math.round(item.similarity * 100)));
    return `%${pct} benzer`;
  }
  if (typeof item.distance === 'number') {
    const pct = Math.max(0, Math.min(100, Math.round((1 - item.distance) * 100)));
    return `%${pct} benzer`;
  }
  return null;
}

export const SimilarMistakes: React.FC<SimilarMistakesProps> = ({
  similarMistakes,
  onSelectMistake,
}) => {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <GitCompare className="h-4 w-4 text-cyan-400" />
        <h3 className="text-sm font-bold text-white">
          Benzer Geçmiş Hatalar (sqlite-vec)
        </h3>
      </div>

      {similarMistakes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-400">
          Vektör veritabanında henüz benzer bir geçmiş hata eşleşmedi.
        </p>
      ) : (
        <div className="space-y-2">
          {similarMistakes.map((item) => {
            const simLabel = formatSimilarityLabel(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMistake(item.id)}
                className="group flex w-full items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-left transition hover:border-cyan-500/50 hover:bg-slate-900"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CategoryBadge category={item.category} />
                    {simLabel && (
                      <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
                        {simLabel}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs font-medium text-slate-200 group-hover:text-white">
                    {item.title || item.question_text}
                  </p>
                </div>
                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-cyan-300" />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
