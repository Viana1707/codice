---
type: codice-chapter
book: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
book_slug: "engenharia-de-dados"
topic: "Engenharia de Dados"
phase: "Mecanismos"
order: 4
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - engenharia-de-dados
  - mecanismos
---

# Capítulo 4: Ingestão: Trazer Dados sem Perder nem Duplicar

> **Livro:** [[Livros/engenharia-de-dados/00 - Roadmap.md|Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem]] · **Fase:** Mecanismos · **Tempo estimado:** 28 min

**Objetivo:** Implementar uma carga incremental com watermark, tornar a carga idempotente com upsert e escolher formato e particionamento dos arquivos.

**Pré-requisitos:** [[Cap 03 - PySpark Essencial para o Dia a Dia]]

**Conceitos conectados:** [[Carga Incremental]] · [[Watermark]] · [[CDC]] · [[Change Tracking]] · [[Carga completa (full)]] · [[Carga incremental]] · [[Deletes]] · [[Change Data Capture (CDC)]] · [[Lakeflow Connect]] · [[Idempotência]] · [[MERGE INTO]] · [[Dados Fora de Ordem]] · [[Sobrescrever um pedaço]] · [[Delta Lake]] · [[Time Travel]] · [[Liquid Clustering]] · [[Partition Pruning]] · [[CSV]] · [[JSON]] · [[Parquet]] · [[Transações ACID]] · [[Schema enforcement]] · [[Time travel]] · [[MERGE, UPDATE e DELETE]] · [[Particionamento]] · [[Liquid clustering]] · [[Auto Loader]]

---

## Carga completa, incremental e o watermark

> [!info] Essência
> Há dois jeitos básicos de copiar uma tabela do SQL Server para o Databricks:
> 
> - **Carga completa (full)**: copia tudo a cada execução e substitui o destino. Simples e corrige qualquer erro anterior, mas fica cara e lenta quando a tabela cresce.
> - **Carga incremental**: copia só o que mudou desde a última vez. Precisa de uma coluna confiável de mudança, como `atualizado_em` (`datetime2`), e de um **watermark**: o maior valor já carregado.
> 
> O ciclo incremental é: ler o watermark salvo, buscar `WHERE atualizado_em > @watermark`, gravar o lote e só então salvar o novo watermark, que é o **maior `atualizado_em` do lote**, e não a hora do relógio. Se o lote vier vazio, o watermark não muda.
> 
> Armadilhas comuns:
> 
> - **Deletes** não aparecem numa busca por `atualizado_em`.
> - Linhas atualizadas sem que o sistema mexa em `atualizado_em` (um UPDATE direto no banco) também escapam.
> - Registros com horário antigo que chegam atrasados escapam do `>`; muitos times usam uma janela de segurança e deduplicam depois.
> 
> O SQL Server tem dois recursos nativos que resolvem isso:
> 
> - **Change Data Capture (CDC)**: lê o log de transações e grava cada insert, update e delete em tabelas de mudança (`cdc.<schema>_<tabela>_CT`), consultadas pela função `cdc.fn_cdc_get_all_changes_<instancia>`. Habilita-se com `sys.sp_cdc_enable_db` e `sys.sp_cdc_enable_table` e depende do SQL Server Agent.
> - **Change Tracking**: mais leve, registra só quais linhas mudaram (pela chave primária).
> 
> No Databricks, o **Lakeflow Connect** tem um conector gerenciado para SQL Server que usa CDC ou Change Tracking e faz a ingestão incremental sem código. Onde ele não é usado, o padrão é um notebook PySpark lendo via JDBC com watermark.

![[de-4-1.svg]]
*Figura 4.1 — O watermark separa o que já foi carregado do que entra no próximo lote.*

> [!tip] Como para uma criança — O marcador de livro
> Ler o livro inteiro de novo toda noite é a carga completa. Usar um marcador é a carga incremental: você abre onde parou e lê só as páginas novas. O truque é mover o marcador para a última página que você realmente leu, e não para a página que você acha que leu.

