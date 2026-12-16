import { useCallback, useEffect, useRef, useState } from 'react';

export type PyodideStatus = 'idle' | 'loading' | 'ready' | 'running' | 'error';

export interface PyodideRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  durationMs: number | null;
  error?: string;
}

interface WorkerResponse {
  id?: number;
  type?: 'status';
  status?: PyodideStatus;
  ok?: boolean;
  stdout?: string;
  stderr?: string;
  durationMs?: number;
  error?: string;
}

const LOAD_TIMEOUT_MS = 45000;
const EXECUTION_TIMEOUT_MS = 5000;

export function usePyodide() {
  const [status, setStatus] = useState<PyodideStatus>('idle');
  const [stdout, setStdout] = useState<string>('');
  const [stderr, setStderr] = useState<string>('');
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const pyodideReadyRef = useRef<boolean>(false);
  const requestIdRef = useRef<number>(0);
  const pendingRef = useRef<{
    id: number;
    timer: ReturnType<typeof setTimeout>;
    resolve: (res: PyodideRunResult) => void;
  } | null>(null);

  const spawnWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
    }
    pyodideReadyRef.current = false;
    const worker = new Worker(
      new URL('../workers/pyodideWorker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data;

      if (data.type === 'status' && data.status) {
        if (data.status === 'ready' || data.status === 'running') {
          pyodideReadyRef.current = true;
        }
        setStatus((prev) => (prev === 'running' ? prev : data.status!));
        return;
      }

      if (typeof data.id === 'number' && pendingRef.current?.id === data.id) {
        const pending = pendingRef.current;
        clearTimeout(pending.timer);
        pendingRef.current = null;

        const out = data.stdout ?? '';
        const errOut = data.stderr ?? '';
        const dur = data.durationMs ?? null;

        setStdout(out);
        setStderr(errOut);
        setDurationMs(dur);

        if (data.ok) {
          setError(null);
          setStatus('ready');
          pending.resolve({
            ok: true,
            stdout: out,
            stderr: errOut,
            durationMs: dur,
          });
        } else {
          const msg = data.error || errOut || 'Python çalıştırma hatası';
          setError(msg);
          setStatus('error');
          pending.resolve({
            ok: false,
            stdout: out,
            stderr: errOut || msg,
            durationMs: dur,
            error: msg,
          });
        }
      }
    };

    worker.onerror = (err) => {
      const msg = err.message || 'Pyodide Worker hatası';
      setError(msg);
      setStderr(msg);
      setStatus('error');
      if (pendingRef.current) {
        const pending = pendingRef.current;
        clearTimeout(pending.timer);
        pendingRef.current = null;
        pending.resolve({
          ok: false,
          stdout: '',
          stderr: msg,
          durationMs: null,
          error: msg,
        });
      }
    };

    workerRef.current = worker;
    return worker;
  }, []);

  useEffect(() => {
    return () => {
      if (pendingRef.current) {
        clearTimeout(pendingRef.current.timer);
        pendingRef.current = null;
      }
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  const runCode = useCallback(
    (code: string): Promise<PyodideRunResult> => {
      if (pendingRef.current) {
        clearTimeout(pendingRef.current.timer);
        pendingRef.current = null;
        spawnWorker();
      }

      const worker = workerRef.current ?? spawnWorker();
      const id = ++requestIdRef.current;

      setStatus((prev) => (prev === 'idle' ? 'loading' : 'running'));
      setStdout('');
      setStderr('');
      setError(null);
      setDurationMs(null);

      const timeoutMs = pyodideReadyRef.current ? EXECUTION_TIMEOUT_MS : LOAD_TIMEOUT_MS;

      return new Promise<PyodideRunResult>((resolve) => {
        const timer = setTimeout(() => {
          if (pendingRef.current?.id === id) {
            pendingRef.current = null;
            worker.terminate();
            workerRef.current = null;
            spawnWorker();

            const timeoutMsg = pyodideReadyRef.current
              ? 'Sonsuz döngü veya zaman aşımı (5 sn)'
              : 'Pyodide WASM yükleme zaman aşımı (45 sn)';
            setError(timeoutMsg);
            setStderr(timeoutMsg);
            setDurationMs(timeoutMs);
            setStatus('error');

            resolve({
              ok: false,
              stdout: '',
              stderr: timeoutMsg,
              durationMs: timeoutMs,
              error: timeoutMsg,
            });
          }
        }, timeoutMs);

        pendingRef.current = { id, timer, resolve };
        worker.postMessage({ id, code });
      });
    },
    [spawnWorker]
  );

  const resetOutput = useCallback(() => {
    setStdout('');
    setStderr('');
    setError(null);
    setDurationMs(null);
    setStatus((prev) => (prev === 'error' ? 'ready' : prev));
  }, []);

  return {
    status,
    stdout,
    stderr,
    durationMs,
    error,
    runCode,
    resetOutput,
  };
}
