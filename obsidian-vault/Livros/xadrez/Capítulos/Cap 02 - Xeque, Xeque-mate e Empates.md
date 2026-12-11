---
type: codice-chapter
book: "Xadrez do Zero ao Plano: Regras, Táticas e Finais"
book_slug: "xadrez"
topic: "Xadrez"
phase: "Fundamentos"
order: 2
practiced: false
sections_progress: "0/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - xadrez
  - fundamentos
---

# Capítulo 2: Xeque, Xeque-mate e Empates

> **Livro:** [[Livros/xadrez/00 - Roadmap.md|Xadrez do Zero ao Plano: Regras, Táticas e Finais]] · **Fase:** Fundamentos · **Tempo estimado:** 15 min

**Objetivo:** Identificar as três formas de sair de um xeque, executar os mates básicos com dama e com duas torres e reconhecer cada tipo de empate, evitando o afogamento acidental.

**Pré-requisitos:** [[Cap 01 - O Tabuleiro, as Peças e as Regras Especiais]]

**Conceitos conectados:** [[Xeque-mate]] · [[Afogamento]] · [[Xeque]] · [[Xeque Duplo]] · [[Mate com Dama]] · [[Mate da Escada]] · [[Regras de Empate]]

---

## Xeque e as três saídas

> [!info] Essência
> O objetivo do xadrez não é capturar o rei, e sim deixá-lo sem saída. Um rei está em **Xeque** quando uma peça adversária o ataca. Nessa situação, o jogador é obrigado a eliminar o xeque no próprio lance, e qualquer lance que deixe o rei atacado é ilegal.
> 
> Existem exatamente três formas de sair de um xeque:
> 
> 1. mover o rei para uma casa que não esteja atacada;
> 2. capturar a peça que dá o xeque (com qualquer peça, inclusive o rei, se a peça não estiver protegida);
> 3. interpor uma peça entre o atacante e o rei.
> 
> A interposição não funciona contra o cavalo, porque ele salta, nem contra um peão ou peça encostada, porque não há casa no meio.
> 
> No **xeque duplo**, duas peças dão xeque ao mesmo tempo. Como nenhuma captura ou interposição resolve os dois ataques, a única saída é mover o rei.
> 
> O **Xeque-mate** acontece quando o rei está em xeque e nenhuma das três saídas é possível. A partida termina na hora: quem deu o mate vence. Por isso, ao receber um xeque, liste as três opções em ordem; ao dar um xeque, confira se o adversário tem alguma delas. Um xeque que não tira opções do adversário muitas vezes só empurra o rei para um lugar melhor.

![[xz-2-1.svg]]
*Figura 2.1 — As três saídas de um xeque. Sem nenhuma delas, é xeque-mate.*

> [!example] Tabuleiro — O mate do louco
> O mate mais rápido possível. Depois do último lance, clique no rei branco: ele não tem nenhum lance legal.
>
> **Lances:** 1.f3 e5 2.g4 Dh4#

![[xz-2-1-t1.svg]]

> [!tip] Como para uma criança — Pega-pega com três fugas
> Imagine um pega-pega em que o rei foi "pego". Ele tem três jeitos de se salvar: correr para um lugar seguro, derrubar quem o pegou ou colocar um amigo na frente. Se nenhum dos três der certo, acabou a brincadeira: é xeque-mate.

> [!example] Exemplo Técnico — O mate do louco: o mate mais rápido possível
> ```text
> 1.f3 e5 2.g4 Dh4#
> ```
>
> As brancas abrem a diagonal e1–h4 ao mover os peões f e g. A dama preta vai a h4 e dá xeque. Agora conferimos as três saídas. Mover o rei: d1, d2, e2 e f1 estão ocupadas por peças brancas, e f2, que ficou vazia, está atacada pela própria dama. Capturar a dama: nenhuma peça branca alcança h4. Interpor: as casas entre h4 e e1 são g3 e f2, e nenhuma peça branca chega a elas num lance (o peão de h2 só anda para h3 e o cavalo de g1 alcança apenas h3). Sem saída, é mate no segundo lance das pretas.

> [!question]- Checkpoint de Compreensão: Por que no xeque duplo a única saída é mover o rei?
> **Resposta-chave:** Porque um único lance não consegue capturar ou bloquear dois atacantes ao mesmo tempo; só tirando o rei dos dois ataques o xeque acaba.

## Mates básicos: dama e duas torres

