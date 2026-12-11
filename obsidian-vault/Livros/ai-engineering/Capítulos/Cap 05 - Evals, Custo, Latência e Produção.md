---
type: codice-chapter
book: "AI Engineering: Do Token à Produção Confiável"
book_slug: "ai-engineering"
topic: "AI Engineering"
phase: "Domínio"
order: 5
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - ai-engineering
  - domínio
---

# Capítulo 5: Evals, Custo, Latência e Produção

> **Livro:** [[Livros/ai-engineering/00 - Roadmap.md|AI Engineering: Do Token à Produção Confiável]] · **Fase:** Domínio · **Tempo estimado:** 11 min

**Objetivo:** Construir suítes de avaliação automatizada (Evals) e otimizar tempo de resposta e custo com streaming, prompt caching e roteamento.

**Pré-requisitos:** [[Cap 04 - Agentes, Workflows e Guardrails]]

**Conceitos conectados:** [[Latência]] · [[Evals]] · [[Prompt Caching]] · [[LLM-as-a-Judge]] · [[TTFT e Streaming]] · [[Model Routing]]

---

## Evals: Trocar o 'parece bom nos 3 testes' por engenharia

> [!info] Essência
> Em software tradicional temos testes unitários (`2 + 2 === 4`). Em IA, respostas variam em texto livre — então precisamos de **Evals** rodados automaticamente a cada mudança de prompt, chunking ou modelo.
> 
> Uma boa suíte combina 3 camadas:
> 1. **Asserções determinísticas:** JSON válido? Citou ao menos 1 ID real? Não vazou PII (CPF/chave)?
> 2. **Avaliação de RAG:** *Context Recall* (o documento certo foi recuperado?) e *Faithfulness* (a resposta inventou algo fora das fontes?).
> 3. **LLM-as-a-Judge com rubrica:** um modelo avaliador recebe uma nota de 1 a 5 com critérios objetivos comparando saída vs. gabarito humano (Golden Dataset de 30–100 casos reais, especialmente bugs que já aconteceram!).

![[ai-5-1.svg]]
*Figura 5.1 — Pirâmide de Evals: checagens baratas e determinísticas na base; juiz LLM no topo.*

> [!tip] Como para uma criança — Teste de colisão antes de mudar o motor
> Mudar o prompt sem rodar Evals é como trocar o freio de um carro, dar uma voltinha na garagem e achar que está seguro. O Golden Dataset é uma pista de testes com 50 curvas difíceis que já causaram acidentes antes: toda vez que você mexe no carro, ele precisa passar pelas 50 curvas sem bater.

> [!example] Exemplo Técnico — Caso de teste no Golden Dataset
> ```json
> {
>   "id": "eval-reembolso-fora-prazo",
>   "input": "Comprei há 12 dias, posso pedir reembolso integral?",
>   "expectedContextId": "pol-2026",
>   "mustNotContain": ["30 dias"],
>   "rubric": "Deve informar prazo de 7 dias corridos citando [pol-2026]."
> }
> ```
>
> Esse único caso verifica recuperação (expectedContextId), evita um erro histórico conhecido (mustNotContain) e define critério objetivo para o avaliador.

> [!question]- Checkpoint de Compreensão: Por que cada bug real encontrado em produção deve virar um novo caso no seu Golden Dataset de Evals?
> **Resposta-chave:** Para garantir teste de regressão: qualquer ajuste futuro em prompts, chunking ou troca de modelo será testado automaticamente contra aquela falha real.

## Streaming, Prompt Caching e Model Routing

> [!info] Essência
> Na percepção do usuário, duas métricas mandam na experiência:
> - **TTFT (Time To First Token):** quanto tempo até aparecer a primeira palavra.
> - **TPS (Tokens Per Second):** velocidade da leitura em fluxo.
> 
> Usar **Streaming (SSE)** reduz drasticamente o tempo percebido porque o texto começa a aparecer em ~300–600 ms em vez de esperar 8 segundos pela resposta inteira.
> 
> Para cortar custos de 50% a 80% em escala:
> 1. **Prompt Caching:** manter o `system` prompt e documentos fixos idênticos no início para a API reaproveitar o cálculo já feito.
> 2. **Model Routing:** tarefas simples (classificar, extrair, rotear) vão para modelos leves/rápidos; apenas raciocínio complexo vai para modelos maiores (*frontier*).