> [!example] Exemplo Técnico — Leitura incremental do SQL Server em PySpark
> ```python
> wm = spark.sql("SELECT max(watermark) FROM loja.controle.watermarks WHERE tabela = 'pedidos'").first()[0]
> 
> query = f"""
>     SELECT pedido_id, cliente_id, valor_centavos, status, atualizado_em
>     FROM dbo.pedidos
>     WHERE atualizado_em > '{wm}'
> """
> 
> lote = (spark.read.format("jdbc")
>     .option("url", "jdbc:sqlserver://srv-erp:1433;databaseName=loja")
>     .option("query", query)
>     .option("user", dbutils.secrets.get("erp", "usuario"))
>     .option("password", dbutils.secrets.get("erp", "senha"))
>     .load())
> 
> # grava o lote na bronze e só DEPOIS atualiza o watermark com max(atualizado_em) do lote
> ```
>
> O filtro roda dentro do SQL Server (a query é enviada para lá), então só as linhas novas trafegam pela rede. As credenciais vêm de um secret scope, nunca escritas no notebook. O novo watermark sai do próprio lote, de modo que nada gravado durante a extração é pulado; se a gravação falhar, o watermark antigo continua valendo e a próxima execução tenta de novo.

> [!example] Exercício SQL — A consulta incremental
> A tabela controle_watermark guarda o último atualizado_em carregado de cada tabela. Escreva a consulta que a carga incremental mandaria para a origem: as linhas de raw_pedidos com atualizado_em maior que o watermark de 'raw_pedidos', com pedido_id, status e atualizado_em, ordenadas por atualizado_em. (No SQL Server seria igual, com o watermark numa variável.)
>
> **Dica:** Use uma subconsulta que busca o watermark da tabela certa e compare com >.

> [!success]- Solução — A consulta incremental
> ```sql
> SELECT pedido_id, status, atualizado_em
> FROM raw_pedidos
> WHERE atualizado_em > (SELECT watermark FROM controle_watermark WHERE tabela = 'raw_pedidos')
> ORDER BY atualizado_em;
> ```

> [!example] Exercício de programação — Extração incremental
> Implemente extrair_incremental(linhas, watermark). Cada linha é um dicionário com "id" e "atualizado_em" (texto ISO). Devolva a tupla (novas, novo_watermark): novas são as linhas com atualizado_em maior que o watermark, na ordem original; novo_watermark é o maior atualizado_em entre elas, ou o próprio watermark se não houver nenhuma.
>
> **Testes:**
> - traz só o que mudou depois do watermark
> - o registro igual ao watermark não volta
> - o novo watermark é o maior do lote, mesmo fora de ordem
> - sem linhas, o watermark não muda
>
> **Dica:** Filtre com >, e use max() só quando a lista não estiver vazia.

> [!success]- Solução — Extração incremental
> ```python
> def extrair_incremental(linhas, watermark):
>     novas = [l for l in linhas if l["atualizado_em"] > watermark]
>     if not novas:
>         return [], watermark
>     return novas, max(l["atualizado_em"] for l in novas)
> ```

> [!question]- Checkpoint de Compreensão: Por que o novo watermark deve ser o maior atualizado_em do lote e não a hora em que a carga rodou?
> **Resposta-chave:** Porque registros gravados na origem durante a extração teriam horário anterior ao relógio e seriam pulados para sempre na próxima carga.

## Idempotência e upsert

