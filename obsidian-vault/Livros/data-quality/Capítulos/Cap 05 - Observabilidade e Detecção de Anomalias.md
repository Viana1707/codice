---
type: codice-chapter
book: "Qualidade de Dados a Fundo: Da Métrica ao Contrato"
book_slug: "data-quality"
topic: "Data Quality"
phase: "Aplicação"
order: 5
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - data-quality
  - aplicação
---

# Capítulo 5: Observabilidade e Detecção de Anomalias

> **Livro:** [[Livros/data-quality/00 - Roadmap.md|Qualidade de Dados a Fundo: Da Métrica ao Contrato]] · **Fase:** Aplicação · **Tempo estimado:** 15 min

**Objetivo:** Monitorar os cinco pilares da observabilidade de dados, detectar anomalias considerando sazonalidade e usar a linhagem para medir impacto e encontrar a causa raiz.

**Pré-requisitos:** [[Cap 04 - Contratos de Dados e Prevenção na Origem]]

**Conceitos conectados:** [[Observabilidade de Dados]] · [[Detecção de Anomalias]] · [[Z-Score]] · [[Sazonalidade]] · [[Linhagem de Dados]] · [[Análise de Impacto]]

---

## Testes pegam o previsto; observabilidade pega o imprevisto

> [!info] Essência
> Testes de dados verificam regras que alguém escreveu. O problema é que muitos incidentes são de um tipo que ninguém previu. **Observabilidade de Dados** é a capacidade de entender a saúde dos dados monitorando sinais gerais, sem precisar escrever uma regra para cada falha possível.
> 
> Um modelo muito usado organiza esses sinais em cinco pilares:
> 
> 1. **frescor**: a tabela foi atualizada quando deveria?
> 2. **volume**: a quantidade de linhas está dentro do esperado?
> 3. **schema**: colunas foram adicionadas, removidas ou mudaram de tipo?
> 4. **distribuição**: os valores mudaram de comportamento (taxa de nulos, média, categorias novas)?
> 5. **linhagem**: de onde o dado vem e quem depende dele?
> 
> Os quatro primeiros são métricas coletadas automaticamente a partir dos metadados e de consultas leves; o quinto dá contexto para agir.
> 
> A combinação ideal é: testes explícitos para as regras de negócio que você conhece e são críticas, mais observabilidade ampla para pegar o resto. Um sinal de que você depende demais só de testes é quando os incidentes são descobertos por usuários reclamando de um número estranho, e não pelo seu monitoramento.

![[dq-5-1.svg]]
*Figura 5.1 — Os cinco pilares da observabilidade de dados.*

> [!tip] Como para uma criança — O painel do carro
> Você não tem um teste para cada peça do carro, mas o painel mostra combustível, temperatura, óleo e velocidade o tempo todo. Se a temperatura sobe sem motivo, você para antes do motor fundir, mesmo sem saber ainda qual peça quebrou. Observabilidade é o painel do dado.

> [!example] Exemplo Técnico — Monitor de frescor e volume a partir de metadados
> ```sql
> SELECT
>   tabela,
>   EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - ultima_carga)) / 60 AS minutos_sem_carga,
>   linhas_hoje,
>   linhas_media_28d,
>   linhas_hoje * 1.0 / NULLIF(linhas_media_28d, 0)          AS razao_volume
> FROM monitor_tabelas
> WHERE criticidade = 'alta'
> ORDER BY minutos_sem_carga DESC;
> ```
>
> `monitor_tabelas` é uma tabela que o seu coletor de metadados atualiza a cada carga. `minutos_sem_carga` cobre o pilar frescor e `razao_volume` o pilar volume: algo como 0,4 sugere carga parcial. `NULLIF` evita divisão por zero em tabelas novas. A sintaxe de `EXTRACT(EPOCH ...)` é do PostgreSQL; outros bancos têm funções equivalentes.

