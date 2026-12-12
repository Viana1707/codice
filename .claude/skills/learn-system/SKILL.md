---
name: learn-system
description: Gera um livro de estudo completo do Códice sobre qualquer tema e o coloca na estante do app (src/books/generated/<slug>.json), com roadmap progressivo, analogias simples, exemplos técnicos, diagramas SVG, checkpoints e caderno de prática. Use quando o usuário chamar /learn-system <tema> ou pedir para estudar, aprender ou gerar um livro/material sobre um tema neste projeto.
argument-hint: <tema do livro>
---

# Gerar Livro para o Códice

Tema pedido: **$ARGUMENTS**

Se o tema acima estiver vazio, pergunte ao usuário qual tema ele quer estudar antes de qualquer outra coisa. Se o pedido trouxer nível ou foco (ex.: "PostgreSQL para quem já sabe SQL"), respeite isso no roadmap.

Escreva todo o conteúdo em português do Brasil, direto ao ponto, sem enrolação.

## 1. Preparar

1. Escolha um `slug` kebab-case curto (ex.: `postgresql-indices`) e um prefixo curto para ids (ex.: `pg`).
2. Confira que `src/books/generated/<slug>.json` ainda não existe e que o `id` (`book-<slug>`) e o slug não estão em uso em `src/books/`. Se já existir, pergunte se deve sobrescrever ou criar outro slug.
3. Leia `src/types/book.ts` (é o contrato exato). Para ver o formato concreto, leia só o começo de `src/books/generated/ai-engineering.json` (o arquivo é grande; não precisa ler inteiro).
4. Se o tema muda rápido (ferramentas, versões, preços, APIs, leis), confirme os fatos atuais com uma busca antes de escrever. Nunca invente estatísticas, citações ou referências; prefira afirmações que você consegue sustentar.

## 2. Planejar o roadmap (Carga Cognitiva — Sweller)

- 4 a 6 capítulos, do zero ao domínio, usando as fases na ordem: `Fundamentos` → `Mecanismos` → `Aplicação` → `Domínio` (uma fase pode ter mais de um capítulo; não pule para trás).
- Cada capítulo: `objective` claro e verificável, 2 a 3 seções, `estimatedMinutes` realista (~4 min por seção + ~3 min de prática).
- `prerequisites`: ids de capítulos anteriores (normalmente o imediatamente anterior; vazio no capítulo 1).
- `roadmap`: um item por capítulo, com o mesmo `chapterId`, `phase`, `title`, `estimatedMinutes` e um `summary` de uma frase.
- `estimatedTotalMinutes` = soma dos `estimatedMinutes` dos capítulos.

## 3. Escrever cada seção (Codificação Dupla + duas lentes)

- `heading`: título curto da página.
- `essence`: 150–300 palavras, explicação rigorosa. Formatação aceita: parágrafos separados por linha em branco, listas `- item` ou `1. item`, `**negrito**`, `` `código` `` e blocos de código entre linhas ```` ``` ````. Nada além disso (sem títulos `#`, tabelas ou links).
- `eli5`: `{ title, analogy }` — analogia cotidiana, "como para uma criança", ligando o conceito novo a algo familiar.
- `technicalExample`: `{ title, language, codeOrCase, walkthrough }` — código real, caso arquitetural ou conta resolvida; `walkthrough` explica passo a passo por que funciona.
- `illustration`: obrigatória em pelo menos 1 seção por capítulo (ver regras de SVG abaixo). `caption` no formato "Figura N.M — ...".
- `microCheck`: `{ question, answer }` — pergunta curta que só quem leu de verdade responde; resposta-chave em 1–2 frases.
- `concepts`: 2 a 4 nomes curtos (no máximo 4 palavras; nomes maiores são descartados) de conceitos atômicos, com inicial maiúscula (ex.: `["Índice B-Tree", "Plano de Execução"]`). Eles viram as notas do grafo do Obsidian; reuse nomes que já existem em outros livros quando for o mesmo conceito (veja `obsidian-vault/Conceitos/`). Negrito em minúsculas não vira conceito.

