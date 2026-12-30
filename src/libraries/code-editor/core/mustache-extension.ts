import { type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { type Extension } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
} from '@codemirror/view';

export interface MustachePlaceholder {
  readonly detail?: string;
  readonly key: string;
}

const MUSTACHE_TOKEN_REGEX = /\{\{\s*[#/]?\s*([a-zA-Z0-9_]+)\s*\}\}/g;

const knownMark = Decoration.mark({ class: 'cm-mustache-token' });
const unknownMark = Decoration.mark({ class: 'cm-mustache-unknown' });

const mustacheTheme = EditorView.baseTheme({
  '.cm-mustache-token': {
    backgroundColor: '#ccfbf1',
    border: '1px solid #99f6e4',
    borderRadius: '4px',
    color: '#0f766e',
    fontWeight: '600',
    padding: '0 2px',
  },
  '.cm-mustache-unknown': {
    backgroundColor: '#fef3c7',
    border: '1px solid #fcd34d',
    borderRadius: '4px',
    color: '#92400e',
    fontWeight: '600',
    padding: '0 2px',
    textDecoration: 'wavy underline #d97706',
  },
  '&dark .cm-mustache-token': {
    backgroundColor: 'rgba(13, 148, 136, 0.25)',
    borderColor: 'rgba(45, 212, 191, 0.4)',
    color: '#5eead4',
  },
  '&dark .cm-mustache-unknown': {
    backgroundColor: 'rgba(217, 119, 6, 0.25)',
    borderColor: 'rgba(251, 191, 36, 0.45)',
    color: '#fcd34d',
  },
});

function createMustacheHighlightPlugin(allowedKeys: ReadonlySet<string>): Extension {
  const decorator = new MatchDecorator({
    decoration: (match) => {
      const key = match[1] ?? '';
      return allowedKeys.has(key) ? knownMark : unknownMark;
    },
    regexp: MUSTACHE_TOKEN_REGEX,
  });

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = decorator.createDeco(view);
      }

      update(update: ViewUpdate): void {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = decorator.updateDeco(update, this.decorations);
        }
      }
    },
    {
      decorations: (plugin) => plugin.decorations,
    },
  );
}

/**
 * Creates a completion source that suggests mustache placeholder tokens when typing `{{`.
 */
export function createMustacheCompletionSource(
  placeholders: readonly MustachePlaceholder[],
): (context: CompletionContext) => CompletionResult | null {
  return (context) => {
    const match = context.matchBefore(/\{\{\s*[a-zA-Z0-9_]*/);
    if (!match) return null;
    if (match.from === match.to && !context.explicit) return null;

    return {
      from: match.from,
      options: placeholders.map((item) => ({
        apply: `{{${item.key}}}`,
        detail: item.detail,
        label: `{{${item.key}}}`,
        type: 'variable',
      })),
    };
  };
}

/**
 * Builds CodeMirror 6 extensions providing custom syntax highlighting and styling
 * for double-mustache (`{{key}}`) placeholders.
 */
export function createMustacheHighlightExtension(
  placeholders: readonly MustachePlaceholder[],
): Extension {
  const allowedKeys = new Set(placeholders.map((p) => p.key));
  return [mustacheTheme, createMustacheHighlightPlugin(allowedKeys)];
}
