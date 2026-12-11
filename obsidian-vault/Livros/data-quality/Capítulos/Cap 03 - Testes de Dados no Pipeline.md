---
type: codice-chapter
book: "Qualidade de Dados a Fundo: Da Métrica ao Contrato"
book_slug: "data-quality"
topic: "Data Quality"
phase: "Mecanismos"
order: 3
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - data-quality
  - mecanismos
---

# Capítulo 3: Testes de Dados no Pipeline

> **Livro:** [[Livros/data-quality/00 - Roadmap.md|Qualidade de Dados a Fundo: Da Métrica ao Contrato]] · **Fase:** Mecanismos · **Tempo estimado:** 15 min

**Objetivo:** Posicionar testes nas camadas certas do pipeline, escolher o tipo de teste para cada risco e decidir entre bloquear, alertar ou colocar registros em quarentena.

**Pré-requisitos:** [[Cap 02 - Profiling, Métricas e Limiares]]

**Conceitos conectados:** [[Testes de Dados]] · [[Defesa em Profundidade]] · [[Integridade Referencial]] · [[Reconciliação]] · [[Quarentena de Dados]] · [[Write-Audit-Publish]]

---

## Onde testar: defesa em profundidade

> [!info] Essência
> Um pipeline de dados tem várias camadas, e cada uma enxerga riscos diferentes. **Testes de Dados** funcionam melhor como **Defesa em Profundidade**: várias barreiras imperfeitas que, juntas, deixam passar pouca coisa.
> 
> - **origem**: validação na aplicação e contratos (capítulo 4). É a camada mais barata para corrigir.
> - **ingestão**: o dado chegou? Chegou inteiro e no formato esperado? Aqui entram testes de schema, volume e frescor. Eles detectam integrações quebradas antes que qualquer transformação rode.
> - **transformação**: as regras de negócio foram aplicadas corretamente? Chaves únicas, relações entre tabelas, valores aceitos, ausência de linhas multiplicadas por um join errado.
> - **consumo**: os números finais fazem sentido? Reconciliação com sistemas oficiais, KPIs dentro de faixas plausíveis.
> 
> Uma diferença sutil e importante: testes de dados não substituem testes de código. O teste de código (unitário) verifica se a sua lógica de transformação está certa usando dados fabricados. O teste de dados verifica se os dados reais de hoje respeitam as premissas. Uma transformação perfeita ainda produz lixo se a origem mandar lixo, e só o teste de dados percebe.
> 
> Priorize pelo impacto: tabelas que alimentam decisões financeiras, regulatórias ou modelos em produção merecem cobertura em todas as camadas.

![[dq-3-1.svg]]
*Figura 3.1 — Defesa em profundidade: cada camada do pipeline testa o risco que melhor enxerga.*

> [!tip] Como para uma criança — Os filtros da torneira
> A água passa por uma peneira grossa no rio, depois por um filtro de areia na estação e por fim pelo filtro da sua cozinha. Nenhum filtro é perfeito, mas é muito difícil a sujeira passar pelos três. Testes em várias camadas fazem o mesmo com o dado.

> [!example] Exemplo Técnico — Matriz de testes por camada
> ```text
> Camada         | Teste                                  | Detecta
> Ingestão       | colunas e tipos esperados              | mudança de schema na origem
> Ingestão       | linhas do dia dentro da faixa          | carga parcial ou duplicada
> Ingestão       | max(carregado_em) < 30 min             | integração parada
> Transformação  | pedido_id único                        | join que multiplicou linhas
> Transformação  | cliente_id existe em dim_clientes      | órfãos / ordem de carga errada
> Consumo        | soma(valor) = total do ERP             | perda ou duplicação de valor
> ```
>
> Cada linha liga um teste a um modo de falha concreto. Se você não consegue dizer qual falha um teste detecta, ele provavelmente é ruído. Repare que os testes de ingestão são genéricos e quase gratuitos; os de transformação dependem de regras de negócio.

> [!question]- Checkpoint de Compreensão: Qual a diferença entre um teste unitário da transformação e um teste de dados?
> **Resposta-chave:** O teste unitário verifica se a lógica está correta usando dados fabricados; o teste de dados verifica se os dados reais de cada execução respeitam as premissas. Lógica correta com dado ruim ainda gera resultado ruim.

## O cardápio de testes: do schema à reconciliação

