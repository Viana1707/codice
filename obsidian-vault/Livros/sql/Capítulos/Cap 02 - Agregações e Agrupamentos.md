---
type: codice-chapter
book: "SQL na Prática: Da Primeira Consulta à Performance"
book_slug: "sql"
topic: "SQL"
phase: "Mecanismos"
order: 2
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - sql
  - mecanismos
---

# Capítulo 2: Agregações e Agrupamentos

> **Livro:** [[Livros/sql/00 - Roadmap.md|SQL na Prática: Da Primeira Consulta à Performance]] · **Fase:** Mecanismos · **Tempo estimado:** 18 min

**Objetivo:** Resumir dados com COUNT, SUM e AVG, agrupar com GROUP BY e filtrar grupos com HAVING.

**Pré-requisitos:** [[Cap 01 - Tabelas e Consultas Básicas]]

**Conceitos conectados:** [[Funções de Agregação]] · [[GROUP BY]] · [[HAVING]] · [[Ordem de Execução SQL]]

---

## Contar, somar e tirar média

> [!info] Essência
> Funções de agregação transformam muitas linhas em um único valor:
> 
> - `COUNT(*)` conta linhas; `COUNT(coluna)` conta só os valores não nulos; `COUNT(DISTINCT coluna)` conta valores diferentes
> - `SUM(coluna)` soma; `AVG(coluna)` faz a média; `MIN` e `MAX` pegam extremos
> 
> Todas ignoram NULL, exceto `COUNT(*)`. Isso muda resultados: `AVG` de (10, NULL, 20) é 15, não 10.
> 
> Você pode agregar expressões, não só colunas. O valor de um item é `quantidade * preco_unitario`, então o faturamento de todos os itens é `SUM(quantidade * preco_unitario)`. `ROUND(valor, 2)` arredonda para duas casas, o que evita resultados como 1037.6000000000001, um efeito normal de números com casas decimais no computador.
> 
> Por que `itens_pedido` guarda `preco_unitario` se o produto já tem preço? Porque o preço muda com o tempo; o pedido precisa lembrar quanto foi cobrado naquele dia.

> [!tip] Como para uma criança — O caixa no fim do dia
> No fim do dia a dona da padaria não quer ver cada pão vendido; ela quer saber quantas vendas teve, quanto entrou no caixa e qual foi o ticket médio. Funções de agregação fazem esse fechamento: pegam a pilha de recibos e devolvem um número só.

> [!example] Exemplo Técnico — Faturamento total
> ```sql
> SELECT ROUND(SUM(quantidade * preco_unitario), 2) AS faturamento
> FROM itens_pedido;
> ```
>
> Para cada item o banco calcula quantidade × preço; SUM soma tudo e ROUND arredonda. `AS faturamento` dá um nome à coluna do resultado. O valor inclui o pedido cancelado; no capítulo de JOIN você vai aprender a tirá-lo.

> [!example] Exercício SQL — Pedidos entregues
> Quantos pedidos têm status 'entregue'? Devolva uma linha com uma coluna.
>
> **Dica:** Filtre com WHERE e conte com COUNT(*).

> [!success]- Solução — Pedidos entregues
> ```sql
> SELECT COUNT(*) AS entregues
> FROM pedidos
> WHERE status = 'entregue';
> ```

> [!example] Exercício SQL — Faturamento bruto
> Calcule o faturamento total de todos os itens vendidos (quantidade vezes preço unitário), arredondado para 2 casas.
>
> **Dica:** SUM(quantidade * preco_unitario), por fora um ROUND(..., 2).

> [!success]- Solução — Faturamento bruto
> ```sql
> SELECT ROUND(SUM(quantidade * preco_unitario), 2) AS faturamento
> FROM itens_pedido;
> ```

> [!question]- Checkpoint de Compreensão: Qual a diferença entre `COUNT(*)` e `COUNT(cidade)` na tabela clientes?
> **Resposta-chave:** COUNT(*) conta as 7 linhas; COUNT(cidade) ignora NULL e conta 6, porque Gabi não tem cidade.

## GROUP BY: um resumo por grupo

> [!info] Essência
> `GROUP BY` separa as linhas em grupos com o mesmo valor e calcula a agregação **para cada grupo**. `SELECT cidade, COUNT(*) FROM clientes GROUP BY cidade` devolve uma linha por cidade com quantos clientes ela tem.
> 
> A regra de ouro: toda coluna no SELECT precisa estar no `GROUP BY` ou dentro de uma agregação. Se você agrupa por cidade e pede `nome`, qual dos nomes daquela cidade o banco deveria mostrar? PostgreSQL recusa a consulta; o SQLite aceita e escolhe um nome qualquer, o que esconde erros. Não conte com isso.
> 
> Você pode agrupar por várias colunas (`GROUP BY cidade, status`) e por expressões, como o mês de uma data: `strftime('%Y-%m', data)` no SQLite.
> 
> Lembre a ordem de execução: o WHERE roda antes do agrupamento. Use WHERE para tirar linhas que não devem entrar em nenhum grupo, como pedidos cancelados ou clientes sem cidade.

![[sql-2-2.svg]]
*Figura 2.1 — GROUP BY separa as linhas por cidade e cada grupo vira uma linha do resultado.*

> [!tip] Como para uma criança — As caixas de LEGO
> Você despeja todas as peças de LEGO no chão e separa em caixas por cor. Depois conta quantas peças tem em cada caixa. Separar por cor é o GROUP BY; contar cada caixa é o COUNT. No fim você tem uma linha por caixa, não uma por peça.

