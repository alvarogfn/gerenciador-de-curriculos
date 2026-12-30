import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
import {
  acceptChunk,
  getChunks,
  goToNextChunk,
  goToPreviousChunk,
  rejectChunk,
  unifiedMergeView,
} from '@codemirror/merge';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { typst_lezer } from 'codemirror-lang-typst/lezer';
import { CheckCheck, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface InlineDiffControllerProps {
  onApplyFinal: (finalCode: string) => void;
  onCancel: () => void;
  originalCode: string;
  proposedCode: string;
}

/**
 * RF-6 & RF-11: Inline diff review built on @codemirror/merge unifiedMergeView
 * allowing per-hunk accept/reject, Accept All, and Discard without losing history.
 */
export function InlineDiffController({
  onApplyFinal,
  onCancel,
  originalCode,
  proposedCode,
}: InlineDiffControllerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const [chunkCount, setChunkCount] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: proposedCode,
      extensions: [
        lineNumbers(),
        history(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        typst_lezer(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.lineWrapping,
        unifiedMergeView({
          allowInlineDiffs: true,
          gutter: true,
          highlightChanges: true,
          mergeControls: true,
          original: originalCode,
        }),
        EditorView.updateListener.of((update) => {
          const info = getChunks(update.state);
          setChunkCount(info?.chunks.length ?? 0);
        }),
      ],
    });

    const view = new EditorView({
      parent: containerRef.current,
      state,
    });
    viewRef.current = view;
    setChunkCount(getChunks(view.state)?.chunks.length ?? 0);

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [originalCode, proposedCode]);

  const handleAcceptAll = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    // Accept chunks remaining in the merge view and apply final document
    let info = getChunks(view.state);
    let safety = 0;
    while (info && info.chunks.length > 0 && safety < 100) {
      const first = info.chunks[0];
      acceptChunk(view, first.fromB);
      info = getChunks(view.state);
      safety++;
    }
    onApplyFinal(view.state.doc.toString());
  }, [onApplyFinal]);

  const handleApplyCurrent = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    onApplyFinal(view.state.doc.toString());
  }, [onApplyFinal]);

  const handleRejectCurrent = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    const pos = view.state.selection.main.head;
    rejectChunk(view, pos);
  }, []);

  const handlePrevChunk = useCallback(() => {
    if (viewRef.current) {
      goToPreviousChunk(viewRef.current);
    }
  }, []);

  const handleNextChunk = useCallback(() => {
    if (viewRef.current) {
      goToNextChunk(viewRef.current);
    }
  }, []);

  return (
    <div className="flex h-full flex-col bg-white" data-testid="inline-diff-controller">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 bg-teal-50/80 px-3 py-2">
        <div className="text-xs font-medium text-teal-900">
          Revisão inline da proposta IA
          <span className="ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap bg-white text-teal-800 border border-teal-200">
            {chunkCount} alteração(ões) pendente(s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            aria-label="Alteração anterior"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 px-3 py-1.5 text-xs py-1 px-2"
            onClick={handlePrevChunk}
            type="button"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            aria-label="Próxima alteração"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 px-3 py-1.5 text-xs py-1 px-2"
            onClick={handleNextChunk}
            type="button"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 px-3 py-1.5 text-xs py-1 px-2"
            onClick={handleRejectCurrent}
            type="button"
          >
            Rejeitar trecho
          </button>
          <button
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 px-3 py-1.5 text-xs py-1 px-2"
            onClick={handleApplyCurrent}
            type="button"
          >
            Aplicar atual
          </button>
          <button
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 shadow-sm text-xs py-1 px-2.5"
            onClick={handleAcceptAll}
            type="button"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Aceitar Tudo
          </button>
          <button
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700 px-2.5 py-1.5 text-xs py-1 px-2 text-rose-700 hover:bg-rose-50"
            onClick={onCancel}
            type="button"
          >
            <X className="h-3.5 w-3.5" />
            Descartar
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden" ref={containerRef} />
    </div>
  );
}
