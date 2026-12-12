---
type: codice-chapter
book: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
book_slug: "engenharia-de-dados"
topic: "Engenharia de Dados"
phase: "Mecanismos"
order: 3
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - engenharia-de-dados
  - mecanismos
---

# Capítulo 3: PySpark Essencial para o Dia a Dia

> **Livro:** [[Livros/engenharia-de-dados/00 - Roadmap.md|Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem]] · **Fase:** Mecanismos · **Tempo estimado:** 32 min

**Objetivo:** Escrever transformações em PySpark (filtros, colunas, agregações, joins e janelas), entender por que o Spark é preguiçoso e reconhecer as operações que causam shuffle.

**Pré-requisitos:** [[Cap 02 - Modelagem Dimensional- Fatos, Dimensões e Grão]]

**Conceitos conectados:** [[PySpark]] · [[Lazy Evaluation]] · [[DataFrame]] · [[Unity Catalog]] · [[Apache Spark]] · [[SQL]] · [[Transformações]] · [[Ações]] · [[Funções de Janela]] · [[Left Anti Join]] · [[Agregação no Spark]] · [[Shuffle]] · [[Broadcast Join]] · [[Partições do Spark]] · [[Data Skew]] · [[Filtrar e selecionar cedo]] · [[Broadcast join]] · [[Desbalanceamento (skew)]] · [[Cache]] · [[Spark UI]]

---

## DataFrames, transformações e ações

> [!info] Essência
> No Databricks, quase todo o processamento passa pelo **Apache Spark**, um motor que divide os dados em **partições** e processa cada uma em paralelo, em vários computadores (os **executores**). Você conversa com ele em **SQL** ou em **PySpark**, a API de Python. Os dois geram o mesmo plano por baixo, então dá para misturar à vontade.
> 
> O objeto central é o **DataFrame**: uma tabela distribuída, com colunas nomeadas e tipadas. Num notebook do Databricks a sessão já vem pronta na variável `spark`, e o padrão de importação é:
> 
> ```
> from pyspark.sql import functions as F
> ```
> 
> Importar como `F` evita que `sum`, `max` e `round` do Spark escondam as funções do Python.
> 
> As operações se dividem em dois grupos:
> 
> - **Transformações** devolvem um DataFrame novo e **não executam nada**: `select`, `filter` (ou `where`), `withColumn`, `withColumnRenamed`, `drop`, `join`, `groupBy`.
> - **Ações** disparam a execução: `show`, `display`, `count`, `collect` e `write`.
> 
> Isso é a **avaliação preguiçosa** (lazy evaluation): o Spark só anota o plano e, na ação, o otimizador junta tudo, empurra filtros para perto da leitura e lê só as colunas usadas.
> 
> Três detalhes que pegam todo iniciante:
> 
> - Condições combinam com `&`, `|` e `~`, **com parênteses** em cada parte: `(F.col("a") > 1) & (F.col("b") == "x")`. O `and` do Python não funciona com colunas.
> - DataFrames são **imutáveis**: `df.filter(...)` sozinho não muda `df`; é preciso guardar o resultado numa variável.
> - Comparações com nulo dão nulo, e o `filter` descarta essas linhas, exatamente como no SQL.

![[de-3-1.svg]]
*Figura 3.1 — Transformações montam o plano; a ação dispara a execução.*

> [!tip] Como para uma criança — A lista de compras
> Escrever "comprar arroz, depois feijão, depois leite" numa lista não enche a geladeira: isso são as transformações. Só quando você vai ao mercado (a ação) tudo acontece, e aí você já pode planejar o caminho mais curto pelos corredores. O Spark faz isso: espera você pedir o resultado para organizar o trabalho do jeito mais eficiente.

> [!example] Exemplo Técnico — O modelo de staging em PySpark
> ```python
> from pyspark.sql import functions as F
> 
> raw = spark.read.table("loja.bronze.raw_pedidos")
> 
> stg = (
>     raw
>     .withColumn("status", F.lower(F.trim("status")))
>     .filter(F.col("status") != "teste")
>     .withColumn("valor_reais", F.col("valor_centavos") / 100)
>     .select("pedido_id", "cliente_id", "valor_reais", "status", "atualizado_em")
> )
> 
> stg.write.mode("overwrite").saveAsTable("loja.silver.stg_pedidos")  # ação
> ```
>
> É o mesmo modelo de staging que você vai escrever em SQL no capítulo de transformação, agora em PySpark. Nada roda até o saveAsTable. O nome loja.bronze.raw_pedidos tem três partes, catálogo.schema.tabela, que é como o Unity Catalog organiza as tabelas no Databricks. A divisão por 100 já dá decimal no Spark. Como withColumn com o nome de uma coluna existente a substitui, o status limpo toma o lugar do original.

