---
type: codice-chapter
book: "Como a Internet Realmente Funciona: Do Cabo à API"
book_slug: "como-a-internet-funciona"
topic: "Redes & Arquitetura Web"
phase: "Mecanismos"
order: 2
practiced: false
sections_progress: "0/1"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - como-a-internet-funciona
  - mecanismos
---

# Capítulo 2: DNS e o Aperto de Mão TCP

> **Livro:** [[Livros/como-a-internet-funciona/00 - Roadmap.md|Como a Internet Realmente Funciona: Do Cabo à API]] · **Fase:** Mecanismos · **Tempo estimado:** 8 min

**Objetivo:** Traçar passo a passo a tradução de um domínio para IP e a abertura de conexão confiável via TCP.

**Pré-requisitos:** [[Cap 01 - Pacotes IP e Roteadores]]

**Conceitos conectados:** [[DNS]] · [[TCP]] · [[Handshake TCP]]

---

## Do nome legível à conversa confiável

> [!info] Essência
> Roteadores não entendem nomes como `github.com` — eles só entendem números IP. O **DNS (Domain Name System)** funciona como uma lista telefônica distribuída com cache: traduz o nome para o IP correspondente.
> 
> Com o IP em mãos, o navegador precisa garantir que nenhum pacote perdido estrague o arquivo recebido. Para isso, o protocolo **TCP** executa o **Three-Way Handshake** (aperto de mão em 3 passos): `SYN` → `SYN-ACK` → `ACK` antes de enviar o primeiro dado útil.

![[net-2-1.svg]]
*Figura 2.2 — Sequência do Three-Way Handshake TCP antes do envio de dados.*

> [!tip] Como para uma criança — Ligação telefônica com confirmação
> Antes de ditar a senha do Wi-Fi pelo telefone, você confirma se a outra pessoa está ouvindo:
> 1) "Alô, tá me ouvindo?" (SYN)
> 2) "Tô sim! E você tá me ouvindo?" (SYN-ACK)
> 3) "Tô ouvindo, lá vai!" (ACK). Só depois disso vocês começam a conversa de verdade.

> [!example] Exemplo Técnico — Custo real de latência na abertura
> ```text
> Consulta DNS (se sem cache):  ~20 ms
> Handshake TCP (1 ida e volta): ~40 ms
> Handshake TLS (HTTPS):        ~40 ms
> --------------------------------------
> Total antes do 1º byte HTTP: ~100 ms
> ```
>
> Por isso conexões modernas reutilizam o mesmo túnel TCP (HTTP Keep-Alive / HTTP/2) em vez de refazer os 3 passos a cada imagem da página.

> [!question]- Checkpoint de Compreensão: Qual é a diferença de papel entre DNS e TCP?
> **Resposta-chave:** O DNS descobre qual é o endereço IP de um nome de domínio; o TCP cria uma conexão confiável entre cliente e servidor garantindo ordem e retransmissão de pacotes perdidos.

## Para se aprofundar

- [DNS](https://developer.mozilla.org/en-US/docs/Glossary/DNS) — MDN Web Docs. O que é e como funciona a resolução de nomes.
- [RFC 9293 — Transmission Control Protocol](https://www.rfc-editor.org/rfc/rfc9293) — IETF. O handshake de três vias na fonte.

---

## Caderno de Prática & Suas Notas Feynman

### Por que abrir uma nova conexão TCP para cada pequeno arquivo de um site deixaria a navegação muito lenta?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque cada nova conexão exige uma viagem completa de ida e volta (RTT) só para o handshake TCP (além do TLS no HTTPS) antes de transferir qualquer dado útil.

### Recordação Ativa

> [!question]- 1. Quais são as 3 mensagens trocadas na abertura de uma conexão TCP?
> SYN (cliente -> servidor), SYN-ACK (servidor -> cliente) e ACK (cliente -> servidor).

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
