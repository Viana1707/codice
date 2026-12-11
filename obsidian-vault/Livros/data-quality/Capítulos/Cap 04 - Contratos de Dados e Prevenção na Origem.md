---
type: codice-chapter
book: "Qualidade de Dados a Fundo: Da Métrica ao Contrato"
book_slug: "data-quality"
topic: "Data Quality"
phase: "Aplicação"
order: 4
practiced: false
sections_progress: "0/2"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - data-quality
  - aplicação
---

# Capítulo 4: Contratos de Dados e Prevenção na Origem

> **Livro:** [[Livros/data-quality/00 - Roadmap.md|Qualidade de Dados a Fundo: Da Métrica ao Contrato]] · **Fase:** Aplicação · **Tempo estimado:** 11 min

**Objetivo:** Escrever um contrato de dados entre produtor e consumidores e classificar mudanças de schema como compatíveis ou incompatíveis, aplicando versionamento para mudanças que quebram.

**Pré-requisitos:** [[Cap 03 - Testes de Dados no Pipeline]]

**Conceitos conectados:** [[Data Contracts]] · [[Dono do Dado]] · [[Evolução de Schema]] · [[Versionamento de Contrato]]

---

## Contratos de dados: o acordo entre quem produz e quem consome

> [!info] Essência
> A maior parte dos incidentes de dados nasce de uma mudança feita por quem produz o dado sem saber quem depende dele. O time do aplicativo renomeia uma coluna, muda o significado de um código ou passa a gravar valores em centavos, e o dashboard da diretoria quebra dias depois.
> 
> **Data Contracts** (contratos de dados) atacam esse problema na raiz. Um contrato é um acordo explícito, versionado e verificável por máquina entre o produtor e os consumidores. Ele costuma conter:
> 
> - **schema**: campos, tipos e obrigatoriedade;
> - **semântica**: o que cada campo significa e em que unidade (centavos ou reais? UTC ou horário local?);
> - **regras de qualidade**: as mesmas dos capítulos anteriores, agora prometidas pelo produtor;
> - **sla de entrega**: com que frequência e atraso máximo o dado é entregue;
> - **dono**: um time responsável, com canal de contato;
> - **versão**: para evoluir sem surpresas.
> 
> O ponto central é a responsabilidade: com contrato, a qualidade deixa de ser um problema que o time de dados descobre depois e vira uma promessa que o produtor cumpre antes de publicar. O contrato só funciona se for **verificado automaticamente**, por exemplo no CI do produtor e na ingestão. Contrato que vive apenas num documento vira ficção em poucos meses.

![[dq-4-1.svg]]
*Figura 4.1 — O contrato de dados fica entre produtor e consumidores e explicita o que é prometido.*

> [!tip] Como para uma criança — A receita combinada com a padaria
> Uma lanchonete compra pão da padaria todo dia. Elas combinam por escrito: pão de 50 gramas, entregue até as 7h, sem gergelim. Se a padaria quiser mudar a receita, avisa antes. Sem esse combinado, um dia chega pão com gergelim e um cliente alérgico passa mal. O contrato de dados é esse combinado.

> [!example] Exemplo Técnico — Um contrato de dados em YAML (formato ilustrativo)
> ```yaml
> contrato: pedidos_confirmados
> versao: 2.1.0
> dono: time-checkout (#checkout-dados)
> entrega:
>   frequencia: continua
>   atraso_maximo: 15m
> campos:
>   - nome: pedido_id
>     tipo: string
>     obrigatorio: true
>     unico: true
>   - nome: valor_centavos
>     tipo: integer
>     obrigatorio: true
>     descricao: "Valor total em centavos de BRL, impostos incluídos"
>     regra: "> 0"
>   - nome: confirmado_em
>     tipo: timestamp
>     descricao: "Momento da confirmação, em UTC"
> ```
>
> O formato é ilustrativo: existem padrões abertos e ferramentas próprias, mas o conteúdo é sempre parecido. Repare em `descricao` explicitando unidade (centavos) e fuso (UTC), que são as fontes clássicas de erro silencioso. `dono` dá um endereço para reclamar e `versao` segue versionamento semântico.

> [!example] Exercício de programação — Validando um registro contra o contrato
> Implemente violacoes(registro), que devolve a lista ordenada dos campos que violam o contrato pedidos_confirmados: pedido_id é texto obrigatório; valor_centavos é inteiro obrigatório e maior que zero; confirmado_em é opcional, mas se vier precisa ser texto. Campos a mais não são violação.
>
> **Testes:**
> - registro válido não tem violação
> - sem pedido_id e com valor zero
> - valor em texto ("1500") é violação
> - True não é um valor em centavos
> - confirmado_em opcional, mas não pode ser número
>
> **Dica:** Cuidado: em Python bool é subclasse de int, então isinstance(True, int) dá True. Teste bool antes.

> [!success]- Solução — Validando um registro contra o contrato
> ```python
> def violacoes(registro):
>     erros = []
>     if not isinstance(registro.get("pedido_id"), str):
>         erros.append("pedido_id")
>     valor = registro.get("valor_centavos")
>     if isinstance(valor, bool) or not isinstance(valor, int) or valor <= 0:
>         erros.append("valor_centavos")
>     if "confirmado_em" in registro and registro["confirmado_em"] is not None and not isinstance(registro["confirmado_em"], str):
>         erros.append("confirmado_em")
>     return sorted(erros)
> ```

