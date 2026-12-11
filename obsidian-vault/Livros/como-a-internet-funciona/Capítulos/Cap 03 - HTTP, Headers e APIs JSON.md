---
type: codice-chapter
book: "Como a Internet Realmente Funciona: Do Cabo à API"
book_slug: "como-a-internet-funciona"
topic: "Redes & Arquitetura Web"
phase: "Aplicação"
order: 3
practiced: false
sections_progress: "0/1"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - como-a-internet-funciona
  - aplicação
---

# Capítulo 3: HTTP, Headers e APIs JSON

> **Livro:** [[Livros/como-a-internet-funciona/00 - Roadmap.md|Como a Internet Realmente Funciona: Do Cabo à API]] · **Fase:** Aplicação · **Tempo estimado:** 8 min

**Objetivo:** Ler e montar uma requisição HTTP completa com método, caminho, headers, corpo e código de status.

**Pré-requisitos:** [[Cap 02 - DNS e o Aperto de Mão TCP]]

**Conceitos conectados:** [[HTTP]] · [[Método + Caminho]] · [[Headers]] · [[Body]] · [[Status Code]]

---

## A língua oficial entre cliente e servidor

> [!info] Essência
> Depois que o túnel TCP está aberto, cliente e servidor finalmente conversam usando **HTTP** (Texto estruturado sobre o túnel).
> 
> Uma requisição tem 4 partes claras: **Método + Caminho** (`GET /livros`), **Headers** (metadados como formato aceito e autenticação) e **Body** opcional (dados enviados em `POST`/`PUT`).
> 
> A resposta volta com um **Status Code** numérico que resume o resultado em 3 dígitos: `2xx` (sucesso), `3xx` (redirecionamento), `4xx` (erro do cliente, ex: `404` não encontrado) e `5xx` (erro interno do servidor).

> [!tip] Como para uma criança — O pedido no balcão do restaurante
> O método HTTP é o tipo de pedido ("Quero ver o cardápio" = GET, "Quero fazer um pedido novo" = POST). Os Headers são os avisos extras ("Sou alérgico a amendoim / Quero a resposta em JSON"). E o Status Code é a placa que a cozinha devolve: 200 ("Prato pronto!"), 404 ("Esse prato não existe") ou 500 ("O fogão quebrou lá dentro").

> [!example] Exemplo Técnico — Requisição e resposta HTTP/1.1 real
> ```http
> POST /api/estudo/revisoes HTTP/1.1
> Host: api.codice.local
> Content-Type: application/json
> 
> { "cardId": "n1-ar-1", "qualidade": "good" }
> 
> --- Resposta ---
> HTTP/1.1 200 OK
> Content-Type: application/json
> 
> { "proximaRevisaoDias": 3 }
> ```
>
> O header Content-Type avisa o servidor para interpretar o corpo como JSON. O código 200 OK confirma que a atualização foi processada com sucesso.

> [!example] Exercício de programação — Lendo a linha de status HTTP
> Implemente lerStatus(linha), que recebe algo como 'HTTP/1.1 404 Not Found' e devolve { versao, codigo, motivo } (codigo como número; o motivo pode ter espaços), e categoria(codigo), que devolve 'informativo' (1xx), 'sucesso' (2xx), 'redirecionamento' (3xx), 'erro do cliente' (4xx) ou 'erro do servidor' (5xx).
>
> **Testes:**
> - lê 'HTTP/1.1 404 Not Found'
> - lê 'HTTP/2 200 OK'
> - categorias de 200, 301, 404 e 503
>
> **Dica:** split(" ") separa as partes; o motivo é tudo o que sobra depois do código.

> [!success]- Solução — Lendo a linha de status HTTP
> ```ts
> function lerStatus(linha: string) {
>   const [versao, codigo, ...motivo] = linha.trim().split(' ');
>   return { versao, codigo: Number(codigo), motivo: motivo.join(' ') };
> }
> 
> function categoria(codigo: number): string {
>   const nomes = ['informativo', 'sucesso', 'redirecionamento', 'erro do cliente', 'erro do servidor'];
>   return nomes[Math.floor(codigo / 100) - 1];
> }
> ```

> [!question]- Checkpoint de Compreensão: Qual família de status HTTP indica que o problema está na requisição enviada pelo cliente (e não em uma falha interna do servidor)?
> **Resposta-chave:** Códigos 4xx (como 400 Bad Request, 401 Unauthorized ou 404 Not Found). Erros internos do servidor usam 5xx.

## Para se aprofundar

- [An overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview) — MDN Web Docs. Mensagens, métodos e headers com exemplos.
- [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) — IETF. Referência oficial de status codes.

---

## Caderno de Prática & Suas Notas Feynman

### Por que o header Content-Type é essencial quando enviamos dados no corpo de um POST?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque pela rede tudo chega como uma sequência de bytes; o Content-Type funciona como a etiqueta na caixa avisando se aqueles bytes são texto simples, JSON ou uma imagem.

### Recordação Ativa

> [!question]- 1. Diferencie o significado das famílias de status HTTP 2xx, 4xx e 5xx.
> 2xx indica sucesso; 4xx indica erro causado pela requisição do cliente (ex: rota inexistente ou falta de permissão); 5xx indica falha no servidor ao processar uma requisição válida.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