### Tabuleiros interativos (temas de xadrez)

Se o tema for xadrez (ou envolver posições de xadrez), acrescente às seções um campo `boards` com tabuleiros clicáveis; o motor do app valida cada lance. Use em quase toda seção que fala de lances ou posições:

- `{ "id": "<id-da-seção>-t1", "title": "...", "mode": "replay" | "explore" | "puzzle", "fen": "start" ou FEN completa, "prompt": "instrução curta", "moves": [{ "uci": "e2e4", "comment": "..." }], "highlights": ["d4", "e4"] }`.
- `replay`: a linha em `moves` é percorrida com ◀ ▶; comente os lances importantes. `explore`: tabuleiro livre a partir da FEN (sem `moves`), bom para "clique na peça e veja como ela anda". `puzzle`: o leitor joga os lances de índice par; os ímpares são respostas automáticas. Qualquer lance que dê mate também é aceito.
- Lances em coordenadas: `e2e4`, roque `e1g1`, promoção `e7e8q`. Não escreva a notação: o app gera a notação em português (Cf3, O-O, Dxf7#).
- Na FEN, informe a vez (`w`/`b`) e os direitos de roque corretos. O validador recusa lance ilegal, FEN inválida e ids repetidos.

### Prática real em todo tema (obrigatório)

Além do caderno de prática, o leitor precisa **fazer** algo de verdade em cada capítulo, no próprio app. Escolha o formato pelo tipo de conteúdo:

- Programação (Python, JavaScript, TypeScript): `codeExercises`, descrito abaixo. Toda seção com código executável ganha pelo menos 1.
- SQL e bancos de dados: `sqlExercises`.
- Xadrez: `boards`, descrito acima.
- Temas sem código (história, gestão, idiomas, conceitos): o caderno de prática (recordação ativa, Feynman, quiz intercalado) é a prática. Se uma parte do tema virar cálculo ou regra, por exemplo juros, estatística ou um algoritmo, transforme essa parte num exercício de Python.

### Exercícios de programação (Python, JavaScript, TypeScript)

O código do leitor roda no navegador, num Web Worker com limite de 8 segundos: Python via Pyodide e TypeScript sem checagem de tipos. Depois rodam os testes do exercício no mesmo escopo, e o app mostra cada teste com ✓ ou ✗ e a mensagem de erro.

- `{ "id": "<prefixo>-c-<cap>-<n>", "title": "...", "prompt": "o que implementar, com nomes de funções e parâmetros", "language": "python" | "javascript" | "typescript", "starterCode": "assinaturas com ... ou // ...", "solution": "...", "tests": [{ "description": "frase que o leitor entende", "code": "..." }], "hint": "..." }`.
- Testes em Python usam `assert expr, f"recebido {valor}"`; a mensagem depois da vírgula aparece para o leitor. Em JS/TS use `assertEqual(atual, esperado)` (comparação profunda de objetos e arrays), `assertClose(atual, esperado, tolerancia)` para números com casas decimais e `assert(condição, "mensagem")`.
- De 3 a 5 testes por exercício: o caso do livro, um caso simples, um caso de borda (lista vazia, divisão por zero, None/null, empate) e, se houver, a pegadinha que o texto ensina.
- Peça funções puras que recebem os dados por parâmetro. Nada de `input()`, rede, arquivos, `async` ou bibliotecas fora da biblioteca padrão.
- O exercício deve treinar o exemplo técnico da seção (implementar, completar ou corrigir aquele código), não um assunto novo.
- Os testes (`npm test`) rodam a solução e o código inicial de todos os exercícios: a solução precisa passar em tudo e o código inicial precisa falhar.
- **PySpark** (Spark, Databricks, engenharia de dados): use `"language": "python", "environment": "pyspark"`. O código roda num simulador de PySpark com a mesma sintaxe: `spark` já existe (como num notebook do Databricks), e o leitor importa `from pyspark.sql import functions as F` e `from pyspark.sql.window import Window`. Peça funções que recebem e devolvem DataFrames (ex.: `def stg_pedidos(raw): ...`). Nos testes, monte os dados com `spark.createDataFrame([...], ["col1", "col2"])` e compare com `_linhas(df, "coluna_de_ordem")`, que devolve as linhas como dicionários.
- O simulador cobre select, filter/where, withColumn, withColumnRenamed, drop, join (inner, left, right, full, left_semi, left_anti), groupBy().agg(), orderBy, distinct, dropDuplicates, union/unionByName, janelas (row_number, rank, dense_rank, lag, lead, agregações com .over), F.broadcast, F.when/otherwise, coalesce, cast, datas (to_date, datediff, date_add, year, month) e as agregações comuns. Não tem `spark.sql`, condições em texto (`filter("x > 1")`) nem leitura de arquivos: escreva os exercícios com a API de DataFrame.

### Exercícios práticos de SQL (qualquer tema que use SQL)

Toda seção cujo `technicalExample` ou texto use SQL ganha um campo `sqlExercises`, seja qual for o tema do livro (SQL, qualidade de dados, engenharia de dados, analytics, backend…). Se o exemplo usar sintaxe de outro banco (PostgreSQL, warehouse), adapte o exercício para SQLite e diga isso no `prompt`. Eles rodam num SQLite dentro do navegador e o app corrige comparando o resultado do leitor com o do gabarito. Ponha 1 a 2 por seção, do mais simples ao mais difícil:

- `{ "id": "<prefixo>-x-<cap>-<n>", "title": "...", "prompt": "o que a consulta deve devolver", "setupSql": "CREATE TABLE ...; INSERT ...;", "solutionSql": "SELECT ...", "hint": "...", "orderMatters": true, "starterSql": "...", "checkSql": "SELECT ..." }`.
- Reaproveite o mesmo `setupSql` (uma base pequena e realista, 5–15 linhas por tabela) no livro todo; inclua casos que pegam erros comuns (NULL, cliente sem pedido, produto nunca vendido).
- A comparação é por posição de coluna (apelidos não importam) e por conjunto de linhas; use `orderMatters: true` só quando o enunciado pedir ORDER BY. Diga no `prompt` quais colunas e arredondamento (`ROUND(x, 2)`) espera.
- Exercícios que alteram dados (INSERT, UPDATE, DELETE, CREATE INDEX) precisam de `checkSql`: uma consulta que mostra o estado depois do comando e é comparada nos dois lados.
- `starterSql` é opcional; se usar, ele não pode já estar certo.
- Use só SQL que o SQLite aceita (datas como texto `AAAA-MM-DD`, `strftime`, `unixepoch` para diferenças de tempo exatas, funções de janela, `WITH RECURSIVE`, `pragma_index_list`). Evite `CURRENT_DATE`/`CURRENT_TIMESTAMP` no gabarito: fixe o "agora" no enunciado para o resultado não mudar com o dia. Os testes (`npm test`) rodam todo gabarito; se algum falhar, corrija.

### Regras dos diagramas SVG

O app sanitiza e o validador recusa SVG inseguro, então siga à risca:

- `<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg" role="img">` (altura entre 160 e 240 se precisar).
- Use só `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `path`, `text`, `tspan`, `g`, `defs`, `marker`.
- Proibido: `<script>`, atributos `on...=`, `javascript:`, `<foreignObject>`, `<use>`, `<iframe>`, `<image>` e qualquer recurso externo.
- Escape texto dentro do SVG: `&lt;`, `&gt;`, `&amp;`. Dentro do JSON, aspas viram `\"`.
- Didático e legível: no máximo ~8 caixas, fonte 10–13, setas com `line`/`path`. Paleta que combina com o app: `#9a4a24` (destaque), `#faefd9`/`#a46313`, `#e0eaff`/`#1d4ed8`, `#dcfce7`/`#15803d`, texto `#24211d`.

## 4. Fechar cada capítulo com prática (Dunlosky et al., 2013)

- `activeRecall`: 2 a 3 perguntas abertas para responder sem olhar o texto, cada uma com `idealAnswer` completa (elas viram cartões de revisão espaçada).
- `elaboration`: 1 a 2 itens com `whyQuestion` ("Por que...?"), `feynmanPrompt` (desafio para explicar com palavras simples) e `modelAnswer`.
- `interleavedQuiz`: 2 a 3 questões de múltipla escolha com 4 `options`, `correctIndex` (0–3) e `explanation`. Varie a posição da resposta correta. Do capítulo 2 em diante, pelo menos 1 questão com `"reviewsPreviousChapter": true` cobrando um capítulo anterior.

## 4b. Referências e leitura complementar (obrigatório)

Todo livro termina com fontes reais, e todo capítulo indica onde se aprofundar:

- No livro: `"references": [{ "title": "...", "author": "...", "url": "https://...", "note": "o que a pessoa encontra ali" }]`, com 3 a 7 itens: a obra de referência da área (ex.: DAMA-DMBOK em qualidade de dados, regras da FIDE em xadrez), artigos ou livros clássicos citados no texto e a documentação oficial.
- Em cada capítulo: `"furtherReading": [...]` com 1 a 3 itens específicos do assunto do capítulo, de preferência gratuitos e online (documentação oficial, tutoriais, artigos, ferramentas de prática).
- Só fontes que existem de verdade. Confira cada link antes de salvar (ex.: `curl -s -o /dev/null -w "%{http_code}" -L <url>`; para artigos, prefira o link `https://doi.org/<doi>`). Livro sem link oficial vai sem `url`, só com título e autor.
- `url` precisa começar com `https://`. O app mostra as referências no roteiro do livro, no fim de cada capítulo, no PDF e no Obsidian.

## 5. Ids (todos únicos no livro)

- Livro: `"id": "book-<slug>"`.
- Capítulos: `<prefixo>-cap-1`, `<prefixo>-cap-2`… com `order` 1, 2, 3… sequencial.
- Seções: `<prefixo>-<cap>-<n>` (ex.: `pg-2-1`). O id da seção vira o nome do arquivo SVG no vault.
- Exercícios de programação: `<prefixo>-c-<cap>-<n>`.
- Exercícios SQL: `<prefixo>-x-<cap>-<n>` (com letra no fim se houver mais de um na seção).
- Prática: `<prefixo><cap>-ar-<n>`, `<prefixo><cap>-el-<n>`, `<prefixo><cap>-q-<n>`.
- `createdAt`: data/hora atual em ISO 8601.
- Opcional: `authorNote` de uma frase sobre a abordagem.

## 6. Salvar e validar

1. Grave o JSON em `src/books/generated/<slug>.json` (UTF-8, indentado com 2 espaços). Ele entra na estante sozinho via `import.meta.glob`.
2. Rode a validação e corrija até passar:
   ```
   npx vitest run src/engine/__tests__/bookValidator.test.ts src/engine/__tests__/sqlRunner.test.ts src/engine/__tests__/codeRunner.test.ts
   ```
   Se falhar, a mensagem lista cada erro (campo ausente, id duplicado, pré-requisito inexistente, SVG inseguro, `correctIndex` fora do intervalo…). Corrija no JSON e rode de novo.
3. Depois rode tudo: `npm test` e `npx tsc -b`.

## 7. Mostrar ao usuário

- Se o servidor de desenvolvimento estiver rodando (ou se o usuário pedir para ver), abra/recarregue `http://localhost:5173` no navegador do painel (configuração `codice-dev` em `.claude/launch.json`) e confira que o livro aparece na estante e que o capítulo 1 abre com o diagrama renderizado.
- Recarregar o app com a sincronização automática ligada também gera as notas do livro no vault do Obsidian (`obsidian-vault/Livros/<slug>/`) e as notas de conceito.
- Termine com um resumo curto: título, número de capítulos e fases, tempo total estimado e o caminho do arquivo.