> [!question]- Checkpoint de Compreensão: Por que um contrato de dados precisa ser verificado automaticamente?
> **Resposta-chave:** Porque um contrato só em documento deixa de refletir a realidade rapidamente; a verificação no CI do produtor e na ingestão garante que a promessa seja cumprida a cada mudança.

## Evolução de schema sem quebrar ninguém

> [!info] Essência
> Dados mudam, e contratos precisam evoluir. A pergunta é como mudar sem quebrar consumidores. A **Evolução de Schema** classifica cada mudança pelo efeito em quem já consome o dado.
> 
> Mudanças **compatíveis** costumam ser seguras:
> 
> - adicionar um campo opcional, com valor padrão;
> - adicionar um novo valor a uma lista, desde que os consumidores tratem valores desconhecidos.
> 
> Mudanças **incompatíveis** quebram alguém:
> 
> - remover ou renomear um campo;
> - mudar o tipo (texto para número) ou a unidade (reais para centavos);
> - mudar o significado de um campo mantendo o nome, que é a pior de todas porque nenhum teste de schema percebe.
> 
> Para mudanças incompatíveis, o caminho seguro é o **Versionamento de Contrato**: publicar a nova versão em paralelo (por exemplo, um novo tópico ou tabela `v2`), dar prazo para os consumidores migrarem, acompanhar quem ainda lê a versão antiga e só então desativá-la.
> 
> Em sistemas de eventos, um schema registry pode aplicar regras de compatibilidade automaticamente, recusando um schema novo que quebre os consumidores. Em warehouses, o mesmo efeito vem de comparar o schema proposto com o contrato publicado no CI antes do deploy.

![[dq-4-2.svg]]
*Figura 4.2 — Mudanças compatíveis seguem direto; incompatíveis exigem uma nova versão em paralelo.*

> [!tip] Como para uma criança — A tomada nova
> Se a casa ganha uma tomada a mais, ninguém se importa: os aparelhos antigos continuam funcionando. Mas se você troca todas as tomadas por um formato novo, todos os aparelhos param. Para trocar, você instala as tomadas novas ao lado das velhas, espera todo mundo comprar adaptador e só depois retira as antigas.

> [!example] Exemplo Técnico — Classificando mudanças propostas
> ```text
> Mudança proposta                                  | Classe        | Ação
> + campo cupom_codigo (opcional, default null)     | compatível    | publicar v2.2.0
> + status "estornado" na lista de status           | compatível*   | avisar consumidores antes
> - remover campo canal_venda                       | incompatível  | v3 em paralelo + migração
> valor_centavos: integer -> decimal em reais       | incompatível  | novo campo valor_reais, depreciar o antigo
> 
> * só é seguro se os consumidores tratam valores desconhecidos.
> ```
>
> A mudança de unidade é resolvida criando um campo novo com nome que deixa a unidade explícita, em vez de alterar o significado do antigo. Assim nenhum consumidor passa a ler reais achando que são centavos, um erro que nenhum teste de tipo detectaria.

> [!example] Exercício de programação — Classificando mudanças de schema
> Um schema é um dicionário campo -> {"tipo": str, "obrigatorio": bool}. Implemente classifica(antigo, novo), que devolve "incompatível" se algum campo foi removido, mudou de tipo, ou se um campo novo é obrigatório; caso contrário devolve "compatível".
>
> **Testes:**
> - campo opcional novo é compatível
> - remover campo é incompatível
> - mudar o tipo é incompatível
> - campo novo obrigatório é incompatível
>
> **Dica:** Percorra primeiro os campos antigos (removidos ou com tipo trocado) e depois os novos (obrigatórios).

> [!success]- Solução — Classificando mudanças de schema
> ```python
> def classifica(antigo, novo):
>     for campo, spec in antigo.items():
>         if campo not in novo or novo[campo]["tipo"] != spec["tipo"]:
>             return "incompatível"
>     for campo, spec in novo.items():
>         if campo not in antigo and spec["obrigatorio"]:
>             return "incompatível"
>     return "compatível"
> ```

> [!question]- Checkpoint de Compreensão: Qual é o tipo de mudança de schema mais perigoso e por quê?
> **Resposta-chave:** Mudar o significado ou a unidade de um campo mantendo o mesmo nome e tipo, porque nenhum teste de schema detecta e os consumidores passam a calcular errado em silêncio.

## Para se aprofundar

- [Open Data Contract Standard (ODCS)](https://bitol-io.github.io/open-data-contract-standard/) — Bitol / Linux Foundation AI & Data. Especificação completa de um contrato: schema, regras de qualidade, SLA e responsáveis.
- **Driving Data Quality with Data Contracts** — Andrew Jones, Packt, 2023. Livro prático sobre implantar contratos de dados entre produtores e consumidores.

---

## Caderno de Prática & Suas Notas Feynman

### Por que contratos de dados mudam a responsabilidade pela qualidade?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> Sem contrato, o time de dados descobre o problema depois e corre atrás. Com contrato, o produtor promete o formato, o significado e a qualidade antes de publicar e é avisado automaticamente se quebrar a promessa, como a padaria que precisa avisar antes de mudar a receita.

### Recordação Ativa

> [!question]- 1. Quais elementos costumam compor um contrato de dados?
> Schema (campos, tipos, obrigatoriedade), semântica (significado e unidades), regras de qualidade, SLA de entrega, dono responsável e versão.

> [!question]- 2. Dê dois exemplos de mudança compatível e dois de mudança incompatível.
> Compatíveis: adicionar campo opcional com default; adicionar novo valor documentado a uma lista (se os consumidores tratam desconhecidos). Incompatíveis: remover ou renomear campo; mudar tipo, unidade ou significado de um campo.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