> [!info] Essência
> Todo jogador precisa saber dar mate quando tem grande vantagem de material, senão desperdiça partidas ganhas. Os dois mates básicos mais úteis seguem a mesma ideia: empurrar o rei inimigo até a borda do tabuleiro, onde ele tem menos casas, e então atacá-lo sem deixar fugas.
> 
> O **Mate da Escada** usa duas torres (ou dama e torre). Uma torre corta uma fileira inteira, impedindo o rei de subir; a outra dá xeque na fileira seguinte. Alternando as duas, o rei é empurrado fileira por fileira até a borda. Se o rei se aproximar de uma torre, ela se afasta pela mesma fileira, para longe dele, e continua cortando.
> 
> O **Mate com Dama** (rei e dama contra rei) exige o próprio rei. Sozinha, a dama encurrala, mas não consegue dar mate. O método tem duas fases:
> 
> 1. com a dama a um salto de cavalo do rei inimigo, encolha a "caixa" de casas onde ele pode andar, sem dar xeques inúteis;
> 2. com o rei inimigo preso na borda, traga o seu rei para perto e dê mate com a dama encostada no rei adversário, protegida pelo seu rei, ou com a dama cobrindo a borda enquanto seu rei tira as casas da frente.
> 
> O cuidado decisivo está na fase 1: encurralar demais sem dar xeque pode deixar o rei inimigo sem lances, o que é empate, como você verá na próxima página.

![[xz-2-2.svg]]
*Figura 2.2 — Mate com dama: Db7# com a dama encostada e protegida pelo rei em b6.*

> [!example] Tabuleiro — Mate da escada
> Uma torre corta uma fileira, a outra dá xeque na seguinte. Observe quando a torre ameaçada foge para longe.
>
> **Lances:** 1.Ta4 Rd5 2.Tb5+ Rc6 3.Tg5 Rd6 4.Ta6+ Re7 5.Tg7+ Rf8 6.Tb7 Rg8 7.Ta8#

![[xz-2-2-t1.svg]]

> [!tip] Como para uma criança — Encurralar o gato no canto da sala
> Para pegar um gato fujão numa sala, você não corre atrás dele: vai fechando portas, uma de cada vez, até ele ficar num canto. As torres fazem isso fileira por fileira. Mas cuidado: se você fecha todas as portas e não chega perto, o gato fica parado no canto e você não o pegou; no xadrez, isso é empate.

> [!example] Exemplo Técnico — Mate da escada passo a passo
> ```text
> Brancas: Rh1, Ta1, Tb2. Pretas: Re5.
> 
> 1.Ta4   (corta a 4ª fileira: o rei não desce)
> 1...Rd5
> 2.Tb5+  (xeque na 5ª: o rei sobe)
> 2...Rc6
> 3.Tg5   (a torre ameaçada foge pela fileira, para longe)
> 3...Rd6
> 4.Ta6+  Re7
> 5.Tg7+  Rf8
> 6.Tb7   (a torre ameaçada foge para longe e mantém a 7ª)
> 6...Rg8
> 7.Ta8#
> ```
>
> Uma torre fecha uma fileira e a outra dá xeque na fileira seguinte; a cada xeque o rei perde uma fileira. Quando o rei ameaça capturar uma torre (lances 3 e 6), ela não volta: corre para a outra ponta da mesma fileira, onde continua cortando. No fim, com o rei preso na 8ª fileira e a torre de b7 cobrindo a 7ª, Ta8 dá mate. Esse padrão funciona com dama e torre também.

> [!question]- Checkpoint de Compreensão: No mate com dama, por que é preciso trazer o próprio rei?
> **Resposta-chave:** Porque a dama sozinha não consegue cobrir todas as casas e ainda dar xeque sem ser capturada; o rei protege a dama encostada ou tira as casas de fuga.

## Empates: afogamento, repetição, 50 lances e material

> [!info] Essência
> Nem toda partida tem vencedor. Conhecer as **Regras de Empate** serve tanto para salvar posições perdidas quanto para não jogar fora posições ganhas.
> 
> - **Afogamento**: o jogador da vez não está em xeque, mas não tem nenhum lance legal. A partida termina empatada na hora. É o erro clássico de quem tem uma dama a mais e prende o rei inimigo sem dar xeque.
> - **repetição tripla**: quando a mesma posição ocorre três vezes, com o mesmo jogador a mover e os mesmos direitos (roque, en passant), o jogador pode reivindicar o empate. Pelas regras da FIDE, na quinta repetição o empate é automático.
> - **regra dos 50 lances**: se cada lado fizer 50 lances seguidos sem nenhuma captura e sem nenhum movimento de peão, pode-se reivindicar o empate (automático aos 75).
> - **material insuficiente**: quando nenhum dos lados consegue dar mate com qualquer sequência legal, como rei contra rei, rei e bispo contra rei ou rei e cavalo contra rei.
> - **acordo**: os jogadores podem combinar o empate.
> 
> Na prática, o afogamento é o mais importante para iniciantes. Quem está perdendo procura deixar o próprio rei sem lances; quem está ganhando, antes de cada lance que prende o rei, confere se o adversário ainda terá algo para jogar.

