---
type: codice-chapter
book: "Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem"
book_slug: "engenharia-de-dados"
topic: "Engenharia de Dados"
phase: "Aplicação"
order: 6
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - engenharia-de-dados
  - aplicação
---

# Capítulo 6: Orquestração com Lakeflow Jobs: DAGs, Falhas e Backfill

> **Livro:** [[Livros/engenharia-de-dados/00 - Roadmap.md|Engenharia de Dados do Zero: O Que o Time Faz e Como Fazer Bem]] · **Fase:** Aplicação · **Tempo estimado:** 28 min

**Objetivo:** Ler um job do Databricks, calcular a ordem de execução das tarefas, reprocessar dias que faltaram e configurar retries só para erros temporários.

**Pré-requisitos:** [[Cap 05 - Transformação- Camadas, SQL e Pipelines Declarativos]]

**Conceitos conectados:** [[Orquestração]] · [[DAG]] · [[Lakeflow Jobs]] · [[Ordenação Topológica]] · [[Declarative Automation Bundles]] · [[Backfill]] · [[Intervalo de Dados]] · [[Agendamento]] · [[Retry com Backoff]] · [[Runbook]] · [[Gestão de Incidentes]] · [[Falhas transitórias]] · [[Falhas permanentes]] · [[Repair run]]

---

## DAGs e dependências

> [!info] Essência
> Um pipeline real tem várias etapas que dependem umas das outras: extrair pedidos e clientes do SQL Server, montar os modelos de staging, depois a fato, depois testar e avisar. Um **orquestrador** decide **o que roda, quando e em que ordem**, tenta de novo quando algo falha e guarda o histórico de cada execução.
> 
> No Databricks, o orquestrador é o **Lakeflow Jobs** (antes chamado de Workflows). Um job é um conjunto de **tarefas** (tasks), cada uma podendo ser um notebook, um script Python, uma consulta SQL, um pipeline declarativo ou até outro job. Cada tarefa declara de quais outras depende (`depends_on`). Fora do Databricks, o mais conhecido é o Apache Airflow, com a mesma ideia.
> 
> O conjunto forma um **DAG** (directed acyclic graph): tarefas ligadas por setas de dependência, **sem ciclos**. Se A depende de B e B depende de A, nada consegue começar, por isso o orquestrador recusa ciclos. Tarefas sem dependência entre si rodam **em paralelo**.
> 
> Um job também define:
> 
> - **gatilho**: horário (cron), chegada de arquivos ou atualização de uma tabela;
> - **parâmetros**, como a data de referência;
> - **retries** por tarefa e **alertas** por e-mail ou chat;
> - o **compute** usado, de preferência clusters de job ou serverless, e não um cluster interativo.
> 
> Times maduros versionam os jobs no git como **Declarative Automation Bundles** (antes Databricks Asset Bundles): um YAML que descreve jobs e pipelines e é implantado em dev e produção pela CI.
> 
> Para descobrir a ordem de execução, o orquestrador faz uma **ordenação topológica**: roda primeiro quem não depende de ninguém, "risca" essas tarefas e repete.

![[de-6-1.svg]]
*Figura 6.1 — Um DAG de vendas: extrações em paralelo, depois staging, fato e testes.*

> [!tip] Como para uma criança — A receita de bolo
> Você não pode pôr a cobertura antes de assar, nem assar antes de misturar a massa. Mas pode derreter o chocolate da cobertura enquanto o bolo está no forno. O orquestrador é quem lê a receita, respeita o que precisa vir antes e faz em paralelo o que dá para fazer ao mesmo tempo.

> [!example] Exemplo Técnico — Um job diário descrito num bundle (YAML)
> ```yaml
> resources:
>   jobs:
>     vendas_diario:
>       name: vendas_diario
>       schedule:
>         quartz_cron_expression: "0 0 5 * * ?"   # todo dia às 5h
>         timezone_id: America/Sao_Paulo
>       parameters:
>         - name: data_ref
>           default: ""
>       tasks:
>         - task_key: extrair_pedidos
>           notebook_task: { notebook_path: ../src/extrair_pedidos.py }
>           max_retries: 3
>           min_retry_interval_millis: 300000
>         - task_key: extrair_clientes
>           notebook_task: { notebook_path: ../src/extrair_clientes.py }
>         - task_key: construir_fato
>           depends_on:
>             - task_key: extrair_pedidos
>             - task_key: extrair_clientes
>           notebook_task: { notebook_path: ../src/fct_vendas.py }
> ```
>
> As duas extrações não dependem uma da outra e rodam em paralelo; construir_fato só começa quando ambas terminam. extrair_pedidos tenta de novo até 3 vezes, com 5 minutos entre as tentativas. O parâmetro data_ref chega a cada notebook e diz qual dia processar. Como o arquivo está no git, qualquer mudança no job passa por revisão de código.

