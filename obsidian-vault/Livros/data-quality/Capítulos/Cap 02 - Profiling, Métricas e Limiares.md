---
type: codice-chapter
book: "Qualidade de Dados a Fundo: Da Métrica ao Contrato"
book_slug: "data-quality"
topic: "Data Quality"
phase: "Mecanismos"
order: 2
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - data-quality
  - mecanismos
---

# Capítulo 2: Profiling, Métricas e Limiares

> **Livro:** [[Livros/data-quality/00 - Roadmap.md|Qualidade de Dados a Fundo: Da Métrica ao Contrato]] · **Fase:** Mecanismos · **Tempo estimado:** 15 min

**Objetivo:** Fazer o profiling de uma tabela, transformar dimensões em métricas (SLIs) e escolher entre limiares estáticos e dinâmicos para alertar sem gerar ruído.

**Pré-requisitos:** [[Cap 01 - O Que É Qualidade de Dados (de Verdade)]]

**Conceitos conectados:** [[Data Profiling]] · [[SLI de Dados]] · [[Métricas Segmentadas]] · [[Limiar Dinâmico]] · [[Fadiga de Alertas]]

---

## Data profiling: conhecer o dado antes de julgá-lo

> [!info] Essência
> **Data Profiling** é a análise estatística e estrutural de um conjunto de dados para descobrir como ele realmente é. Você não começa escrevendo regras; começa olhando.
> 
> Um profiling útil responde, coluna a coluna:
> 
> - tipo real e formatos presentes (a coluna "data" tem três formatos diferentes?);
> - taxa de nulos e de valores vazios ou sentinelas (`0`, `-1`, `"N/A"`, `1900-01-01`);
> - cardinalidade: quantos valores distintos existem e quais são os mais frequentes;
> - faixa e distribuição: mínimo, máximo, média, percentis;
> - padrões de texto (quantos CEPs seguem `00000-000`?);
> - relações entre colunas e tabelas (todo `cliente_id` de pedidos existe em clientes?).
> 
> O resultado do profiling são **hipóteses**, não regras. Se o profiling mostra que `valor` nunca passou de 50 mil, isso pode ser uma regra de negócio ou apenas coincidência do período analisado. Quem decide é o dono do dado e o consumidor. Essa validação humana evita dois erros caros: criar regras que disparam alarme falso o tempo todo e "oficializar" como normal um defeito que sempre existiu.
> 
> Repita o profiling periodicamente: dados mudam, e o profiling de seis meses atrás pode descrever um mundo que já não existe.

![[dq-2-1.svg]]
*Figura 2.1 — Do profiling às regras: o dado sugere, as pessoas confirmam.*

> [!tip] Como para uma criança — O médico antes do diagnóstico
> Antes de dizer se você está doente, o médico mede sua altura, peso, pressão e temperatura. Só depois de conhecer seus números normais ele consegue perceber o que está fora do lugar. Profiling é a consulta de rotina do dado.

> [!example] Exemplo Técnico — Profiling rápido de uma coluna em SQL
> ```sql
> SELECT
>   COUNT(*)                                     AS linhas,
>   COUNT(valor)                                 AS nao_nulos,
>   COUNT(DISTINCT valor)                        AS distintos,
>   MIN(valor) AS minimo, MAX(valor) AS maximo,
>   PERCENTILE_CONT(0.5)  WITHIN GROUP (ORDER BY valor) AS p50,
>   PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY valor) AS p99,
>   SUM(CASE WHEN valor IN (0, -1) THEN 1 ELSE 0 END)   AS possiveis_sentinelas
> FROM pedidos;
> ```
>
> Comparar `linhas` com `nao_nulos` dá a taxa de nulos. `p99` muito menor que `maximo` sugere outliers. `possiveis_sentinelas` procura valores que costumam significar "não sei". `PERCENTILE_CONT` existe em PostgreSQL e em vários warehouses; em outros bancos o nome da função pode mudar.

> [!example] Exercício SQL — Profiling da coluna valor
> Faça o perfil da coluna valor: total de linhas, valores não nulos, valores distintos, mínimo, máximo e quantas linhas têm um possível valor sentinela (0 ou -1). Nessa ordem de colunas.
>
> **Dica:** COUNT(*) conta linhas, COUNT(valor) ignora nulos. Para sentinelas, some um CASE.

> [!success]- Solução — Profiling da coluna valor
> ```sql
> SELECT
>   COUNT(*) AS linhas,
>   COUNT(valor) AS nao_nulos,
>   COUNT(DISTINCT valor) AS distintos,
>   MIN(valor) AS minimo,
>   MAX(valor) AS maximo,
>   SUM(CASE WHEN valor IN (0, -1) THEN 1 ELSE 0 END) AS possiveis_sentinelas
> FROM pedidos;
> ```

