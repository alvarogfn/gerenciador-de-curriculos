# Estilização, Variantes e Ícones

## UnoCSS (`presetWind4`) e modo escuro

- Configurado em `uno.config.ts` com `presetWind4({ dark: 'class', preflights: { reset: true } })` e `content.pipeline.include` incluindo `'src/**/styles.ts'` (essencial para que variantes em arquivos `.ts` sejam emitidas no CSS de produção).
- Tokens semânticos de superfície definidos no tema (`surface-page`, `surface-preview` e variantes `dark`).
- Utilitários compartilhados de baixo nível (`ui-focus`, `input-base`) ficam em `shortcuts`.
- Prefira `rem` e tokens semânticos em `kebab-case`. Nunca monte nomes de classes dinamicamente.
- Toda superfície, texto e borda deve suportar modo claro e escuro coerentemente.

## Variantes visuais com `cva` e `cx` (`cva@1.0.0-beta.12`)

Componentes com variantes visuais definem suas classes em um arquivo `styles.ts` colocalizado usando a API de objeto único do **`cva@1.0.0-beta.12`**:

```ts
import { cva, type VariantProps } from 'cva';

export const buttonStyles = cva({
  base: 'inline-flex items-center justify-center rounded-lg ui-focus',
  defaultVariants: {
    size: 'md',
    variant: 'primary',
  },
  variants: {
    size: {
      md: 'px-3.5 py-2',
      sm: 'px-3 py-1.5 text-xs',
    },
    variant: {
      primary: 'bg-teal-700 text-white hover:bg-teal-800',
      secondary: 'bg-white text-slate-800 border border-slate-300',
    },
  },
});

export type ButtonVariantProps = VariantProps<typeof buttonStyles>;
```

Para mesclar o `className` externo (restrito a layout/posicionamento pelo pai) fora de variantes, use `cx`:

```tsx
import { cx } from 'cva';
import { buttonStyles } from './styles';

<button className={cx(buttonStyles({ size, variant }), className)} />;
```

Os primitivos base vivem em `src/components/ui/{button,badge,card}/`. Todos os shortcuts legados de UI (`btn-*`, `card-surface`, `badge-base`) foram removidos do `uno.config.ts`; bibliotecas em `src/libraries/` usam utilitários standalone para manter o DAG limpo.

## Ícones

- **Preset de ícones:** `@unocss/preset-icons` via `presetIcons({ prefix: 'i-' })` com a coleção **`@iconify-json/material-symbols`** (sempre com classes estáticas completas `i-material-symbols-<nome>`).
- **Ícones SVG customizados:** `src/icons/<nome>-icon.tsx` (um por arquivo, usando `currentColor`).
