# Fluxo de Git

## Atualização com a main

A atualização da branch com a `main` é feita via `git rebase`. Não usar merge.

## Mensagens de commit

Padrão `type: description`, sem scope:

```text
feat: add snapshot backup before surgical edit
fix: discard stale typst compile results
docs: align architecture guidelines with local-first stack
```

Não use `type(scope): description`.

## PRs empilhadas

Quando um trabalho depender de outro ainda não mergeado, crie a branch seguinte
a partir da ponta da branch anterior e abra a PR com `base` apontando para a
branch pai:

- A PR filha contém apenas o que é novo nela.
- Se a PR pai mudar, faça rebase da filha.
- Quando a PR pai for mergeada, ajuste o `base` da filha para `main` e rode as
  verificações novamente.
- O merge sempre segue a ordem da pilha: primeiro o pai, depois os filhos.