> [!info] Essência
> Pipelines falham no meio, são reexecutados por engano e recebem o mesmo lote duas vezes. Por isso a propriedade mais importante de uma carga é a **idempotência**: rodar uma, duas ou dez vezes com a mesma entrada deixa o destino **igual**. Um pipeline que só faz `INSERT` (ou `mode("append")`) duplica dados a cada reexecução; um idempotente pode ser repetido sem medo.
> 
> As duas técnicas mais usadas no Databricks:
> 
> - **MERGE INTO** nas tabelas Delta: insere a linha se a chave não existe e atualiza se já existe. O SQL Server tem um `MERGE` parecido, e o SQLite dos exercícios usa `INSERT ... ON CONFLICT`, com a mesma ideia.
> - **Sobrescrever um pedaço**: `replaceWhere` regrava só os dados de um intervalo (por exemplo, o dia 2024-06-03). Muito usado em batch diário.
> 
> Um detalhe que pega muita gente: dados chegam **fora de ordem**. Se uma versão antiga do pedido 102 chega depois da nova, um merge ingênuo volta o pedido para o estado antigo. A defesa é só atualizar quando a versão que chegou é mais nova:
> 
> ```
> WHEN MATCHED AND s.atualizado_em > t.atualizado_em
>   THEN UPDATE SET *
> ```
> 
> Outra armadilha do MERGE: se o lote tiver **duas linhas para a mesma chave**, o Delta recusa a operação, porque não sabe qual aplicar. Por isso o lote é deduplicado antes, com a janela que você aprendeu no capítulo de PySpark. Com as duas proteções, a ordem de chegada deixa de importar e repetir o lote não muda nada.

> [!tip] Como para uma criança — O botão do elevador
> Apertar o botão do elevador uma vez ou dez vezes dá no mesmo: ele vem uma vez. Isso é idempotência. Já um caixa que entrega o troco toda vez que você aperta o botão não é idempotente: apertar duas vezes dá prejuízo. Pipeline bom é elevador, não caixa.

> [!example] Exemplo Técnico — MERGE idempotente numa tabela Delta
> ```sql
> MERGE INTO loja.silver.pedidos AS t
> USING lote_novo_deduplicado AS s
>   ON t.pedido_id = s.pedido_id
> WHEN MATCHED AND s.atualizado_em > t.atualizado_em
>   THEN UPDATE SET *
> WHEN NOT MATCHED
>   THEN INSERT *;
> ```
>
> O pedido 105 não existe e é inserido. O 104 existe e a versão do lote é mais nova, então vira "cancelado". O 102 chegou com uma versão antiga e não casa com a condição do WHEN MATCHED, então fica como está. UPDATE SET * e INSERT * copiam todas as colunas de mesmo nome. No exercício abaixo, o SQLite faz o mesmo com INSERT ... ON CONFLICT ... DO UPDATE ... WHERE.

> [!example] Exercício SQL — Upsert idempotente
> Carregue lote_novo em pedidos com um upsert: insira pedidos novos e atualize os existentes só quando a versão do lote for mais nova (atualizado_em maior). O resultado é conferido com SELECT * FROM pedidos ORDER BY pedido_id.
>
> **Dica:** Use ON CONFLICT (pedido_id) DO UPDATE ... WHERE excluded.atualizado_em > pedidos.atualizado_em. No SQLite, ponha WHERE true depois do FROM lote_novo.

> [!success]- Solução — Upsert idempotente
> ```sql
> INSERT INTO pedidos (pedido_id, status, valor_reais, atualizado_em)
> SELECT pedido_id, status, valor_reais, atualizado_em
> FROM lote_novo
> WHERE true
> ON CONFLICT (pedido_id) DO UPDATE SET
>   status = excluded.status,
>   valor_reais = excluded.valor_reais,
>   atualizado_em = excluded.atualizado_em
> WHERE excluded.atualizado_em > pedidos.atualizado_em;
> ```

> [!example] Exercício de programação — Upsert em Python, fora de ordem
> Implemente upsert(destino, lote). destino é um dicionário pedido_id -> registro; cada registro do lote tem "pedido_id", "status" e "atualizado_em". Para cada registro do lote: insira se o pedido não existe; substitua se o registro é mais novo que o guardado; ignore se for igual ou mais antigo. Devolva o próprio destino. Aplicar o mesmo lote duas vezes não pode mudar nada.
>
> **Testes:**
> - insere novo e atualiza existente
> - versão antiga que chega atrasada é ignorada
> - dentro do mesmo lote vale a versão mais nova
> - rodar o mesmo lote duas vezes dá o mesmo resultado
>
> **Dica:** Compare atualizado_em do registro que chegou com o do que já está no destino antes de substituir.

