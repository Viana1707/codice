---
type: codice-chapter
book: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
book_slug: "engenharia-de-dados"
topic: "Engenharia de Dados"
phase: "Domínio"
order: 7
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - engenharia-de-dados
  - domínio
---

# Capítulo 7: Operar em Produção e Seus Primeiros Meses no Time

> **Livro:** [[Livros/engenharia-de-dados/00 - Roadmap.md|Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem]] · **Fase:** Domínio · **Tempo estimado:** 24 min

**Objetivo:** Monitorar freshness e SLAs, estimar e reduzir o custo das consultas e ter um plano concreto para os primeiros 90 dias no time.

**Pré-requisitos:** [[Cap 06 - Orquestração com Lakeflow Jobs- DAGs, Falhas e Backfill]]

**Conceitos conectados:** [[Freshness]] · [[SLO de Dados]] · [[Observabilidade de Dados]] · [[Volume]] · [[Schema]] · [[Testes de conteúdo]] · [[Reconciliação]] · [[SLA]] · [[Custo de Consulta]] · [[DBU]] · [[Partition Pruning]] · [[Armazenamento Colunar]] · [[DBUs]] · [[Ler menos dados]] · [[Processar só o novo]] · [[Arquivos bem organizados]] · [[Menos shuffle]] · [[Onboarding em Dados]] · [[Linhagem de Dados]] · [[Code Review]] · [[Unity Catalog]]

---

## Qualidade, freshness e SLAs

> [!info] Essência
> Um pipeline "verde" no orquestrador não garante dado certo: a tarefa pode rodar com sucesso e gravar zero linhas, ou gravar o dia de ontem de novo. Por isso o time monitora os **dados**, além das execuções:
> 
> - **Freshness**: há quanto tempo a tabela não recebe dados novos. É a métrica mais simples e a que mais pega problemas.
> - **Volume**: quantas linhas chegaram em comparação com dias parecidos.
> - **Schema**: colunas novas, removidas ou com tipo trocado na origem.
> - **Testes de conteúdo**: unicidade, nulos, valores aceitos e relacionamentos, como as expectativas dos pipelines declarativos.
> - **Reconciliação**: o total no warehouse bate com o total na origem?
> 
> Cada tabela importante tem um **SLA**: o combinado com quem usa, como "os pedidos de ontem estão no warehouse até 7h, todo dia". O monitoramento compara a última carga com esse SLA e gera um status: dentro do prazo, atrasada ou nunca carregada. Uma tabela que **nunca** carregou (`ultima_carga` NULL) precisa aparecer no relatório; esquecer o NULL faz o problema mais grave sumir da lista.
> 
> Onde testar faz diferença: um teste que falha **na entrada** deve parar o pipeline antes de espalhar o dado ruim; na **entrega**, o dashboard deve mostrar um aviso em vez de um número errado. O livro **Qualidade de Dados a Fundo**, aqui na estante, aprofunda testes, contratos de dados e detecção de anomalias.

![[de-7-1.svg]]
*Figura 7.1 — O que testar e monitorar em cada camada do pipeline.*

> [!tip] Como para uma criança — A data de validade
> Não basta o leite ter chegado na geladeira: você olha a data de validade. Freshness é perguntar "quando isso foi atualizado pela última vez?" antes de usar. E se a caixa nem chegou, isso precisa aparecer na lista de compras, e não sumir dela.

> [!example] Exemplo Técnico — Relatório de freshness contra o SLA
> ```sql
> -- Fixamos o "agora" para o resultado ser reproduzível
> SELECT
>   tabela,
>   ROUND((unixepoch('2024-06-04 12:00:00') - unixepoch(ultima_carga)) / 3600.0, 1) AS horas_desde_carga,
>   CASE
>     WHEN ultima_carga IS NULL THEN 'nunca carregou'
>     WHEN (unixepoch('2024-06-04 12:00:00') - unixepoch(ultima_carga)) / 3600.0 > sla_horas THEN 'atrasada'
>     ELSE 'ok'
>   END AS situacao
> FROM controle_cargas
> ORDER BY tabela;
> ```
>
> unixepoch transforma o texto em segundos, e a diferença dividida por 3600.0 dá horas com decimais. O CASE testa o NULL primeiro, porque qualquer conta com NULL dá NULL e cairia no ELSE como "ok". Em produção, o "agora" seria o horário da verificação e o resultado iria para um alerta.