> [!example] Exercício de PySpark — Staging em PySpark
> Implemente stg_pedidos(raw), que recebe o DataFrame bruto (colunas pedido_id, cliente_id, valor_centavos, status, atualizado_em, carregado_em) e devolve um DataFrame com pedido_id, cliente_id, valor_reais (centavos ÷ 100), status sem espaços nas pontas e em minúsculas, e atualizado_em, nessa ordem. Remova as linhas cujo status limpo é "teste". Não deduplique.
>
> **Testes:**
> - colunas certas, na ordem pedida
> - 9 linhas: todas as versões menos o pedido de teste
> - status padronizado: só "pago", "criado" e "cancelado"
> - valor em reais com decimais
>
> **Dica:** Encadeie withColumn (para o status e para o valor), filter e select. F.lower(F.trim("status")) limpa o texto.

> [!success]- Solução — Staging em PySpark
> ```python
> from pyspark.sql import functions as F
> 
> def stg_pedidos(raw):
>     return (
>         raw
>         .withColumn("status", F.lower(F.trim("status")))
>         .filter(F.col("status") != "teste")
>         .withColumn("valor_reais", F.col("valor_centavos") / 100)
>         .select("pedido_id", "cliente_id", "valor_reais", "status", "atualizado_em")
>     )
> ```

> [!question]- Checkpoint de Compreensão: Por que df.filter(F.col("x") > 1) numa célula, sozinho, não muda nada em df?
> **Resposta-chave:** Porque DataFrames são imutáveis e filter é uma transformação: devolve um DataFrame novo, que precisa ser guardado numa variável. E nada é executado até uma ação.

## Agregações, joins e janelas no PySpark

> [!info] Essência
> Tudo o que você faz em SQL tem um equivalente direto em PySpark:
> 
> - `GROUP BY` vira `df.groupBy("dia").agg(F.sum("valor").alias("receita"))`. Use sempre `.alias()` para dar nome à coluna agregada, senão ela se chama `sum(valor)`.
> - `JOIN` vira `pedidos.join(clientes, on="cliente_id", how="left")`. Passar o nome da coluna em `on` deixa só uma cópia dela no resultado; com uma condição (`pedidos.cliente_id == clientes.id`) as duas ficam, e nomes repetidos viram ambiguidade.
> - Os tipos de join são os mesmos do SQL, mais dois muito úteis: `left_semi` (linhas da esquerda que **têm** par) e `left_anti` (as que **não têm**, ótimo para achar órfãos).
> - `ROW_NUMBER() OVER (...)` vira uma **janela**:
> 
> ```
> from pyspark.sql.window import Window
> w = Window.partitionBy("pedido_id").orderBy(F.col("atualizado_em").desc())
> df.withColumn("rn", F.row_number().over(w)).filter(F.col("rn") == 1)
> ```
> 
> No PySpark, `orderBy(F.col("x").desc())` coloca os nulos **por último** e a ordem crescente os coloca **primeiro**, igual ao Spark SQL.
> 
> Um aviso sobre `dropDuplicates(["pedido_id"])`: ele mantém **uma linha qualquer** de cada pedido, não necessariamente a mais recente. Para "a última versão", use a janela com ordem explícita, que dá sempre o mesmo resultado.
> 
> E para inspecionar resultados no notebook: `display(df)` no Databricks, `df.show()` em qualquer Spark. Evite `collect()` em tabelas grandes: ele traz tudo para a memória de uma só máquina.

> [!tip] Como para uma criança — Organizar figurinhas
> Agrupar é separar as figurinhas por time e contar quantas tem de cada um. Juntar é colar ao lado de cada figurinha o nome do estádio do time, que está em outro caderno. A janela é ordenar as figurinhas repetidas de cada jogador e ficar com a mais nova, sem misturar jogadores.

> [!example] Exemplo Técnico — Última versão de cada pedido e receita por dia
> ```python
> from pyspark.sql import functions as F
> from pyspark.sql.window import Window
> 
> w = Window.partitionBy("pedido_id").orderBy(
>     F.col("atualizado_em").desc(), F.col("carregado_em").desc()
> )
> 
> atuais = (
>     raw.withColumn("rn", F.row_number().over(w))
>        .filter(F.col("rn") == 1)
>        .drop("rn")
> )
> 
> receita = (
>     atuais.filter(F.lower(F.trim("status")) == "pago")
>           .groupBy(F.to_date("atualizado_em").alias("dia"))
>           .agg(F.round(F.sum(F.col("valor_centavos") / 100), 2).alias("receita"))
>           .orderBy("dia")
> )
> ```
>
> A janela numera as versões de cada pedido da mais nova para a mais antiga, com carregado_em como desempate. Sobra uma linha por pedido. A receita usa essa versão atual, limpa o status antes de comparar e agrupa pela data. F.to_date converte o texto em data, e o alias dá nome à coluna do groupBy.

