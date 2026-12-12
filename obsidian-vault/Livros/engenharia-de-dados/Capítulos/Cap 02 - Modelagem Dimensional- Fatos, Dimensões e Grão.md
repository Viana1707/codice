---
type: codice-chapter
book: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
book_slug: "engenharia-de-dados"
topic: "Engenharia de Dados"
phase: "Fundamentos"
order: 2
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - engenharia-de-dados
  - fundamentos
---

# Capítulo 2: Modelagem Dimensional: Fatos, Dimensões e Grão

> **Livro:** [[Livros/engenharia-de-dados/00 - Roadmap.md|Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem]] · **Fase:** Fundamentos · **Tempo estimado:** 20 min

**Objetivo:** Ler e consultar um esquema estrela, declarar o grão de uma tabela fato e fazer a junção "no tempo" com uma dimensão que guarda histórico (SCD tipo 2).

**Pré-requisitos:** [[Cap 01 - O Que um Time de Engenharia de Dados Faz]]

**Conceitos conectados:** [[Modelagem Dimensional]] · [[Tabela Fato]] · [[Tabela Dimensão]] · [[Granularidade]] · [[Tabela fato]] · [[Tabela dimensão]] · [[SCD Tipo 2]] · [[Chave Substituta]] · [[Junção no Tempo]] · [[SCD]] · [[Tipo 1, sobrescrever]] · [[Tipo 2, versionar]]

---

## Fato, dimensão e grão

> [!info] Essência
> A maior parte das tabelas que o time entrega para análise segue a **modelagem dimensional** de Ralph Kimball. Ela separa os dados em dois tipos:
> 
> - **Tabela fato**: registra eventos que aconteceram e suas **medidas** numéricas (quantidade, valor, duração). É longa e cresce todo dia.
> - **Tabela dimensão**: dá o **contexto** de cada evento (quem comprou, o quê, quando, onde) com atributos descritivos como nome, categoria e cidade. É mais curta e muda pouco.
> 
> A fato aponta para as dimensões por chaves, formando o **esquema estrela**. Para analisar, você junta a fato com as dimensões que interessam e agrega as medidas.
> 
> A decisão mais importante do modelo é o **grão**: o que exatamente uma linha da fato representa. Em `fato_vendas`, o grão é "um item de um pedido", então o pedido 102, com caderno e caneta, ocupa duas linhas. Declarar o grão evita os erros mais comuns:
> 
> - `AVG(valor)` dá o valor médio por **item**, não por pedido.
> - `COUNT(*)` conta itens; pedidos são `COUNT(DISTINCT pedido_id)`.
> - Juntar a fato com uma tabela de grão diferente (ex.: pagamentos por pedido) **multiplica** as linhas e infla as somas.
> 
> Regra prática: antes de escrever qualquer consulta sobre uma fato, diga em voz alta "uma linha desta tabela é...". Se você não souber completar a frase, ainda não está pronto para somar nada.

![[de-2-1.svg]]
*Figura 2.1 — Esquema estrela: a fato de vendas no centro e as dimensões em volta.*

> [!tip] Como para uma criança — A nota fiscal do mercado
> Cada linha da nota fiscal é um item comprado: arroz, feijão, leite. Esse é o grão. O cabeçalho da nota diz quem comprou, a loja e a data, que são as dimensões. Se você quer saber quanto gastou por compra, não pode tirar a média das linhas, porque uma compra tem várias linhas: precisa somar a nota inteira e dividir pelo número de notas.

> [!example] Exemplo Técnico — Receita por categoria no esquema estrela
> ```sql
> SELECT p.categoria, ROUND(SUM(f.valor), 2) AS receita
> FROM fato_vendas AS f
> JOIN dim_produto AS p ON p.produto_sk = f.produto_sk
> GROUP BY p.categoria
> ORDER BY receita DESC;
> ```
>
> A fato traz a medida (valor) e a chave substituta produto_sk; a dimensão traz o atributo de negócio (categoria). O JOIN dá contexto a cada linha e o GROUP BY agrega. A chave substituta (sk) é um número interno do warehouse, diferente do id do sistema de origem; ela permite guardar mais de uma versão do mesmo produto, como você vai ver na próxima seção.

> [!example] Exercício SQL — Receita por categoria
> Some o valor de fato_vendas por categoria de produto (dim_produto). Devolva categoria e receita arredondada com ROUND(x, 2), da maior para a menor receita.
>
> **Dica:** Junte pela chave produto_sk e agrupe por categoria.

> [!success]- Solução — Receita por categoria
> ```sql
> SELECT p.categoria, ROUND(SUM(f.valor), 2) AS receita
> FROM fato_vendas AS f
> JOIN dim_produto AS p ON p.produto_sk = f.produto_sk
> GROUP BY p.categoria
> ORDER BY receita DESC;
> ```

> [!example] Exercício SQL — Ticket médio respeitando o grão
> O time de negócio quer o ticket médio por pedido: receita total ÷ número de pedidos. Lembre que o grão da fato_vendas é item de pedido. Devolva uma linha com o ticket médio arredondado com ROUND(x, 2).
>
> **Dica:** AVG(valor) dá a média por item. Pedidos são COUNT(DISTINCT pedido_id).

> [!success]- Solução — Ticket médio respeitando o grão
> ```sql
> SELECT ROUND(SUM(valor) / COUNT(DISTINCT pedido_id), 2) AS ticket_medio
> FROM fato_vendas;
> ```

