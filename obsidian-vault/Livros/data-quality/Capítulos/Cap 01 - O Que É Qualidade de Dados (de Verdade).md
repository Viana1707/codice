---
type: codice-chapter
book: "Qualidade de Dados a Fundo: Da Métrica ao Contrato"
book_slug: "data-quality"
topic: "Data Quality"
phase: "Fundamentos"
order: 1
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - data-quality
  - fundamentos
---

# Capítulo 1: O Que É Qualidade de Dados (de Verdade)

> **Livro:** [[Livros/data-quality/00 - Roadmap.md|Qualidade de Dados a Fundo: Da Métrica ao Contrato]] · **Fase:** Fundamentos · **Tempo estimado:** 15 min

**Objetivo:** Definir qualidade de dados como adequação ao uso, aplicar as seis dimensões clássicas a uma tabela real e explicar por que corrigir perto da origem é mais barato.

**Conceitos conectados:** [[Qualidade de Dados]] · [[Adequação ao Uso]] · [[Dimensões de Qualidade]] · [[Validade vs Exatidão]] · [[Shift-Left]] · [[Custo do Dado Ruim]]

---

## Qualidade é adequação ao uso, não perfeição

> [!info] Essência
> Não existe dado "bom" em abstrato. **Qualidade de Dados** é o grau em que um conjunto de dados atende aos requisitos de quem vai usá-lo. Essa definição, chamada de **adequação ao uso** (fitness for use), muda tudo: em vez de buscar perfeição, você pergunta "bom o suficiente para qual decisão?".
> 
> Um mesmo registro de venda pode servir perfeitamente para um relatório mensal de faturamento e ser inútil para um sistema antifraude, porque o antifraude precisa do dado em segundos e o relatório tolera um dia de atraso. O dado não mudou; o requisito mudou.
> 
> Isso tem três consequências práticas:
> 
> - qualidade só pode ser medida contra um **requisito explícito** (ex.: "pedidos devem chegar ao data warehouse em até 15 minutos");
> - cada consumidor importante deve ter seus requisitos registrados, porque eles divergem;
> - investir em qualidade sem saber o uso gera custo sem retorno: você valida colunas que ninguém lê e esquece as que sustentam decisões.
> 
> Por isso, todo trabalho sério de qualidade começa com uma conversa: quem usa este dado, para quê, e qual erro causaria dano real?

![[dq-1-1.svg]]
*Figura 1.1 — O mesmo dado atende a um uso e falha em outro: qualidade é medida contra um requisito.*

> [!tip] Como para uma criança — A banana madura
> Uma banana bem madura e cheia de pintinhas é péssima para levar na lancheira de amanhã, mas é perfeita para fazer bolo hoje. A banana é a mesma; o que muda é o que você quer fazer com ela. Dado é igual: "bom" depende do uso.

> [!example] Exemplo Técnico — Transformando "dado bom" em requisito testável
> ```text
> Consumidor: time de Antifraude
> Requisito 1 (atualidade): evento de pagamento disponível em até 60 s
> Requisito 2 (completude): campo device_id preenchido em ≥ 99,5% dos eventos
> Requisito 3 (validade): valor > 0 e moeda em {BRL, USD, EUR}
> 
> Consumidor: time de Finanças (relatório mensal)
> Requisito 1 (atualidade): fechamento disponível até D+1 às 08:00
> Requisito 2 (exatidão): soma de valores reconcilia com o ERP (diferença 0)
> ```
>
> Cada requisito nomeia o consumidor, a dimensão de qualidade e um limite numérico. Isso permite automatizar a checagem e saber exatamente quem é afetado quando um limite é violado. Repare que Finanças exige exatidão total, mas tolera atraso; Antifraude é o oposto.

> [!question]- Checkpoint de Compreensão: Por que o mesmo dado pode ter qualidade alta para um time e baixa para outro?
> **Resposta-chave:** Porque qualidade é adequação ao uso: ela é medida contra os requisitos de cada consumidor (prazo, precisão, completude), e esses requisitos variam.

## As seis dimensões que você vai medir