> [!example] Exercício de PySpark — A última versão com Window
> Implemente ultima_versao(raw): uma linha por pedido_id, a de maior atualizado_em (em empate, a de maior carregado_em), mantendo todas as colunas originais e sem colunas extras.
>
> **Testes:**
> - uma linha por pedido
> - o pedido 101 fica pago e o 104 fica cancelado
> - no empate do 102, fica a carga mais recente
> - sem colunas extras (como rn)
>
> **Dica:** Window.partitionBy("pedido_id").orderBy(F.col("atualizado_em").desc(), F.col("carregado_em").desc()), depois row_number, filtro rn == 1 e drop("rn").

> [!success]- Solução — A última versão com Window
> ```python
> from pyspark.sql import functions as F
> from pyspark.sql.window import Window
> 
> def ultima_versao(raw):
>     w = Window.partitionBy("pedido_id").orderBy(F.col("atualizado_em").desc(), F.col("carregado_em").desc())
>     return raw.withColumn("rn", F.row_number().over(w)).filter(F.col("rn") == 1).drop("rn")
> ```

> [!example] Exercício de PySpark — Receita por cidade com join
> Implemente receita_por_cidade(pedidos, clientes). pedidos tem pedido_id, cliente_id e valor_reais (já deduplicados); clientes tem cliente_id e cidade. Devolva cidade e receita (soma de valor_reais arredondada com F.round(..., 2)), ordenado por receita decrescente. Pedidos de clientes que não estão em clientes entram com cidade "desconhecida".
>
> **Testes:**
> - receita por cidade, da maior para a menor
> - o pedido de cliente sem cadastro não some
> - a coluna se chama receita
>
> **Dica:** Use how="left" para não perder pedidos, F.coalesce para trocar a cidade nula e .alias("receita") na agregação.

> [!success]- Solução — Receita por cidade com join
> ```python
> from pyspark.sql import functions as F
> 
> def receita_por_cidade(pedidos, clientes):
>     return (
>         pedidos.join(clientes, on="cliente_id", how="left")
>                .withColumn("cidade", F.coalesce(F.col("cidade"), F.lit("desconhecida")))
>                .groupBy("cidade")
>                .agg(F.round(F.sum("valor_reais"), 2).alias("receita"))
>                .orderBy(F.col("receita").desc())
>     )
> ```

> [!question]- Checkpoint de Compreensão: Por que dropDuplicates(["pedido_id"]) não serve para pegar a última versão de cada pedido?
> **Resposta-chave:** Porque ele mantém uma linha qualquer de cada pedido, sem garantir qual. Para a mais recente, é preciso uma janela com orderBy explícito e row_number = 1.

## Como o Spark executa: partições, shuffle e broadcast

> [!info] Essência
> Para escrever PySpark que roda rápido e barato, basta entender uma ideia: **mover dados pela rede é caro**.
> 
> O Spark divide cada DataFrame em **partições**, pedaços processados em paralelo pelos executores. Operações como `filter`, `select` e `withColumn` funcionam partição por partição, sem conversar com as outras: são as **transformações estreitas**, baratas.
> 
> Já `groupBy`, `join`, `distinct`, `orderBy` e janelas precisam juntar no mesmo lugar todas as linhas com a mesma chave. Os dados são redistribuídos entre as máquinas, num **shuffle**: são as **transformações largas**, que dividem o trabalho em etapas (stages) e costumam ser o gargalo.
> 
> As técnicas que mais ajudam no dia a dia:
> 
> - **Filtrar e selecionar cedo**, antes de joins e agregações, para que menos dados entrem no shuffle.
> - **Broadcast join**: quando um lado do join é pequeno (uma dimensão de alguns MB), o Spark manda uma cópia dele para cada executor e evita o shuffle do lado grande. Ele faz isso sozinho abaixo de um limite de tamanho, e você pode pedir com `F.broadcast(dim)`.
> - **Desbalanceamento (skew)**: se uma chave concentra milhões de linhas (o "cliente genérico"), uma tarefa demora muito mais que as outras. A execução adaptativa (AQE), ligada por padrão no Databricks, já divide parte desses casos.
> - **Cache** só quando o mesmo DataFrame é reutilizado várias vezes na mesma execução.
> 
> Para investigar lentidão, use `df.explain()` (o plano de execução) e a **Spark UI** do cluster, que mostra o tempo de cada stage e o volume de shuffle.

![[de-3-3.svg]]
*Figura 3.2 — No shuffle, as linhas com a mesma chave atravessam a rede até a mesma partição.*

> [!tip] Como para uma criança — A gincana da escola
> Cada sala conta as próprias latinhas sem sair do lugar: é rápido (estreito). Mas para saber o total por cor de latinha, todas as latinhas azuis têm de ir para uma sala, as verdes para outra: todo mundo corre pelos corredores (shuffle). E se a lista de cores é curtinha, é melhor fazer uma cópia dela para cada sala do que levar todas as latinhas até a lista (broadcast).

