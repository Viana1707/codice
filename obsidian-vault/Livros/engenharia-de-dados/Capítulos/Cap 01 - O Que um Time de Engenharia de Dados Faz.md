---
type: codice-chapter
book: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
book_slug: "engenharia-de-dados"
topic: "Engenharia de Dados"
phase: "Fundamentos"
order: 1
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - engenharia-de-dados
  - fundamentos
---

# Capítulo 1: O Que um Time de Engenharia de Dados Faz

> **Livro:** [[Livros/engenharia-de-dados/00 - Roadmap.md|Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem]] · **Fase:** Fundamentos · **Tempo estimado:** 16 min

**Objetivo:** Descrever o ciclo de vida dos dados, onde cada tipo de armazenamento entra e quais tarefas chegam para um engenheiro de dados no dia a dia.

**Conceitos conectados:** [[Pipeline de Dados]] · [[ETL]] · [[Geração]] · [[Ingestão]] · [[Armazenamento]] · [[Transformação]] · [[Servir]] · [[SQL Server]] · [[Databricks]] · [[Delta]] · [[PySpark]] · [[SQL]] · [[OLTP vs OLAP]] · [[Lakehouse]] · [[Delta Lake]] · [[Unity Catalog]] · [[OLTP]] · [[OLAP]]

---

## O ciclo de vida dos dados e o pipeline

> [!info] Essência
> Engenharia de dados é construir e manter os caminhos que levam dados de onde eles nascem até quem precisa deles, de forma **confiável, repetível e barata**. O livro Fundamentals of Data Engineering (Reis e Housley) organiza o trabalho num ciclo de vida com cinco etapas:
> 
> 1. **Geração**: sistemas de origem, como o banco do aplicativo, o ERP, planilhas, eventos de cliques e APIs de terceiros. O time quase nunca é dono deles.
> 2. **Ingestão**: copiar os dados da origem para a plataforma de dados, de tempos em tempos ou continuamente.
> 3. **Armazenamento**: guardar em um data lake, um warehouse ou os dois.
> 4. **Transformação**: limpar, padronizar, juntar e modelar para que os dados respondam perguntas.
> 5. **Servir**: entregar para dashboards, análises, modelos de machine learning ou outros sistemas.
> 
> Um **pipeline** é a automação de um pedaço desse ciclo, normalmente no formato extrair → transformar → carregar. Por baixo de tudo correm as "correntes" que separam um script de um sistema de produção: **orquestração** (o que roda, quando e em que ordem), **qualidade** (testes e alertas), **segurança** (quem vê o quê), **custos** e **versionamento** do código.
> 
> No dia a dia, as tarefas típicas de quem entra num time são: trazer uma fonte nova, adicionar uma coluna a um modelo, investigar um número que "não bate", consertar um pipeline que falhou de madrugada e reprocessar dias que ficaram errados. Este livro segue exatamente essa ordem.
> 
> No seu time, esse ciclo tem nomes concretos: os sistemas de origem rodam em **SQL Server**; a ingestão traz os dados para o **Databricks**, onde eles viram tabelas **Delta**; a transformação é escrita em **PySpark** e **SQL**; e jobs agendados no próprio Databricks orquestram tudo. Cada capítulo a seguir mostra a parte correspondente nessas ferramentas.

![[de-1-1.svg]]
*Figura 1.1 — As cinco etapas do ciclo de vida dos dados e as correntes que passam por todas.*

> [!tip] Como para uma criança — A rede de água da cidade
> Pense na água da cidade. Ela nasce em rios (as fontes), é bombeada por canos (ingestão), fica em reservatórios (armazenamento), passa pela estação de tratamento (transformação) e chega limpa na torneira das casas (servir). O engenheiro de dados é quem projeta e cuida dessa rede: se um cano entope de madrugada, é ele quem descobre onde foi e conserta antes que as torneiras sequem.

