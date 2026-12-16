import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface KatexRendererProps {
  text: string;
  className?: string;
}

interface Segment {
  type: 'text' | 'inline' | 'block';
  content: string;
}

function parseMathSegments(input: string): Segment[] {
  if (!input) return [];
  const segments: Segment[] = [];
  // $$...$$ blok ifadeler öncelikli, ardından $...$ satır içi ifadeler
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: input.slice(lastIndex, match.index),
      });
    }

    if (match[1] !== undefined) {
      segments.push({
        type: 'block',
        content: match[1].trim(),
      });
    } else if (match[2] !== undefined) {
      segments.push({
        type: 'inline',
        content: match[2].trim(),
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: 'text',
      content: input.slice(lastIndex),
    });
  }

  return segments;
}

export const KatexRenderer: React.FC<KatexRendererProps> = ({ text, className = '' }) => {
  const segments = useMemo(() => parseMathSegments(text), [text]);

  if (!text) {
    return null;
  }

  return (
    <div className={`min-w-0 break-words leading-relaxed text-slate-100 ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return (
            <span key={idx} className="whitespace-pre-wrap">
              {seg.content}
            </span>
          );
        }

        const displayMode = seg.type === 'block';
        const html = katex.renderToString(seg.content, {
          displayMode,
          throwOnError: false,
          strict: false,
        });

        if (displayMode) {
          return (
            <div
              key={idx}
              className="my-2 max-w-full overflow-x-auto rounded-lg bg-slate-900/70 px-3 py-2"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        return (
          <span
            key={idx}
            className="inline-block max-w-full align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </div>
  );
};
