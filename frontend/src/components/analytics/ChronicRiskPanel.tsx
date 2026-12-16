import React, { useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Loader2,
  Play,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CategoryRiskItem } from '../../types';
import { CategoryBadge } from '../common/CategoryBadge';

interface ChronicRiskPanelProps {
  onStartQuiz: () => void;
  quizLoading?: boolean;
}

function getRiskBarColor(score: number): string {
  if (score >= 70) return 'from-rose-500 to-orange-500';
  if (score >= 40) return 'from-amber-500 to-yellow-400';
  return 'from-emerald-500 to-teal-400';
}

function getRiskTextColor(score: number): string {
  if (score >= 70) return 'text-rose-400';
  if (score >= 40) return 'text-amber-300';
  return 'text-emerald-400';
}

const RiskCard: React.FC<{ item: CategoryRiskItem; highlight?: boolean }> = ({
  item,
  highlight = false,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(item.risk_score)));

  return (
    <div
      className={`min-w-0 rounded-xl border p-3.5 transition ${
        highlight
          ? 'border-rose-500/40 bg-rose-950/15'
          : 'border-slate-800 bg-slate-950/70'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CategoryBadge category={item.category} size="md" />
        <span className={`text-sm font-bold tabular-nums ${getRiskTextColor(clamped)}`}>
          {clamped} / 100
        </span>
      </div>

      <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${getRiskBarColor(clamped)} transition-all duration-500`}
          style={{ width: `${clamped}%` }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          Hata: <strong className="text-slate-200">{item.mistake_count}</strong>
        </span>
        <span>
          Doğru Tekrar: <strong className="text-emerald-300">{item.correct_review_count}</strong>
        </span>
      </div>
    </div>
  );
};

export const ChronicRiskPanel: React.FC<ChronicRiskPanelProps> = ({
  onStartQuiz,
  quizLoading = false,
}) => {
  const { analytics, loadingAnalytics, refreshAnalytics } = useApp();

  useEffect(() => {
    void refreshAnalytics();
  }, [refreshAnalytics]);

  const weakestThree = analytics?.weakest_three ?? [];
  const weakestNames = new Set(weakestThree.map((w) => w.category));
  const otherCategories = (analytics?.categories ?? []).filter(
    (c) => !weakestNames.has(c.category)
  );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Üst Özet & Mini Test Başlatıcı */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/20 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white sm:text-xl">
              <Activity className="h-5 w-5 shrink-0 text-rose-400" />
              Kronik Hata Risk Analizi
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Tekrar sorularını doğru çözdükçe ilgili kategorinin risk puanı kalıcı olarak düşer.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshAnalytics()}
            disabled={loadingAnalytics}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingAnalytics ? 'animate-spin' : ''}`} />
            Yenile
          </button>
        </div>

        {/* İstatistik Kutucukları */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <span className="text-[11px] text-slate-400">Toplam Kayıtlı Hata</span>
            <p className="mt-0.5 text-xl font-bold text-white">
              {analytics?.total_mistakes ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <span className="text-[11px] text-slate-400">Ortalama Risk</span>
            <p className="mt-0.5 text-xl font-bold text-amber-300">
              {Math.round(analytics?.average_risk ?? 0)}
              <span className="text-xs font-normal text-slate-500"> / 100</span>
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3 sm:col-span-1">
            <span className="text-[11px] text-slate-400">Odak Alanı</span>
            <p className="mt-0.5 truncate text-sm font-semibold text-rose-300">
              {weakestThree[0]?.category || 'Henüz Veri Yok'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartQuiz}
          disabled={quizLoading}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-950/40 transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {quizLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          En Zayıf 3 Konudan 5 Soruluk Mini Test Başlat
        </button>
      </div>

      {/* En Zayıf 3 Kategori */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-rose-300 sm:text-base">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          En Zayıf 3 Kategori
        </h3>

        {loadingAnalytics && !analytics ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Risk verileri yükleniyor...
          </div>
        ) : weakestThree.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-xs text-slate-400">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            Henüz kronik risk verisi oluşmadı. Hata ekledikçe zayıf noktaların burada görünecek.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {weakestThree.map((item) => (
              <RiskCard key={`${item.mode}-${item.category}`} item={item} highlight />
            ))}
          </div>
        )}
      </section>

      {/* Diğer Kategoriler */}
      {otherCategories.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200 sm:text-base">
            <Award className="h-4 w-4 shrink-0 text-emerald-400" />
            Diğer Kategoriler
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {otherCategories.map((item) => (
              <RiskCard key={`${item.mode}-${item.category}`} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
