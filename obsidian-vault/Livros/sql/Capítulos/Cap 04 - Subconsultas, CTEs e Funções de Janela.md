---
type: codice-chapter
book: "SQL na Prática: Da Primeira Consulta à Performance"
book_slug: "sql"
topic: "SQL"
phase: "Aplicação"
order: 4
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - sql
  - aplicação
---

# Capítulo 4: Subconsultas, CTEs e Funções de Janela

> **Livro:** [[Livros/sql/00 - Roadmap.md|SQL na Prática: Da Primeira Consulta à Performance]] · **Fase:** Aplicação · **Tempo estimado:** 20 min

**Objetivo:** Quebrar consultas complexas em etapas com subconsultas e WITH e calcular rankings e totais acumulados com funções de janela.

**Pré-requisitos:** [[Cap 03 - Juntando Tabelas com JOIN]]

**Conceitos conectados:** [[Subconsulta]] · [[CTE]] · [[Funções de Janela]] · [[EXISTS]] · [[ROWNUMBER]]

---

## Subconsultas

> [!info] Essência
> Uma subconsulta é um SELECT dentro de outro. Ela aparece em três formas:
> 
> - **escalar**: devolve um único valor e pode ser usada como um número. `WHERE preco > (SELECT AVG(preco) FROM produtos)`
> - **lista**: devolve uma coluna e é usada com `IN`. `WHERE id IN (SELECT cliente_id FROM pedidos)`
> - **tabela**: devolve linhas e colunas e é usada no FROM, com um apelido. `FROM (SELECT ...) AS t`
> 
> `EXISTS (subconsulta)` testa se a subconsulta devolve pelo menos uma linha. `NOT EXISTS` é a forma mais segura de perguntar "quem não tem": ao contrário de `NOT IN`, ele não quebra quando a lista contém NULL. Se a lista de um `NOT IN` tiver um único NULL, a consulta não devolve nada, porque "x diferente de desconhecido" é desconhecido.
> 
> Subconsultas correlacionadas usam colunas da consulta de fora (`WHERE p.cliente_id = c.id`) e, conceitualmente, rodam uma vez por linha. Os bancos modernos costumam otimizá-las, mas, quando a lógica cresce, uma CTE deixa a leitura bem mais fácil.

> [!tip] Como para uma criança — A pergunta dentro da pergunta
> "Quem é mais alto que a média da turma?" tem duas perguntas: primeiro você mede todo mundo e calcula a média, depois compara cada um com esse número. A subconsulta é a primeira pergunta, respondida antes e usada pela segunda.

> [!example] Exemplo Técnico — Clientes que já compraram, com EXISTS
> ```sql
> SELECT c.nome
> FROM clientes c
> WHERE EXISTS (
>   SELECT 1 FROM pedidos p
>   WHERE p.cliente_id = c.id
> );
> ```
>
> Para cada cliente, o EXISTS pergunta se há algum pedido com o id dele. Basta encontrar um para responder sim, então o banco para de procurar. O `SELECT 1` é convenção: o que importa é se há linha, não o valor. Diferente do JOIN, Ana aparece uma vez só, mesmo tendo três pedidos.

> [!example] Exercício SQL — Acima da média
> Liste nome e preço dos produtos que custam mais do que o preço médio de todos os produtos.
>
> **Dica:** Calcule a média numa subconsulta entre parênteses dentro do WHERE.

> [!success]- Solução — Acima da média
> ```sql
> SELECT nome, preco
> FROM produtos
> WHERE preco > (SELECT AVG(preco) FROM produtos);
> ```

> [!question]- Checkpoint de Compreensão: Por que NOT EXISTS é mais seguro que NOT IN?
> **Resposta-chave:** Porque se a subconsulta do NOT IN devolver algum NULL, nenhuma comparação dá verdadeira e o resultado fica vazio; NOT EXISTS não sofre com isso.

## CTEs: consultas em etapas com WITH

