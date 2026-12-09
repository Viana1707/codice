---
type: codice-book
title: "Qualidade de Dados a Fundo: Da Métrica ao Contrato"
topic: "Data Quality"
progress_percent: 0
chapters_practiced: "0/6"
tags:
  - codice
  - roadmap
---

# Qualidade de Dados a Fundo: Da Métrica ao Contrato

> Do que é dado "bom" até testes no pipeline, contratos, observabilidade, SLOs e gestão de incidentes: um roadmap prático para dados confiáveis em produção.

- **Progresso:** 0/6 capítulos dominados (0%)
- **Quadro visual:** [[data-quality.canvas|Abrir Roadmap no Obsidian Canvas]]
- **Voltar ao índice:** [[00 - Índice Códice (MOC)]]

## Mapa do Roadmap

```mermaid
flowchart LR
  C1["Cap 1: O Que É Qualidade de Dados (de Verdade)"]
  C2["Cap 2: Profiling, Métricas e Limiares"]
  C1 --> C2
  C3["Cap 3: Testes de Dados no Pipeline"]
  C2 --> C3
  C4["Cap 4: Contratos de Dados e Prevenção na Origem"]
  C3 --> C4
  C5["Cap 5: Observabilidade e Detecção de Anomalias"]
  C4 --> C5
  C6["Cap 6: SLOs, Incidentes e Cultura de Qualidade"]
  C5 --> C6
```

## Capítulos por Fase

### Fundamentos

- [ ] [[Cap 01 - O Que É Qualidade de Dados (de Verdade)]] (15 min) — Definir qualidade de dados como adequação ao uso, aplicar as seis dimensões clássicas a uma tabela real e explicar por que corrigir perto da origem é mais barato.

### Mecanismos

- [ ] [[Cap 02 - Profiling, Métricas e Limiares]] (15 min) — Fazer o profiling de uma tabela, transformar dimensões em métricas (SLIs) e escolher entre limiares estáticos e dinâmicos para alertar sem gerar ruído.
- [ ] [[Cap 03 - Testes de Dados no Pipeline]] (15 min) — Posicionar testes nas camadas certas do pipeline, escolher o tipo de teste para cada risco e decidir entre bloquear, alertar ou colocar registros em quarentena.

### Aplicação

- [ ] [[Cap 04 - Contratos de Dados e Prevenção na Origem]] (11 min) — Escrever um contrato de dados entre produtor e consumidores e classificar mudanças de schema como compatíveis ou incompatíveis, aplicando versionamento para mudanças que quebram.
- [ ] [[Cap 05 - Observabilidade e Detecção de Anomalias]] (15 min) — Monitorar os cinco pilares da observabilidade de dados, detectar anomalias considerando sazonalidade e usar a linhagem para medir impacto e encontrar a causa raiz.

### Domínio

- [ ] [[Cap 06 - SLOs, Incidentes e Cultura de Qualidade]] (11 min) — Definir SLOs de dados com orçamento de erro, conduzir um incidente de dados do alerta ao post-mortem e estruturar responsabilidades para a qualidade se sustentar.
