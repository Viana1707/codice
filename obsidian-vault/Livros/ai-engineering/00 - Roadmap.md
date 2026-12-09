---
type: codice-book
title: "AI Engineering: Do Token à Produção Confiável"
topic: "AI Engineering"
progress_percent: 0
chapters_practiced: "0/5"
tags:
  - codice
  - roadmap
---

# AI Engineering: Do Token à Produção Confiável

> Um roadmap direto ao ponto para dominar LLMs por dentro, Structured Outputs, RAG, Agentes, Evals e arquitetura de IA em produção — sem hype.

- **Progresso:** 0/5 capítulos dominados (0%)
- **Quadro visual:** [[ai-engineering.canvas|Abrir Roadmap no Obsidian Canvas]]
- **Voltar ao índice:** [[00 - Índice Códice (MOC)]]

## Mapa do Roadmap

```mermaid
flowchart LR
  C1["Cap 1: Como um LLM Realmente Gera Texto"]
  C2["Cap 2: Prompt Estrutural, JSON Schema e Tool Calling"]
  C1 --> C2
  C3["Cap 3: Embeddings, Busca Vetorial e RAG"]
  C2 --> C3
  C4["Cap 4: Agentes, Workflows e Guardrails"]
  C3 --> C4
  C5["Cap 5: Evals, Custo, Latência e Produção"]
  C4 --> C5
```

## Capítulos por Fase

### Fundamentos

- [ ] [[Cap 01 - Como um LLM Realmente Gera Texto]] (11 min) — Explicar tokenização, distribuição de probabilidade do próximo token, papel da temperature e o mecanismo de atenção na janela de contexto.

### Mecanismos

- [ ] [[Cap 02 - Prompt Estrutural, JSON Schema e Tool Calling]] (11 min) — Separar instruções confiáveis de dados de usuário, impor contratos JSON Schema e implementar o ciclo de Tool Calling.

### Aplicação

- [ ] [[Cap 03 - Embeddings, Busca Vetorial e RAG]] (12 min) — Entender como embeddings capturam significado semântico e como projetar um pipeline RAG com chunking, busca híbrida e reranking.
- [ ] [[Cap 04 - Agentes, Workflows e Guardrails]] (10 min) — Escolher entre workflows previsíveis e agentes em loop ReAct, aplicando limites rígidos de passos, custo e validação.

### Domínio

- [ ] [[Cap 05 - Evals, Custo, Latência e Produção]] (11 min) — Construir suítes de avaliação automatizada (Evals) e otimizar tempo de resposta e custo com streaming, prompt caching e roteamento.
