---
type: codice-chapter
book: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
book_slug: "engenharia-de-dados"
topic: "Engenharia de Dados"
phase: "Mecanismos"
order: 5
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - engenharia-de-dados
  - mecanismos
---

# Capítulo 5: Transformação: Camadas, SQL e Pipelines Declarativos

> **Livro:** [[Livros/engenharia-de-dados/00 - Roadmap.md|Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem]] · **Fase:** Mecanismos · **Tempo estimado:** 28 min

**Objetivo:** Construir as camadas staging, intermediária e gold em SQL, deduplicar versões com ROW_NUMBER e declarar tabelas com expectativas de qualidade nos pipelines do Databricks.

**Pré-requisitos:** [[Cap 04 - Ingestão- Trazer Dados sem Perder nem Duplicar]]

**Conceitos conectados:** [[ELT]] · [[Arquitetura Medalhão]] · [[Camada de Staging]] · [[Bronze - raw]] · [[Prata - staging]] · [[Intermediária]] · [[Ouro - marts]] · [[Deduplicação]] · [[Funções de Janela]] · [[ROWNUMBER]] · [[Lakeflow Pipelines]] · [[Expectativas de Dados]] · [[Testes de Dados]] · [[Linhagem de Dados]] · [[Lakeflow pipelines]] · [[Spark Declarative Pipelines]]

---

## ELT e as camadas bronze, prata e ouro

> [!info] Essência
> Antigamente os dados eram transformados **antes** de entrar no warehouse (ETL), porque armazenamento e processamento eram caros. Hoje o padrão é **ELT**: extrair, carregar bruto e transformar **dentro** do warehouse com SQL, aproveitando que ele escala e que SQL é a língua comum entre engenharia e análise.
> 
> As transformações são organizadas em **camadas**, cada uma lendo só a anterior. Os nomes variam (a Databricks chama de arquitetura medalhão; o dbt usa staging, intermediate e marts), mas a ideia é a mesma:
> 
> - **Bronze / raw**: cópia fiel da origem, com todas as versões, nunca editada à mão. É o seguro do time: se uma regra estava errada, dá para recalcular tudo a partir dela.
> - **Prata / staging**: uma tabela por tabela de origem, com **limpeza mecânica**: renomear colunas, converter tipos (centavos para reais, texto para data), padronizar valores (`lower(trim(status))`) e remover registros de teste. Nada de regra de negócio ainda.
> - **Intermediária**: deduplicação, junções e regras de negócio reaproveitáveis.
> - **Ouro / marts**: fatos e dimensões prontos para o BI, com nomes que o negócio entende.
> 
> No Databricks, as camadas costumam virar schemas do Unity Catalog, como `loja.bronze`, `loja.silver` e `loja.gold`, com permissões diferentes: quase ninguém escreve na bronze e os analistas leem a gold.
> 
> A vantagem é a **rastreabilidade**: quando um número está estranho no dashboard, você desce camada por camada até achar onde ele mudou. E cada camada é pequena o bastante para ser testada e revisada num pull request.

![[de-5-1.svg]]
*Figura 5.1 — Bronze, prata, intermediária e ouro: cada camada lê só a anterior.*

> [!tip] Como para uma criança — A cozinha do restaurante
> Os ingredientes chegam do fornecedor e vão para a despensa sem mexer (bronze). Depois são lavados e cortados (prata). Aí viram molhos e massas de base (intermediária). Só no fim o prato é montado do jeito que o cliente pediu (ouro). Se o prato ficou salgado, o chef volta etapa por etapa para descobrir onde o sal entrou.

> [!example] Exemplo Técnico — Modelo de staging: limpeza mecânica
> ```sql
> -- loja.silver.stg_pedidos: uma linha por versão, já limpa
> SELECT
>   pedido_id,
>   cliente_id,
>   valor_centavos / 100.0       AS valor_reais,
>   lower(trim(status))          AS status,
>   atualizado_em
> FROM loja.bronze.raw_pedidos
> WHERE lower(trim(status)) <> 'teste';
> ```
>
> O 100.0 garante divisão decimal (no SQL Server e no SQLite, 100 inteiro faria divisão inteira). lower(trim()) faz " pago ", "PAGO" e "Pago" virarem o mesmo valor. O filtro tira o pedido de teste. Nada aqui é regra de negócio: o modelo ainda tem uma linha por versão, e a deduplicação fica para a próxima camada. É o mesmo modelo que você escreveu em PySpark no capítulo 3.

