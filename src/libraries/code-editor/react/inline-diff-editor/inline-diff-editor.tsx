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
import { useEffect, useRef, useState } from 'react';

export interface InlineDiffControllerProps {
  originalCode: string;
  proposedCode: string;
  onApplyFinal: (finalCode: string) => void;
  onCancel: () => void;
}

/**
 * RF-6 & RF-11: Inline diff review built on @codemirror/merge unifiedMergeView
 * allowing per-hunk accept/reject, Accept All, and Discard without losing history.
 */
export function InlineDiffController({
  originalCode,
  proposedCode,
  onApplyFinal,
  onCancel,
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
          original: originalCode,
          highlightChanges: true,
          gutter: true,
          mergeControls: true,
          allowInlineDiffs: true,
        }),
        EditorView.updateListener.of((update) => {
          const info = getChunks(update.state);
          setChunkCount(info?.chunks.length ?? 0);
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });
    viewRef.current = view;
    setChunkCount(getChunks(view.state)?.chunks.length ?? 0);

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [originalCode, proposedCode]);

  const handleAcceptAll = () => {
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
  };

  const handleApplyCurrent = () => {
    const view = viewRef.current;
    if (!view) return;
    onApplyFinal(view.state.doc.toString());
  };

  const handleRejectCurrent = () => {
    const view = viewRef.current;
    if (!view) return;
    const pos = view.state.selection.main.head;
    rejectChunk(view, pos);
  };

  return (
    <div className="flex h-full flex-col bg-white" data-testid="inline-diff-controller">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 bg-teal-50/80 px-3 py-2">
        <div className="text-xs font-medium text-teal-900">
          Revisão inline da proposta IA
          <span className="ml-2 badge-base bg-white text-teal-800 border border-teal-200">
            {chunkCount} alteração(ões) pendente(s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className="btn-secondary text-xs py-1 px-2"
            onClick={() => viewRef.current && goToPreviousChunk(viewRef.current)}
            aria-label="Alteração anterior"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="btn-secondary text-xs py-1 px-2"
            onClick={() => viewRef.current && goToNextChunk(viewRef.current)}
            aria-label="Próxima alteração"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="btn-secondary text-xs py-1 px-2"
            onClick={handleRejectCurrent}
          >
            Rejeitar trecho
          </button>
          <button
            type="button"
            className="btn-secondary text-xs py-1 px-2"
            onClick={handleApplyCurrent}
          >
            Aplicar atual
          </button>
          <button
            type="button"
            className="btn-primary text-xs py-1 px-2.5"
            onClick={handleAcceptAll}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Aceitar Tudo
          </button>
          <button
            type="button"
            className="btn-ghost text-xs py-1 px-2 text-rose-700 hover:bg-rose-50"
            onClick={onCancel}
          >
            <X className="h-3.5 w-3.5" />
            Descartar
          </button>
        </div>
      </div>

      <div ref={containerRef} className="flex-1 overflow-hidden" />
    </div>
  );
}
