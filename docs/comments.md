# Comentários no Código

## Regra geral

Código deve se explicar pela própria estrutura, nomes de funções, schemas Zod e
componentes. **É proibido adicionar comentários narrativos explicando o que o
código faz, layout de grid/colunas, rotas ou passo a passo óbvio.**

## Quando JSDoc/TSDoc é permitido

Restrito a contratos públicos e invariantes críticos (`src/services/*`,
`src/db/*`, `src/utils/*`, `ITypstEngine`) — por exemplo: regra de invalidação
de cache por SHA-256, descarte de compilações obsoletas por `compileId` ou
migrações não destrutivas do Dexie.

- Descrever **contrato e invariantes** (`@param`, `@returns`, `@throws`), nunca
  narrar linhas internas da implementação.
- Atualizar ou remover o JSDoc no mesmo commit sempre que a assinatura mudar.
- **Nunca manter código comentado** no repositório (o Git preserva o histórico).

## Substitutos corretos

| Necessidade                                             | O que fazer no lugar do comentário                             |
| ------------------------------------------------------- | -------------------------------------------------------------- |
| Explicar um bloco de JSX                                | Extrair para componente nomeado.                               |
| Explicar uma condição ou cálculo complexo               | Extrair para função pura em `src/utils/` ou constante nomeada. |
| Documentar comportamento esperado e edge cases          | Escrever casos de teste descritivos em `*.spec.ts(x)`.         |
| Documentar contrato e invariantes de serviço/utilitário | Usar JSDoc conciso com `@param`, `@returns` e `@throws`.       |
