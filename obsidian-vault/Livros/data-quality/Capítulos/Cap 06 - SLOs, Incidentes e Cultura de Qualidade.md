---
type: codice-chapter
book: "Qualidade de Dados a Fundo: Da Métrica ao Contrato"
book_slug: "data-quality"
topic: "Data Quality"
phase: "Domínio"
order: 6
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - data-quality
  - domínio
---

# Capítulo 6: SLOs, Incidentes e Cultura de Qualidade

> **Livro:** [[Livros/data-quality/00 - Roadmap.md|Qualidade de Dados a Fundo: Da Métrica ao Contrato]] · **Fase:** Domínio · **Tempo estimado:** 11 min

**Objetivo:** Definir SLOs de dados com orçamento de erro, conduzir um incidente de dados do alerta ao post-mortem e estruturar responsabilidades para a qualidade se sustentar.

**Pré-requisitos:** [[Cap 05 - Observabilidade e Detecção de Anomalias]]

**Conceitos conectados:** [[SLO de Dados]] · [[Orçamento de Erro]] · [[Gestão de Incidentes]] · [[Post-mortem]] · [[Dono do Dado]]

---

## SLOs de dados e orçamento de erro

> [!info] Essência
> Com SLIs medidos (capítulo 2) e contratos publicados (capítulo 4), o próximo passo é definir metas. A disciplina de confiabilidade de software traz três termos úteis:
> 
> - SLI: a métrica medida, como "% das cargas horárias entregues no prazo";
> - **SLO de Dados**: a meta interna para esse indicador, como "99% das cargas no prazo em 30 dias";
> - SLA: a promessa externa, com consequência se descumprida. É mais frouxa que o SLO para dar margem.
> 
> O SLO nunca é 100%. Perfeição é cara e impede qualquer mudança. A diferença entre 100% e o SLO é o **Orçamento de Erro**: a quantidade de falha que você aceita no período. Com 99% em 30 dias e uma carga por hora (720 cargas), o orçamento é de cerca de 7 cargas atrasadas.
> 
> O orçamento vira uma ferramenta de decisão objetiva:
> 
> - se sobra orçamento, o time pode entregar novidades, migrar sistemas e correr riscos controlados;
> - se o orçamento acabou, a prioridade passa a ser confiabilidade: corrigir causas recorrentes antes de criar coisas novas.
> 
> Isso substitui a discussão emocional ("os dados vivem errados") por números ("gastamos 80% do orçamento nas duas primeiras semanas, por causa da integração X").

![[dq-6-1.svg]]
*Figura 6.1 — De SLI a SLA, e o orçamento de erro como ferramenta de decisão.*

> [!tip] Como para uma criança — A mesada dos atrasos
> Seus pais combinam: você pode chegar atrasado na escola no máximo 2 vezes por mês. Se ainda não atrasou, tudo bem dormir um pouco mais num dia. Se já gastou os 2 atrasos, precisa acordar cedo todos os dias até o mês acabar. O orçamento de erro é a mesada de atrasos do dado.

> [!example] Exemplo Técnico — Calculando SLO e consumo do orçamento
> ```sql
> SELECT
>   COUNT(*)                                                    AS cargas,
>   AVG(CASE WHEN entregue_em <= prazo THEN 1.0 ELSE 0 END)     AS sli_no_prazo,
>   0.99                                                        AS slo,
>   SUM(CASE WHEN entregue_em > prazo THEN 1 ELSE 0 END)        AS falhas,
>   SUM(CASE WHEN entregue_em > prazo THEN 1 ELSE 0 END)
>     / (COUNT(*) * (1 - 0.99))                                 AS orcamento_consumido
> FROM cargas_fct_vendas
> WHERE dt >= CURRENT_DATE - 30;
> ```
>
> Com cargas horárias, 30 dias dão 720 cargas e o orçamento é 1% disso, ou 7,2 cargas atrasadas. `orcamento_consumido` acima de 1 significa SLO violado no período. Acompanhar esse número ao longo do mês mostra se o time está gastando o orçamento cedo demais.

> [!example] Exercício SQL — SLO e orçamento de erro
> O SLO da fct_vendas é 95% das cargas no prazo. Com a tabela cargas_fct_vendas, calcule: número de cargas, SLI no prazo (2 casas), número de falhas (entregue_em depois do prazo) e orçamento consumido (falhas dividido por cargas × 0,05, com 2 casas).
>
> **Dica:** Datas no formato AAAA-MM-DD HH:MM comparam corretamente como texto. O orçamento é falhas ÷ (cargas × 0,05); acima de 1, o SLO foi violado.

> [!success]- Solução — SLO e orçamento de erro
> ```sql
> SELECT
>   COUNT(*) AS cargas,
>   ROUND(AVG(CASE WHEN entregue_em <= prazo THEN 1.0 ELSE 0 END), 2) AS sli_no_prazo,
>   SUM(CASE WHEN entregue_em > prazo THEN 1 ELSE 0 END) AS falhas,
>   ROUND(SUM(CASE WHEN entregue_em > prazo THEN 1 ELSE 0 END) / (COUNT(*) * (1 - 0.95)), 2) AS orcamento_consumido
> FROM cargas_fct_vendas;
> ```