> [!example] Exercício SQL — Monitor de volume
> Na tabela monitor_tabelas, liste a tabela e a razão de volume (linhas_hoje dividido por linhas_media_28d, arredondada para 2 casas) das tabelas de criticidade alta cuja razão está abaixo de 0,5. Use NULLIF para não dividir por zero.
>
> **Dica:** Divisão por NULLIF(linhas_media_28d, 0) dá NULL para tabelas novas, e o NULL não passa no filtro < 0.5.

> [!success]- Solução — Monitor de volume
> ```sql
> SELECT tabela,
>        ROUND(linhas_hoje * 1.0 / NULLIF(linhas_media_28d, 0), 2) AS razao_volume
> FROM monitor_tabelas
> WHERE criticidade = 'alta'
>   AND linhas_hoje * 1.0 / NULLIF(linhas_media_28d, 0) < 0.5;
> ```

> [!example] Exercício SQL — Monitor de frescor
> Considere que agora são '2024-06-10 12:00:00'. Liste a tabela e os minutos sem carga (inteiro) das tabelas de criticidade alta que estão há mais de 60 minutos sem carga. No SQLite, unixepoch(data) devolve os segundos desde 1970, então minutos = (unixepoch(agora) - unixepoch(ultima_carga)) / 60.
>
> **Dica:** Subtraia os unixepoch e divida por 60; como os dois lados são inteiros, a divisão já dá minutos inteiros.

> [!success]- Solução — Monitor de frescor
> ```sql
> SELECT tabela,
>        (unixepoch('2024-06-10 12:00:00') - unixepoch(ultima_carga)) / 60 AS minutos_sem_carga
> FROM monitor_tabelas
> WHERE criticidade = 'alta'
>   AND (unixepoch('2024-06-10 12:00:00') - unixepoch(ultima_carga)) / 60 > 60;
> ```

> [!question]- Checkpoint de Compreensão: Qual a diferença de papel entre testes de dados e observabilidade?
> **Resposta-chave:** Testes verificam regras conhecidas e escritas explicitamente; observabilidade monitora sinais gerais (frescor, volume, schema, distribuição) para detectar problemas que ninguém previu.

## Detecção de anomalias com estatística simples

> [!info] Essência
> Não é preciso machine learning sofisticado para começar a detectar anomalias. A maioria dos casos é bem resolvida com estatística básica aplicada com cuidado.
> 
> O ponto de partida é o **Z-Score**: quantos desvios-padrão o valor de hoje está distante da média histórica, `z = (valor - média) / desvio`. Valores com `|z|` acima de 3 são raros numa distribuição aproximadamente normal e merecem atenção.
> 
> Três ajustes tornam isso confiável em produção:
> 
> - **Sazonalidade**: compare cada ponto com pontos equivalentes (mesma hora, mesmo dia da semana). Volume de domingo comparado com a média geral gera alerta falso toda semana.
> - **robustez**: médias e desvios são puxados por outliers do próprio histórico; mediana e desvio absoluto mediano (MAD) resistem melhor a dias anômalos passados.
> - **métricas de distribuição**, não só de volume: taxa de nulos por coluna, proporção de cada categoria, média de valores. Uma coluna que passa de 1% para 30% de nulos é anomalia mesmo com volume normal.
> 
> **Detecção de Anomalias** nunca diz o que está errado, só que algo mudou. Datas como Black Friday mudam o comportamento de propósito; por isso é útil permitir marcar eventos esperados e excluí-los do histórico.

> [!tip] Como para uma criança — A temperatura do bebê
> Um bebê normalmente fica perto de 36,5 °C. Se marca 36,8, tudo bem; se marca 39, algo está diferente do normal dele. O termômetro não diz qual é a doença, só avisa que é hora de investigar. E à tarde é normal estar um pouco mais quente que de manhã: compare com o mesmo horário.

