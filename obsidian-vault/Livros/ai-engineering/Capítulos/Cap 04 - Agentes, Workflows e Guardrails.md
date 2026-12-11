---
type: codice-chapter
book: "AI Engineering: Do Token à Produção Confiável"
book_slug: "ai-engineering"
topic: "AI Engineering"
phase: "Aplicação"
order: 4
practiced: false
sections_progress: "0/1"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - ai-engineering
  - aplicação
---

# Capítulo 4: Agentes, Workflows e Guardrails

> **Livro:** [[Livros/ai-engineering/00 - Roadmap.md|AI Engineering: Do Token à Produção Confiável]] · **Fase:** Aplicação · **Tempo estimado:** 10 min

**Objetivo:** Escolher entre workflows previsíveis e agentes em loop ReAct, aplicando limites rígidos de passos, custo e validação.

**Pré-requisitos:** [[Cap 03 - Embeddings, Busca Vetorial e RAG]]

**Conceitos conectados:** [[Workflow orquestrado por código]] · [[Agente]] · [[Agentes ReAct]] · [[Guardrails]]

---

## Workflow determinístico primeiro; Agente quando o caminho não é fixo

> [!info] Essência
> Um erro comum em AI Engineering é transformar tudo em "agente autônomo". Se você já sabe os passos da tarefa (ex: extrair PDF → validar JSON → classificar → salvar no banco), use um **Workflow orquestrado por código**: é mais barato, rápido e previsível.
> 
> Use um **Agente** apenas quando o número e a ordem dos passos dependem do problema em tempo de execução — usando o padrão **ReAct (Reason + Act)**: o modelo raciocina, chama uma ferramenta, observa o retorno e decide se precisa de outro passo ou se já pode responder.
> 
> Todo agente em produção exige **Guardrails operacionais**: limite máximo de iterações (`maxSteps`), teto de tokens/custo, timeouts por ferramenta e confirmação humana (*Human-in-the-loop*) antes de ações destrutivas (pagamentos, exclusões, envio de e-mails).

![[ai-4-1.svg]]
*Figura 4.1 — Workflow fixo (previsível) vs. Loop de Agente ReAct com travas de segurança.*

> [!tip] Como para uma criança — Linha de montagem vs. detetive
> Para fazer 100 sanduíches iguais, você usa uma linha de montagem (Workflow): pão → queijo → forno. Não faz sentido contratar um detetive que pensa em voz alta antes de cada fatia. Você só chama o detetive (Agente) quando o mistério muda a cada caso — e ainda assim coloca um relógio na mão dele dizendo: "Em no máximo 5 pistas, pare e me avise".

> [!example] Exemplo Técnico — Loop seguro de Agente com orçamento de passos
> ```typescript
> async function runAgent(goal: string, maxSteps = 5) {
>   const messages = [{ role: 'user', content: goal }];
>   for (let step = 0; step < maxSteps; step++) {
>     const reply = await callModelWithTools(messages);
>     if (!reply.toolCalls.length) return reply.text;
>     for (const call of reply.toolCalls) {
>       if (isDestructive(call.name)) return requestHumanApproval(call);
>       const result = await executeSafeTool(call);
>       messages.push({ role: 'tool', content: JSON.stringify(result) });
>     }
>   }
>   return 'Limite de passos atingido sem conclusão segura.';
> }
> ```
>
> Dois guardrails críticos estão no próprio loop: o limite maxSteps impede gasto infinito caso uma ferramenta falhe repetidamente, e isDestructive exige aprovação humana antes de efeitos colaterais graves.

> [!example] Exercício de programação — Agente com orçamento de passos
> Implemente executaAgente(modelo, maxPassos). A cada passo chame modelo(passo) (passo começa em 1). Se a resposta não tem ferramenta, devolva { status: 'concluido', resposta: texto, passos }. Se a ferramenta é destrutiva ('apagar_conta' ou 'reembolsar'), pare e devolva { status: 'aprovacao_humana', ferramenta, passos }. Ferramentas seguras apenas continuam o laço. Se acabar o orçamento, devolva { status: 'limite_atingido', passos: maxPassos }.
>
> **Testes:**
> - conclui quando o modelo responde sem ferramenta
> - para e pede aprovação antes de reembolsar
> - nunca passa do orçamento num laço sem fim
>
> **Dica:** Um for de 1 até maxPassos com dois returns dentro e um return depois do laço.

> [!success]- Solução — Agente com orçamento de passos
> ```ts
> type Resposta = { texto?: string; ferramenta?: string };
> const DESTRUTIVAS = ['apagar_conta', 'reembolsar'];
> 
> function executaAgente(modelo: (passo: number) => Resposta, maxPassos: number) {
>   for (let passo = 1; passo <= maxPassos; passo++) {
>     const r = modelo(passo);
>     if (!r.ferramenta) return { status: 'concluido', resposta: r.texto, passos: passo };
>     if (DESTRUTIVAS.includes(r.ferramenta)) {
>       return { status: 'aprovacao_humana', ferramenta: r.ferramenta, passos: passo };
>     }
>   }
>   return { status: 'limite_atingido', passos: maxPassos };
> }
> ```

> [!question]- Checkpoint de Compreensão: Qual o maior risco de rodar um agente em `while (true)` sem contador `maxSteps` quando uma ferramenta externa retorna erro?
> **Resposta-chave:** O agente pode entrar em loop infinito tentando chamar a mesma ferramenta repetidamente, queimando tokens/dinheiro e travando a requisição.

## Para se aprofundar

- [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) — Yao et al., 2022. O padrão raciocinar-agir-observar dos agentes.
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) — Anthropic. Workflows orquestrados por código versus agentes autônomos.
- [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) — OWASP. Guardrails e defesa contra prompt injection.

---

## Caderno de Prática & Suas Notas Feynman

### Por que ações como 'enviar e-mail para toda a base' ou 'executar DELETE no banco' precisam de Human-in-the-loop mesmo com ótimo prompt?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque LLMs são probabilísticos e sujeitos a erros ou injeções de contexto; se o modelo errar 1% das vezes, uma ação irreversível sem revisão humana causará dano real em produção.

### Recordação Ativa

> [!question]- 1. Qual critério prático decide entre construir um Workflow fixo e um Agente ReAct?
> Se a sequência de etapas é conhecida de antemão, use Workflow (mais barato, rápido e confiável); use Agente apenas quando o próximo passo depende dinamicamente das descobertas intermediárias.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