> [!example] Exemplo Técnico — Um pipeline mínimo em Python: extrair, transformar, carregar
> ```python
> def extrair(api):
>     return api.listar_pedidos()  # [{"id": 101, "valor_centavos": 15000, "status": " PAGO "}, ...]
> 
> def transformar(registros):
>     saida = []
>     for r in registros:
>         if r.get("id") is None:
>             continue  # registro sem chave não tem como ser carregado
>         saida.append({
>             "id": r["id"],
>             "valor_reais": r["valor_centavos"] / 100,
>             "status": r["status"].strip().lower(),
>         })
>     return saida
> 
> def carregar(destino, registros):
>     destino.extend(registros)
>     return len(registros)
> 
> carregar(tabela, transformar(extrair(api)))
> ```
>
> Cada etapa é uma função pequena com uma responsabilidade. extrair só lê da origem; transformar não sabe de onde os dados vieram nem para onde vão, o que facilita testar; carregar devolve quantos registros gravou, um número que vai para o log e serve para conferir volume. Em produção cada função vira uma tarefa do orquestrador, mas a ideia é a mesma.

> [!example] Exercício de programação — A etapa de transformação
> Implemente transformar(registros). Cada registro bruto é um dicionário com "id", "valor_centavos" e "status". Devolva uma lista de dicionários com "id", "valor_reais" (centavos ÷ 100) e "status" sem espaços nas pontas e em minúsculas. Descarte registros sem "id" (chave ausente ou None) e mantenha a ordem.
>
> **Testes:**
> - converte centavos e padroniza o status
> - descarta registro sem id e registro com id None
> - lista vazia devolve lista vazia
>
> **Dica:** Use r.get("id") para não quebrar quando a chave não existe; strip() tira espaços e lower() deixa minúsculo.

> [!success]- Solução — A etapa de transformação
> ```python
> def transformar(registros):
>     saida = []
>     for r in registros:
>         if r.get("id") is None:
>             continue
>         saida.append({
>             "id": r["id"],
>             "valor_reais": r["valor_centavos"] / 100,
>             "status": r["status"].strip().lower(),
>         })
>     return saida
> ```

> [!question]- Checkpoint de Compreensão: Quais são as cinco etapas do ciclo de vida dos dados, na ordem?
> **Resposta-chave:** Geração, ingestão, armazenamento, transformação e servir. Orquestração, qualidade, segurança e custos atravessam todas elas.

## OLTP, OLAP e o lakehouse

> [!info] Essência
> O **SQL Server** que roda os sistemas da empresa é um banco **OLTP** (processamento de transações): faz milhares de leituras e escritas pequenas por segundo, guarda o **estado atual** (o pedido 104 está "cancelado") e organiza os dados linha a linha. Rodar nele uma consulta analítica pesada deixa os sistemas lentos para quem está trabalhando, por isso os dados são copiados para outro lugar.
> 
> O destino analítico é **OLAP**: poucas consultas, mas cada uma lê milhões de linhas e agrega. Para isso se usa **armazenamento colunar**: os valores de cada coluna ficam juntos, então somar `valor` lê só essa coluna e comprime muito bem.
> 
> Historicamente havia duas opções: o **data warehouse** (banco analítico com SQL e tabelas) e o **data lake** (arquivos baratos, como Parquet, num storage de nuvem). O **Databricks** é um **lakehouse**, que junta os dois:
> 
> - Os dados ficam em arquivos Parquet no storage da nuvem, organizados como tabelas **Delta Lake**, que acrescentam transações, schema e histórico de versões.
> - O **Unity Catalog** dá nome, permissões e linhagem a cada tabela, num esquema de três partes: `catalogo.schema.tabela`.
> - Você consulta com **SQL** (Databricks SQL) ou **PySpark**, no mesmo dado.
> 
> Uma diferença importante: a ingestão costuma copiar cada **versão** de um registro para a camada bruta. O SQL Server sabe que o pedido 104 está cancelado; a tabela bruta no Databricks sabe que ele foi criado no dia 2 e cancelado no dia 3. Esse histórico é ouro para análise, mas exige cuidado: contar linhas da camada bruta não é contar pedidos.

![[de-1-2.svg]]
*Figura 1.2 — Do SQL Server ao lakehouse no Databricks e daí para o consumo.*

> [!tip] Como para uma criança — O caixa da padaria e o contador
> O caixa da padaria (o SQL Server) registra cada venda rapidinho e só precisa saber o que está acontecendo agora. O contador (o Databricks) olha o mês inteiro de uma vez para descobrir qual pão vende mais. Se o contador ficasse no caixa revirando as notas, a fila travava; por isso as notas são copiadas para a mesa dele, organizadas do jeito que facilita somar.