![[xz-2-3.svg]]
*Figura 2.3 — Afogamento: com as pretas a jogar, o rei em a8 não está em xeque nem tem lance legal.*

> [!example] Tabuleiro — Mate ou afogamento?
> Brancas jogam e dão mate em um lance. Cuidado: um dos lances "óbvios" afoga o rei e só empata.
>
> **Solução:** 1.Db7#

![[xz-2-3-t1.svg]]

> [!tip] Como para uma criança — O jogo que ninguém pode continuar
> É como um jogo de tabuleiro em que chega a sua vez e você não tem nenhuma jogada permitida, mas ninguém te "pegou". Não dá para dizer que você perdeu, então ninguém ganha. O mesmo vale quando os dois ficam repetindo a mesma jogada para sempre: o juiz encerra e declara empate.

> [!example] Exemplo Técnico — Mate ou afogamento: a mesma ideia, uma casa de diferença
> ```text
> Brancas: Rb6, Dd7. Pretas: Ra8. Brancas jogam.
> 
> Opção A: 1.Dc7??  -> pretas sem lances e sem xeque = afogamento (empate)
> Opção B: 1.Db7#   -> xeque, sem fuga, dama protegida = mate
> Opção C: 1.Dd8#   (xeque pela 8ª fileira: também é mate)
> ```
>
> Na opção A, a dama em c7 cobre a7, b7 e b8, e o rei em b6 também controla a7 e b7. O rei em a8 não está em xeque, mas todas as casas vizinhas estão atacadas: as pretas não têm lance legal e a partida termina empatada. Na opção B, a dama vai a b7 dando xeque; o rei não pode capturá-la porque ela é protegida pelo rei em b6, e a7 e b8 estão cobertas: mate. A diferença entre vencer e empatar foi dar xeque.

> [!question]- Checkpoint de Compreensão: Qual a diferença entre xeque-mate e afogamento?
> **Resposta-chave:** Nos dois o jogador não tem lance legal, mas no mate o rei está em xeque (vitória de quem atacou) e no afogamento não está (empate).

## Para se aprofundar

- [Leis do xadrez](https://pt.wikipedia.org/wiki/Leis_do_xadrez) — Wikipédia. Resumo em português de xeque, xeque-mate e todos os tipos de empate.
- [Lichess — Prática: mates básicos](https://lichess.org/practice) — Lichess. Treine o mate da escada, com dama e com torre contra o rei sozinho.

---

## Caderno de Prática & Suas Notas Feynman

### Por que o afogamento é empate e não vitória de quem tem mais material?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> O xadrez não é vencido por material, e sim por dar xeque-mate: atacar o rei de forma que ele não escape. No afogamento o rei não está atacado; o jogador apenas não tem lances legais. Como as regras exigem jogar um lance legal e nenhum existe, a partida não pode continuar, mas o objetivo de vitória (o mate) não foi alcançado. Daí o empate. Isso dá ao lado mais fraco um recurso defensivo real e obriga o lado mais forte a terminar o trabalho com precisão.

### Recordação Ativa

> [!question]- 1. Quais são as três maneiras de sair de um xeque, e quais delas não funcionam contra um xeque de cavalo e contra um xeque duplo?
> Mover o rei para casa não atacada, capturar a peça que dá xeque ou interpor uma peça. Contra o cavalo não se pode interpor, porque ele salta. No xeque duplo só resta mover o rei, já que um lance não resolve dois atacantes.

> [!question]- 2. Descreva o método do mate com rei e dama contra rei.
> Primeiro, sem xeques inúteis, use a dama (a um salto de cavalo do rei inimigo) para reduzir a área dele até a borda. Depois, traga o próprio rei para perto e dê mate com a dama protegida pelo rei ou cobrindo a borda. Em cada lance, confira que o rei inimigo ainda tem um lance, para não afogar.

> [!question]- 3. Cite quatro formas de uma partida terminar empatada.
> Afogamento (sem lance legal e sem xeque), repetição tripla da mesma posição, regra dos 50 lances sem captura nem movimento de peão, material insuficiente para dar mate (como rei e cavalo contra rei) e acordo entre os jogadores.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