> [!question]- Checkpoint de Compreensão: O que é o grão de uma tabela fato e qual erro comum ele evita?
> **Resposta-chave:** É o que uma linha representa (ex.: um item de pedido). Saber o grão evita médias e contagens erradas, como usar AVG(valor) por item achando que é por pedido.

## Dimensões que mudam: SCD tipo 1 e tipo 2

> [!info] Essência
> Clientes mudam de cidade, produtos mudam de categoria. Quando um atributo de dimensão muda, o time precisa decidir o que fazer com o passado. As técnicas são chamadas de **SCD** (slowly changing dimensions):
> 
> - **Tipo 1, sobrescrever**: atualiza o valor e esquece o antigo. Simples, mas reescreve a história: as vendas antigas da Ana passam a aparecer como de São Paulo, mesmo feitas quando ela morava em Recife.
> - **Tipo 2, versionar**: cria uma **nova linha** a cada mudança, com `valido_de`, `valido_ate` e uma marca `atual`. Cada versão ganha sua própria **chave substituta** (`cliente_sk`). A linha vigente costuma ter `valido_ate` num futuro distante, como `9999-12-31`.
> 
> Com o tipo 2, a pergunta "qual era a cidade do cliente no dia da venda?" é respondida com uma **junção no tempo**:
> 
> ```
> JOIN dim_cliente d
>   ON d.cliente_id = f.cliente_id
>  AND f.data >= d.valido_de
>  AND f.data <  d.valido_ate
> ```
> 
> O intervalo é fechado no início e aberto no fim, assim uma data nunca cai em duas versões. Esse é exatamente o passo que o pipeline faz ao carregar a fato: procurar a `cliente_sk` válida na data do evento.
> 
> Juntar só pela versão `atual = 1` é o erro clássico: responde "onde o cliente mora hoje" e não "onde ele estava quando comprou". As duas perguntas são válidas, mas dão números diferentes, e o analista precisa saber qual está vendo.

> [!tip] Como para uma criança — O álbum de fotos da família
> O tipo 1 é trocar a foto do porta-retrato: você só vê a pessoa como ela está hoje. O tipo 2 é o álbum: cada foto tem a data e você consegue ver como a pessoa era em cada aniversário. Se alguém pergunta como você estava no aniversário de 2019, você procura a foto daquela data, não a mais recente.

> [!example] Exemplo Técnico — Receita por cidade no momento da venda
> ```sql
> SELECT d.cidade, ROUND(SUM(f.valor), 2) AS receita
> FROM fato_vendas AS f
> JOIN dim_cliente AS d
>   ON d.cliente_id = f.cliente_id
>  AND f.data >= d.valido_de
>  AND f.data < d.valido_ate
> GROUP BY d.cidade;
> ```
>
> A Ana tem duas versões: Recife até 2024-06-02 e São Paulo a partir daí. A venda de 06-01 casa com a primeira e a de 06-04 com a segunda. O Diego mudou de Fortaleza para Recife em 06-03 e comprou exatamente nesse dia: como o fim é aberto (<) e o começo é fechado (>=), a venda cai só na versão nova.

> [!example] Exercício SQL — Cidade no momento da venda (SCD tipo 2)
> Some a receita de fato_vendas por cidade do cliente NA DATA DA VENDA, usando os intervalos valido_de (inclusivo) e valido_ate (exclusivo) de dim_cliente. Devolva cidade e receita com ROUND(x, 2).
>
> **Dica:** Além do cliente_id, a data da venda precisa estar dentro do intervalo da versão.

> [!success]- Solução — Cidade no momento da venda (SCD tipo 2)
> ```sql
> SELECT d.cidade, ROUND(SUM(f.valor), 2) AS receita
> FROM fato_vendas AS f
> JOIN dim_cliente AS d
>   ON d.cliente_id = f.cliente_id
>  AND f.data >= d.valido_de
>  AND f.data < d.valido_ate
> GROUP BY d.cidade;
> ```

> [!question]- Checkpoint de Compreensão: Na SCD tipo 2, por que o intervalo usa >= no início e < no fim?
> **Resposta-chave:** Para que cada data caia em exatamente uma versão: o dia da mudança pertence só à versão nova.

## Para se aprofundar

- [Dimensional Modeling Techniques](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/) — Kimball Group. Resumo oficial e gratuito das técnicas: grão, fatos, dimensões e todos os tipos de SCD.

---

## Caderno de Prática & Suas Notas Feynman

### Por que juntar a fato com a versão atual da dimensão pode dar um relatório "errado" mesmo com SQL correto?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque juntar com a versão atual responde onde o cliente está hoje. Se um cliente se mudou, todas as compras antigas dele mudam de cidade no relatório. Para saber onde a venda aconteceu, é preciso a junção no tempo com a versão válida na data da venda.

### Recordação Ativa

> [!question]- 1. Diferencie tabela fato de tabela dimensão e explique o que é o grão.
> Fato registra eventos com medidas numéricas e cresce sempre (vendas, cliques); dimensão dá contexto descritivo (cliente, produto, data). O grão é o que uma linha da fato representa, por exemplo um item de pedido; ele define como contar e agregar corretamente.

> [!question]- 2. Como funciona a SCD tipo 2 e como se faz a junção de uma fato com ela?
> Cada mudança cria uma nova linha com chave substituta própria, valido_de, valido_ate e marca de atual. A junção usa o id natural e a data do evento dentro do intervalo: data >= valido_de AND data < valido_ate.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
