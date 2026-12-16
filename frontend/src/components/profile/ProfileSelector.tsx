import React, { useState } from 'react';
import { Code2, GraduationCap, HelpCircle, Loader2, Plus, Sparkles, UserCheck } from 'lucide-react';
import { AVATAR_COLORS, MODE_LABELS, StudyMode } from '../../constants/taxonomy';
import { useApp } from '../../context/AppContext';

interface ProfileSelectorProps {
  onOpenTour?: () => void;
}

export const ProfileSelector: React.FC<ProfileSelectorProps> = ({ onOpenTour }) => {
  const { users, loadingUsers, userError, selectUser, createProfile, refreshUsers } = useApp();

  const [name, setName] = useState('');
  const [defaultMode, setDefaultMode] = useState<StudyMode>('yks');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Lütfen bir profil adı girin.');
      return;
    }

    setCreating(true);
    setFormError(null);
    try {
      await createProfile({
        name: trimmed,
        default_mode: defaultMode,
        avatar_color: avatarColor,
      });
      setName('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Profil oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-3 py-6 sm:px-6 sm:py-10">
      {/* Karşılama Kartı */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 p-5 shadow-xl sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Hata Defteri&apos;ne Hoş Geldin
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Şifresiz profilini seç veya yeni bir profil oluştur. Aynı Wi-Fi ağındaki
              arkadaşların kendi profillerini açarak bağımsız çalışabilir.
            </p>
          </div>
        </div>
      </div>

      {/* Mevcut Profiller */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <UserCheck className="h-4 w-4 text-indigo-400" />
            Kayıtlı Profiller
          </h3>
          {userError && (
            <button
              type="button"
              onClick={() => void refreshUsers()}
              className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
            >
              Yenile
            </button>
          )}
        </div>

        {loadingUsers ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Profiller yükleniyor...
          </div>
        ) : userError ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
            {userError}
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-6 text-center text-sm text-slate-400">
            Henüz kayıtlı profil yok. Aşağıdan ilk profilini oluşturabilirsin.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {users.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => selectUser(user)}
                className="group flex min-w-0 items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-left transition hover:border-indigo-500/60 hover:bg-slate-900"
              >
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white shadow-md"
                  style={{ backgroundColor: user.avatar_color || '#6366f1' }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white group-hover:text-indigo-300">
                    {user.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                    {user.default_mode === 'code' ? (
                      <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                    ) : (
                      <GraduationCap className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                    <span className="truncate">
                      {MODE_LABELS[user.default_mode] || MODE_LABELS.yks}
                    </span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Yeni Profil Oluştur */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
          <Plus className="h-4 w-4 text-emerald-400" />
          Yeni Profil Oluştur
        </h3>

        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-xs font-medium text-slate-300">
              İsim / Takma Ad
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Emir, Zeynep, Masa-2..."
              maxLength={40}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Varsayılan Mod */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                Varsayılan Çalışma Modu
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDefaultMode('yks')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                    defaultMode === 'yks'
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <GraduationCap className="h-4 w-4 shrink-0" />
                  <span className="truncate">YKS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDefaultMode('code')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                    defaultMode === 'code'
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Code2 className="h-4 w-4 shrink-0" />
                  <span className="truncate">Üni / Kod</span>
                </button>
              </div>
            </div>

            {/* Avatar Rengi */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-300">Avatar Rengi</span>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    aria-label={`Renk ${color}`}
                    className={`h-8 w-8 rounded-full transition ${
                      avatarColor === color
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>

          {formError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={creating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Profili Oluştur ve Başla
          </button>
        </form>
      </section>

      {onOpenTour && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-3.5 sm:px-5">
          <div className="text-xs text-slate-300 sm:text-sm">
            <strong className="text-white">İlk kez mi kullanıyorsun?</strong> Uygulamanın nasıl
            çalıştığını ve telefonuna nasıl indireceğini 1 dakikada öğren.
          </div>
          <button
            type="button"
            onClick={onOpenTour}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            <HelpCircle className="h-4 w-4" />
            Öğretici Turu Aç
          </button>
        </div>
      )}
    </div>
  );
};
