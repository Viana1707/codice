---
type: codice-chapter
book: "AI Engineering: Do Token à Produção Confiável"
book_slug: "ai-engineering"
topic: "AI Engineering"
phase: "Fundamentos"
order: 1
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - ai-engineering
  - fundamentos
---

# Capítulo 1: Como um LLM Realmente Gera Texto

> **Livro:** [[Livros/ai-engineering/00 - Roadmap.md|AI Engineering: Do Token à Produção Confiável]] · **Fase:** Fundamentos · **Tempo estimado:** 11 min

**Objetivo:** Explicar tokenização, distribuição de probabilidade do próximo token, papel da temperature e o mecanismo de atenção na janela de contexto.

**Conceitos conectados:** [[Tokens]] · [[Temperature]] · [[Self-Attention]] · [[Janela de Contexto]] · [[Lost in the Middle]]

---

## Tokens e a previsão do próximo pedaço

> [!info] Essência
> Um LLM (Large Language Model) não lê letras nem palavras inteiras como humanos — ele opera sobre **tokens**, que são pedaços frequentes de texto (em média ~3 a 4 caracteres em inglês ou ~2 a 3 em português).
> 
> A cada passo, o modelo recebe toda a sequência de tokens até aquele momento e calcula uma **distribuição de probabilidade** sobre todo o seu vocabulário (~50 mil a 150 mil tokens possíveis) para decidir qual token vem em seguida.
> 
> O parâmetro **temperature** controla o quão conservadora ou exploratória é essa escolha: `temperature = 0` escolhe quase sempre o token mais provável (ótimo para extração de dados e código); valores mais altos (`0.7–1.0`) achatam a curva de probabilidade e aumentam a variedade criativa.

![[ai-1-1.svg]]
*Figura 1.1 — Pipeline de geração: Texto vira Tokens, o modelo pontua candidatos e a temperature escolhe o próximo token.*

> [!tip] Como para uma criança — O jogo de completar frases com dado viciado
> Imagine um leitor que leu quase todos os livros da biblioteca do mundo. Se você diz "Era uma...", ele sabe que "vez" tem 90% de chance, "noite" tem 7% e "geladeira" tem 0,01%. A `temperature` é o tamanho do dado que ele joga: com temperatura zero, ele nunca arrisca e sempre escolhe "vez"; com temperatura alta, o dado pode cair em palavras menos óbvias.

> [!example] Exemplo Técnico — Chamada de inferência com controle de custo e determinismo
> ```json
> {
>   "model": "gemini-2.5-flash",
>   "temperature": 0.0,
>   "max_output_tokens": 300,
>   "messages": [
>     { "role": "user", "content": "Extraia CPF e valor desta nota em JSON." }
>   ]
> }
> ```
>
> Definir temperature = 0.0 reduz alucinações criativas em tarefas estruturadas. Limitar max_output_tokens protege o sistema contra respostas infinitas e estoura menos orçamento.

> [!example] Exercício de programação — Quanto custa uma chamada
> Implemente custoUSD(tokensEntrada, tokensSaida, precoEntradaPorMilhao, precoSaidaPorMilhao), que devolve o custo em dólares, e cabeNaJanela(tokensPrompt, maxSaida, janela), que diz se o prompt mais a saída máxima cabem na janela de contexto.
>
> **Testes:**
> - 2.000 de entrada e 300 de saída a US$ 0,30 / US$ 2,50 por milhão custam US$ 0,00135
> - 1 milhão de tokens de entrada custa o preço de entrada
> - prompt de 7.800 + saída de 300 não cabe em 8.000
> - exatamente no limite cabe
>
> **Dica:** Preço por milhão: multiplique os tokens pelo preço e divida por 1.000.000.

