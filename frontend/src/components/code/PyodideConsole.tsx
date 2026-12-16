import type { PyodideStatus } from '../../hooks/usePyodide';

interface PyodideConsoleProps {
  status: PyodideStatus;
  stdout: string;
  stderr: string;
  durationMs: number | null;
  error: string | null;
}

const STATUS_BADGE: Record<PyodideStatus, { label: string; cls: string }> = {
  idle: {
    label: 'Hazır (WASM)',
    cls: 'bg-slate-800 text-slate-300 border-slate-700',
  },
  loading: {
    label: 'Pyodide Yükleniyor...',
    cls: 'bg-amber-950/70 text-amber-300 border-amber-700/60 animate-pulse',
  },
  ready: {
    label: 'Tamamlandı',
    cls: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60',
  },
  running: {
    label: 'Çalıştırılıyor...',
    cls: 'bg-sky-950/70 text-sky-300 border-sky-700/60 animate-pulse',
  },
  error: {
    label: 'Hata',
    cls: 'bg-rose-950/70 text-rose-300 border-rose-700/60',
  },
};

export function PyodideConsole({
  status,
  stdout,
  stderr,
  durationMs,
  error,
}: PyodideConsoleProps) {
  const badge = STATUS_BADGE[status];
  const hasOutput = Boolean(stdout || stderr || error);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 text-slate-200 shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-semibold tracking-wide text-slate-300">
            Tarayıcı Python Konsolu (Pyodide WASM)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {durationMs !== null && (
            <span className="font-mono text-[11px] text-slate-400">
              {durationMs} ms
            </span>
          )}
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}
          >
            {badge.label}
          </span>
        </div>
      </div>

      <div className="max-h-48 min-h-[84px] overflow-auto p-3 font-mono text-xs leading-relaxed">
        {!hasOutput && status === 'idle' && (
          <p className="text-slate-500">
            Kodu sunucuya göndermeden tarayıcı içinde güvenle çalıştırmak için
            &ldquo;Kodu Tarayıcıda Test Et (Pyodide)&rdquo; butonuna tıklayın.
          </p>
        )}
        {!hasOutput && (status === 'loading' || status === 'running') && (
          <p className="text-sky-400">
            {status === 'loading'
              ? 'Pyodide WASM çalışma zamanı indiriliyor ve başlatılıyor...'
              : 'Python kodu Web Worker içinde çalıştırılıyor...'}
          </p>
        )}
        {stdout && (
          <pre className="whitespace-pre-wrap break-words text-emerald-300">
            {stdout}
          </pre>
        )}
        {(stderr || error) && (
          <pre className="mt-1 whitespace-pre-wrap break-words text-rose-400">
            {stderr || error}
          </pre>
        )}
        {status === 'ready' && !stdout && !stderr && !error && (
          <p className="text-slate-400">
            Kod hatasız çalıştı (çıktı üretilmedi).
          </p>
        )}
      </div>
    </div>
  );
}