> [!example] Exercício de programação — A ordem de execução de um DAG
> Implemente ordem_execucao(deps), em que deps é um dicionário tarefa -> lista de tarefas das quais ela depende (toda tarefa aparece como chave). Devolva uma lista com todas as tarefas numa ordem em que cada uma vem depois das suas dependências. Quando várias estiverem prontas ao mesmo tempo, escolha a primeira em ordem alfabética. Se houver ciclo, lance ValueError.
>
> **Testes:**
> - o DAG de vendas
> - uma cadeia simples
> - cada tarefa vem depois das suas dependências
> - ciclo é recusado com ValueError
>
> **Dica:** Guarde, para cada tarefa, as dependências que ainda faltam. A cada passo, pegue a primeira em ordem alfabética sem pendências e remova-a das pendências das outras.

> [!success]- Solução — A ordem de execução de um DAG
> ```python
> def ordem_execucao(deps):
>     faltam = {t: set(d) for t, d in deps.items()}
>     ordem = []
>     while faltam:
>         prontas = sorted(t for t, d in faltam.items() if not d)
>         if not prontas:
>             raise ValueError("ciclo de dependências")
>         escolhida = prontas[0]
>         ordem.append(escolhida)
>         del faltam[escolhida]
>         for d in faltam.values():
>             d.discard(escolhida)
>     return ordem
> ```

> [!question]- Checkpoint de Compreensão: Por que um DAG não pode ter ciclos?
> **Resposta-chave:** Porque num ciclo cada tarefa espera outra que também espera por ela, então nenhuma pode começar.

## Agendamento, intervalos e backfill

> [!info] Essência
> Num pipeline batch bem feito, **cada execução é responsável por um intervalo de dados**, não por "o que estiver lá agora". A execução que cobre o dia 2024-06-03 processa os eventos daquele dia, mesmo que rode às 5h do dia 04, ou semanas depois.
> 
> No Databricks, isso costuma ser feito com um **parâmetro de data** no job (`data_ref`), lido pelo notebook com `dbutils.widgets.get("data_ref")`. Quando o job roda pelo agendamento, o padrão é "ontem"; quando alguém precisa reprocessar, roda o job passando a data desejada.
> 
> Essa disciplina é o que torna possível o **backfill**: reprocessar dias do passado. Situações típicas:
> 
> - o job ficou fora do ar três dias e esses dias ficaram sem dados;
> - uma regra de negócio mudou e o último mês precisa ser recalculado;
> - uma fonte nova entrou e precisa de histórico desde janeiro.
> 
> Se cada execução processa só o seu intervalo e grava de forma **idempotente** (MERGE pela chave ou `replaceWhere` no dia), fazer backfill é só rodar as datas que faltam, em qualquer ordem e quantas vezes for preciso. Se o notebook usa "agora" (`datetime.now()`, `current_date()`), reprocessar o dia 03 hoje traz os dados de hoje, e o backfill vira um pesadelo.
> 
> O primeiro passo de qualquer reprocessamento é sempre o mesmo: olhar o histórico de execuções do job e listar **quais dias faltam ou falharam**.

> [!tip] Como para uma criança — O diário escolar
> Cada página do diário é de um dia. Se você faltou três dias, preenche as páginas daqueles dias depois, com o que aconteceu naqueles dias, e não com o que aconteceu hoje. Como cada página tem a sua data, dá para preencher em qualquer ordem e reescrever uma página sem estragar as outras.

> [!example] Exemplo Técnico — Processar a data do parâmetro, não a do relógio
> ```python
> from datetime import date, timedelta
> 
> # Ruim: depende de quando roda
> hoje = date.today()
> 
> # Bom: depende só do parâmetro do job
> dbutils.widgets.text("data_ref", "")
> valor = dbutils.widgets.get("data_ref")
> dia = date.fromisoformat(valor) if valor else date.today() - timedelta(days=1)
> 
> (spark.read.table("loja.bronze.raw_pedidos")
>     .filter(F.to_date("atualizado_em") == F.lit(dia))
>     .write.mode("overwrite")
>     .option("replaceWhere", f"dt = '{dia}'")   # sobrescreve só esse dia
>     .saveAsTable("loja.silver.pedidos_dia"))
> ```
>
> Sem parâmetro, o notebook processa ontem, o caso do agendamento diário. Com data_ref = 2024-06-01, a mesma execução traz sempre os pedidos daquele dia e o replaceWhere sobrescreve só esse pedaço da tabela (que precisa ter a coluna dt). Reprocessar três dias é rodar o job três vezes, uma por data, em qualquer ordem.