> [!example] Exemplo Técnico — Enriquecer pedidos com uma dimensão pequena
> ```python
> from pyspark.sql import functions as F
> 
> pedidos = spark.read.table("loja.silver.pedidos")      # bilhões de linhas
> clientes = spark.read.table("loja.silver.dim_cliente")  # alguns MB
> 
> enriquecido = (
>     pedidos
>     .filter(F.col("dt") >= "2024-06-01")             # filtra antes do join
>     .select("pedido_id", "cliente_id", "valor_reais") # só o necessário
>     .join(F.broadcast(clientes.select("cliente_id", "cidade")), "cliente_id", "left")
> )
> 
> enriquecido.explain()  # procure BroadcastHashJoin no plano
> ```
>
> O filtro e o select reduzem o lado grande antes do join. O broadcast envia a dimensão pequena para todos os executores, e o join acontece sem shuffle dos pedidos. No plano, BroadcastHashJoin confirma a estratégia; SortMergeJoin indicaria shuffle dos dois lados.

> [!example] Exercício de PySpark — Join com broadcast e filtro antes
> Implemente enriquecer(pedidos, clientes, desde). pedidos tem pedido_id, cliente_id, dt (texto AAAA-MM-DD), valor_reais e payload; clientes tem cliente_id, nome e cidade. Filtre os pedidos com dt >= desde, mantenha só pedido_id, cliente_id e valor_reais, e faça um left join com F.broadcast de clientes trazendo apenas a cidade. Resultado: cliente_id, pedido_id, valor_reais, cidade.
>
> **Testes:**
> - só os pedidos a partir da data, com a cidade
> - nada de payload nem nome no resultado
> - o join usa F.broadcast no lado pequeno
>
> **Dica:** Filtre e selecione os pedidos primeiro; do lado de clientes, selecione cliente_id e cidade e envolva com F.broadcast. Um join por nome de coluna põe a chave primeiro.

> [!success]- Solução — Join com broadcast e filtro antes
> ```python
> from pyspark.sql import functions as F
> 
> def enriquecer(pedidos, clientes, desde):
>     menores = (
>         pedidos.filter(F.col("dt") >= desde)
>                .select("pedido_id", "cliente_id", "valor_reais")
>     )
>     dim = F.broadcast(clientes.select("cliente_id", "cidade"))
>     return menores.join(dim, "cliente_id", "left")
> ```

> [!question]- Checkpoint de Compreensão: Que tipo de operação causa shuffle e por que isso importa?
> **Resposta-chave:** Operações largas, como groupBy, join, distinct, orderBy e janelas, que precisam juntar linhas da mesma chave. O shuffle move dados pela rede e costuma ser a parte mais lenta e cara do job.

## Para se aprofundar

- [Quickstart: DataFrame](https://spark.apache.org/docs/latest/api/python/getting_started/quickstart_df.html) — Documentação do Apache Spark. Tutorial oficial de PySpark: criar, transformar e agregar DataFrames.
- [Performance Tuning](https://spark.apache.org/docs/latest/sql-performance-tuning.html) — Documentação do Apache Spark. Broadcast join, execução adaptativa (AQE) e skew.

---

## Caderno de Prática & Suas Notas Feynman

### Por que no PySpark se escreve (cond1) & (cond2) em vez de cond1 and cond2?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque F.col(...) > 1 não é um True ou False do Python: é uma expressão que o Spark vai avaliar linha a linha depois. O and tenta transformar a expressão em bool na hora, o que não faz sentido. Os operadores & e | montam uma nova expressão, e os parênteses são necessários porque & tem precedência maior que > e ==.

### Recordação Ativa

> [!question]- 1. Explique a diferença entre transformação e ação no Spark e dê três exemplos de cada.
> Transformações devolvem um DataFrame novo e só anotam o plano (select, filter, withColumn, join, groupBy). Ações disparam a execução do plano otimizado (show/display, count, collect, write). Isso é a avaliação preguiçosa.

> [!question]- 2. Escreva de memória, em PySpark, a deduplicação "última versão por pedido".
> w = Window.partitionBy("pedido_id").orderBy(F.col("atualizado_em").desc(), F.col("carregado_em").desc()); df.withColumn("rn", F.row_number().over(w)).filter(F.col("rn") == 1).drop("rn").

> [!question]- 3. O que é shuffle, quais operações o causam e duas formas de reduzi-lo?
> É a redistribuição de dados entre máquinas para juntar linhas da mesma chave, causada por groupBy, join, distinct, orderBy e janelas. Reduz-se filtrando e selecionando antes, e usando broadcast join quando um dos lados é pequeno.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