> [!info] Essência
> A maior parte dos problemas é coberta por poucos tipos de teste. Conheça-os bem antes de inventar testes exóticos.
> 
> 1. **schema**: colunas e tipos esperados existem. Detecta mudanças na origem.
> 2. **not null**: colunas obrigatórias preenchidas (completude).
> 3. **unique**: a chave primária não se repete (unicidade). É o teste que mais pega joins errados.
> 4. **accepted values**: a coluna só contém valores de uma lista (validade). Ex.: status em `aberto, pago, enviado, cancelado`.
> 5. **relationships**: toda chave estrangeira existe na tabela de referência (**Integridade Referencial**). Detecta órfãos.
> 6. **ranges e expressões**: regras de negócio, como `valor > 0` ou `data_entrega >= data_pedido`.
> 7. **volume e frescor**: quantidade de linhas e atraso (capítulo 2).
> 8. **Reconciliação**: comparar totais com um sistema de referência (soma de vendas do warehouse contra o ERP). É o teste que mais se aproxima de medir exatidão.
> 
> Um bom hábito: todo bug de dado encontrado em produção vira um novo teste, como num teste de regressão de software. Assim o mesmo erro nunca passa duas vezes despercebido.
> 
> Ferramentas como dbt, Great Expectations e Soda implementam esses mesmos tipos com sintaxes diferentes; o conceito é o que importa.

> [!tip] Como para uma criança — A checagem da mochila
> Antes da escola: a mochila tem os cadernos certos (schema)? Nenhum está faltando (not null)? Não tem dois cadernos iguais (unique)? O lanche é um dos permitidos (accepted values)? Cada livro tem seu caderno correspondente (relationships)? Cada item da lista é uma verificação simples, mas juntas evitam o esquecimento.

> [!example] Exemplo Técnico — Testes declarativos em um modelo dbt
> ```yaml
> models:
>   - name: fct_pedidos
>     columns:
>       - name: pedido_id
>         data_tests:
>           - unique
>           - not_null
>       - name: status
>         data_tests:
>           - accepted_values:
>               values: [aberto, pago, enviado, cancelado]
>       - name: cliente_id
>         data_tests:
>           - relationships:
>               to: ref('dim_clientes')
>               field: cliente_id
> ```
>
> Cada teste vira uma consulta que procura linhas que violam a regra; zero linhas significa que passou. `relationships` verifica integridade referencial contra `dim_clientes`. Em versões do dbt anteriores à 1.8 a chave se chama `tests` em vez de `data_tests`.

> [!example] Exercício de programação — Os testes do dbt em Python puro
> As linhas chegam como lista de dicionários. Implemente: nao_nulos(linhas, coluna) que devolve quantas linhas têm a coluna ausente ou None; duplicados(linhas, coluna) que devolve a lista ordenada dos valores que aparecem mais de uma vez; e valores_invalidos(linhas, coluna, aceitos) que devolve a lista ordenada e sem repetição dos valores fora da lista aceita (ignore None).
>
> **Testes:**
> - nao_nulos conta None e coluna ausente
> - duplicados acha os ids repetidos, em ordem
> - duplicados devolve [] quando tudo é único
> - valores_invalidos lista cada status errado uma vez
>
> **Dica:** collections.Counter conta ocorrências; um set remove repetições; sorted ordena.

> [!success]- Solução — Os testes do dbt em Python puro
> ```python
> from collections import Counter
> 
> def nao_nulos(linhas, coluna):
>     return sum(1 for l in linhas if l.get(coluna) is None)
> 
> def duplicados(linhas, coluna):
>     contagem = Counter(l.get(coluna) for l in linhas if l.get(coluna) is not None)
>     return sorted(v for v, n in contagem.items() if n > 1)
> 
> def valores_invalidos(linhas, coluna, aceitos):
>     return sorted({l[coluna] for l in linhas if l.get(coluna) is not None and l[coluna] not in aceitos})
> ```

> [!question]- Checkpoint de Compreensão: Qual teste é o mais indicado para perceber que um join errado multiplicou linhas?
> **Resposta-chave:** O teste de unicidade (unique) na chave primária da tabela resultante, porque a multiplicação aparece como chaves repetidas.

## Bloquear, alertar ou colocar em quarentena

> [!info] Essência
> Detectar o problema é metade do trabalho; a outra metade é decidir o que o pipeline faz com ele. Toda regra deveria ter uma **severidade** explícita.
> 
> - **bloquear** (erro): o pipeline para e os consumidores continuam vendo a última versão boa. Use quando publicar o dado ruim causa mais dano que o atraso. Ex.: schema quebrado, chave duplicada em tabela financeira.
> - **alertar** (aviso): o dado é publicado, mas alguém é notificado. Use quando o problema é tolerável por algumas horas e o atraso seria pior.
> - **Quarentena de Dados**: as linhas que falham são separadas numa tabela à parte, com o motivo, e as linhas boas seguem. Use quando os erros são pontuais e independentes entre si.
> 
> O padrão que torna o bloqueio seguro é o **Write-Audit-Publish**: o lote é gravado numa área de staging, auditado pelos testes e só então publicado (por troca de partição, de view ou de branch). O consumidor nunca vê dados não auditados.
> 
> A quarentena tem uma armadilha: se ninguém olha a tabela de quarentena, ela vira um lixão silencioso e você perde dados sem perceber. Por isso ela precisa de um dono, de um alerta quando cresce e de um processo de reprocessamento depois da correção.

