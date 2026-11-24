'use client';

import { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export function KatexHtml({
  html,
  className = 'prose max-w-none text-gray-800',
}: {
  html: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    el.querySelectorAll<HTMLElement>('span[data-latex]').forEach((node) => {
      const latex = node.getAttribute('data-latex') || '';
      const displayMode = node.getAttribute('data-display') === 'true';
      katex.render(latex, node, { throwOnError: false, displayMode });
    });
  }, [html]);

  return (
    <div
      ref={containerRef}
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}