> [!example] Exercício SQL — Quem está atrasado?
> Considere que agora é '2024-06-04 12:00:00'. Para cada tabela de controle_cargas, devolva tabela, horas desde a última carga (ROUND(x, 1), NULL se nunca carregou) e situação: 'nunca carregou' se ultima_carga é NULL, 'atrasada' se passou de sla_horas, senão 'ok'. Ordene por tabela.
>
> **Dica:** unixepoch(a) - unixepoch(b) dá segundos. Teste ultima_carga IS NULL antes da comparação com o SLA.

> [!success]- Solução — Quem está atrasado?
> ```sql
> SELECT
>   tabela,
>   ROUND((unixepoch('2024-06-04 12:00:00') - unixepoch(ultima_carga)) / 3600.0, 1) AS horas_desde_carga,
>   CASE
>     WHEN ultima_carga IS NULL THEN 'nunca carregou'
>     WHEN (unixepoch('2024-06-04 12:00:00') - unixepoch(ultima_carga)) / 3600.0 > sla_horas THEN 'atrasada'
>     ELSE 'ok'
>   END AS situacao
> FROM controle_cargas
> ORDER BY tabela;
> ```

> [!question]- Checkpoint de Compreensão: Por que um pipeline com todas as tarefas em verde ainda pode estar entregando dado errado?
> **Resposta-chave:** Porque o orquestrador só sabe que as tarefas terminaram; elas podem ter gravado zero linhas, dados repetidos ou valores inválidos. Por isso se monitora freshness, volume e testes dos próprios dados.

## Custo e performance no Databricks

> [!info] Essência
> No Databricks, custo é medido em **DBUs** (Databricks Units) consumidas pelo compute ligado, mais a máquina da nuvem por trás. Em resumo: **quanto mais tempo e mais máquinas, mais caro**. E o tempo depende muito de quanto dado cada job lê e embaralha.
> 
> As alavancas, em ordem de impacto:
> 
> 1. **Compute certo para cada uso**: jobs agendados rodam em **clusters de job** ou **serverless**, que ligam, executam e desligam. Rodar job em cluster interativo (all-purpose) é um dos desperdícios mais comuns, assim como deixar cluster interativo ligado sem auto-desligamento.
> 2. **Ler menos dados**: filtrar pelas colunas de clustering ou partição (`dt`) e selecionar só as colunas usadas. No Delta, `SELECT *` lê todas as colunas, e `LIMIT` geralmente não reduz o volume lido.
> 3. **Processar só o novo**: carga incremental, MERGE e tabelas de streaming em vez de recriar tabelas inteiras todo dia.
> 4. **Arquivos bem organizados**: liquid clustering e `OPTIMIZE` evitam milhares de arquivos pequenos.
> 5. **Menos shuffle**: filtrar antes de joins, broadcast de tabelas pequenas, cuidado com skew.
> 
> Para investigar, o **plano** (`df.explain()` ou o perfil da consulta no Databricks SQL) mostra quantos arquivos e bytes foram lidos, e as **tabelas de sistema** de cobrança (`system.billing.usage`) mostram quanto cada job consumiu. Fazer a estimativa de "quanto essa consulta vai ler" vira hábito rápido: tamanho de cada coluna usada vezes o número de partições que o filtro toca.

> [!tip] Como para uma criança — A conta de luz
> Cada lâmpada acesa custa. Acender a casa inteira para procurar a chave no quarto (SELECT * em todos os dias) sai caro; acender só a luz do quarto (filtrar a partição e as colunas) acha a mesma chave pagando bem menos.