> [!info] Essência
> Uma CTE (Common Table Expression) dá nome a uma subconsulta e a coloca no início:
> 
> ```
> WITH totais AS (
>   SELECT pedido_id, SUM(quantidade * preco_unitario) AS total
>   FROM itens_pedido
>   GROUP BY pedido_id
> )
> SELECT ... FROM totais ...
> ```
> 
> Você pode encadear várias, separadas por vírgula, e cada uma pode ler as anteriores. A consulta passa a ser lida de cima para baixo como uma receita, em vez de de dentro para fora como subconsultas aninhadas.
> 
> Vantagens práticas:
> 
> - cada etapa pode ser testada sozinha: rode só o SELECT de dentro
> - nomes como `totais_por_pedido` documentam a intenção
> - uma CTE usada duas vezes é escrita uma vez só
> 
> CTEs também resolvem o problema de granularidade do capítulo anterior: agregue os itens por pedido numa CTE e só depois junte com outras tabelas, sem risco de multiplicar linhas.
> 
> Existe ainda o `WITH RECURSIVE`, que percorre hierarquias como categorias e subcategorias ou um organograma.

![[sql-4-2.svg]]
*Figura 4.1 — Cada CTE é uma etapa com nome que a próxima lê como se fosse uma tabela.*

> [!tip] Como para uma criança — A receita em passos
> Uma receita não diz "misture o bolo que é feito da massa que é feita da farinha peneirada". Ela diz: passo 1, peneire a farinha; passo 2, faça a massa; passo 3, asse. Cada CTE é um passo com nome, e o passo seguinte usa o resultado do anterior.

> [!example] Exemplo Técnico — Ticket médio dos pedidos entregues
> ```sql
> WITH totais AS (
>   SELECT i.pedido_id, SUM(i.quantidade * i.preco_unitario) AS total
>   FROM itens_pedido i
>   JOIN pedidos p ON p.id = i.pedido_id
>   WHERE p.status = 'entregue'
>   GROUP BY i.pedido_id
> )
> SELECT ROUND(AVG(total), 2) AS ticket_medio
> FROM totais;
> ```
>
> A CTE calcula um total por pedido entregue (5 pedidos). O SELECT final tira a média desses totais. Fazer AVG direto sobre os itens daria a média por item, que é outra pergunta e outro número.

> [!example] Exercício SQL — Ranking de clientes com CTE
> Usando WITH, calcule quanto cada cliente gastou somando apenas pedidos com status 'entregue'. Mostre nome e total (arredondado para 2 casas), do maior para o menor.
>
> **Dica:** Primeiro some por cliente_id na CTE; depois junte com clientes para pegar o nome.

> [!success]- Solução — Ranking de clientes com CTE
> ```sql
> WITH gasto AS (
>   SELECT p.cliente_id, SUM(i.quantidade * i.preco_unitario) AS total
>   FROM pedidos p
>   JOIN itens_pedido i ON i.pedido_id = p.id
>   WHERE p.status = 'entregue'
>   GROUP BY p.cliente_id
> )
> SELECT c.nome, ROUND(g.total, 2) AS total
> FROM gasto g
> JOIN clientes c ON c.id = g.cliente_id
> ORDER BY g.total DESC;
> ```

> [!question]- Checkpoint de Compreensão: Qual a principal vantagem de uma CTE sobre subconsultas aninhadas?
> **Resposta-chave:** Legibilidade e teste por etapas: a lógica fica de cima para baixo, com nomes, e cada etapa pode ser executada sozinha.

## Funções de janela