> [!success]- Solução — Quanto custa uma chamada
> ```ts
> function custoUSD(tokensEntrada: number, tokensSaida: number, precoEntradaPorMilhao: number, precoSaidaPorMilhao: number): number {
>   return (tokensEntrada * precoEntradaPorMilhao + tokensSaida * precoSaidaPorMilhao) / 1_000_000;
> }
> 
> function cabeNaJanela(tokensPrompt: number, maxSaida: number, janela: number): boolean {
>   return tokensPrompt + maxSaida <= janela;
> }
> ```

> [!question]- Checkpoint de Compreensão: Por que tarefas de extração de JSON ou classificação devem usar temperature baixa (0.0 a 0.2) em vez de 0.9?
> **Resposta-chave:** Porque temperature baixa concentra a escolha nos tokens de maior probabilidade, tornando a resposta mais consistente e previsível; temperature alta aumenta a chance de tokens improváveis quebrarem o formato.

## Self-Attention, Janela de Contexto e 'Lost in the Middle'

> [!info] Essência
> O coração da arquitetura Transformer é o mecanismo de **Self-Attention**: antes de prever o próximo token, cada palavra na entrada compara relevância com todas as outras palavras presentes na **janela de contexto**.
> 
> Esse processo é **stateless** (sem memória entre requisições): o modelo não lembra da conversa anterior por mágica — sua aplicação precisa reenviar o histórico dentro da janela de contexto a cada chamada.
> 
> Além disso, pesquisas mostram o fenômeno **Lost in the Middle**: quando você despeja 50 páginas no prompt, modelos tendem a prestar mais atenção ao início (System Prompt) e ao final (última pergunta), perdendo detalhes enterrados no meio.

![[ai-1-2.svg]]
*Figura 1.2 — Self-Attention liga palavras distantes para resolver ambiguidades antes da resposta.*

> [!tip] Como para uma criança — A mesa de estudo sem gaveta
> A janela de contexto é a mesa onde o modelo trabalha. Tudo o que precisa ser considerado tem que estar em cima da mesa naquele momento. Se você empilhar 200 folhas no meio da mesa, ele lê bem a primeira e a última folha, mas pode deixar passar um recado escondido na folha 104.

> [!example] Exemplo Técnico — Posicionamento estratégico em prompts longos
> ```text
> [INÍCIO — Alta atenção]   System Prompt: regras rígidas e formato de saída
> [MEIO — Menor atenção]    Documentos recuperados (mantenha enxuto e relevante!)
> [FIM — Alta atenção]      Pergunta atual + lembrete da restrição crítica
> ```
>
> Em vez de jogar todo o histórico ou documentos gigantes no prompt, você filtra o contexto e reforça a instrução crítica perto do final.

> [!question]- Checkpoint de Compreensão: Por que um LLM é considerado stateless entre chamadas de API e o que isso implica para o histórico de chat?
> **Resposta-chave:** Porque o modelo não armazena estado entre requisições; a aplicação cliente/backend precisa armazenar a conversa e reenviar os turnos relevantes dentro da janela de contexto a cada nova chamada.

## Para se aprofundar

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) — Vaswani et al., 2017. Self-attention e a arquitetura Transformer.

---

## Caderno de Prática & Suas Notas Feynman

### Por que aumentar a janela de contexto para 1 milhão de tokens não elimina a necessidade de filtrar e resumir informações?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque cada token extra na entrada aumenta custo, tempo até a primeira resposta (latência) e ruído para o mecanismo de atenção, aumentando a chance de o modelo ignorar fatos no meio do texto.

### Recordação Ativa

> [!question]- 1. Qual é a diferença entre tokenização e temperatura no funcionamento de um LLM?
> Tokenização é a divisão do texto de entrada/saída em pedaços numéricos (tokens) do vocabulário do modelo; temperatura é o parâmetro na amostragem que controla se o modelo escolhe sempre o token mais provável (baixa) ou distribui chance entre alternativas (alta).

> [!question]- 2. O que é o efeito 'Lost in the Middle' na janela de contexto?
> É a queda de desempenho quando informações relevantes ficam no meio de um contexto muito longo; modelos tendem a aproveitar melhor o que está no início e no fim do prompt.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