> [!question]- Checkpoint de Compreensão: Por que o resultado de um profiling deve ser tratado como hipótese e não como regra?
> **Resposta-chave:** Porque o que o dado mostrou num período pode ser coincidência ou até um defeito antigo; só o dono do dado e o consumidor confirmam o que deveria ser verdade.

## De dimensões a métricas: SLIs de qualidade

> [!info] Essência
> Para gerenciar qualidade você precisa de números que possam ser acompanhados ao longo do tempo. A forma mais útil é tratá-los como **SLI de Dados** (indicador de nível de serviço): uma métrica que mede, do ponto de vista do consumidor, se o dado está se comportando bem.
> 
> Bons SLIs de qualidade têm quatro propriedades:
> 
> - são **proporções ou tempos**: "% de pedidos com CEP válido", "minutos desde a última carga";
> - são calculados sobre uma **janela definida** (por partição diária, por hora);
> - são ligados a um consumidor e a um requisito (capítulo 1);
> - são **baratos** o suficiente para rodar a cada carga.
> 
> Exemplos por dimensão: completude vira `1 - nulos/total`; validade vira `válidos/total`; unicidade vira `distintos/total` na chave; atualidade vira `agora - max(carregado_em)`; consistência vira a diferença entre totais de dois sistemas.
> 
> Um cuidado importante: métricas agregadas escondem problemas localizados. Uma completude de 99,8% no total pode esconder um estado inteiro com 0% porque a integração daquela região quebrou. Por isso, para dados críticos, calcule os SLIs também **segmentados** (por região, canal, sistema de origem). É assim que se acha a agulha antes que ela vire o palheiro.

> [!tip] Como para uma criança — O boletim da escola
> Dizer "o aluno vai bem" não ajuda muito. O boletim mostra uma nota por matéria, todo bimestre. Se a média geral é 8, mas matemática é 2, o boletim por matéria te mostra onde ajudar. SLIs segmentados são o boletim por matéria do dado.

> [!example] Exemplo Técnico — SLI de completude segmentado por origem
> ```sql
> SELECT
>   sistema_origem,
>   COUNT(*)                                      AS total,
>   1 - AVG(CASE WHEN cep IS NULL THEN 1.0 ELSE 0 END) AS completude_cep
> FROM pedidos
> WHERE dt_particao = CURRENT_DATE
> GROUP BY sistema_origem
> ORDER BY completude_cep ASC;
> ```
>
> Agrupar por `sistema_origem` revela se a queda vem de uma única integração. Ordenar pelo pior SLI coloca o problema no topo. A janela é a partição do dia, o que mantém a consulta barata e o resultado comparável dia a dia.

> [!example] Exercício SQL — SLI de completude por origem
> Calcule, para cada sistema_origem, o total de linhas e a completude do CEP (arredondada para 2 casas), do pior SLI para o melhor.
>
> **Dica:** A mesma conta do exercício de completude, agora com GROUP BY sistema_origem e ORDER BY crescente.

> [!success]- Solução — SLI de completude por origem
> ```sql
> SELECT
>   sistema_origem,
>   COUNT(*) AS total,
>   ROUND(AVG(CASE WHEN cep IS NULL THEN 0.0 ELSE 1 END), 2) AS completude_cep
> FROM pedidos
> GROUP BY sistema_origem
> ORDER BY completude_cep ASC;
> ```

> [!question]- Checkpoint de Compreensão: Por que um SLI agregado de 99,8% pode esconder um problema grave?
> **Resposta-chave:** Porque a média dilui falhas concentradas: um segmento inteiro (uma região ou um sistema de origem) pode estar em 0% sem mover muito o total. Por isso se segmenta o SLI em dados críticos.

## Limiares estáticos, dinâmicos e o problema do alarme falso

> [!info] Essência
> Uma métrica só vira ação quando tem um limiar: abaixo dele, alguém é avisado. Existem dois tipos.
> 
> **limiar estático** é um número fixo, derivado de uma regra de negócio: "completude de CPF ≥ 99,9%", "nenhum valor negativo". É ideal quando a regra é conhecida e estável.
> 
> **limiar dinâmico** é calculado a partir do histórico da própria métrica: por exemplo, alertar quando o volume do dia sair da faixa `média ± 3 desvios-padrão` dos últimos 28 dias. É ideal para métricas sem valor "correto" fixo, como volume de linhas ou soma de vendas, que variam naturalmente.
> 
> O grande inimigo é a **Fadiga de Alertas**: alertas demais, a maioria falsos, ensinam o time a ignorá-los, e o alerta verdadeiro se perde. Três práticas reduzem o ruído:
> 
> - considerar sazonalidade (comparar segunda-feira com segundas-feiras anteriores, não com domingo);
> - exigir persistência quando possível (duas cargas seguidas fora da faixa);
> - revisar periodicamente: todo alerta que ninguém tratou deve ser ajustado ou removido.
> 
> Regra prática: comece com poucos limiares, nas tabelas mais críticas, e aumente a cobertura só quando o time estiver respondendo bem aos alertas existentes.

