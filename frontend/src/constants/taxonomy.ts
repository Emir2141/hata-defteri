export const CODE_CATEGORIES = [
  'Döngü Sınırı',
  'İşaret Hatası',
  'Sözdizimi',
  'Mantık/Algoritma',
] as const;

export const YKS_CATEGORIES = [
  'İşlem Hatası',
  'Formül Eksikliği',
  'Soruyu Yanlış Okuma',
  'Kavram Yanılgısı',
] as const;

export type CodeCategory = (typeof CODE_CATEGORIES)[number];
export type YksCategory = (typeof YKS_CATEGORIES)[number];

export type StudyMode = 'code' | 'yks';

export const MODE_LABELS: Record<StudyMode, string> = {
  code: 'Üniversite / Kod',
  yks: 'YKS (TYT - AYT)',
};

export const AVATAR_COLORS = [
  '#6366f1', // indigo
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#8b5cf6', // violet
] as const;
