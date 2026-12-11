---
type: codice-chapter
book: "SQL na Prática: Da Primeira Consulta à Performance"
book_slug: "sql"
topic: "SQL"
phase: "Fundamentos"
order: 1
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - sql
  - fundamentos
---

# Capítulo 1: Tabelas e Consultas Básicas

> **Livro:** [[Livros/sql/00 - Roadmap.md|SQL na Prática: Da Primeira Consulta à Performance]] · **Fase:** Fundamentos · **Tempo estimado:** 18 min

**Objetivo:** Ler qualquer tabela com SELECT, filtrar com WHERE, ordenar com ORDER BY e tratar NULL corretamente.

**Conceitos conectados:** [[Modelo Relacional]] · [[SELECT]] · [[NULL]] · [[Chave Primária]] · [[Chave Estrangeira]] · [[Cláusula WHERE]] · [[Operadores Lógicos]] · [[ORDER BY]]

---

## Tabelas, linhas e chaves

> [!info] Essência
> Um banco relacional guarda dados em **tabelas**. Cada coluna tem um nome e um tipo (texto, número, data), e cada linha é um registro: um cliente, um produto, um pedido. A ideia vem de Edgar Codd (1970): os dados são conjuntos de linhas, e você descreve **o que** quer, não **como** buscar.
> 
> Toda tabela bem feita tem uma **chave primária**: uma coluna (ou combinação) que identifica cada linha sem repetir e sem ficar vazia. Em `clientes`, é `id`. Quando outra tabela guarda esse valor (como `pedidos.cliente_id`), temos uma **chave estrangeira**: é ela que liga um pedido ao seu cliente sem copiar nome e cidade em todo pedido.
> 
> Neste livro você vai praticar numa loja pequena com quatro tabelas:
> 
> - `clientes` (quem compra)
> - `produtos` (o que se vende)
> - `pedidos` (quem comprou e quando)
> - `itens_pedido` (o que veio em cada pedido, quantidade e preço pago)
> 
> O SQL que você vai escrever roda de verdade no seu navegador, num SQLite. A sintaxe básica é praticamente a mesma do PostgreSQL, MySQL e SQL Server.

![[sql-1-1.svg]]
*Figura 1.1 — Anatomia de uma tabela: colunas, linhas, chave primária e um valor NULL.*

> [!tip] Como para uma criança — A planilha da escola
> Pense na lista de chamada da escola. Cada coluna é uma informação (número, nome, turma) e cada linha é um aluno. O número de chamada é a chave: não existem dois alunos com o mesmo número. Quando o professor anota uma nota, ele escreve só o número do aluno, não o nome inteiro de novo; é assim que uma tabela aponta para a outra.

> [!example] Exemplo Técnico — Ler colunas de uma tabela
> ```sql
> SELECT nome, cidade
> FROM clientes;
> ```
>
> `FROM clientes` diz de onde ler. `SELECT nome, cidade` escolhe quais colunas aparecem no resultado, na ordem escrita. Sem filtro, todas as 7 linhas voltam. `SELECT *` traria todas as colunas, útil para explorar, mas em código de verdade prefira listar as colunas: a consulta fica clara e não quebra se alguém adicionar uma coluna.

> [!example] Exercício SQL — Catálogo de produtos
> Liste o nome e o preço de todos os produtos.
>
> **Dica:** Escreva as duas colunas depois do SELECT, separadas por vírgula.

> [!success]- Solução — Catálogo de produtos
> ```sql
> SELECT nome, preco
> FROM produtos;
> ```

> [!question]- Checkpoint de Compreensão: Por que `pedidos` guarda `cliente_id` em vez do nome do cliente?
> **Resposta-chave:** Porque `cliente_id` é uma chave estrangeira que aponta para a chave primária de `clientes`: o nome fica num lugar só e não se repete nem se desatualiza em cada pedido.

## Filtrando com WHERE

> [!info] Essência
> `WHERE` mantém só as linhas em que a condição é verdadeira. Ela é testada linha a linha, antes de o resultado ser montado.
> 
> Os operadores mais usados:
> 
> - comparação: `=`, `<>` (diferente), `<`, `<=`, `>`, `>=`
> - combinação: `AND` (as duas), `OR` (pelo menos uma), `NOT`
> - faixa e lista: `BETWEEN 10 AND 50`, `IN ('Recife', 'Natal')`
> - padrão de texto: `LIKE 'Ca%'` (`%` = qualquer sequência, `_` = um caractere)
> 
> Texto vai entre aspas simples: `'Recife'`. Números vão sem aspas. Datas no SQLite são texto no formato `AAAA-MM-DD`, que ordena e compara certo justamente por estar nesse formato.
> 
> Cuidado com `AND` e `OR` juntos: `AND` é avaliado primeiro. `categoria = 'Papelaria' OR categoria = 'Acessórios' AND preco < 50` não significa o que parece. Use parênteses sempre que misturar os dois.

> [!tip] Como para uma criança — A peneira
> WHERE é uma peneira. Você joga todas as linhas da tabela e só passam as que cabem no furo que você desenhou, por exemplo "cidade é Recife". O que não passa simplesmente não aparece no resultado; a tabela original continua igual.

> [!example] Exemplo Técnico — Filtro com duas condições
> ```sql
> SELECT nome, preco
> FROM produtos
> WHERE categoria = 'Acessórios'
>   AND preco < 100;
> ```
>
> Para cada produto o banco testa as duas condições. Mochila (149,90) falha no preço; Garrafa (39,90) passa nas duas. Só Garrafa volta. Trocar `AND` por `OR` traria todos os acessórios e todos os produtos baratos, inclusive cadernos e canetas.

