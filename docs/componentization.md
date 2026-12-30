# Componentização

## Uma responsabilidade por componente

Se um trecho de JSX possui responsabilidade visual ou funcional própria — card
de currículo/vaga, badge de status, cabeçalho de seção, painel de histórico,
diálogo de confirmação — ele vira um componente dedicado, em vez de permanecer
inline na rota.

## Inventário obrigatório antes de criar UI

Antes de escrever JSX novo:

1. Inspecione `src/components/ui/`, `src/components/layout/`,
   `src/libraries/<lib>/react/` e `src/features/<domínio>/` para reutilizar
   componentes existentes.
2. Inspecione o tema/configuração do UnoCSS para reutilizar tokens semânticos e
   pares claro/escuro existentes.
3. Verifique `package.json` para aproveitar bibliotecas já instaladas antes de
   reimplementar comportamento manualmente.

## Protocolo de ingestão de protótipos externos

HTML/CSS gerado por ferramentas externas de design ou prototipagem é apenas
referência visual e **nunca deve ser colado diretamente em rotas ou
componentes**:

1. Substitua hexadecimais e valores arbitrários (`bg-[#...]`, `p-[14px]`,
   `rounded-[12px]`) pela escala do tema e suporte claro/escuro.
2. Decomponha o layout em primitivos reutilizáveis antes de montar a rota.
3. Deduplique imediatamente padrões visuais repetidos em componentes com
   variantes tipadas.

## Limites de complexidade em rotas

Arquivos em `src/routes/` orquestram dados, navegação e layout macro (`flex`,
`grid`, `gap-*`, painéis redimensionáveis). Estilização visual granular pertence
aos componentes encapsulados. Blocos JSX extensos (> 25–30 linhas com
responsabilidade própria) ou padrões repetidos 2 ou mais vezes devem ser
extraídos sem fragmentar seções simples em micro-arquivos sem coesão.