> [!info] Essência
> Para sair do "acho que o dado está estranho", a área usa **Dimensões de Qualidade**: categorias que transformam desconfiança em perguntas mensuráveis. Seis aparecem em quase toda referência (como os materiais do DAMA):
> 
> - **exatidão**: o valor representa corretamente o mundo real? (o endereço do cliente é o endereço verdadeiro?)
> - **completude**: os valores obrigatórios estão presentes? (quantos pedidos sem CEP?)
> - **consistência**: o mesmo fato tem o mesmo valor em lugares diferentes? (o status do pedido no CRM bate com o do ERP?)
> - **validade**: o valor obedece ao formato e às regras de domínio? (CPF com dígito verificador correto, data não futura)
> - **unicidade**: cada entidade aparece uma vez só? (o mesmo cliente cadastrado três vezes)
> - **atualidade**: o dado está disponível a tempo para o uso? (o estoque reflete os últimos 5 minutos?)
> 
> Uma armadilha clássica: **validade não garante exatidão**. Um CPF pode ser válido (dígitos corretos) e pertencer a outra pessoa. Validade se checa com regras; exatidão quase sempre exige comparar com uma fonte de verdade externa, o que é mais caro. Por isso as equipes começam pelas dimensões baratas (completude, validade, unicidade) e reservam a exatidão para os dados mais críticos.

![[dq-1-2.svg]]
*Figura 1.2 — As seis dimensões clássicas, cada uma como uma pergunta mensurável.*

> [!tip] Como para uma criança — A lista de chamada da escola
> A professora confere a lista: falta o nome de algum aluno (completude)? Tem aluno repetido (unicidade)? Alguém escreveu a idade como "abc" (validade)? A lista da secretaria é igual à da sala (consistência)? O nome escrito é mesmo do aluno que está ali (exatidão)? E a lista chegou antes da aula começar (atualidade)?

> [!example] Exemplo Técnico — Medindo cinco dimensões com uma consulta SQL
> ```sql
> SELECT
>   COUNT(*)                                            AS total,
>   AVG(CASE WHEN cep IS NULL THEN 0 ELSE 1 END)        AS completude_cep,
>   AVG(CASE WHEN valor > 0 THEN 1 ELSE 0 END)          AS validade_valor,
>   COUNT(DISTINCT pedido_id) * 1.0 / COUNT(*)          AS unicidade_pedido,
>   AVG(CASE WHEN status IN ('aberto','pago','enviado','cancelado')
>            THEN 1 ELSE 0 END)                         AS validade_status,
>   MAX(criado_em)                                      AS registro_mais_recente
> FROM pedidos
> WHERE criado_em >= CURRENT_DATE - INTERVAL '1 day';
> ```
>
> Cada coluna vira uma métrica entre 0 e 1 (ou um timestamp, para atualidade). `unicidade_pedido` abaixo de 1 indica duplicatas. `registro_mais_recente` comparado com o relógio mede atraso. Exatidão não aparece aqui de propósito: ela exige comparar com uma fonte externa, como o ERP.

> [!example] Exercício SQL — Medindo completude e unicidade
> No lote da tabela pedidos, calcule a completude do CEP (fração de linhas com CEP preenchido) e a unicidade de pedido_id (ids distintos dividido pelo total de linhas), as duas arredondadas para 2 casas.
>
> **Dica:** AVG de um CASE que vale 1 para preenchido e 0 para nulo dá a fração. Multiplique por 1.0 antes de dividir para não cair em divisão inteira.

> [!success]- Solução — Medindo completude e unicidade
> ```sql
> SELECT
>   ROUND(AVG(CASE WHEN cep IS NULL THEN 0.0 ELSE 1 END), 2) AS completude_cep,
>   ROUND(COUNT(DISTINCT pedido_id) * 1.0 / COUNT(*), 2) AS unicidade_pedido
> FROM pedidos;
> ```

> [!example] Exercício SQL — Achando as duplicatas
> Liste cada pedido_id que aparece mais de uma vez e quantas vezes ele aparece.
>
> **Dica:** Agrupe por pedido_id e filtre os grupos com HAVING.

> [!success]- Solução — Achando as duplicatas
> ```sql
> SELECT pedido_id, COUNT(*) AS vezes
> FROM pedidos
> GROUP BY pedido_id
> HAVING COUNT(*) > 1;
> ```

> [!example] Exercício SQL — Validade do status
> Os status válidos são aberto, pago, enviado e cancelado. Liste pedido_id e status das linhas com status fora dessa lista.
>
> **Dica:** NOT IN com a lista de valores permitidos.

> [!success]- Solução — Validade do status
> ```sql
> SELECT pedido_id, status
> FROM pedidos
> WHERE status NOT IN ('aberto', 'pago', 'enviado', 'cancelado');
> ```

> [!question]- Checkpoint de Compreensão: Um CPF passou na verificação de dígitos. Isso prova que o dado é exato? Por quê?
> **Resposta-chave:** Não. Prova apenas validade (formato e regra corretos). Exatidão exige que o CPF seja de fato da pessoa cadastrada, o que só se confirma comparando com uma fonte de verdade.

## Onde o dado ruim nasce e quanto custa

