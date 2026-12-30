# Estilização (UnoCSS `presetWind4` + Dark Mode)

## Motor e modo escuro

- O projeto usa **UnoCSS com `presetWind4`** e modo escuro via
  **`dark: 'class'`** controlado por `src/components/layout/ThemeToggle.tsx`
  (ao lado de `LanguageSwitcher.tsx`).
- Toda superfície, texto, borda e estado interativo deve suportar tema claro e
  escuro de forma consistente (tokens semânticos / CSS variables ou pares
  explícitos com `dark:`). Nunca assumir fundo branco ou texto preto fixo.

## Unidades e tokens

- **Unidade padrão:** `rem` e a escala do tema. Evite `px` diretos e valores
  arbitrários em colchetes (`bg-[#...]`, `text-[13px]`, `p-[18px]`).
- **Convenção de tokens customizados:** sempre em **kebab-case**
  (`surface-container`, `on-surface`, `primary-hover`), com `DEFAULT` reservado
  ao valor base de um grupo. Componentes consomem papéis semânticos, não
  namespaces específicos de componente.
- **Classes estáticas:** nunca monte nomes de classes dinamicamente (ex.:
  `` `bg-${status}` ``): o scanner estático do UnoCSS exige strings completas no
  código-fonte.

## Hierarquia e variantes (`cva` e `cx`)

1. **Tokens do tema:** cores semânticas, tipografia, espaçamentos, raios e
   movimento.
2. **Primitivos em `src/components/ui/`:** padrões semânticos que concentram
   HTML, acessibilidade, variantes (`variant`, `size`) e estados (`hover`,
   `focus`, `active`, `disabled`). Quando usar `cva`, declare `base`,
   `variants`, `compoundVariants` e `defaultVariants` em `styles.ts` colocalizado
   e use `cx` para compor classes auxiliares.
3. **Utilitários inline:** restritos a layout e posicionamento pontual no pai
   (`w-full`, `flex-1`, `mt-4`). Nunca repasse classes de cor/borda via
   `className` para sobrescrever a aparência interna de um primitivo.
4. **Responsividade:** a ordem das classes no atributo não garante precedência;
   ao mudar uma propriedade por breakpoint, declare o token na variante
   correspondente (`md:...`).
