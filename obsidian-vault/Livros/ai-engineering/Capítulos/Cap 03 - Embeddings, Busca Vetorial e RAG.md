---
type: codice-chapter
book: "AI Engineering: Do Token à Produção Confiável"
book_slug: "ai-engineering"
topic: "AI Engineering"
phase: "Aplicação"
order: 3
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - ai-engineering
  - aplicação
---

# Capítulo 3: Embeddings, Busca Vetorial e RAG

> **Livro:** [[Livros/ai-engineering/00 - Roadmap.md|AI Engineering: Do Token à Produção Confiável]] · **Fase:** Aplicação · **Tempo estimado:** 12 min

**Objetivo:** Entender como embeddings capturam significado semântico e como projetar um pipeline RAG com chunking, busca híbrida e reranking.

**Pré-requisitos:** [[Cap 02 - Prompt Estrutural, JSON Schema e Tool Calling]]

**Conceitos conectados:** [[Embeddings]] · [[Similaridade de Cosseno]] · [[Busca Híbrida]] · [[RAG]] · [[Chunking]] · [[Reranking]]

---

## Embeddings: Significado em forma de coordenadas

> [!info] Essência
> Um **embedding** transforma um trecho de texto em um vetor de números (por exemplo, 768 ou 1536 dimensões). Textos com **significados parecidos** ficam em regiões próximas desse espaço matemático — mesmo que usem palavras diferentes (ex: *"cancelar assinatura"* e *"encerrar plano mensal"*).
> 
> Para medir proximidade entre a pergunta do usuário e milhares de documentos, calculamos a **similaridade de cosseno** (o ângulo entre dois vetores: `1.0` significa mesma direção/significado; `0` significa sem relação).
> 
> Atenção ao limite clássico: busca vetorial é excelente para sinônimos e conceitos, mas pode escorregar em códigos exatos como `ERR_4092` ou nomes próprios raros — por isso sistemas reais combinam busca vetorial com busca por palavra-chave (**BM25 / Busca Híbrida**).

![[ai-3-1.svg]]
*Figura 3.1 — Embeddings agrupam frases de significado próximo, mesmo com palavras distintas.*

> [!tip] Como para uma criança — O supermercado organizado por assunto
> Imagine um supermercado onde você não procura os itens por ordem alfabética (A, B, C), mas por vizinhança de uso: "queijo ralado", "macarrão" e "molho de tomate" moram no mesmo corredor porque aparecem nas mesmas receitas. O embedding é o endereço de corredor de cada frase.

> [!example] Exemplo Técnico — Cálculo da Similaridade de Cosseno
> ```typescript
> function cosineSimilarity(a: number[], b: number[]): number {
>   let dot = 0, normA = 0, normB = 0;
>   for (let i = 0; i < a.length; i++) {
>     dot += a[i] * b[i];
>     normA += a[i] * a[i];
>     normB += b[i] * b[i];
>   }
>   return dot / (Math.sqrt(normA) * Math.sqrt(normB));
> }
> ```
>
> Calcula o cosseno do ângulo entre dois vetores normalizados. Valores próximos de 1 indicam alta semelhança semântica entre a consulta e o trecho do documento.

> [!example] Exercício de programação — Busca semântica com cosseno
> Implemente cosseno(a, b) e maisParecidos(consulta, docs, k), que devolve os ids dos k documentos com maior similaridade de cosseno com a consulta, do mais parecido para o menos parecido.
>
> **Testes:**
> - vetores perpendiculares dão 0
> - mesma direção dá 1, mesmo com tamanhos diferentes
> - direções opostas dão -1
> - maisParecidos devolve os 2 mais próximos em ordem
>
> **Dica:** Calcule a similaridade de cada documento, ordene de forma decrescente e corte em k.

> [!success]- Solução — Busca semântica com cosseno
> ```ts
> function cosseno(a: number[], b: number[]): number {
>   let dot = 0, na = 0, nb = 0;
>   for (let i = 0; i < a.length; i++) {
>     dot += a[i] * b[i];
>     na += a[i] * a[i];
>     nb += b[i] * b[i];
>   }
>   return dot / (Math.sqrt(na) * Math.sqrt(nb));
> }
> 
> function maisParecidos(consulta: number[], docs: { id: string; vetor: number[] }[], k: number): string[] {
>   return docs
>     .map((d) => ({ id: d.id, s: cosseno(consulta, d.vetor) }))
>     .sort((x, y) => y.s - x.s)
>     .slice(0, k)
>     .map((d) => d.id);
> }
> ```

