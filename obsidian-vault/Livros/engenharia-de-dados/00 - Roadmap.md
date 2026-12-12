---
type: codice-book
title: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
topic: "Engenharia de Dados"
progress_percent: 0
chapters_practiced: "0/7"
tags:
  - codice
  - roadmap
---

# Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem

> Do SQL Server ao Databricks: modelagem dimensional, PySpark, ingestão incremental, Delta Lake, camadas medalhão, Lakeflow Jobs e operação em produção, com exercícios de SQL, Python e PySpark que rodam no navegador.

- **Progresso:** 0/7 capítulos dominados (0%)
- **Quadro visual:** [[engenharia-de-dados.canvas|Abrir Roadmap no Obsidian Canvas]]
- **Voltar ao índice:** [[00 - Índice Códice (MOC)]]

## Mapa do Roadmap

```mermaid
flowchart LR
  C1["Cap 1: O Que um Time de Engenharia de Dados Faz"]
  C2["Cap 2: Modelagem Dimensional: Fatos, Dimensões e Grão"]
  C1 --> C2
  C3["Cap 3: PySpark Essencial para o Dia a Dia"]
  C2 --> C3
  C4["Cap 4: Ingestão: Trazer Dados sem Perder nem Duplicar"]
  C3 --> C4
  C5["Cap 5: Transformação: Camadas, SQL e Pipelines Declarativos"]
  C4 --> C5
  C6["Cap 6: Orquestração com Lakeflow Jobs: DAGs, Falhas e Backfill"]
  C5 --> C6
  C7["Cap 7: Operar em Produção e Seus Primeiros Meses no Time"]
  C6 --> C7
```

## Capítulos por Fase

### Fundamentos

- [ ] [[Cap 01 - O Que um Time de Engenharia de Dados Faz]] (16 min) — Descrever o ciclo de vida dos dados, onde cada tipo de armazenamento entra e quais tarefas chegam para um engenheiro de dados no dia a dia.
- [ ] [[Cap 02 - Modelagem Dimensional- Fatos, Dimensões e Grão]] (20 min) — Ler e consultar um esquema estrela, declarar o grão de uma tabela fato e fazer a junção "no tempo" com uma dimensão que guarda histórico (SCD tipo 2).

### Mecanismos

- [ ] [[Cap 03 - PySpark Essencial para o Dia a Dia]] (32 min) — Escrever transformações em PySpark (filtros, colunas, agregações, joins e janelas), entender por que o Spark é preguiçoso e reconhecer as operações que causam shuffle.
- [ ] [[Cap 04 - Ingestão- Trazer Dados sem Perder nem Duplicar]] (28 min) — Implementar uma carga incremental com watermark, tornar a carga idempotente com upsert e escolher formato e particionamento dos arquivos.
- [ ] [[Cap 05 - Transformação- Camadas, SQL e Pipelines Declarativos]] (28 min) — Construir as camadas staging, intermediária e gold em SQL, deduplicar versões com ROW_NUMBER e declarar tabelas com expectativas de qualidade nos pipelines do Databricks.

### Aplicação

- [ ] [[Cap 06 - Orquestração com Lakeflow Jobs- DAGs, Falhas e Backfill]] (28 min) — Ler um job do Databricks, calcular a ordem de execução das tarefas, reprocessar dias que faltaram e configurar retries só para erros temporários.

### Domínio

- [ ] [[Cap 07 - Operar em Produção e Seus Primeiros Meses no Time]] (24 min) — Monitorar freshness e SLAs, estimar e reduzir o custo das consultas e ter um plano concreto para os primeiros 90 dias no time.

## Referências

- **Fundamentals of Data Engineering** — Joe Reis e Matt Housley, O’Reilly, 2022. O livro de referência sobre o ciclo de vida dos dados e o papel do engenheiro de dados.
- [The Data Warehouse Toolkit (3ª edição)](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/) — Ralph Kimball e Margy Ross, Wiley, 2013. A obra clássica de modelagem dimensional: fatos, dimensões, grão e SCD.
- **Designing Data-Intensive Applications** — Martin Kleppmann, O’Reilly. Fundamentos de armazenamento, replicação, batch e streaming, para ir além do básico.
- [PySpark — documentação oficial](https://spark.apache.org/docs/latest/api/python/getting_started/quickstart_df.html) — Apache Software Foundation. DataFrames, funções e janelas na API de Python do Spark.
- [Delta Lake — documentação](https://docs.delta.io/latest/index.html) — Linux Foundation / Delta Lake. Log de transações, MERGE, time travel e organização dos arquivos.
- [What is a Medallion Architecture?](https://www.databricks.com/glossary/medallion-architecture) — Databricks. As camadas bronze, prata e ouro descritas por quem popularizou o termo.
- [Lakeflow Jobs](https://docs.databricks.com/aws/en/jobs/) — Documentação do Databricks. Orquestração de notebooks, SQL e pipelines no Databricks.
- [About Change Data Capture (SQL Server)](https://learn.microsoft.com/en-us/sql/relational-databases/track-changes/about-change-data-capture-sql-server) — Microsoft Learn. Como capturar inserts, updates e deletes do SQL Server.
- [Data Engineering Zoomcamp](https://github.com/DataTalksClub/data-engineering-zoomcamp) — DataTalks.Club. Curso gratuito com projeto completo para praticar depois deste livro.