> [!example] Exercício de programação — Quais dias reprocessar
> Implemente dias_para_reprocessar(inicio, fim, execucoes). inicio e fim são textos "AAAA-MM-DD" (inclusivos); execucoes é um dicionário dia -> status ("sucesso" ou "falhou"). Devolva, em ordem, os dias do intervalo que não têm execução ou cuja execução falhou. Dias fora do intervalo não importam.
>
> **Testes:**
> - acha o dia que falhou e o que nem rodou
> - tudo certo: nada a reprocessar
> - nenhuma execução: todos os dias, atravessando o mês
> - execuções fora do intervalo são ignoradas
>
> **Dica:** date.fromisoformat converte o texto em data; some timedelta(days=1) num laço até passar do fim.

> [!success]- Solução — Quais dias reprocessar
> ```python
> from datetime import date, timedelta
> 
> def dias_para_reprocessar(inicio, fim, execucoes):
>     d, ultimo = date.fromisoformat(inicio), date.fromisoformat(fim)
>     faltando = []
>     while d <= ultimo:
>         if execucoes.get(d.isoformat()) != "sucesso":
>             faltando.append(d.isoformat())
>         d += timedelta(days=1)
>     return faltando
> ```

> [!question]- Checkpoint de Compreensão: Por que usar date.today() dentro do notebook atrapalha o backfill?
> **Resposta-chave:** Porque reprocessar um dia antigo traria os dados do dia em que o job rodou. O notebook deve usar a data recebida como parâmetro (data_ref).

## Quando o pipeline quebra: retries e alertas

> [!info] Essência
> Pipelines quebram. A API de origem fica fora do ar, o banco recusa conexão, uma coluna muda de nome, um arquivo chega vazio. O que separa um time tranquilo de um time apagando incêndio é tratar cada tipo de falha do jeito certo:
> 
> - **Falhas transitórias** (timeout, conexão recusada, erro 429 ou 5xx de API): costumam passar sozinhas. Merecem **retry** com espera crescente (backoff exponencial), algo como 1, 2, 4 e 8 minutos, até um limite.
> - **Falhas permanentes** (erro de sintaxe, coluna inexistente, credencial inválida, dado que viola um teste): repetir não adianta e só atrasa o alarme. Devem **falhar rápido** e avisar alguém.
> 
> O retry só é seguro porque a tarefa é **idempotente**: se a primeira tentativa gravou metade e caiu, a segunda sobrescreve em vez de duplicar.
> 
> Quando a falha chega a uma pessoa, a mensagem precisa dizer **qual DAG, qual tarefa, qual intervalo e qual erro**, com um link para o log. Alertas demais viram ruído e são ignorados; por isso só se alerta o que exige ação.
> 
> Times maduros mantêm um **runbook**: para cada falha conhecida, o que checar e como resolver. O roteiro que resolve a maioria dos incidentes: ler o log da tarefa que falhou, descobrir se o problema é na origem, no código ou nos dados, corrigir, **reprocessar o intervalo afetado** (backfill) e conferir os números depois. Se o dado errado chegou ao dashboard, avise quem usa antes que essas pessoas percebam sozinhas.
> 
> No Lakeflow Jobs, retries são configurados por tarefa (quantidade e intervalo), e uma execução que falhou pode ser consertada com **Repair run**: ele reexecuta só as tarefas que falharam e as que dependem delas, sem repetir o que já deu certo.

> [!tip] Como para uma criança — Ligar para um amigo
> Se a ligação cai, você espera um pouquinho e liga de novo; se cair outra vez, espera mais. Isso é retry com backoff. Mas se a gravação diz "este número não existe", ligar de novo não adianta: você precisa descobrir o número certo. Saber diferenciar os dois casos economiza tempo de todo mundo.