> [!example] Exemplo Técnico — A mesma pergunta nos dois mundos
> ```sql
> -- SQL Server (OLTP): o sistema busca UM pedido pela chave (T-SQL)
> SELECT status FROM dbo.pedidos WHERE pedido_id = 104;
> 
> -- Databricks (OLAP): a análise varre a camada bruta inteira e agrega
> SELECT date(carregado_em) AS dia, COUNT(*) AS linhas
> FROM loja.bronze.raw_pedidos
> GROUP BY date(carregado_em)
> ORDER BY dia;
> ```
>
> A primeira consulta toca uma linha usando o índice da chave; a segunda lê a tabela toda e devolve um resumo por dia. No Delta, só a coluna carregado_em é lida. Esse "volume por dia de carga" é também um dos primeiros monitoramentos de qualquer pipeline: se um dia vier zerado, algo quebrou. Os exercícios deste livro rodam num SQLite dentro do navegador, e o SQL usado é o mesmo do Databricks.

> [!example] Exercício SQL — Volume por dia de carga
> A tabela raw_pedidos é a camada bruta: cada linha é uma versão de um pedido, com o momento em que foi carregada (carregado_em). Devolva o dia da carga (date(carregado_em)) e a quantidade de linhas carregadas nesse dia, ordenado pelo dia.
>
> **Dica:** date() corta a hora de um texto AAAA-MM-DD HH:MM:SS.

> [!success]- Solução — Volume por dia de carga
> ```sql
> SELECT date(carregado_em) AS dia, COUNT(*) AS linhas
> FROM raw_pedidos
> GROUP BY date(carregado_em)
> ORDER BY dia;
> ```

> [!example] Exercício SQL — Linhas não são pedidos
> Mostre, numa única linha, o total de linhas da raw_pedidos e o total de pedidos distintos (pedido_id), nessa ordem.
>
> **Dica:** COUNT(DISTINCT coluna) conta valores diferentes.

> [!success]- Solução — Linhas não são pedidos
> ```sql
> SELECT COUNT(*) AS linhas, COUNT(DISTINCT pedido_id) AS pedidos
> FROM raw_pedidos;
> ```

> [!question]- Checkpoint de Compreensão: Por que não se roda análise pesada direto no banco do aplicativo?
> **Resposta-chave:** Porque ele é OLTP, otimizado para muitas operações pequenas; consultas que varrem tudo disputam recursos e deixam o app lento. Copiar para um sistema analítico colunar resolve.

## Para se aprofundar

- [Data Engineering Zoomcamp](https://github.com/DataTalksClub/data-engineering-zoomcamp) — DataTalks.Club. Curso gratuito e prático: ingestão, warehouse, orquestração e Spark com projetos.
- [What is Unity Catalog?](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) — Documentação do Databricks. Catálogos, schemas, permissões e linhagem no Databricks.

---

## Caderno de Prática & Suas Notas Feynman

### Por que a camada bruta costuma ter mais linhas do que registros existentes no sistema de origem?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque a ingestão grava cada versão de cada registro (criado, depois pago, depois cancelado) e às vezes recarrega o mesmo dado. O app guarda só o estado atual. Para contar pedidos é preciso deduplicar, ficando com uma linha por pedido.

### Recordação Ativa

> [!question]- 1. Descreva as cinco etapas do ciclo de vida dos dados e dê um exemplo de tarefa do time em cada uma.
> Geração (entender o sistema de origem, ex.: o banco do app), ingestão (trazer uma fonte nova ou corrigir uma carga), armazenamento (escolher lake/warehouse, particionar), transformação (limpar e modelar em SQL e PySpark) e servir (entregar tabelas para dashboards ou ML). Orquestração, qualidade, segurança e custo atravessam todas.

> [!question]- 2. Explique a diferença entre data lake, data warehouse e lakehouse.
> Lake guarda arquivos brutos baratos (Parquet, JSON) em armazenamento de objetos; warehouse é um banco analítico gerenciado e colunar com SQL e tabelas; lakehouse junta os dois usando formatos de tabela (Iceberg, Delta) sobre os arquivos do lake, ganhando transações e schema.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