> [!example] Exercício SQL — Modelo de staging
> Escreva o stg_pedidos a partir de raw_pedidos: pedido_id, cliente_id, valor_reais (valor_centavos ÷ 100, com decimais), status sem espaços nas pontas e em minúsculas, e atualizado_em. Exclua os registros cujo status limpo é 'teste'. Mantenha todas as versões (não deduplique).
>
> **Dica:** Divida por 100.0 (e não por 100) e use lower(trim(status)) no SELECT e no WHERE.

> [!success]- Solução — Modelo de staging
> ```sql
> SELECT pedido_id, cliente_id, valor_centavos / 100.0 AS valor_reais, lower(trim(status)) AS status, atualizado_em
> FROM raw_pedidos
> WHERE lower(trim(status)) <> 'teste';
> ```

> [!question]- Checkpoint de Compreensão: O que pertence à camada de staging e o que não pertence?
> **Resposta-chave:** Pertence limpeza mecânica: nomes, tipos, padronização de valores e remoção de testes. Não pertence regra de negócio nem deduplicação, que ficam nas camadas seguintes.

## Deduplicar versões com ROW_NUMBER

> [!info] Essência
> A camada bruta tem várias versões do mesmo pedido e, às vezes, a mesma versão carregada duas vezes. Para a análise, quase sempre queremos **uma linha por pedido, com a versão mais recente**. O padrão para isso, em qualquer banco moderno, é a função de janela `ROW_NUMBER()`:
> 
> ```
> ROW_NUMBER() OVER (
>   PARTITION BY pedido_id
>   ORDER BY atualizado_em DESC, carregado_em DESC
> )
> ```
> 
> Ela numera as linhas **dentro de cada pedido** (PARTITION BY), começando em 1 pela mais recente (ORDER BY ... DESC). Depois é só manter `rn = 1` numa CTE. O segundo critério de ordenação (`carregado_em`) **desempata** quando duas linhas têm o mesmo `atualizado_em`, como o pedido 102 carregado duas vezes; sem desempate, o banco pode escolher qualquer uma e o resultado muda de uma execução para outra.
> 
> Por que não `SELECT DISTINCT`? Porque as versões não são idênticas: "criado" e "pago" são linhas diferentes e o DISTINCT mantém as duas. E por que não `GROUP BY pedido_id` com `MAX(atualizado_em)`? Porque o MAX acha a data, mas não diz qual **status** acompanha essa data; você teria de juntar de volta com a própria tabela.
> 
> Vários warehouses têm atalho para isso: `QUALIFY ROW_NUMBER() OVER (...) = 1`, que o Databricks SQL aceita. O SQLite não tem QUALIFY, então nos exercícios usamos a CTE, que funciona em todo lugar.

> [!tip] Como para uma criança — As versões do trabalho escolar
> Você salvou o trabalho como "final", "final2" e "final_agora_vai". Para entregar, você ordena as versões pela data de cada trabalho e pega a primeira da lista, a mais nova. ROW_NUMBER faz isso para cada trabalho da turma ao mesmo tempo: numera as versões de cada aluno e fica com a de número 1.

> [!example] Exemplo Técnico — Última versão de cada pedido
> ```sql
> WITH versoes AS (
>   SELECT *,
>          ROW_NUMBER() OVER (
>            PARTITION BY pedido_id
>            ORDER BY atualizado_em DESC, carregado_em DESC
>          ) AS rn
>   FROM raw_pedidos
> )
> SELECT pedido_id, lower(trim(status)) AS status, atualizado_em
> FROM versoes
> WHERE rn = 1;
> ```
>
> Para o pedido 104 há duas versões: "cancelado" (06-03) recebe rn = 1 e "criado" (06-02) recebe rn = 2. Para o 102, as duas linhas têm o mesmo atualizado_em e o desempate por carregado_em escolhe sempre a mesma. O filtro rn = 1 tem de ficar fora da CTE porque funções de janela são calculadas depois do WHERE.

> [!example] Exercício SQL — Uma linha por pedido
> A partir de raw_pedidos, devolva a versão mais recente de cada pedido (maior atualizado_em; em empate, maior carregado_em): pedido_id, status limpo (lower(trim)), valor_reais (valor_centavos ÷ 100.0) e atualizado_em. Exclua o pedido de teste (status limpo 'teste').
>
> **Dica:** Calcule ROW_NUMBER() numa CTE e filtre rn = 1 na consulta de fora.