> [!success]- Solução — Upsert em Python, fora de ordem
> ```python
> def upsert(destino, lote):
>     for r in lote:
>         atual = destino.get(r["pedido_id"])
>         if atual is None or r["atualizado_em"] > atual["atualizado_em"]:
>             destino[r["pedido_id"]] = r
>     return destino
> ```

> [!question]- Checkpoint de Compreensão: O que torna uma carga idempotente e por que isso importa?
> **Resposta-chave:** Rodar várias vezes com a mesma entrada deixa o destino igual (upsert ou sobrescrever a partição). Importa porque pipelines são reexecutados e assim nada duplica.

## Delta Lake: Parquet com superpoderes

> [!info] Essência
> No storage da nuvem, os dados viram arquivos, e o formato muda custo e velocidade. **CSV** não tem tipos nem schema; **JSON** é verboso; **Parquet** é **colunar**, tipado e comprimido: uma consulta que usa 3 de 40 colunas lê só essas 3.
> 
> O **Delta Lake**, formato padrão das tabelas do Databricks, é Parquet mais um **log de transações** (a pasta `_delta_log`) que registra cada alteração. Isso traz:
> 
> - **Transações ACID**: um job que falha no meio não deixa a tabela pela metade.
> - **Schema enforcement**: gravar uma coluna com tipo errado falha, em vez de corromper a tabela.
> - **Time travel**: `DESCRIBE HISTORY` mostra cada versão, e `SELECT ... VERSION AS OF 12` lê a tabela como ela era. Ótimo para investigar "o número mudou ontem".
> - **MERGE, UPDATE e DELETE** como num banco.
> 
> Para não ler tudo sempre, os dados precisam estar organizados pelos filtros mais comuns:
> 
> - **Particionamento** (`PARTITIONED BY (dt)`): uma pasta por valor; filtrar por `dt` lê só as pastas certas (**partition pruning**). Funciona, mas gera arquivos pequenos demais se a coluna tem muitos valores.
> - **Liquid clustering** (`CLUSTER BY (col)`): a recomendação atual da Databricks para tabelas novas. Organiza os arquivos pelas colunas escolhidas, sem pastas fixas, e pode ser mudado depois.
> 
> Por fim, o `OPTIMIZE` junta arquivos pequenos em arquivos maiores. E para arquivos que chegam numa pasta (CSV, JSON de parceiros), o **Auto Loader** (fonte `cloudFiles`) processa só os arquivos novos, de forma incremental.

![[de-4-3.svg]]
*Figura 4.2 — Pastas por data: o filtro de dt lê só as partições necessárias.*

> [!tip] Como para uma criança — O arquivo de pastas do escritório
> Um escritório que joga todas as notas numa caixa só precisa revirar tudo para achar as de março. Um escritório com uma pasta por mês abre só a pasta de março. Particionar é ter uma pasta por dia; o Parquet é escrever cada nota numa ficha organizada por campo, para você ler só o campo "valor" sem ler o resto.

> [!example] Exemplo Técnico — Uma tabela Delta no dia a dia
> ```sql
> CREATE TABLE loja.silver.pedidos (
>   pedido_id BIGINT, cliente_id BIGINT, valor_reais DECIMAL(12,2),
>   status STRING, atualizado_em TIMESTAMP, dt DATE
> ) CLUSTER BY (dt, cliente_id);
> 
> DESCRIBE HISTORY loja.silver.pedidos;          -- quem mudou, quando, qual operação
> SELECT count(*) FROM loja.silver.pedidos VERSION AS OF 12;  -- como era antes
> 
> SELECT sum(valor_reais) FROM loja.silver.pedidos
> WHERE dt BETWEEN '2024-06-02' AND '2024-06-03';  -- lê só os arquivos desses dias
> ```
>
> O CLUSTER BY organiza os arquivos por data e cliente, então o filtro por dt pula os arquivos de outros dias, o mesmo efeito do partition pruning. DESCRIBE HISTORY e VERSION AS OF são o primeiro lugar para olhar quando alguém diz que um número mudou. No exercício, você calcula quais partições um intervalo de datas toca, o mesmo raciocínio de "pular o que não interessa".