> [!info] Essência
> GROUP BY resume e **junta** as linhas. Uma função de janela calcula sobre um grupo de linhas e **mantém** cada linha. A sintaxe é `função() OVER (PARTITION BY ... ORDER BY ...)`:
> 
> - `PARTITION BY` define os grupos (como um GROUP BY que não junta)
> - `ORDER BY` dentro do OVER define a ordem dentro de cada grupo
> 
> Funções mais úteis:
> 
> - `ROW_NUMBER()`: 1, 2, 3… sem empates
> - `RANK()`: empate recebe o mesmo número e o seguinte pula (1, 1, 3)
> - `DENSE_RANK()`: empate sem pular (1, 1, 2)
> - `SUM(x) OVER (ORDER BY data)`: total acumulado
> - `LAG(x)` / `LEAD(x)`: valor da linha anterior / seguinte
> 
> Exemplos de perguntas que só ficam simples com janela: "o primeiro pedido de cada cliente", "o produto mais vendido de cada categoria", "quanto o faturamento cresceu de um mês para o outro".
> 
> Como as janelas são calculadas na etapa do SELECT, você não pode usá-las no WHERE da mesma consulta. Para filtrar ("só o primeiro de cada cliente"), calcule numa CTE e filtre fora.

> [!tip] Como para uma criança — A fila de cada sala
> Na escola cada sala organiza a fila por altura. Ninguém sai da fila e ninguém vira uma média: cada criança só ganha um número dizendo sua posição dentro da própria sala. PARTITION BY é "cada sala", ORDER BY é "por altura" e ROW_NUMBER é o número da posição.

> [!example] Exemplo Técnico — Primeiro pedido de cada cliente
> ```sql
> WITH ordenados AS (
>   SELECT cliente_id, id, data,
>          ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY data) AS n
>   FROM pedidos
> )
> SELECT cliente_id, id AS primeiro_pedido, data
> FROM ordenados
> WHERE n = 1;
> ```
>
> Dentro de cada cliente os pedidos são numerados por data. A CTE mantém todas as linhas com o número; o SELECT de fora fica só com o número 1. Ana tem os pedidos 1, 2 e 8, e só o pedido 1 (de março) sobrevive.

> [!example] Exercício SQL — Ranking de preços por categoria
> Para cada produto, mostre categoria, nome, preço e a posição do preço dentro da categoria (1 = mais caro), usando RANK(). Ordene por categoria e posição.
>
> **Dica:** RANK() OVER (PARTITION BY categoria ORDER BY preco DESC).

> [!success]- Solução — Ranking de preços por categoria
> ```sql
> SELECT categoria, nome, preco,
>        RANK() OVER (PARTITION BY categoria ORDER BY preco DESC) AS posicao
> FROM produtos
> ORDER BY categoria, posicao;
> ```

> [!question]- Checkpoint de Compreensão: Qual a diferença entre GROUP BY categoria e PARTITION BY categoria?
> **Resposta-chave:** GROUP BY junta cada categoria numa linha; PARTITION BY mantém todas as linhas e só define o grupo sobre o qual a função de janela calcula.

## Para se aprofundar

- [WITH Queries (Common Table Expressions)](https://www.postgresql.org/docs/current/queries-with.html) — PostgreSQL — documentação oficial. CTEs, encadeamento e WITH RECURSIVE com exemplos.
- [Window Functions](https://www.postgresql.org/docs/current/tutorial-window.html) — PostgreSQL — tutorial oficial. A introdução mais clara a OVER, PARTITION BY e ranking.
- [Window Functions](https://www.sqlite.org/windowfunctions.html) — Documentação oficial do SQLite. Todas as funções de janela suportadas pelo SQLite e as opções de moldura (frame).

---

## Caderno de Prática & Suas Notas Feynman

### Por que não dá para usar uma função de janela direto no WHERE?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> O WHERE roda antes do SELECT, e as funções de janela são calculadas na etapa do SELECT, depois de as linhas já terem sido filtradas. Quando o WHERE roda, o número ainda não existe. Por isso calculamos a janela numa CTE ou subconsulta e filtramos na consulta de fora.

### Recordação Ativa

> [!question]- 1. Quais são as três formas de subconsulta e onde cada uma é usada?
> Escalar (um valor, usada como número em WHERE ou SELECT), lista (uma coluna, usada com IN) e tabela (linhas e colunas, usada no FROM com apelido).

> [!question]- 2. Como pegar "o primeiro pedido de cada cliente" com funções de janela?
> Numa CTE, numerar os pedidos com ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY data) e, fora dela, filtrar onde o número é 1.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