> [!info] Essência
> Dado ruim raramente nasce no data warehouse. Ele quase sempre nasce na origem e é apenas transportado: um formulário que aceita texto livre no campo de estado, uma integração que grava `0` quando não sabe o valor, um time que renomeia uma coluna sem avisar ninguém.
> 
> As causas mais comuns caem em quatro grupos:
> 
> 1. entrada humana sem validação (digitação, campos livres);
> 2. mudanças não comunicadas em sistemas de origem (schema, significado de um código);
> 3. falhas de pipeline (jobs que rodam pela metade, cargas duplicadas, fuso horário errado);
> 4. integração entre sistemas com regras diferentes para a mesma entidade.
> 
> O custo cresce conforme o erro avança. Uma heurística muito citada, a **regra 1-10-100**, resume a intuição: prevenir na entrada custa pouco, corrigir depois custa mais e conviver com a falha até ela chegar a uma decisão custa muito mais. Os números são ilustrativos, mas a direção é real: um CEP inválido barrado no formulário custa um aviso na tela; o mesmo CEP descoberto depois que mil entregas falharam custa frete, suporte e reputação.
> 
> Por isso a estratégia madura é **Shift-Left**: mover verificações para o mais perto possível da origem, sem abrir mão de defesas nas camadas seguintes.

![[dq-1-3.svg]]
*Figura 1.3 — O custo de corrigir cresce a cada etapa que o erro atravessa.*

> [!tip] Como para uma criança — A goteira no telhado
> Se você conserta a telha quebrada assim que vê, gasta pouco. Se deixa pingar, depois precisa trocar o forro. Se deixa por meses, a parede mofa e o conserto fica enorme. Dado errado é a goteira: quanto mais tempo pinga pelo sistema, mais coisas estraga.

> [!example] Exemplo Técnico — Caso: o "0" que significava "não sei"
> ```text
> Sistema de origem: app de entregas grava peso_kg = 0 quando a balança falha.
> Pipeline: copia o valor sem questionar.
> Data warehouse: média de peso por pedido cai 12% em uma semana.
> Time de logística: renegocia contrato de frete achando que os pacotes ficaram mais leves.
> 
> Correção na origem: gravar NULL + flag balanca_falhou = true.
> Defesa no pipeline: teste "peso_kg > 0 OU balanca_falhou" com alerta.
> ```
>
> O erro não foi de cálculo, foi de significado: um valor sentinela (0) virou dado real. A correção certa é na origem (representar ausência como ausência), e o teste no pipeline é a segunda linha de defesa caso a origem volte a falhar.

> [!question]- Checkpoint de Compreensão: O que significa a estratégia Shift-Left aplicada à qualidade de dados?
> **Resposta-chave:** Mover as verificações para o mais perto possível da origem do dado, onde corrigir é mais barato, mantendo também defesas nas camadas seguintes.

## Para se aprofundar

- [DAMA-DMBOK — Data Quality](https://www.dama.org/cpages/body-of-knowledge) — DAMA International. Definições formais das dimensões (exatidão, completude, consistência, validade, unicidade, atualidade).
- [Beyond Accuracy: What Data Quality Means to Data Consumers](https://doi.org/10.1080/07421222.1996.11518099) — Wang e Strong, 1996. Por que qualidade depende do uso que se faz do dado.

---

## Caderno de Prática & Suas Notas Feynman

### Por que validar todas as colunas de todas as tabelas com o mesmo rigor costuma ser uma má estratégia?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque qualidade só tem valor em relação ao uso. Validar tudo igual gasta esforço em colunas que ninguém consome e dilui a atenção das que sustentam decisões críticas. O certo é priorizar pelos requisitos e pelo impacto de cada dado.

### Recordação Ativa

> [!question]- 1. Defina qualidade de dados como "adequação ao uso" e dê um exemplo em que o mesmo dado serve a um uso e falha em outro.
> Qualidade é o grau em que o dado atende aos requisitos de quem o usa. Exemplo: uma venda que chega com 1 dia de atraso serve ao relatório mensal de faturamento, mas é inútil para um antifraude que precisa decidir em segundos.

> [!question]- 2. Liste as seis dimensões clássicas de qualidade e a pergunta que cada uma responde.
> Exatidão (reflete o real?), completude (falta algo obrigatório?), consistência (o mesmo fato bate entre sistemas?), validade (segue formato e regras?), unicidade (há duplicatas?) e atualidade (chegou a tempo para o uso?).

> [!question]- 3. Cite três causas comuns de dado ruim na origem.
> Entrada humana sem validação, mudanças não comunicadas em sistemas de origem (schema ou significado) e falhas de pipeline como cargas duplicadas, jobs parciais ou fuso horário errado; integrações com regras divergentes também entram na lista.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
