'use client';

import * as React from 'react';
import { HelpCircle, X } from 'lucide-react';
import { idDictionary } from '@/lib/i18n/id';

type TermKey = keyof typeof idDictionary.glossary;

/**
 * Plain-language tooltip/popover explaining business terms (HPP, Margin, ROAS)
 * for non-technical MSME owners on mobile touchscreens and desktop.
 */
export function GlossaryTerm({ term, label }: { term: TermKey; label?: string }) {
  const [open, setOpen] = React.useState(false);
  const explanation = idDictionary.glossary[term];

  return (
    <span className="relative inline-flex items-center gap-1">
      <span>{label ?? term.toUpperCase()}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`Penjelasan ${term.toUpperCase()}`}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-2xl border border-emerald-200 bg-card p-3.5 text-left text-xs font-normal leading-relaxed text-foreground shadow-xl dark:border-emerald-800 sm:absolute sm:inset-x-auto sm:bottom-full sm:left-0 sm:mb-2 sm:w-64"
        >
          <span className="flex items-start justify-between gap-2">
            <span>{explanation}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup penjelasan"
              className="rounded-full p-0.5 text-muted-foreground hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * Mobile-friendly Bottom Sheet (dialog drawer on mobile, centered modal on desktop).
 */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[24px] border border-border bg-card p-5 shadow-2xl sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-muted sm:hidden" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
