---
type: codice-book
title: "SQL na Prática: Da Primeira Consulta à Performance"
topic: "SQL"
progress_percent: 0
chapters_practiced: "0/5"
tags:
  - codice
  - roadmap
---

# SQL na Prática: Da Primeira Consulta à Performance

> Consultas, agregações, JOINs, CTEs, funções de janela, transações e índices, com exercícios que rodam de verdade no seu navegador.

- **Progresso:** 0/5 capítulos dominados (0%)
- **Quadro visual:** [[sql.canvas|Abrir Roadmap no Obsidian Canvas]]
- **Voltar ao índice:** [[00 - Índice Códice (MOC)]]

## Mapa do Roadmap

```mermaid
flowchart LR
  C1["Cap 1: Tabelas e Consultas Básicas"]
  C2["Cap 2: Agregações e Agrupamentos"]
  C1 --> C2
  C3["Cap 3: Juntando Tabelas com JOIN"]
  C2 --> C3
  C4["Cap 4: Subconsultas, CTEs e Funções de Janela"]
  C3 --> C4
  C5["Cap 5: Alterando Dados e Performance"]
  C4 --> C5
```

## Capítulos por Fase

### Fundamentos

- [ ] [[Cap 01 - Tabelas e Consultas Básicas]] (18 min) — Ler qualquer tabela com SELECT, filtrar com WHERE, ordenar com ORDER BY e tratar NULL corretamente.

### Mecanismos

- [ ] [[Cap 02 - Agregações e Agrupamentos]] (18 min) — Resumir dados com COUNT, SUM e AVG, agrupar com GROUP BY e filtrar grupos com HAVING.
- [ ] [[Cap 03 - Juntando Tabelas com JOIN]] (20 min) — Combinar tabelas com INNER JOIN e LEFT JOIN, encontrar registros sem correspondência e montar relatórios com várias tabelas.

### Aplicação

- [ ] [[Cap 04 - Subconsultas, CTEs e Funções de Janela]] (20 min) — Quebrar consultas complexas em etapas com subconsultas e WITH e calcular rankings e totais acumulados com funções de janela.

### Domínio

- [ ] [[Cap 05 - Alterando Dados e Performance]] (18 min) — Inserir, atualizar e apagar dados com segurança usando transações e acelerar consultas com índices e EXPLAIN.

## Referências

- [A Relational Model of Data for Large Shared Data Banks](https://doi.org/10.1145/362384.362685) — E. F. Codd, Communications of the ACM, 1970. O artigo que criou o modelo relacional em que todo banco SQL se baseia.
- [The SQL Language](https://www.postgresql.org/docs/current/tutorial-sql.html) — PostgreSQL — tutorial oficial. Tutorial oficial, gratuito e muito bem escrito, do básico a JOINs e agregações.
- [SQL As Understood By SQLite](https://www.sqlite.org/lang_select.html) — Documentação oficial do SQLite. Referência do dialeto usado nos exercícios deste livro.
- [Use The Index, Luke!](https://use-the-index-luke.com/) — Markus Winand. Performance de SQL e índices, gratuito online.
- [SQLBolt](https://sqlbolt.com/) — SQLBolt. Mais exercícios interativos para fixar a sintaxe.
