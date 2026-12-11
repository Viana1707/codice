---
type: codice-chapter
book: "SQL na Prática: Da Primeira Consulta à Performance"
book_slug: "sql"
topic: "SQL"
phase: "Mecanismos"
order: 3
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - sql
  - mecanismos
---

# Capítulo 3: Juntando Tabelas com JOIN

> **Livro:** [[Livros/sql/00 - Roadmap.md|SQL na Prática: Da Primeira Consulta à Performance]] · **Fase:** Mecanismos · **Tempo estimado:** 20 min

**Objetivo:** Combinar tabelas com INNER JOIN e LEFT JOIN, encontrar registros sem correspondência e montar relatórios com várias tabelas.

**Pré-requisitos:** [[Cap 02 - Agregações e Agrupamentos]]

**Conceitos conectados:** [[INNER JOIN]] · [[LEFT JOIN]] · [[Apelido de Tabela]] · [[Anti-Join]] · [[Granularidade]] · [[Relacionamento Muitos-para-Um]]

---

## INNER JOIN: casando linhas pela chave

> [!info] Essência
> Os dados ficam espalhados em tabelas para não se repetirem. `JOIN` junta de novo na hora da consulta. `INNER JOIN ... ON` combina cada linha de uma tabela com as linhas da outra em que a condição é verdadeira, quase sempre chave estrangeira = chave primária:
> 
> ```
> FROM pedidos p
> JOIN clientes c ON c.id = p.cliente_id
> ```
> 
> `p` e `c` são apelidos de tabela; com eles você escreve `c.nome` em vez de `clientes.nome`, e evita ambiguidade quando as duas tabelas têm colunas com o mesmo nome, como `id`.
> 
> No INNER JOIN, linhas sem par somem do resultado. Fábio não tem pedidos, então não aparece. E a relação pode multiplicar linhas: um cliente com 3 pedidos aparece 3 vezes. Isso é esperado, mas é a causa número um de somas infladas: se você juntar pedidos com itens e depois somar um valor que está no pedido, ele vai ser contado uma vez por item.
> 
> `JOIN` sozinho significa `INNER JOIN`.

![[sql-3-1.svg]]
*Figura 3.1 — O JOIN liga pedidos a clientes pela chave; o INNER descarta quem não tem par.*

> [!tip] Como para uma criança — Ligar os pontos
> Imagine duas listas: uma de crachás com números e outra de armários com números. O JOIN liga cada crachá ao armário com o mesmo número. Crachá sem armário (ou armário sem dono) fica de fora quando o JOIN é INNER.

> [!example] Exemplo Técnico — Pedido com o nome do cliente
> ```sql
> SELECT p.id, c.nome, p.data, p.status
> FROM pedidos p
> JOIN clientes c ON c.id = p.cliente_id
> ORDER BY p.data;
> ```
>
> Para cada pedido o banco procura em clientes a linha cujo id é igual ao cliente_id do pedido e junta as colunas das duas. Ana aparece em três linhas, uma por pedido. O resultado tem 8 linhas, o mesmo número de pedidos, porque todo pedido tem exatamente um cliente.

> [!example] Exercício SQL — Quem comprou o quê
> Para cada item vendido, mostre o id do pedido, o nome do produto e a quantidade.
>
> **Dica:** Junte itens_pedido com produtos usando produto_id = produtos.id.

> [!success]- Solução — Quem comprou o quê
> ```sql
> SELECT i.pedido_id, pr.nome, i.quantidade
> FROM itens_pedido i
> JOIN produtos pr ON pr.id = i.produto_id;
> ```

> [!question]- Checkpoint de Compreensão: Por que um JOIN entre clientes e pedidos pode devolver mais linhas do que a tabela clientes tem?
> **Resposta-chave:** Porque cada cliente aparece uma vez para cada pedido que tem; um cliente com 3 pedidos gera 3 linhas.

## LEFT JOIN e o que está faltando

