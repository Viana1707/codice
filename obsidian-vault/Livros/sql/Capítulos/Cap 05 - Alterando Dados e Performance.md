---
type: codice-chapter
book: "SQL na Prática: Da Primeira Consulta à Performance"
book_slug: "sql"
topic: "SQL"
phase: "Domínio"
order: 5
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - sql
  - domínio
---

# Capítulo 5: Alterando Dados e Performance

> **Livro:** [[Livros/sql/00 - Roadmap.md|SQL na Prática: Da Primeira Consulta à Performance]] · **Fase:** Domínio · **Tempo estimado:** 18 min

**Objetivo:** Inserir, atualizar e apagar dados com segurança usando transações e acelerar consultas com índices e EXPLAIN.

**Pré-requisitos:** [[Cap 04 - Subconsultas, CTEs e Funções de Janela]]

**Conceitos conectados:** [[Transação]] · [[Índice B-Tree]] · [[ACID]] · [[Plano de Execução]]

---

## INSERT, UPDATE, DELETE e transações

> [!info] Essência
> Três comandos mudam dados:
> 
> - `INSERT INTO tabela (colunas) VALUES (...)` cria linhas
> - `UPDATE tabela SET coluna = valor WHERE ...` altera linhas
> - `DELETE FROM tabela WHERE ...` apaga linhas
> 
> UPDATE e DELETE sem WHERE afetam **a tabela inteira**. O hábito que evita desastres: antes, rode um `SELECT` com o mesmo WHERE e confira quais linhas serão atingidas.
> 
> Uma **transação** agrupa vários comandos num só bloco tudo-ou-nada: `BEGIN;` … `COMMIT;` grava tudo; `ROLLBACK;` desfaz tudo. É ela que garante que um pedido nunca fique gravado sem seus itens, ou que uma transferência não tire dinheiro de uma conta sem pôr na outra. Bancos relacionais prometem as propriedades ACID: atomicidade (tudo ou nada), consistência (regras respeitadas), isolamento (transações simultâneas não se atrapalham) e durabilidade (depois do COMMIT, não se perde).
> 
> Restrições como `NOT NULL`, `PRIMARY KEY` e `REFERENCES` fazem o banco recusar dados inválidos. Elas são sua primeira linha de defesa de qualidade de dados.

> [!tip] Como para uma criança — Rascunho a lápis
> Uma transação é escrever a lápis. Você pode fazer várias mudanças no caderno e, se algo der errado no meio, apaga tudo e o caderno volta como estava (ROLLBACK). Quando tudo está certo, passa a caneta por cima (COMMIT) e aí fica para sempre.

> [!example] Exemplo Técnico — Um pedido completo, tudo ou nada
> ```sql
> BEGIN;
> INSERT INTO pedidos (id, cliente_id, data, status)
>   VALUES (9, 6, '2024-07-10', 'enviado');
> INSERT INTO itens_pedido VALUES (9, 7, 2, 34.00);
> COMMIT;
> ```
>
> O pedido e o item entram juntos. Se o segundo INSERT falhasse, por exemplo por um produto inexistente, um ROLLBACK desfaria também o primeiro, e não ficaria um pedido vazio no banco. Fábio deixa de ser um cliente sem pedidos.

> [!example] Exercício SQL — Reajuste da papelaria
> Aumente em 10% o preço dos produtos da categoria Papelaria, arredondando o novo preço para 2 casas com ROUND. A conferência mostra id e preço de todos os produtos depois do seu comando.
>
> **Dica:** UPDATE ... SET preco = ROUND(preco * 1.10, 2) WHERE categoria = 'Papelaria'. Sem WHERE, todos os produtos sobem.

> [!success]- Solução — Reajuste da papelaria
> ```sql
> UPDATE produtos
> SET preco = ROUND(preco * 1.10, 2)
> WHERE categoria = 'Papelaria';
> ```

> [!example] Exercício SQL — Limpando o pedido cancelado
> Apague o pedido cancelado e os itens dele. Lembre que os itens apontam para o pedido. A conferência mostra quantos pedidos e itens sobraram.
>
> **Dica:** Primeiro os itens (com uma subconsulta nos pedidos cancelados), depois o pedido.

> [!success]- Solução — Limpando o pedido cancelado
> ```sql
> DELETE FROM itens_pedido
> WHERE pedido_id IN (SELECT id FROM pedidos WHERE status = 'cancelado');
> DELETE FROM pedidos
> WHERE status = 'cancelado';
> ```

> [!question]- Checkpoint de Compreensão: O que acontece com um `UPDATE produtos SET preco = 0;` e como se proteger?
> **Resposta-chave:** Sem WHERE, todos os produtos ficam com preço zero. Rode antes um SELECT com o mesmo WHERE e faça mudanças dentro de uma transação, que pode ser desfeita com ROLLBACK.

## Índices e o plano de execução