> [!example] Exemplo Técnico — Estimando quanto uma consulta lê
> ```python
> # Tamanho de cada coluna em cada partição diária (bytes)
> tamanhos = {
>     "2024-06-01": {"pedido_id": 4_000_000, "valor": 4_000_000, "payload_json": 900_000_000},
>     "2024-06-02": {"pedido_id": 4_000_000, "valor": 4_000_000, "payload_json": 950_000_000},
> }
> 
> # SELECT pedido_id, valor ... WHERE dt = '2024-06-02'
> lidos = sum(tamanhos["2024-06-02"][c] for c in ["pedido_id", "valor"])  # 8 MB
> 
> # SELECT * (todas as partições, todas as colunas)
> tudo = sum(sum(cols.values()) for cols in tamanhos.values())  # ~1,86 GB
> ```
>
> A coluna payload_json domina o tamanho; escolher só as colunas necessárias e uma partição reduz a leitura em mais de 200 vezes. É exatamente esse cálculo que o warehouse faz ao estimar o custo de uma consulta.

> [!example] Exercício de programação — Quanto essa consulta vai ler?
> Implemente bytes_lidos(tamanhos, colunas, particoes): tamanhos é um dicionário partição -> {coluna: bytes}; colunas é a lista de colunas da consulta ou None para SELECT * (todas as colunas); particoes é a lista de partições do filtro ou None para todas. Some os bytes lidos, ignorando partições que não existem. Depois implemente custo_usd(bytes, preco_por_tib), com 1 TiB = 2**40 bytes.
>
> **Testes:**
> - duas colunas de uma partição
> - SELECT * sem filtro lê tudo
> - partição inexistente não soma nada
> - 1 TiB a US$ 6,25 custa US$ 6,25; meio TiB, a metade
>
> **Dica:** None significa "todas": use tamanhos.keys() ou cols.keys() nesse caso. dict.get(c, 0) evita erro com coluna que não existe.

> [!success]- Solução — Quanto essa consulta vai ler?
> ```python
> def bytes_lidos(tamanhos, colunas, particoes):
>     alvo = tamanhos.keys() if particoes is None else [p for p in particoes if p in tamanhos]
>     total = 0
>     for p in alvo:
>         cols = tamanhos[p]
>         usadas = cols.keys() if colunas is None else colunas
>         total += sum(cols.get(c, 0) for c in usadas)
>     return total
> 
> def custo_usd(bytes_, preco_por_tib):
>     return bytes_ / 2**40 * preco_por_tib
> ```

> [!question]- Checkpoint de Compreensão: Por que SELECT * ... LIMIT 10 pode custar o mesmo que SELECT * sem LIMIT num warehouse colunar?
> **Resposta-chave:** Porque o motor lê as colunas e partições envolvidas antes de cortar o resultado; o LIMIT reduz o que volta, não o que é lido.

## Seus primeiros 90 dias no time

> [!info] Essência
> Entrar num time de dados é entrar num sistema que já existe, com anos de decisões. A forma mais eficiente de ficar produtivo é **mapear antes de mudar**:
> 
> **Semanas 1 e 2: entender o mapa.**
> - Peça acesso ao workspace do Databricks, ao repositório git, aos SQL Servers de origem (leitura) e ao canal de alertas.
> - Escolha **uma** métrica importante (ex.: receita diária) e siga a linhagem dela de trás para frente: painel → tabela gold → silver → bronze → job de ingestão → tabela no SQL Server. O **Unity Catalog** mostra a linhagem entre tabelas, e a aba de execuções do job mostra o que roda e quando.
> - Descubra os ambientes: em qual catálogo você pode testar (dev), o que roda em produção e como o código chega lá (pull request, revisão, CI, bundle).
> 
> **Semanas 3 a 6: primeiras entregas pequenas.**
> - Tarefas boas para começar: adicionar uma coluna num modelo, criar uma expectativa que faltava, documentar uma tabela sem descrição (`COMMENT ON TABLE`), corrigir um alerta barulhento.
> - Em cada PR, diga o que mudou, como você testou e qual o impacto nas tabelas que dependem dela.
> 
> **Semanas 7 a 12: assumir um pedaço.**
> - Acompanhe o plantão (on-call) com alguém experiente e leia os post-mortems antigos.
> - Assuma a manutenção de um job e escreva o runbook dele.
> 
> Perguntas que valem ouro: quem usa esta tabela? Qual é o SLA? De qual tabela do SQL Server vem esta coluna? O que acontece se este job parar? Anotar as respostas, e transformar as mais importantes em documentação, é uma contribuição que o time inteiro agradece.