> [!example] Exemplo Técnico — Z-score sazonal e robusto em Python
> ```python
> import statistics
> 
> # volume das últimas 6 segundas-feiras (comparação sazonal)
> segundas = [52_100, 50_800, 53_300, 51_900, 88_000, 52_600]  # 88 mil = feriado
> hoje = 31_200
> 
> mediana = statistics.median(segundas)
> mad = statistics.median([abs(x - mediana) for x in segundas])
> z_robusto = 0.6745 * (hoje - mediana) / mad
> 
> if abs(z_robusto) > 3.5:
>     print(f"ANOMALIA: z robusto = {z_robusto:.1f}")
> ```
>
> Comparar só com segundas-feiras trata a sazonalidade semanal. Mediana e MAD ignoram o feriado de 88 mil que inflaria média e desvio. O fator 0,6745 torna o resultado comparável a um z-score comum, e 3,5 é um corte usual para essa versão robusta. Com mediana ≈ 52,4 mil e MAD = 700, hoje fica muito abaixo e dispara o alerta.

> [!example] Exercício de programação — Z-score robusto
> Implemente z_robusto(valor, historico) = 0,6745 × (valor − mediana) ÷ MAD, onde MAD é a mediana dos desvios absolutos em relação à mediana. Se o MAD for 0, devolva 0.0 quando o valor é igual à mediana e float("inf") (com o sinal certo) caso contrário. Depois implemente eh_anomalia(valor, historico, limite=3.5).
>
> **Testes:**
> - segunda com 31.200 dá z ≈ -20,38
> - o valor igual à mediana dá z = 0, mesmo com o feriado no histórico
> - 31.200 é anomalia; 52.000 não é
> - histórico constante não divide por zero
>
> **Dica:** statistics.median resolve as duas medianas. Trate o MAD igual a zero antes de dividir.

> [!success]- Solução — Z-score robusto
> ```python
> import math
> import statistics
> 
> def z_robusto(valor, historico):
>     mediana = statistics.median(historico)
>     mad = statistics.median([abs(x - mediana) for x in historico])
>     if mad == 0:
>         return 0.0 if valor == mediana else math.copysign(float("inf"), valor - mediana)
>     return 0.6745 * (valor - mediana) / mad
> 
> def eh_anomalia(valor, historico, limite=3.5):
>     return abs(z_robusto(valor, historico)) > limite
> ```

> [!question]- Checkpoint de Compreensão: Por que usar mediana e MAD em vez de média e desvio-padrão no histórico?
> **Resposta-chave:** Porque média e desvio são distorcidos por outliers passados (feriados, incidentes antigos), enquanto mediana e MAD são robustos a eles e produzem limites mais confiáveis.

## Linhagem: impacto para frente, causa raiz para trás

> [!info] Essência
> **Linhagem de Dados** é o mapa de dependências: de quais fontes cada tabela é derivada e quais tabelas, dashboards e modelos consomem cada uma. Ela é útil em duas direções.
> 
> Para frente, ela permite **Análise de Impacto**: quando uma tabela de origem quebra, a linhagem mostra exatamente quais produtos são afetados e quais donos avisar. Em vez de um comunicado genérico, você diz "o dashboard do CFO e o modelo de churn estão com dados de ontem; os demais estão ok".
> 
> Para trás, ela acelera a busca da **causa raiz**: quando um número estranho aparece num dashboard, você sobe pela linhagem verificando a saúde de cada etapa até achar a primeira onde o problema aparece.
> 
> A linhagem pode ser obtida de três jeitos, em ordem de confiabilidade crescente:
> 
> - documentação manual (desatualiza rápido);
> - declarada pelas ferramentas de transformação (dbt, por exemplo, sabe as dependências entre modelos);
> - extraída automaticamente dos logs de consultas do warehouse, o que cobre também o que foi feito fora das ferramentas.
> 
> Linhagem em nível de coluna é ainda mais útil: ela diz que só quem usa a coluna `desconto` foi afetado, e não todos os consumidores da tabela.

![[dq-5-3.svg]]
*Figura 5.3 — Análise de impacto: a linhagem mostra todos os ativos alcançados por um problema na origem.*

