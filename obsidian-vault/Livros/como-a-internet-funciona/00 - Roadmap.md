---
type: codice-book
title: "Como a Internet Realmente Funciona: Do Cabo à API"
topic: "Redes & Arquitetura Web"
progress_percent: 0
chapters_practiced: "0/4"
tags:
  - codice
  - roadmap
---

# Como a Internet Realmente Funciona: Do Cabo à API

> Um roadmap direto ao ponto de como seus dados saem do navegador, cruzam roteadores, viram requisições HTTP e sobrevivem a falhas reais.

- **Progresso:** 0/4 capítulos dominados (0%)
- **Quadro visual:** [[como-a-internet-funciona.canvas|Abrir Roadmap no Obsidian Canvas]]
- **Voltar ao índice:** [[00 - Índice Códice (MOC)]]

## Mapa do Roadmap

```mermaid
flowchart LR
  C1["Cap 1: Pacotes IP e Roteadores"]
  C2["Cap 2: DNS e o Aperto de Mão TCP"]
  C1 --> C2
  C3["Cap 3: HTTP, Headers e APIs JSON"]
  C2 --> C3
  C4["Cap 4: Latência, Cache e Resiliência"]
  C3 --> C4
```

## Capítulos por Fase

### Fundamentos

- [ ] [[Cap 01 - Pacotes IP e Roteadores]] (8 min) — Entender por que dados são divididos em pacotes e como roteadores encaminham cada parte.

### Mecanismos

- [ ] [[Cap 02 - DNS e o Aperto de Mão TCP]] (8 min) — Traçar passo a passo a tradução de um domínio para IP e a abertura de conexão confiável via TCP.

### Aplicação

- [ ] [[Cap 03 - HTTP, Headers e APIs JSON]] (8 min) — Ler e montar uma requisição HTTP completa com método, caminho, headers, corpo e código de status.

### Domínio

- [ ] [[Cap 04 - Latência, Cache e Resiliência]] (8 min) — Entender limites físicos da latência e como cache e retries com backoff protegem sistemas reais.

## Referências

- [High Performance Browser Networking](https://hpbn.co/) — Ilya Grigorik, O'Reilly (gratuito online). TCP, TLS, HTTP e latência explicados em profundidade.
- [An overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview) — MDN Web Docs. Introdução clara a requisições, respostas e headers.
- [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) — IETF. A especificação oficial de métodos, status codes e headers.
- [RFC 9293 — Transmission Control Protocol](https://www.rfc-editor.org/rfc/rfc9293) — IETF. A especificação atual do TCP, incluindo o handshake.