> [!success]- Solução — Uma linha por pedido
> ```sql
> WITH versoes AS (
>   SELECT *,
>          ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY atualizado_em DESC, carregado_em DESC) AS rn
>   FROM raw_pedidos
> )
> SELECT pedido_id, lower(trim(status)) AS status, valor_centavos / 100.0 AS valor_reais, atualizado_em
> FROM versoes
> WHERE rn = 1 AND lower(trim(status)) <> 'teste';
> ```

> [!question]- Checkpoint de Compreensão: Por que a deduplicação precisa de um critério de desempate no ORDER BY?
> **Resposta-chave:** Porque, se duas versões têm o mesmo atualizado_em, o banco pode escolher qualquer uma e o resultado deixa de ser determinístico entre execuções.

## Pipelines declarativos e testes no Databricks

> [!info] Essência
> Escrever cada camada como um notebook solto funciona, mas o time precisa de mais: ordem de execução automática, testes, histórico e reprocessamento. No Databricks há dois caminhos comuns, e você pode encontrar qualquer um deles:
> 
> - **Lakeflow pipelines** (antes chamados de Delta Live Tables), construídos sobre o **Spark Declarative Pipelines**. Você **declara** cada tabela como uma função PySpark (ou um SELECT em SQL) e o Databricks descobre as dependências, cria as tabelas e roda tudo na ordem certa. Em Python o módulo é `from pyspark import pipelines as dp`, e os decoradores são `@dp.table` (tabela de streaming, incremental) e `@dp.materialized_view`.
> - **dbt** com o adaptador do Databricks: cada modelo é um SELECT e `{{ ref('modelo') }}` liga um modelo ao outro.
> 
> Nos pipelines declarativos, a qualidade entra como **expectativas** (expectations), regras escritas em SQL sobre cada linha:
> 
> - `@dp.expect("nome", "condição")`: só registra quantas linhas violaram, e elas seguem.
> - `@dp.expect_or_drop(...)`: descarta as linhas que violam.
> - `@dp.expect_or_fail(...)`: interrompe a atualização na primeira violação.
> 
> As métricas de violação aparecem na interface do pipeline, o que transforma "o número está estranho" em "38 linhas foram descartadas por valor negativo desde terça". Escolher a ação certa é decisão de negócio: descartar uma venda sem cliente pode esconder receita; falhar o pipeline inteiro por um campo opcional pode atrasar o painel da diretoria.

> [!tip] Como para uma criança — O controle de qualidade da fábrica
> Na esteira da fábrica, cada peça passa por um inspetor. Para alguns defeitos ele só anota (expect), para outros tira a peça da esteira (expect_or_drop) e, se encontra algo perigoso, para a linha inteira (expect_or_fail). No fim do dia, a planilha dele mostra quantas peças foram barradas e por quê.

> [!example] Exemplo Técnico — Uma tabela declarada com expectativas
> ```python
> from pyspark import pipelines as dp
> from pyspark.sql import functions as F
> 
> @dp.materialized_view(comment="Última versão de cada pedido, já validada")
> @dp.expect_or_fail("pedido_com_id", "pedido_id IS NOT NULL")
> @dp.expect_or_drop("valor_positivo", "valor_reais > 0")
> @dp.expect("status_conhecido", "status IN ('criado', 'pago', 'enviado', 'cancelado')")
> def int_pedidos_atuais():
>     stg = spark.read.table("stg_pedidos")  # outra tabela do mesmo pipeline
>     return ultima_versao(stg)
> ```
>
> Pedido sem id para tudo, porque indica um problema grave na origem. Valor não positivo é descartado. Status desconhecido só é contado, para alguém investigar sem travar o painel. Ler stg_pedidos pelo nome faz o pipeline entender que esta tabela depende dela e rodar as duas na ordem certa. ultima_versao é a função de janela do capítulo 3.

> [!example] Exercício SQL — O mart de receita diária
> Escreva o fct_receita_diaria direto da raw_pedidos (no Databricks seria a tabela intermediária do pipeline; aqui faça tudo numa consulta com CTE): deduplique para a versão mais recente de cada pedido, considere só pedidos cujo status limpo é 'pago' e devolva dia (date(atualizado_em)) e receita (soma de valor_centavos ÷ 100.0, com ROUND(x, 2)), ordenado por dia.
>
> **Dica:** Reaproveite a CTE com ROW_NUMBER da seção anterior e compare o status limpo.

