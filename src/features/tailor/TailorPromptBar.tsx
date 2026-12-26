import { Loader2, Send } from 'lucide-react';

export interface TailorPromptBarProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  hasSelection: boolean;
  error: string | null;
}

export function TailorPromptBar({
  prompt,
  onPromptChange,
  onSubmit,
  isLoading,
  hasSelection,
  error,
}: TailorPromptBarProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="border-t border-slate-200 bg-slate-50 px-3 py-2.5 space-y-1.5"
    >
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>
          {hasSelection
            ? 'Editando trecho selecionado no editor'
            : 'Prompt LLM pontual — as alterações aparecem em diff inline para revisão'}
        </span>
      </div>
      {error && <p className="text-xs text-rose-700">{error}</p>}
      <div className="flex items-end gap-2">
        <textarea
          rows={2}
          className="input-base text-xs py-1.5 resize-none flex-1"
          placeholder="Ex: Destaque minha experiência com TypeScript e Web Workers nos bullets mais recentes…"
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              onSubmit();
            }
          }}
        />
        <button
          type="submit"
          className="btn-primary text-xs py-2 px-3 shrink-0"
          disabled={isLoading || !prompt.trim()}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Aplicar
        </button>
      </div>
    </form>
  );
}