![[dq-2-3.svg]]
*Figura 2.3 — Limiar dinâmico: a faixa vem do histórico, e o desvio de hoje vira alerta.*

> [!tip] Como para uma criança — O menino que gritava "lobo!"
> O menino gritava "lobo!" toda hora, sem lobo nenhum. Quando o lobo apareceu de verdade, ninguém veio. Alerta de dados que dispara à toa vira o menino da história: quando o problema for real, ninguém vai olhar.

> [!example] Exemplo Técnico — Limiar dinâmico com média e desvio-padrão
> ```python
> import statistics
> 
> historico = [41_200, 43_900, 42_350, 44_800, 43_100, 45_600, 44_050]  # linhas/dia
> hoje = 18_400
> 
> media = statistics.mean(historico)
> desvio = statistics.stdev(historico)
> minimo, maximo = media - 3 * desvio, media + 3 * desvio
> 
> if not (minimo <= hoje <= maximo):
>     print(f"ALERTA: volume {hoje} fora da faixa [{minimo:.0f}, {maximo:.0f}]")
> ```
>
> Com média ≈ 43,6 mil e desvio ≈ 1,5 mil, a faixa normal fica entre ≈ 39 mil e ≈ 48 mil linhas, e 18,4 mil dispara o alerta. Em produção, use uma janela maior (ex.: 28 dias) e compare dias equivalentes da semana para não confundir sazonalidade com incidente.

> [!example] Exercício de programação — Faixa dinâmica de volume
> Implemente faixa(historico, k=3), que devolve a tupla (minimo, maximo) = média ± k desvios-padrão amostrais, e fora_da_faixa(hoje, historico, k=3), que devolve True quando o valor de hoje está fora dessa faixa.
>
> **Testes:**
> - faixa([10, 12, 14]) devolve (6, 18)
> - k muda a largura: faixa([10, 12, 14], k=1) devolve (10, 14)
> - 18.400 linhas é alerta com o histórico do livro
> - 43.000 linhas é normal
>
> **Dica:** statistics.mean e statistics.stdev já fazem as contas; fora_da_faixa pode reaproveitar faixa.

> [!success]- Solução — Faixa dinâmica de volume
> ```python
> import statistics
> 
> def faixa(historico, k=3):
>     media = statistics.mean(historico)
>     desvio = statistics.stdev(historico)
>     return (media - k * desvio, media + k * desvio)
> 
> def fora_da_faixa(hoje, historico, k=3):
>     minimo, maximo = faixa(historico, k)
>     return not (minimo <= hoje <= maximo)
> ```

> [!question]- Checkpoint de Compreensão: Quando um limiar dinâmico é mais adequado que um estático?
> **Resposta-chave:** Quando a métrica não tem um valor correto fixo e varia naturalmente, como volume de linhas ou soma de vendas; aí a referência é o próprio histórico.

## Para se aprofundar

- [Great Expectations — Data Assistants e profiling](https://docs.greatexpectations.io/docs/) — Documentação oficial. Como gerar perfis e expectativas iniciais a partir dos dados.
- [Forecasting: Principles and Practice (3ª edição)](https://otexts.com/fpp3/) — Rob J. Hyndman e George Athanasopoulos. Livro gratuito online; base estatística para limiares, sazonalidade e séries temporais.

---

## Caderno de Prática & Suas Notas Feynman

### Por que adicionar centenas de alertas de qualidade de uma vez pode piorar a qualidade dos dados?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque a maioria dispara falsamente no início, o time aprende a ignorar os avisos e o alerta verdadeiro se perde no ruído. Começar pequeno, nas tabelas críticas, e ajustar cada alerta mantém a confiança no sistema de alertas.

### Recordação Ativa

> [!question]- 1. Cite quatro perguntas que um profiling de coluna deve responder.
> Qual é o tipo e quais formatos aparecem; qual a taxa de nulos e de valores sentinela; qual a cardinalidade e os valores mais frequentes; qual a faixa e distribuição (mín, máx, percentis). Também: padrões de texto e relações com outras tabelas.

> [!question]- 2. Como transformar a dimensão "atualidade" em um SLI?
> Medindo o tempo entre agora e o carregamento (ou evento) mais recente, por exemplo `agora - max(carregado_em)` em minutos, comparado com o requisito do consumidor.

> [!question]- 3. Diferencie limiar estático de limiar dinâmico.
> Estático é um valor fixo vindo de uma regra de negócio (ex.: nenhum valor negativo). Dinâmico é calculado do histórico da métrica (ex.: média ± 3 desvios), útil quando não existe valor correto fixo.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