> [!success]- Solução — O mart de receita diária
> ```sql
> WITH versoes AS (
>   SELECT *,
>          ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY atualizado_em DESC, carregado_em DESC) AS rn
>   FROM raw_pedidos
> )
> SELECT date(atualizado_em) AS dia, ROUND(SUM(valor_centavos / 100.0), 2) AS receita
> FROM versoes
> WHERE rn = 1 AND lower(trim(status)) = 'pago'
> GROUP BY date(atualizado_em)
> ORDER BY dia;
> ```

> [!example] Exercício de PySpark — Expectativas na mão
> Implemente aplica_expectativas(df, regras, acao). regras é um dicionário nome -> condição (uma coluna booleana, como F.col("valor_reais") > 0). Uma linha viola uma regra quando a condição NÃO é verdadeira (falso ou nulo). Devolva a tupla (df_resultado, violacoes), em que violacoes é um dicionário nome -> quantidade de linhas que violaram. Se acao == "drop", df_resultado tem só as linhas que passam em todas as regras; se acao == "warn", df_resultado é o df original.
>
> **Testes:**
> - conta violações, inclusive nulos
> - drop deixa só as linhas válidas
> - warn não remove nada
> - sem regras, nada muda
>
> **Dica:** Uma condição nula não é verdadeira: F.coalesce(cond, F.lit(False)) transforma nulo em falso. Para o drop, combine todas as condições com &.

> [!success]- Solução — Expectativas na mão
> ```python
> from pyspark.sql import functions as F
> 
> def aplica_expectativas(df, regras, acao):
>     violacoes = {}
>     passa_tudo = F.lit(True)
>     for nome, cond in regras.items():
>         ok = F.coalesce(cond, F.lit(False))
>         violacoes[nome] = df.filter(~ok).count()
>         passa_tudo = passa_tudo & ok
>     if acao == "drop":
>         return df.filter(passa_tudo), violacoes
>     return df, violacoes
> ```

> [!question]- Checkpoint de Compreensão: Qual a diferença entre expect, expect_or_drop e expect_or_fail?
> **Resposta-chave:** expect só registra as violações e deixa as linhas passarem; expect_or_drop descarta as linhas que violam; expect_or_fail interrompe a atualização na primeira violação.

## Para se aprofundar

- [Lakeflow Spark Declarative Pipelines](https://docs.databricks.com/aws/en/ldp/) — Documentação do Databricks. Como declarar tabelas, dependências e atualizações incrementais.
- [Manage data quality with pipeline expectations](https://docs.databricks.com/aws/en/ldp/expectations) — Documentação do Databricks. expect, expect_or_drop e expect_or_fail, com métricas de violação.
- [Window Functions](https://www.sqlite.org/windowfunctions.html) — Documentação oficial do SQLite. ROW_NUMBER, PARTITION BY e ORDER BY dentro de OVER (mesma sintaxe do Databricks SQL).

---

## Caderno de Prática & Suas Notas Feynman

### Por que o time não corrige os dados direto na camada bronze?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque a bronze é a cópia fiel da origem e o ponto de partida para recalcular tudo. Se ela for editada, perde-se a capacidade de reconstruir e auditar. A correção vai numa regra das camadas seguintes, versionada no git, ou na origem.

### Recordação Ativa

> [!question]- 1. Descreva as camadas bronze, prata, intermediária e ouro e o que acontece em cada uma.
> Bronze: cópia fiel da origem com todas as versões. Prata/staging: limpeza mecânica (nomes, tipos, padronização, remover testes). Intermediária: deduplicação, junções e regras de negócio. Ouro/marts: fatos, dimensões e métricas prontas para o BI. Cada uma lê só a anterior.

> [!question]- 2. Escreva de memória o padrão de deduplicação com ROW_NUMBER e explique cada parte.
> Numa CTE: ROW_NUMBER() OVER (PARTITION BY chave ORDER BY atualizado_em DESC, desempate DESC) AS rn; fora dela, WHERE rn = 1. PARTITION BY separa os grupos, ORDER BY DESC põe a mais nova em 1, o desempate deixa o resultado determinístico e o filtro fica fora porque janelas são calculadas depois do WHERE.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