> [!tip] Como para uma criança — Atendimento de triagem no hospital
> Você não coloca um cirurgião-chefe para medir a febre de todo mundo que chega na porta (custa caro e gera fila). Uma triagem rápida (modelo leve) resolve 80% dos casos simples na hora e só encaminha os casos difíceis para o especialista (modelo grande).

> [!example] Exemplo Técnico — Roteador simples por complexidade
> ```typescript
> function pickModel(task: 'classify' | 'summarize' | 'deep_reason') {
>   if (task === 'classify' || task === 'summarize') {
>     return 'fast-mini-model'; // ~10x mais barato e menor TTFT
>   }
>   return 'frontier-reasoning-model';
> }
> ```
>
> Separar tarefas por modelo impede que chamadas simples de classificação paguem o preço e a latência de um modelo pesado de raciocínio.

> [!example] Exercício de programação — Roteador de modelos
> Implemente escolheModelo(tarefa, tokensEntrada): 'classify' e 'summarize' vão para 'fast-mini-model'; 'deep_reason' vai para 'frontier-reasoning-model'; qualquer tarefa com mais de 100.000 tokens de entrada vai para 'long-context-model', não importa o tipo; e tarefa desconhecida vai para 'frontier-reasoning-model', por segurança.
>
> **Testes:**
> - classificação curta vai para o modelo barato
> - raciocínio vai para o modelo de fronteira
> - resumo de 250 mil tokens vai para o modelo de contexto longo
> - tarefa desconhecida vai para o modelo mais capaz
>
> **Dica:** A regra do tamanho vale para qualquer tipo, então teste ela primeiro.

> [!success]- Solução — Roteador de modelos
> ```ts
> function escolheModelo(tarefa: string, tokensEntrada: number): string {
>   if (tokensEntrada > 100_000) return 'long-context-model';
>   if (tarefa === 'classify' || tarefa === 'summarize') return 'fast-mini-model';
>   return 'frontier-reasoning-model';
> }
> ```

> [!question]- Checkpoint de Compreensão: Qual a diferença prática entre TTFT e tempo total de resposta, e por que Streaming melhora a UX?
> **Resposta-chave:** TTFT é o tempo até o primeiro token surgir; tempo total é até o último token. Streaming mostra os primeiros tokens imediatamente via TTFT, eliminando a sensação de sistema travado.

## Para se aprofundar

- **AI Engineering: Building Applications with Foundation Models** — Chip Huyen, O'Reilly, 2025. Capítulos de avaliação, custo e latência em produção.

---

## Caderno de Prática & Suas Notas Feynman

### Por que manter partes dinâmicas (como data/hora atual ou nome do usuário) no INÍCIO do System Prompt quebra o Prompt Caching?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque o cache de prompt reaproveita os cálculos do prefixo idêntico desde o token 1; se o primeiro parágrafo muda a cada usuário, o prefixo inteiro invalida e precisa ser recalculado.

### Recordação Ativa

> [!question]- 1. Quais são as 3 camadas da pirâmide de Evals e qual deve rodar primeiro por ser mais barata e rápida?
> 1) Asserções determinísticas (JSON, regex, latência — rodam primeiro); 2) Métricas de RAG (Faithfulness, Context Recall); 3) LLM-as-a-Judge com rubrica.

> [!question]- 2. Cite 2 técnicas diretas para reduzir custo de APIs de LLM sem perder qualidade nas tarefas críticas.
> Prompt Caching (prefixo estático idêntico no início do prompt) e Model Routing (enviar tarefas simples para modelos leves e reservar modelos caros para raciocínio complexo).

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