> [!question]- Checkpoint de Compreensão: Por que o SLO de um dado nunca deveria ser 100%?
> **Resposta-chave:** Porque perfeição é muito cara e travaria qualquer mudança; o espaço entre 100% e o SLO é o orçamento de erro, que permite evoluir o sistema com risco controlado.

## Incidentes, post-mortem e donos: a qualidade que se sustenta

> [!info] Essência
> Ferramentas detectam problemas; pessoas e processos é que os resolvem. Um incidente de dados bem conduzido segue um ciclo de **Gestão de Incidentes**:
> 
> 1. **detectar**: idealmente pelo monitoramento, não pelo usuário;
> 2. **triar**: qual a severidade e o impacto? A linhagem ajuda (capítulo 5);
> 3. **comunicar**: avisar os consumidores afetados cedo, mesmo sem a causa, dizendo o que não usar;
> 4. **mitigar**: parar o dano, por exemplo bloqueando a publicação ou voltando à última versão boa;
> 5. **corrigir**: resolver a causa e reprocessar os dados afetados;
> 6. **aprender**: escrever um **Post-mortem** sem buscar culpados, com linha do tempo, causa raiz e ações.
> 
> O passo 6 é o que mais se pula e o que mais vale. Toda ação de um post-mortem deve gerar algo concreto: um novo teste, um monitor, uma cláusula no contrato.
> 
> Por fim, qualidade precisa de **Dono do Dado**: um time responsável por cada conjunto crítico, com autoridade para mudar a origem. Quando "todo mundo" é responsável, ninguém é. Uma forma prática de começar é um catálogo simples listando, para cada tabela crítica, seu dono, seus consumidores, seu SLO e onde reportar problemas.

![[dq-6-2.svg]]
*Figura 6.2 — Ciclo de incidente de dados: aprender fecha o ciclo e evita a repetição.*

> [!tip] Como para uma criança — O vazamento na cozinha
> Quando o cano vaza, você primeiro fecha o registro (mitigar), avisa a família para não usar a pia (comunicar), chama o encanador (corrigir) e depois pensa por que vazou para que não aconteça de novo (aprender). E toda casa tem alguém que sabe onde fica o registro: esse é o dono.

> [!example] Exemplo Técnico — Modelo enxuto de post-mortem
> ```markdown
> Incidente: fct_vendas com 40% menos linhas em 12/03
> Severidade: alta (dashboard do CFO e previsão de demanda)
> Linha do tempo:
>   07:10 monitor de volume dispara (z robusto = -6,1)
>   07:25 consumidores avisados; publicação bloqueada
>   08:40 causa achada: integração do canal B mudou paginação
>   10:15 correção + reprocessamento concluído
> Causa raiz: mudança na API de origem sem aviso (sem contrato)
> Ações:
>   - contrato de dados com o time do canal B (dono: Ana)
>   - teste de volume por canal, não só total (dono: Bruno)
> ```
>
> A linha do tempo mostra que o monitor detectou antes do usuário e que a mitigação (bloquear) veio antes da causa. A causa raiz aponta para um processo ausente (contrato), não para uma pessoa. Cada ação tem dono e vira uma defesa concreta, ligando os capítulos 2, 4 e 5.

> [!question]- Checkpoint de Compreensão: Por que o post-mortem deve ser sem culpados?
> **Resposta-chave:** Porque buscar culpados faz as pessoas esconderem informações; o foco em processos e sistemas revela a causa raiz real e gera defesas que evitam a repetição.

## Para se aprofundar

- [Service Level Objectives](https://sre.google/sre-book/service-level-objectives/) — Google SRE Book. Como escolher SLIs, definir SLOs e usar orçamento de erro.
- [Postmortem Culture: Learning from Failure](https://sre.google/sre-book/postmortem-culture/) — Google SRE Book. Post-mortems sem culpados, aplicáveis a incidentes de dados.

---

## Caderno de Prática & Suas Notas Feynman

### Por que comunicar os consumidores antes de saber a causa de um incidente?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque enquanto o problema não é comunicado, pessoas continuam tomando decisões com dados errados, e o dano cresce. Avisar cedo o que não usar limita o impacto; a causa pode ser investigada em paralelo.

### Por que qualidade de dados sem donos definidos tende a degradar com o tempo?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque quando todos são responsáveis, ninguém prioriza. Sem um dono com autoridade sobre a origem, os alertas não são tratados, os contratos não são mantidos e as correções ficam sempre no consumidor, que só consegue remendar o sintoma.

### Recordação Ativa

> [!question]- 1. Diferencie SLI, SLO e SLA, com um exemplo de cada para um dado.
> SLI é a métrica medida (% das cargas horárias entregues no prazo). SLO é a meta interna (99% em 30 dias). SLA é a promessa externa com consequência, geralmente mais frouxa (97% em 30 dias, senão crédito ao cliente).

> [!question]- 2. Quais são as seis etapas do ciclo de um incidente de dados?
> Detectar, triar, comunicar, mitigar, corrigir e aprender (post-mortem sem culpados que gera novas defesas).

> [!question]- 3. O que o orçamento de erro permite decidir?
> Se o time pode priorizar novidades e mudanças arriscadas (há orçamento sobrando) ou deve priorizar confiabilidade e correções de causas recorrentes (orçamento esgotado).

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