> [!info] Essência
> Sem índice, para achar os pedidos do cliente 3 o banco precisa ler a tabela inteira: um **scan**. Com um índice em `pedidos(cliente_id)`, ele desce uma árvore ordenada (B-tree) e chega direto às linhas: uma **busca** (search). Em um milhão de linhas a diferença é de um milhão de leituras para cerca de vinte passos.
> 
> ```
> CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id);
> ```
> 
> Para ver o que o banco decidiu fazer, peça o plano: `EXPLAIN QUERY PLAN SELECT ...` no SQLite, `EXPLAIN` (ou `EXPLAIN ANALYZE`) no PostgreSQL. Procure `SCAN` (leu tudo) versus `SEARCH ... USING INDEX` (usou o índice).
> 
> Índices não são de graça:
> 
> - ocupam espaço
> - deixam INSERT, UPDATE e DELETE mais lentos, porque cada índice precisa ser atualizado também
> - só ajudam se a consulta filtra, junta ou ordena pelas colunas indexadas, a partir da primeira coluna do índice
> 
> Bons candidatos: chaves estrangeiras usadas em JOIN e colunas muito usadas em WHERE. Chaves primárias já têm índice automaticamente. Envolver a coluna numa função (`WHERE lower(nome) = ...`) costuma impedir o uso do índice comum.

![[sql-5-2.svg]]
*Figura 5.1 — SCAN lê tudo; com um índice B-tree o banco desce a árvore até as linhas certas.*

> [!tip] Como para uma criança — O índice do livro
> Para achar "fotossíntese" num livro de 500 páginas você pode folhear página por página (scan) ou ir ao índice remissivo no final, que está em ordem alfabética e diz a página exata (search). Mas toda vez que o autor muda o livro, alguém tem que atualizar o índice também; por isso não se faz índice de todas as palavras.

> [!example] Exemplo Técnico — Vendo o plano mudar
> ```sql
> EXPLAIN QUERY PLAN
> SELECT * FROM pedidos WHERE cliente_id = 3;
> -- SCAN pedidos
> 
> CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id);
> 
> EXPLAIN QUERY PLAN
> SELECT * FROM pedidos WHERE cliente_id = 3;
> -- SEARCH pedidos USING INDEX idx_pedidos_cliente (cliente_id=?)
> ```
>
> Antes do índice o plano é SCAN: a tabela inteira é lida. Depois, o mesmo SELECT vira SEARCH usando o índice. Com 8 pedidos a diferença é invisível; com milhões, é a diferença entre milissegundos e segundos. Rode esses comandos no editor do exercício para ver o plano de verdade.

> [!example] Exercício SQL — Crie o índice certo
> A consulta mais frequente da loja busca os pedidos de um cliente (WHERE cliente_id = ?). Crie um índice que acelere essa busca, com o nome que quiser. A conferência lista as colunas indexadas na tabela pedidos.
>
> **Dica:** CREATE INDEX nome_do_indice ON pedidos(cliente_id);

> [!success]- Solução — Crie o índice certo
> ```sql
> CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id);
> ```

> [!question]- Checkpoint de Compreensão: Por que não criar índice em todas as colunas?
> **Resposta-chave:** Porque cada índice ocupa espaço e precisa ser atualizado em todo INSERT, UPDATE e DELETE; índices só valem para colunas usadas em filtros, junções e ordenações frequentes.

## Para se aprofundar

- [Use The Index, Luke!](https://use-the-index-luke.com/) — Markus Winand. Guia gratuito e completo sobre índices e performance de SQL para desenvolvedores.
- [EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html) — Documentação oficial do SQLite. Como ler SCAN, SEARCH e o uso de índices no plano do SQLite.
- [Transaction](https://www.sqlite.org/lang_transaction.html) — Documentação oficial do SQLite. BEGIN, COMMIT, ROLLBACK e os modos de transação.

---

## Caderno de Prática & Suas Notas Feynman

### Por que um índice acelera a leitura mas atrasa a escrita?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> O índice é uma cópia ordenada de algumas colunas com o endereço de cada linha. Para ler, seguir a ordem é muito mais rápido que olhar tudo. Para escrever, toda linha nova ou alterada precisa ser colocada também na posição certa de cada índice, como atualizar o índice remissivo sempre que o livro muda.

### Recordação Ativa

> [!question]- 1. O que garante uma transação e quando ela é indispensável?
> Que um grupo de comandos é aplicado por inteiro ou nada (COMMIT ou ROLLBACK). É indispensável quando várias mudanças só fazem sentido juntas, como um pedido e seus itens ou uma transferência entre contas.

> [!question]- 2. Como saber se uma consulta está usando um índice?
> Pedindo o plano de execução (EXPLAIN QUERY PLAN no SQLite, EXPLAIN no PostgreSQL) e verificando se aparece SEARCH USING INDEX em vez de SCAN.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