> [!question]- Checkpoint de Compreensão: Por que combinar busca vetorial com busca por palavra-chave (BM25) costuma vencer a busca vetorial pura?
> **Resposta-chave:** Porque embeddings acertam sinônimos e intenções, enquanto BM25 garante correspondência exata em códigos de erro, siglas, números de contrato e nomes próprios.

## Arquitetura RAG: Chunking, Recuperação e Grounding

> [!info] Essência
> **RAG (Retrieval-Augmented Generation)** resolve dois problemas sem retreinar o modelo: traz dados privados/atualizados em tempo real e reduz alucinações ao ancorar a resposta em fontes reais.
> 
> Um pipeline RAG sólido tem 2 fases:
> - **Offline (Ingestão):** quebrar documentos em **chunks** coerentes (ex: 300–600 tokens com pequena sobreposição/overlap de 10–15% para não cortar frases ao meio), gerar embeddings e indexar com metadados (fonte, data, permissão).
> - **Online (Consulta):** buscar top-20 candidatos (híbrido), passar por um **Reranker** para ficar só com os top-5 mais precisos e injetar no prompt exigindo citação da fonte — e instruindo o modelo a dizer *"Não encontrei nos documentos"* se a resposta não estiver lá.

![[ai-3-2.svg]]
*Figura 3.2 — Pipeline RAG de ponta a ponta: Ingestão em chunks vs. Consulta com Reranker e Citação.*

> [!tip] Como para uma criança — Prova com consulta na apostila marcada
> Em vez de fazer o aluno decorar uma biblioteca inteira de olhos fechados (Fine-tuning), você deixa ele fazer a prova com consulta: quando cai uma pergunta, um bibliotecário rápido traz apenas as 5 páginas certas da apostila (Recuperação + Reranker), e o aluno escreve a resposta citando a página.

> [!example] Exemplo Técnico — Prompt de Grounding estrito para RAG
> ```text
> SYSTEM:
> Responda APENAS usando os trechos em <fontes>.
> Cada afirmação factual deve citar [fonte_id].
> Se <fontes> não contiver a resposta, diga: "Não há informação suficiente nos documentos indexados."
> 
> USER:
> <fontes>
>   <doc id="pol-2026" pagina="4">Reembolso vale por até 7 dias corridos após a compra.</doc>
> </fontes>
> Pergunta: Qual o prazo de reembolso?
> ```
>
> Sem instrução de abstenção explícita, LLMs tentam ajudar completando lacunas com conhecimento genérico da internet (alucinação).

> [!question]- Checkpoint de Compreensão: Qual o papel do Reranker entre a busca inicial (Top-20) e o envio de trechos ao LLM?
> **Resposta-chave:** O Reranker compara pergunta e cada trecho candidato juntos com muito mais precisão semântica, reordenando os resultados para enviar apenas os 3–5 trechos realmente relevantes ao LLM.

## Para se aprofundar

- [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) — Lewis et al., 2020. O RAG original.
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) — Liu et al., 2023. Por que a posição da informação no contexto importa.

---

## Caderno de Prática & Suas Notas Feynman

### Por que a maioria das falhas em sistemas RAG vem da etapa de recuperação (retrieval) e não do LLM gerador?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Mesmo o melhor LLM do mundo não consegue responder corretamente se o buscador entregar os 5 trechos errados ou cortar a tabela chave no chunking; o gargalo costuma ser achar o contexto certo.

### Recordação Ativa

> [!question]- 1. Por que usamos overlap (sobreposição) entre chunks na fase de ingestão de um RAG?
> Para evitar que ideias, definições ou frases importantes sejam cortadas ao meio na fronteira entre um chunk e outro, preservando o contexto mínimo em ambos.

> [!question]- 2. Quando preferir RAG em vez de Fine-tuning?
> Quando precisamos injetar conhecimento novo, privado ou que muda com frequência, e quando exigimos citações rastreáveis das fontes (Fine-tuning ensina estilo/comportamento, não é banco de dados confiável).

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
