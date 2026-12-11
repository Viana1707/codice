---
type: codice-chapter
book: "Como a Internet Realmente Funciona: Do Cabo à API"
book_slug: "como-a-internet-funciona"
topic: "Redes & Arquitetura Web"
phase: "Domínio"
order: 4
practiced: false
sections_progress: "0/1"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - como-a-internet-funciona
  - domínio
---

# Capítulo 4: Latência, Cache e Resiliência

> **Livro:** [[Livros/como-a-internet-funciona/00 - Roadmap.md|Como a Internet Realmente Funciona: Do Cabo à API]] · **Fase:** Domínio · **Tempo estimado:** 8 min

**Objetivo:** Entender limites físicos da latência e como cache e retries com backoff protegem sistemas reais.

**Pré-requisitos:** [[Cap 03 - HTTP, Headers e APIs JSON]]

**Conceitos conectados:** [[Latência]] · [[Cache]]

---

## A velocidade da luz e a arte de não refazer trabalho

> [!info] Essência
> Mesmo na melhor fibra óptica do planeta, a luz não ultrapassa ~200.000 km/s no vidro. Uma ida e volta entre São Paulo e Virgínia (EUA) leva no mínimo ~110 ms por pura física.
> 
> Para tornar sistemas rápidos e estáveis, engenheiros aplicam duas alavancas centrais:
> - **Cache (`Cache-Control` / CDN):** guardar cópias perto do usuário para responder sem cruzar o oceano nem reconsultar o banco.
> - **Retry com Exponential Backoff + Jitter:** se uma chamada falhar por sobrecarga momentânea, esperar 1s, 2s, 4s (+ atraso aleatório) em vez de bombardear o servidor em pânico.

> [!tip] Como para uma criança — A geladeira de casa vs. ir ao mercado
> Buscar o mesmo arquivo no servidor distante toda vez é como ir ao supermercado a cada gole de água. O Cache é ter uma garrafa na geladeira de casa. E se o mercado estiver lotado na porta, voltar de 1 em 1 segundo buzinando (retry sem backoff) só piora o engarrafamento; esperar um tempinho crescente deixa a fila andar.

> [!example] Exemplo Técnico — Cabeçalho de Cache HTTP + Cálculo de Backoff
> ```typescript
> // Resposta HTTP cacheável por 5 minutos na CDN/navegador
> Cache-Control: public, max-age=300
> 
> // Espera antes de tentar novamente (com jitter aleatório)
> const delayMs = Math.min(30_000, 500 * 2 ** tentativa) + Math.random() * 250;
> ```
>
> Multiplicar por 2^tentativa espaça as tentativas e o jitter aleatório evita que milhares de clientes tentem reconectar no exato mesmo milissegundo (thundering herd).

> [!example] Exercício de programação — Retry com backoff exponencial
> Implemente atrasoMs(tentativa, aleatorio) = mínimo entre 30.000 e 500 × 2^tentativa, mais aleatorio() × 250 de jitter (aleatorio é uma função como Math.random, recebida por parâmetro para poder ser testada). Implemente também deveTentarDeNovo(status): true para 429 e para qualquer 5xx; false para o resto.
>
> **Testes:**
> - sem jitter: 500, 1000, 4000 ms
> - o teto de 30 s vale a partir da 6ª tentativa
> - o jitter soma até 250 ms
> - repete em 429 e 503; não repete em 400 e 404
>
> **Dica:** Math.min faz o teto. 2 ** n é potência em JavaScript.

> [!success]- Solução — Retry com backoff exponencial
> ```ts
> function atrasoMs(tentativa: number, aleatorio: () => number = Math.random): number {
>   return Math.min(30_000, 500 * 2 ** tentativa) + aleatorio() * 250;
> }
> 
> function deveTentarDeNovo(status: number): boolean {
>   return status === 429 || (status >= 500 && status <= 599);
> }
> ```

> [!question]- Checkpoint de Compreensão: Por que adicionamos "jitter" (um atraso aleatório) ao retry com backoff exponencial?
> **Resposta-chave:** Para evitar que todos os clientes que falharam juntos tentem reconectar exatamente no mesmo instante e derrubem o servidor novamente.

## Para se aprofundar

- [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) — MDN Web Docs. Cache-Control, validação e boas práticas.
- [Latency](https://developer.mozilla.org/en-US/docs/Glossary/Latency) — MDN Web Docs. Definição e fatores que aumentam a latência.

---

## Caderno de Prática & Suas Notas Feynman

### Por que um sistema sem backoff nos retries pode transformar um pequeno soluço do servidor em uma queda total?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque quando o servidor fica lento, os clientes começam a reenviar pedidos imediatamente em loop, multiplicando o tráfego justo no momento em que o servidor tem menos capacidade para responder.

### Recordação Ativa

> [!question]- 1. O que define o limite mínimo de latência entre duas cidades e qual estratégia reduz o impacto desse limite para dados repetidos?
> A distância física e a velocidade da luz na fibra óptica definem o piso de latência; usar Cache (no navegador ou CDN próxima ao usuário) evita a viagem repetida até a origem.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