> [!info] Essência
> `LEFT JOIN` mantém **todas** as linhas da tabela da esquerda (a do FROM), mesmo sem par. Quando não há correspondência, as colunas da tabela da direita vêm como NULL.
> 
> Isso resolve perguntas do tipo "quem não fez algo": clientes que nunca compraram, produtos nunca vendidos.
> 
> ```
> SELECT c.nome
> FROM clientes c
> LEFT JOIN pedidos p ON p.cliente_id = c.id
> WHERE p.id IS NULL;
> ```
> 
> O LEFT JOIN traz todos os clientes; quem não tem pedido fica com `p.id` NULL, e o WHERE mantém só esses.
> 
> Armadilha importante: filtrar a tabela da direita no WHERE desfaz o LEFT. `WHERE p.status = 'entregue'` descarta as linhas com NULL e o resultado volta a ser um INNER JOIN. Se a intenção é "todos os clientes, com seus pedidos entregues se houver", a condição vai no `ON`: `LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'entregue'`.
> 
> Para contar com LEFT JOIN use `COUNT(p.id)`, não `COUNT(*)`: assim quem não tem pedido conta 0, e não 1.

> [!tip] Como para uma criança — A lista de presença com faltas
> O INNER JOIN é a foto da festa: só aparece quem veio. O LEFT JOIN é a lista de convidados com uma coluna "chegou às": todo mundo está na lista, e quem não veio fica com o horário em branco. Para achar quem faltou, basta procurar os horários em branco.

> [!example] Exemplo Técnico — Quantos pedidos cada cliente fez, inclusive zero
> ```sql
> SELECT c.nome, COUNT(p.id) AS pedidos
> FROM clientes c
> LEFT JOIN pedidos p ON p.cliente_id = c.id
> GROUP BY c.id, c.nome
> ORDER BY pedidos DESC;
> ```
>
> Todos os 7 clientes entram. Fábio e Gabi não têm pedidos, então p.id é NULL para eles e COUNT(p.id) dá 0. Com COUNT(*) eles apareceriam com 1, porque a linha com NULL ainda é uma linha.

> [!example] Exercício SQL — Clientes que nunca compraram
> Liste o nome dos clientes que não fizeram nenhum pedido.
>
> **Dica:** LEFT JOIN de clientes para pedidos e procure onde o pedido ficou NULL.

> [!success]- Solução — Clientes que nunca compraram
> ```sql
> SELECT c.nome
> FROM clientes c
> LEFT JOIN pedidos p ON p.cliente_id = c.id
> WHERE p.id IS NULL;
> ```

> [!example] Exercício SQL — Produtos encalhados
> Liste o nome dos produtos que nunca apareceram em nenhum pedido.
>
> **Dica:** Mesma ideia: produtos à esquerda, itens_pedido à direita.

> [!success]- Solução — Produtos encalhados
> ```sql
> SELECT pr.nome
> FROM produtos pr
> LEFT JOIN itens_pedido i ON i.produto_id = pr.id
> WHERE i.pedido_id IS NULL;
> ```

> [!question]- Checkpoint de Compreensão: Por que `LEFT JOIN pedidos p ... WHERE p.status = 'entregue'` volta a se comportar como INNER JOIN?
> **Resposta-chave:** Porque para clientes sem pedido p.status é NULL, e a comparação descarta essas linhas. A condição deveria ir no ON.

## Relatórios com várias tabelas

> [!info] Essência
> Perguntas de negócio quase sempre cruzam várias tabelas. "Quanto cada categoria faturou?" precisa de `itens_pedido` (quantidade e preço), `produtos` (categoria) e `pedidos` (para tirar os cancelados). Cada JOIN acrescenta uma tabela à cadeia:
> 
> ```
> FROM itens_pedido i
> JOIN produtos pr ON pr.id = i.produto_id
> JOIN pedidos p ON p.id = i.pedido_id
> ```
> 
> Um método que evita erros:
> 
> 1. Ache a tabela com a granularidade certa: aqui, um item por linha.
> 2. Junte as tabelas que trazem atributos (categoria, status), sempre de "muitos para um", para não multiplicar linhas.
> 3. Filtre no WHERE.
> 4. Agrupe e agregue.
> 5. Confira um número conhecido à mão antes de confiar no resto.
> 
> O passo 2 é o que evita somas infladas: juntar itens com produtos não multiplica nada, porque cada item tem um só produto. Já juntar pedidos com itens e somar algo que está no pedido conta o mesmo valor várias vezes.