> [!tip] Como para uma criança — A árvore genealógica do dado
> Se descobrem uma doença genética na família, a árvore genealógica mostra para baixo quais netos precisam fazer exame, e para cima de qual bisavô a característica veio. A linhagem é a árvore da família de cada dado.

> [!example] Exemplo Técnico — Encontrando o impacto com uma consulta recursiva
> ```sql
> WITH RECURSIVE impacto AS (
>   SELECT destino AS ativo, 1 AS nivel
>   FROM linhagem WHERE origem = 'raw.pedidos'
>   UNION ALL
>   SELECT l.destino, i.nivel + 1
>   FROM linhagem l JOIN impacto i ON l.origem = i.ativo
>   WHERE i.nivel < 10
> )
> SELECT ativo, MIN(nivel) AS distancia
> FROM impacto
> GROUP BY ativo
> ORDER BY distancia;
> ```
>
> A tabela `linhagem` guarda arestas origem → destino. A CTE recursiva parte de `raw.pedidos` e segue as arestas, listando cada ativo afetado e a que distância está. O limite `nivel < 10` evita laço infinito se houver um ciclo. Invertendo origem e destino, a mesma consulta sobe em busca da causa raiz.

> [!example] Exercício SQL — Análise de impacto com CTE recursiva
> Usando a tabela linhagem, liste todos os ativos afetados por um problema em 'raw.pedidos' e a menor distância (número de saltos) até cada um, ordenados por distância e depois por nome do ativo.
>
> **Dica:** Parta das arestas que saem de raw.pedidos e, na parte recursiva, junte linhagem.origem com o ativo já encontrado.

> [!success]- Solução — Análise de impacto com CTE recursiva
> ```sql
> WITH RECURSIVE impacto AS (
>   SELECT destino AS ativo, 1 AS nivel
>   FROM linhagem WHERE origem = 'raw.pedidos'
>   UNION ALL
>   SELECT l.destino, i.nivel + 1
>   FROM linhagem l JOIN impacto i ON l.origem = i.ativo
>   WHERE i.nivel < 10
> )
> SELECT ativo, MIN(nivel) AS distancia
> FROM impacto
> GROUP BY ativo
> ORDER BY distancia, ativo;
> ```

> [!question]- Checkpoint de Compreensão: Em que sentido a linhagem é percorrida para encontrar a causa raiz de um número estranho num dashboard?
> **Resposta-chave:** Para trás (rio acima): do dashboard em direção às fontes, verificando cada etapa até encontrar a primeira em que o problema aparece.

## Para se aprofundar

- [What Is Data Observability?](https://www.montecarlodata.com/blog-what-is-data-observability/) — Monte Carlo. Os pilares de observabilidade de dados: atualidade, volume, schema, distribuição e linhagem.
- [Forecasting: Principles and Practice — decomposição de séries](https://otexts.com/fpp3/) — Hyndman e Athanasopoulos. Como separar tendência e sazonalidade antes de detectar anomalias.

---

## Caderno de Prática & Suas Notas Feynman

### Por que testes de dados sozinhos não bastam, mesmo com boa cobertura?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque testes só verificam o que alguém previu e escreveu. Falhas novas, como uma categoria inesperada ou uma queda de volume sem regra definida, passam despercebidas. A observabilidade monitora sinais gerais, como o painel do carro, e avisa que algo mudou mesmo sem saber de antemão qual peça quebrou.

### Recordação Ativa

> [!question]- 1. Quais são os cinco pilares da observabilidade de dados?
> Frescor, volume, schema, distribuição e linhagem.

> [!question]- 2. Cite dois ajustes que tornam a detecção de anomalias por z-score confiável em produção.
> Comparar com períodos equivalentes para tratar sazonalidade e usar estatísticas robustas (mediana e MAD) para que outliers do histórico não distorçam os limites. Também: monitorar métricas de distribuição e excluir eventos esperados.

> [!question]- 3. Para que serve a linhagem de dados em cada uma das duas direções?
> Para frente, análise de impacto (quem é afetado por um problema numa fonte). Para trás, busca da causa raiz (de onde vem um número estranho).

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
