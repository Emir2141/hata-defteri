import Editor from '@monaco-editor/react';

interface CodeEditorPaneProps {
  value: string;
  onChange?: (value: string) => void;
  height?: string;
  readOnly?: boolean;
  language?: string;
}

export function CodeEditorPane({
  value,
  onChange,
  height = '260px',
  readOnly = false,
  language = 'python',
}: CodeEditorPaneProps) {
  return (
    <div className="w-full overflow-hidden rounded-xl border border-slate-700/80 bg-[#1e1e1e] shadow-inner">
      <Editor
        height={height}
        theme="vs-dark"
        defaultLanguage={language}
        language={language}
        value={value}
        onChange={(val) => onChange?.(val ?? '')}
        loading={
          <div className="flex h-full items-center justify-center bg-slate-950 text-xs text-slate-400">
            Monaco Editör yükleniyor...
          </div>
        }
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          wordWrap: 'on',
          automaticLayout: true,
          scrollBeyondLastLine: false,
          readOnly,
          padding: { top: 12, bottom: 12 },
          lineNumbersMinChars: 3,
          tabSize: 4,
        }}
      />
    </div>
  );
}
