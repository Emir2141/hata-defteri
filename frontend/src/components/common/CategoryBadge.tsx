import React from 'react';

interface CategoryBadgeProps {
  category: string;
  size?: 'sm' | 'md';
}

const CATEGORY_STYLES: Record<string, string> = {
  // Üniversite / Kod Modu
  'Döngü Sınırı': 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  'İşaret Hatası': 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Sözdizimi: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  'Mantık/Algoritma': 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  // YKS Modu
  'İşlem Hatası': 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  'Formül Eksikliği': 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  'Soruyu Yanlış Okuma': 'border-pink-500/40 bg-pink-500/15 text-pink-300',
  'Kavram Yanılgısı': 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
};

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({ category, size = 'sm' }) => {
  const style =
    CATEGORY_STYLES[category] || 'border-slate-600 bg-slate-800 text-slate-200';
  const sizeClass =
    size === 'md' ? 'px-3 py-1 text-xs font-semibold' : 'px-2.5 py-0.5 text-[11px] font-medium';

  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full border ${style} ${sizeClass} whitespace-nowrap`}
    >
      {category}
    </span>
  );
};