![[dq-3-3.svg]]
*Figura 3.3 — Write-Audit-Publish com quarentena: linhas boas seguem, linhas ruins ficam separadas com motivo.*

> [!tip] Como para uma criança — A fruta machucada na feira
> Se o caminhão chega com todas as frutas podres, o feirante nem monta a banca (bloquear). Se uma ou outra está machucada, ele separa essas numa caixa à parte e vende o resto (quarentena). E se a banana está só um pouco verde, ele vende avisando o cliente (alertar).

> [!example] Exemplo Técnico — Write-Audit-Publish com quarentena em SQL
> ```sql
> -- 1. WRITE: lote novo vai para staging
> INSERT INTO stg_pedidos SELECT * FROM origem_pedidos_hoje;
> 
> -- 2. AUDIT: separa linhas inválidas com o motivo
> INSERT INTO quarentena_pedidos
> SELECT *, 'valor_nao_positivo' AS motivo, CURRENT_TIMESTAMP AS detectado_em
> FROM stg_pedidos WHERE valor <= 0;
> 
> -- 3. PUBLISH: só linhas válidas chegam à tabela oficial
> INSERT INTO fct_pedidos
> SELECT * FROM stg_pedidos WHERE valor > 0;
> ```
>
> O consumidor lê apenas `fct_pedidos`, que nunca recebe linhas não auditadas. `quarentena_pedidos` guarda o motivo e o momento, o que permite alertar quando ela cresce e reprocessar depois. Em produção, os passos rodam numa transação ou com troca atômica de partição para o consumidor não ver estados intermediários.

> [!example] Exercício SQL — Write-Audit-Publish na prática
> A tabela pedidos é o staging do lote. Faça o AUDIT e o PUBLISH: coloque em quarentena_pedidos (pedido_id, valor, motivo) as linhas com valor nulo ou menor ou igual a zero, com motivo 'valor_invalido'; publique em fct_pedidos (pedido_id, valor) apenas as demais. A conferência mostra quantas linhas foram para cada lado.
>
> **Dica:** Dois INSERT ... SELECT. Cuidado: valor <= 0 não pega o valor nulo, que precisa de IS NULL.

> [!success]- Solução — Write-Audit-Publish na prática
> ```sql
> INSERT INTO quarentena_pedidos (pedido_id, valor, motivo)
> SELECT pedido_id, valor, 'valor_invalido'
> FROM pedidos
> WHERE valor IS NULL OR valor <= 0;
> 
> INSERT INTO fct_pedidos (pedido_id, valor)
> SELECT pedido_id, valor
> FROM pedidos
> WHERE valor > 0;
> ```

> [!question]- Checkpoint de Compreensão: Qual o risco de uma tabela de quarentena sem dono?
> **Resposta-chave:** Ela vira um depósito silencioso: os dados separados nunca são corrigidos nem reprocessados, e a empresa perde informação sem perceber.

## Para se aprofundar

- [Data Tests](https://docs.getdbt.com/docs/build/data-tests) — Documentação do dbt. Testes genéricos e singulares no dbt, com exemplos.
- [Great Expectations](https://docs.greatexpectations.io/docs/) — Documentação oficial. Validações declarativas para rodar dentro do pipeline.

---

## Caderno de Prática & Suas Notas Feynman

### Por que transformar todo bug de dado encontrado em produção num novo teste?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Porque erros de dados tendem a voltar (a mesma integração falha de novo, o mesmo campo volta a vir vazio). Um teste de regressão garante que o mesmo problema seja detectado automaticamente na próxima vez, em vez de ser redescoberto por um usuário.

### Recordação Ativa

> [!question]- 1. Liste as quatro camadas onde se testa dados e um exemplo de teste em cada uma.
> Origem (validação na aplicação ou contrato), ingestão (schema, volume, frescor), transformação (chave única, integridade referencial, regras de negócio) e consumo (reconciliação com o ERP, KPIs em faixa plausível).

> [!question]- 2. Explique o padrão Write-Audit-Publish.
> O lote é gravado em uma área de staging (write), os testes rodam sobre ele (audit) e só se passar ele é publicado para os consumidores (publish), geralmente por troca atômica. O consumidor nunca vê dado não auditado.

> [!question]- 3. Quando usar quarentena em vez de bloquear o pipeline inteiro?
> Quando os erros são pontuais e independentes entre linhas, de modo que as linhas boas podem seguir sem distorcer o resultado. Falhas que afetam o lote inteiro, como schema quebrado, pedem bloqueio.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