> [!tip] Como para uma criança — O novo funcionário da biblioteca
> No primeiro dia na biblioteca, você não começa reorganizando as estantes. Primeiro anda pelos corredores, aprende como os livros são catalogados, ajuda a guardar alguns e pergunta por que certas seções ficam onde ficam. Depois de entender o sistema, suas mudanças passam a melhorar a biblioteca em vez de bagunçá-la.

> [!example] Exemplo Técnico — Roteiro para rastrear uma métrica (caso real de onboarding)
> ```text
> Pergunta: "de onde vem a receita diária do painel de vendas?"
> 
> 1. Painel (Power BI / Databricks SQL) → lê loja.gold.fct_receita_diaria
> 2. Unity Catalog → linhagem: fct_receita_diaria ← loja.silver.int_pedidos_atuais
> 3. int_pedidos_atuais → row_number por pedido_id, última versão; expectativas: id e valor
> 4. stg_pedidos → lower(trim(status)), centavos / 100
> 5. loja.bronze.raw_pedidos → job "vendas_diario", 5h, SLA 07:00, retries 3
> 6. Origem → SQL Server ERP, dbo.pedidos, CDC habilitado (dono: time do ERP)
> 
> Anotar: donos, SLA, expectativas existentes, testes que faltam.
> ```
>
> Seguir uma única métrica do painel até o SQL Server mostra em pouco tempo como o time organiza catálogos e camadas, onde ficam as regras de negócio, quem é dono de cada pedaço e onde faltam testes. Esse roteiro vira, de quebra, a primeira documentação que você entrega.

> [!question]- Checkpoint de Compreensão: Qual é a forma mais eficiente de entender a plataforma nas primeiras semanas?
> **Resposta-chave:** Escolher uma métrica importante e seguir a linhagem dela de trás para frente, do dashboard até a fonte, anotando donos, SLAs e testes.

## Para se aprofundar

- [Compute configuration recommendations](https://docs.databricks.com/aws/en/compute/cluster-config-best-practices) — Documentação do Databricks. Como escolher e dimensionar compute para jobs e análises.
- [Work with table history](https://docs.databricks.com/aws/en/delta/history) — Documentação do Databricks. DESCRIBE HISTORY e time travel para investigar mudanças.
- [Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/) — Google — Site Reliability Engineering. Como alertar só o que exige ação; os princípios valem para pipelines.

---

## Caderno de Prática & Suas Notas Feynman

### Por que seguir uma métrica do dashboard até a fonte é um bom primeiro projeto para quem chega ao time?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque mostra na prática as camadas, ferramentas, donos e regras de negócio que o time usa, com um objetivo concreto. O gestor ganha documentação da linhagem de uma métrica importante e uma lista de testes que faltam, e o novo membro chega às primeiras tarefas sabendo onde mexer.

### Recordação Ativa

> [!question]- 1. Liste cinco coisas que o time monitora nos dados (além das execuções) e explique o que é um SLA de tabela.
> Freshness, volume, schema, testes de conteúdo (unicidade, nulos, valores aceitos, relacionamentos) e reconciliação com a origem. SLA é o combinado com quem usa, como "dados de ontem disponíveis até 7h", e o monitoramento compara a última carga com ele.

> [!question]- 2. Quais são as principais alavancas para reduzir custo de consultas num warehouse?
> Filtrar pela coluna de partição, selecionar só as colunas usadas (evitar SELECT *), modelos incrementais, clustering pelas colunas mais filtradas e agregações prontas para painéis muito acessados. LIMIT normalmente não reduz o volume lido.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