> [!tip] Como para uma criança — A receita de bolo
> Para saber quanto custou um bolo você junta a lista de ingredientes usados (itens), a tabela de preços do mercado (produtos) e risca o bolo que queimou e foi para o lixo (pedido cancelado). Só depois soma. Se você somasse antes de riscar, o bolo queimado entraria na conta.

> [!example] Exemplo Técnico — Faturamento por cliente
> ```sql
> SELECT c.nome,
>        ROUND(SUM(i.quantidade * i.preco_unitario), 2) AS total
> FROM itens_pedido i
> JOIN pedidos p  ON p.id = i.pedido_id
> JOIN clientes c ON c.id = p.cliente_id
> WHERE p.status <> 'cancelado'
> GROUP BY c.id, c.nome
> ORDER BY total DESC;
> ```
>
> A base é itens_pedido; cada item ganha o pedido (status e cliente) e o cliente (nome). O pedido cancelado do Bruno sai no WHERE, então ele nem aparece. Ana lidera com 300,80: 60,30 do primeiro pedido, 199 do segundo e 45 do terceiro.

> [!example] Exercício SQL — Faturamento por categoria
> Mostre cada categoria e quanto ela faturou (quantidade × preço unitário, arredondado para 2 casas), sem contar pedidos cancelados, da categoria que mais faturou para a que menos faturou.
>
> **Dica:** Três tabelas: itens_pedido (base), produtos (categoria) e pedidos (status).

> [!success]- Solução — Faturamento por categoria
> ```sql
> SELECT pr.categoria,
>        ROUND(SUM(i.quantidade * i.preco_unitario), 2) AS faturamento
> FROM itens_pedido i
> JOIN produtos pr ON pr.id = i.produto_id
> JOIN pedidos p ON p.id = i.pedido_id
> WHERE p.status <> 'cancelado'
> GROUP BY pr.categoria
> ORDER BY faturamento DESC;
> ```

> [!question]- Checkpoint de Compreensão: Por que começar o relatório de faturamento por itens_pedido?
> **Resposta-chave:** Porque é a tabela com a granularidade do valor (um item por linha). As outras só acrescentam atributos de muitos para um, sem multiplicar linhas.

## Para se aprofundar

- [Joins Between Tables](https://www.postgresql.org/docs/current/tutorial-join.html) — PostgreSQL — tutorial oficial. INNER, LEFT e self-join explicados passo a passo.
- [SQLBolt — lições de JOIN](https://sqlbolt.com/) — SQLBolt. As lições 6 e 7 praticam INNER e OUTER JOIN no navegador.

---

## Caderno de Prática & Suas Notas Feynman

### Por que juntar tabelas pode inflar uma soma?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Se cada pedido tivesse uma coluna frete e você juntasse pedidos com itens, um pedido com 3 itens viraria 3 linhas, todas com o mesmo frete. SUM(frete) somaria o frete três vezes. A saída é agregar na granularidade certa: somar o frete a partir de pedidos, ou agregar os itens antes de juntar.

### Recordação Ativa

> [!question]- 1. Qual a diferença entre INNER JOIN e LEFT JOIN no que acontece com linhas sem correspondência?
> INNER descarta linhas sem par dos dois lados. LEFT mantém todas as linhas da tabela da esquerda e preenche as colunas da direita com NULL quando não há par.

> [!question]- 2. Como listar registros de uma tabela que não têm correspondência em outra?
> LEFT JOIN da tabela principal para a outra e WHERE na chave da tabela da direita IS NULL (um anti-join). NOT EXISTS também resolve.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