> [!example] Exemplo Técnico — Unidades vendidas por produto
> ```sql
> SELECT produto_id, SUM(quantidade) AS unidades
> FROM itens_pedido
> GROUP BY produto_id
> ORDER BY unidades DESC;
> ```
>
> Os itens são separados por produto_id; dentro de cada grupo as quantidades são somadas. Caneta (produto 2) lidera com 18 unidades: 5 + 3 + 10. O produto 7 (Agenda) não aparece porque nunca foi vendido, então não existe linha dele em itens_pedido.

> [!example] Exercício SQL — Clientes por cidade
> Mostre cada cidade e quantos clientes ela tem. Ignore clientes sem cidade.
>
> **Dica:** Tire os NULL com WHERE antes de agrupar.

> [!success]- Solução — Clientes por cidade
> ```sql
> SELECT cidade, COUNT(*) AS clientes
> FROM clientes
> WHERE cidade IS NOT NULL
> GROUP BY cidade;
> ```

> [!example] Exercício SQL — Pedidos por mês
> Mostre quantos pedidos houve em cada mês (formato AAAA-MM), em ordem cronológica. Use strftime('%Y-%m', data).
>
> **Dica:** Agrupe pela expressão do mês e ordene por ela.

> [!success]- Solução — Pedidos por mês
> ```sql
> SELECT strftime('%Y-%m', data) AS mes, COUNT(*) AS pedidos
> FROM pedidos
> GROUP BY mes
> ORDER BY mes;
> ```

> [!question]- Checkpoint de Compreensão: Por que `SELECT cidade, nome, COUNT(*) FROM clientes GROUP BY cidade` é um erro de lógica?
> **Resposta-chave:** Porque cada cidade vira uma só linha e pode ter vários nomes; nome não está no GROUP BY nem numa agregação, então o banco não tem como saber qual mostrar.

## HAVING: filtrar grupos

> [!info] Essência
> WHERE filtra **linhas** antes de agrupar. `HAVING` filtra **grupos** depois de agregados. Por isso só o HAVING pode usar agregações na condição: `HAVING COUNT(*) >= 2` mantém os grupos com pelo menos duas linhas.
> 
> Um mesmo pedido de relatório costuma usar os dois:
> 
> ```
> SELECT cliente_id, COUNT(*) AS pedidos
> FROM pedidos
> WHERE status <> 'cancelado'   -- linhas
> GROUP BY cliente_id
> HAVING COUNT(*) >= 2;          -- grupos
> ```
> 
> Se uma condição não depende de agregação, coloque no WHERE: além de mais clara, ela reduz as linhas antes do trabalho de agrupar.
> 
> Erro clássico: escrever `WHERE COUNT(*) > 1`. O banco recusa, porque na hora do WHERE os grupos ainda não existem.

![[sql-2-3.svg]]
*Figura 2.2 — A ordem lógica de execução: WHERE vem antes do GROUP BY, HAVING vem depois.*

> [!tip] Como para uma criança — Times do recreio
> Na hora do recreio, primeiro a professora deixa de fora quem está de castigo (WHERE). Depois as crianças formam times por turma (GROUP BY). Por fim só podem jogar os times com pelo menos 5 crianças (HAVING). Não dá para saber o tamanho do time antes de formar os times.

> [!example] Exemplo Técnico — Categorias com ticket alto
> ```sql
> SELECT categoria, ROUND(AVG(preco), 2) AS preco_medio
> FROM produtos
> GROUP BY categoria
> HAVING AVG(preco) > 50;
> ```
>
> Os produtos são agrupados por categoria e a média de cada uma é calculada. Papelaria tem média 19,13 e é descartada pelo HAVING; Acessórios (94,90) e Eletrônicos (139,45) ficam.

> [!example] Exercício SQL — Clientes recorrentes
> Liste o cliente_id e a quantidade de pedidos dos clientes com 2 ou mais pedidos, sem contar pedidos cancelados.
>
> **Dica:** Cancelados saem no WHERE; o mínimo de 2 pedidos vai no HAVING.

> [!success]- Solução — Clientes recorrentes
> ```sql
> SELECT cliente_id, COUNT(*) AS pedidos
> FROM pedidos
> WHERE status <> 'cancelado'
> GROUP BY cliente_id
> HAVING COUNT(*) >= 2;
> ```

> [!question]- Checkpoint de Compreensão: Quando usar WHERE e quando usar HAVING?
> **Resposta-chave:** WHERE para condições sobre linhas, antes de agrupar; HAVING para condições sobre o resultado de agregações, depois de agrupar.

## Para se aprofundar

- [Aggregate Functions](https://www.postgresql.org/docs/current/tutorial-agg.html) — PostgreSQL — tutorial oficial. Explica GROUP BY, HAVING e a diferença para WHERE com exemplos curtos.
- [Built-in Aggregate Functions](https://www.sqlite.org/lang_aggfunc.html) — Documentação oficial do SQLite. Lista de todas as funções de agregação do SQLite e como tratam NULL.

---

## Caderno de Prática & Suas Notas Feynman

### Por que AVG ignorar NULL pode distorcer um relatório?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Se três alunos tiraram 10, 6 e NULL (faltou), AVG dá 8, a média de quem fez a prova. Se a regra da escola é que falta vale zero, o correto seria 5,33, e você precisaria de `AVG(COALESCE(nota, 0))`. Sem decidir isso conscientemente, o relatório mostra um número que parece certo e não é.

### Recordação Ativa

> [!question]- 1. Qual a regra para as colunas do SELECT numa consulta com GROUP BY?
> Cada coluna precisa estar no GROUP BY ou dentro de uma função de agregação; senão o valor dela dentro do grupo é ambíguo.

> [!question]- 2. Descreva a ordem lógica de execução de um SELECT com WHERE, GROUP BY, HAVING e ORDER BY.
> FROM (e JOINs), WHERE, GROUP BY, HAVING, SELECT, ORDER BY e LIMIT.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
