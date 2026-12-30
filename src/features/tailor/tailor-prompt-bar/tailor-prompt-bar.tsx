import { buttonStyles } from '@/components/ui/button/styles';
import { cx } from 'cva';
import { Loader2, Send } from 'lucide-react';

export interface TailorPromptBarProps {
  error: null | string;
  hasSelection: boolean;
  isLoading: boolean;
  onPromptChange: (value: string) => void;
  onSubmit: () => void;
  prompt: string;
}

export function TailorPromptBar({
  error,
  hasSelection,
  isLoading,
  onPromptChange,
  onSubmit,
  prompt,
}: TailorPromptBarProps) {
  return (
    <form
      className="border-t border-slate-200 bg-slate-50 px-3 py-2.5 space-y-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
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
          className="input-base text-xs py-1.5 resize-none flex-1"
          onChange={(e) => onPromptChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder="Ex: Destaque minha experiência com TypeScript e Web Workers nos bullets mais recentes…"
          rows={2}
          value={prompt}
        />
        <button
          className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-2 px-3 shrink-0')}
          disabled={isLoading || !prompt.trim()}
          type="submit"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Aplicar
        </button>
      </div>
    </form>
  );
}