> [!example] Exemplo Técnico — Retry só para erros temporários
> ```python
> RETENTAVEIS = (TimeoutError, ConnectionError)
> 
> def executa_com_retries(tarefa, max_tentativas=3):
>     for tentativa in range(1, max_tentativas + 1):
>         try:
>             return {"status": "sucesso", "tentativas": tentativa, "resultado": tarefa(tentativa)}
>         except RETENTAVEIS as e:
>             if tentativa == max_tentativas:
>                 return {"status": "falhou", "tentativas": tentativa, "erro": type(e).__name__}
>             # em produção: dormir 2 ** tentativa minutos antes de tentar de novo
>         except Exception as e:
>             return {"status": "falhou", "tentativas": tentativa, "erro": type(e).__name__}
> ```
>
> Um TimeoutError na primeira tentativa leva a uma segunda; se todas falharem, devolve a falha com o número de tentativas. Um KeyError (coluna que não existe) cai no segundo except e falha na hora, sem gastar retries. Orquestradores fazem isso por configuração, mas entender a lógica ajuda a escolher o que vale a pena repetir.

> [!example] Exercício de programação — Retries com falha rápida
> Implemente executa_com_retries(tarefa, max_tentativas=3). tarefa é uma função que recebe o número da tentativa (1, 2, 3…) e devolve um resultado ou lança uma exceção. Erros TimeoutError e ConnectionError são temporários: tente de novo até max_tentativas. Qualquer outro erro falha na hora. Devolva {"status": "sucesso", "tentativas": n, "resultado": r} ou {"status": "falhou", "tentativas": n, "erro": nome_da_classe_da_exceção}.
>
> **Testes:**
> - timeout na 1ª tentativa, sucesso na 2ª
> - erro permanente não gasta retries
> - desiste depois do limite
> - sucesso de primeira
>
> **Dica:** Use um for de 1 até max_tentativas com dois except: um para os erros temporários (que só desiste na última tentativa) e outro para o resto.

> [!success]- Solução — Retries com falha rápida
> ```python
> RETENTAVEIS = (TimeoutError, ConnectionError)
> 
> def executa_com_retries(tarefa, max_tentativas=3):
>     for tentativa in range(1, max_tentativas + 1):
>         try:
>             return {"status": "sucesso", "tentativas": tentativa, "resultado": tarefa(tentativa)}
>         except RETENTAVEIS as e:
>             if tentativa == max_tentativas:
>                 return {"status": "falhou", "tentativas": tentativa, "erro": type(e).__name__}
>         except Exception as e:
>             return {"status": "falhou", "tentativas": tentativa, "erro": type(e).__name__}
> ```

> [!question]- Checkpoint de Compreensão: Que tipo de erro merece retry e que tipo deve falhar na hora?
> **Resposta-chave:** Transitórios (timeout, conexão, 429/5xx) merecem retry com backoff; permanentes (sintaxe, coluna inexistente, credencial, teste de dados violado) devem falhar rápido e avisar.

## Para se aprofundar

- [Lakeflow Jobs](https://docs.databricks.com/aws/en/jobs/) — Documentação do Databricks. Tarefas, dependências, gatilhos, parâmetros e alertas.
- [Troubleshoot and repair job failures](https://docs.databricks.com/aws/en/jobs/repair-job-failures) — Documentação do Databricks. Como usar o Repair run para reexecutar só o que falhou.
- [Declarative Automation Bundles](https://docs.databricks.com/aws/en/dev-tools/bundles/) — Documentação do Databricks. Jobs e pipelines versionados no git e implantados pela CI.

---

## Caderno de Prática & Suas Notas Feynman

### Por que dar retry num erro de coluna inexistente piora o incidente?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque o erro é permanente: as tentativas vão falhar igual, gastando tempo e recursos, e o alerta só chega depois de todas. Retries servem para falhas transitórias; para as permanentes, falhar rápido e avisar faz a correção começar antes.

### Recordação Ativa

> [!question]- 1. O que um orquestrador faz e o que é um DAG?
> Decide o que roda, quando e em que ordem, faz retries e guarda o histórico de execuções. Um DAG é o grafo dirigido e sem ciclos de tarefas e dependências; tarefas independentes podem rodar em paralelo e a ordem vem de uma ordenação topológica.

> [!question]- 2. Explique o que é backfill e o que uma tarefa precisa ter para que ele seja fácil.
> Backfill é reprocessar intervalos do passado (dias sem dados, regra que mudou, fonte nova). Para ser fácil, cada execução precisa processar só o dia recebido como parâmetro (data_ref, nunca o relógio) e gravar de forma idempotente, com MERGE pela chave ou replaceWhere no dia.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
