import React from 'react';
import { YKS_CHOICES, YksChoice } from '../../types';

interface ChoiceSelectorProps {
  wrongChoice: YksChoice | undefined;
  correctChoice: YksChoice | undefined;
  onSelectWrong: (choice: YksChoice | undefined) => void;
  onSelectCorrect: (choice: YksChoice | undefined) => void;
}

export const ChoiceSelector: React.FC<ChoiceSelectorProps> = ({
  wrongChoice,
  correctChoice,
  onSelectWrong,
  onSelectCorrect,
}) => {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {/* Kullanıcının işaretlediği yanlış şık */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
        <span className="mb-2 block text-xs font-medium text-slate-300">
          Senin İşaretlediğin Şık (Yanlış)
        </span>
        <div className="flex flex-wrap gap-2">
          {YKS_CHOICES.map((choice) => {
            const active = wrongChoice === choice;
            return (
              <button
                key={choice}
                type="button"
                onClick={() => onSelectWrong(active ? undefined : choice)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-bold transition ${
                  active
                    ? 'border-rose-500 bg-rose-500/20 text-rose-300 shadow-sm'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
      </div>

      {/* İsteğe bağlı doğru şık */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
        <span className="mb-2 block text-xs font-medium text-slate-300">
          Doğru Cevap Şıkkı <span className="text-slate-500">(İsteğe bağlı)</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {YKS_CHOICES.map((choice) => {
            const active = correctChoice === choice;
            return (
              <button
                key={choice}
                type="button"
                onClick={() => onSelectCorrect(active ? undefined : choice)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-bold transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 shadow-sm'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
