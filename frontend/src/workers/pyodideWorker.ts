/// <reference lib="webworker" />

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';
const PYODIDE_MJS_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`;

interface PyodideInstance {
  setStdout: (options: { batched: (msg: string) => void }) => void;
  setStderr: (options: { batched: (msg: string) => void }) => void;
  runPythonAsync: (code: string) => Promise<unknown>;
}

interface RunMessage {
  id: number;
  code: string;
}

let pyodidePromise: Promise<PyodideInstance> | null = null;

async function getPyodide(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    self.postMessage({ type: 'status', status: 'loading' });
    pyodidePromise = (async () => {
      const pyodideModule = await import(/* @vite-ignore */ PYODIDE_MJS_URL);
      const instance: PyodideInstance = await pyodideModule.loadPyodide({
        indexURL: PYODIDE_INDEX_URL,
      });
      self.postMessage({ type: 'status', status: 'ready' });
      return instance;
    })();
  }
  return pyodidePromise;
}

self.onmessage = async (event: MessageEvent<RunMessage>) => {
  const { id, code } = event.data;
  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];
  const startedAt = performance.now();

  try {
    const pyodide = await getPyodide();

    pyodide.setStdout({
      batched: (text: string) => {
        stdoutLines.push(text);
      },
    });
    pyodide.setStderr({
      batched: (text: string) => {
        stderrLines.push(text);
      },
    });

    await pyodide.runPythonAsync(code);

    const durationMs = Math.round(performance.now() - startedAt);
    self.postMessage({
      id,
      ok: true,
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      durationMs,
    });
  } catch (err) {
    const durationMs = Math.round(performance.now() - startedAt);
    const errorMessage = err instanceof Error ? err.message : String(err);
    self.postMessage({
      id,
      ok: false,
      error: errorMessage,
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n') || errorMessage,
      durationMs,
    });
  }
};