> [!example] Exercício SQL — Clientes de Recife
> Liste o nome dos clientes que moram em Recife.
>
> **Dica:** Texto vai entre aspas simples: 'Recife'.

> [!success]- Solução — Clientes de Recife
> ```sql
> SELECT nome
> FROM clientes
> WHERE cidade = 'Recife';
> ```

> [!example] Exercício SQL — Papelaria barata
> Liste nome e preço dos produtos da categoria Papelaria que custam menos de 20.
>
> **Dica:** São duas condições que precisam valer ao mesmo tempo: use AND.

> [!success]- Solução — Papelaria barata
> ```sql
> SELECT nome, preco
> FROM produtos
> WHERE categoria = 'Papelaria'
>   AND preco < 20;
> ```

> [!question]- Checkpoint de Compreensão: Qual o problema de `WHERE categoria = 'Papelaria' OR categoria = 'Acessórios' AND preco < 50`?
> **Resposta-chave:** AND é avaliado antes de OR, então o filtro de preço só vale para Acessórios; toda a Papelaria passa. O certo é pôr parênteses no OR.

## Ordenar, limitar e o NULL

> [!info] Essência
> Uma tabela não tem ordem garantida. Se a ordem importa, peça: `ORDER BY preco DESC` (maior primeiro) ou `ASC` (menor primeiro, o padrão). Dá para ordenar por várias colunas: `ORDER BY cidade, nome`. `LIMIT 3` corta o resultado nas 3 primeiras linhas, e só faz sentido junto com `ORDER BY`.
> 
> `NULL` não é zero nem texto vazio: significa **valor desconhecido**. Qualquer comparação com NULL dá "desconhecido", que o WHERE trata como falso. Por isso `cidade = NULL` nunca encontra nada, nem a linha da Gabi, que não tem cidade. O jeito certo é `cidade IS NULL` (ou `IS NOT NULL`).
> 
> Outras armadilhas:
> 
> - `cidade <> 'Recife'` também **não** traz quem tem cidade NULL
> - `COALESCE(cidade, 'sem cidade')` troca NULL por um valor padrão na saída
> - no SQLite, NULL aparece primeiro num `ORDER BY` crescente; em outros bancos pode ser o contrário

> [!tip] Como para uma criança — A ficha em branco
> NULL é uma ficha onde ninguém escreveu nada. Se alguém pergunta "essa ficha diz Recife?", a resposta honesta é "não sei", não "não". Por isso o banco não devolve essa ficha nem quando você pergunta "é Recife?" nem quando pergunta "não é Recife?". Para achar fichas em branco você precisa perguntar exatamente isso: "está em branco?".

> [!example] Exemplo Técnico — Os 3 mais caros
> ```sql
> SELECT nome, preco
> FROM produtos
> ORDER BY preco DESC
> LIMIT 3;
> ```
>
> O banco ordena todos os produtos do mais caro para o mais barato e então corta nos três primeiros: Fone de ouvido (199), Mochila (149,90) e Carregador (79,90). Sem o ORDER BY, LIMIT 3 traria três produtos quaisquer.

> [!example] Exercício SQL — Top 3 mais caros
> Mostre nome e preço dos 3 produtos mais caros, do mais caro para o mais barato.
>
> **Dica:** ORDER BY ... DESC e depois LIMIT.

> [!success]- Solução — Top 3 mais caros
> ```sql
> SELECT nome, preco
> FROM produtos
> ORDER BY preco DESC
> LIMIT 3;
> ```

> [!example] Exercício SQL — Cliente sem cidade
> Liste o nome dos clientes que não têm cidade cadastrada.
>
> **Dica:** Rode o código inicial e veja que ele não acha ninguém. Comparação com NULL usa IS.

> [!success]- Solução — Cliente sem cidade
> ```sql
> SELECT nome
> FROM clientes
> WHERE cidade IS NULL;
> ```

> [!question]- Checkpoint de Compreensão: Por que `WHERE cidade = NULL` não encontra a Gabi?
> **Resposta-chave:** Porque comparar qualquer coisa com NULL dá "desconhecido", tratado como falso. Para testar ausência de valor use `IS NULL`.

## Para se aprofundar

- [SQLBolt — lições interativas de SQL](https://sqlbolt.com/) — SQLBolt. Exercícios curtos no navegador, em inglês, cobrindo SELECT, WHERE e ORDER BY.
- [SELECT](https://www.sqlite.org/lang_select.html) — Documentação oficial do SQLite. A referência completa do comando, com diagramas da sintaxe.
- [NULL Handling in SQLite Versus Other Database Engines](https://www.sqlite.org/nulls.html) — Documentação oficial do SQLite. Como cada banco trata NULL em comparações, ordenação e agregações.

---

## Caderno de Prática & Suas Notas Feynman

### Por que LIMIT sem ORDER BY é perigoso?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Uma tabela é um conjunto sem ordem garantida. O banco devolve as linhas na ordem que for mais conveniente para ele, que pode mudar com índices, atualizações ou outro banco. Sem ORDER BY, LIMIT 3 pega três linhas arbitrárias, e o resultado pode mudar de uma execução para outra.

### Recordação Ativa

> [!question]- 1. O que é uma chave primária e o que é uma chave estrangeira? Dê um exemplo com clientes e pedidos.
> Chave primária identifica cada linha de forma única e nunca é nula (clientes.id). Chave estrangeira é uma coluna que guarda a chave primária de outra tabela para ligar registros (pedidos.cliente_id aponta para clientes.id).

> [!question]- 2. Como encontrar linhas em que uma coluna não tem valor, e por que `= NULL` não funciona?
> Usando `coluna IS NULL`. Comparar com `= NULL` dá "desconhecido" em vez de verdadeiro, e o WHERE descarta a linha; por isso nenhuma linha volta.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