> [!example] Exercício de programação — Quais partições ler
> Implemente particoes(inicio, fim), que recebe dois datetime.date e devolve a lista de partições "dt=AAAA-MM-DD" de inicio até fim, inclusive, em ordem (lista vazia se fim < inicio). Depois implemente ler_particoes(caminhos, inicio, fim), que recebe caminhos como "pedidos/dt=2024-06-03/part-0.parquet" e devolve só os que estão no intervalo, na ordem original.
>
> **Testes:**
> - dois dias viram duas partições
> - atravessa a virada do mês
> - intervalo invertido não tem partições
> - pruning: só os arquivos de 02 e 03
>
> **Dica:** timedelta(days=d) soma dias a uma data, e str(data) já sai no formato AAAA-MM-DD. range(n + 1) inclui o último dia.

> [!success]- Solução — Quais partições ler
> ```python
> from datetime import date, timedelta
> 
> def particoes(inicio, fim):
>     dias = (fim - inicio).days
>     return [f"dt={inicio + timedelta(days=d)}" for d in range(dias + 1)]
> 
> def ler_particoes(caminhos, inicio, fim):
>     alvo = set(particoes(inicio, fim))
>     return [c for c in caminhos if any(parte in alvo for parte in c.split("/"))]
> ```

> [!question]- Checkpoint de Compreensão: O que é partition pruning e de que ele depende?
> **Resposta-chave:** É o motor ler só as pastas de partição que o filtro pede. Depende de a consulta filtrar pela coluna de partição (ex.: dt).

## Para se aprofundar

- [About Change Data Capture (SQL Server)](https://learn.microsoft.com/en-us/sql/relational-databases/track-changes/about-change-data-capture-sql-server) — Microsoft Learn. Como o CDC do SQL Server funciona, como habilitar e consultar as mudanças.
- [Microsoft SQL Server connector (Lakeflow Connect)](https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/sql-server-overview) — Documentação do Databricks. Ingestão gerenciada do SQL Server para o Databricks.
- [Upsert into a Delta Lake table using merge](https://docs.databricks.com/aws/en/delta/merge) — Documentação do Databricks. Sintaxe do MERGE, condições e deduplicação do lote.
- [Use liquid clustering for tables](https://docs.databricks.com/aws/en/delta/clustering) — Documentação do Databricks. Por que e como usar CLUSTER BY em vez de particionamento.

---

## Caderno de Prática & Suas Notas Feynman

### Por que um upsert precisa comparar atualizado_em antes de atualizar?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque dados chegam fora de ordem. Se a versão "criado" das 10h chega depois da "pago" das 11h, um upsert sem condição volta o pedido para "criado". Comparando atualizado_em, a versão antiga é ignorada e o destino fica sempre com a mais nova, qualquer que seja a ordem de chegada.

### Recordação Ativa

> [!question]- 1. Descreva o ciclo de uma carga incremental com watermark e duas armadilhas dela.
> Ler o watermark salvo, extrair atualizado_em > watermark, gravar o lote e só então salvar o maior atualizado_em do lote como novo watermark. Armadilhas: deletes não aparecem (precisa de soft delete ou CDC) e registros atrasados com horário antigo escapam (janela de segurança e deduplicação).

> [!question]- 2. O que é idempotência e quais duas técnicas a garantem numa carga?
> Repetir a carga com a mesma entrada deixa o destino igual. Técnicas: upsert/MERGE pela chave (atualizando só versões mais novas) e sobrescrever a partição inteira que o lote cobre.

> [!question]- 3. Compare CSV, JSON e Parquet para guardar dados analíticos.
> CSV não tem tipos nem schema e é frágil; JSON aceita aninhamento mas é verboso e lento; Parquet é colunar, tipado, comprimido e lê só as colunas usadas, por isso é o padrão no lake.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
