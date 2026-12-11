---
type: codice-chapter
book: "Xadrez do Zero ao Plano: Regras, Táticas e Finais"
book_slug: "xadrez"
topic: "Xadrez"
phase: "Fundamentos"
order: 1
practiced: false
sections_progress: "2/3"
quiz_score: "pendente"
next_review: "não agendada"
tags:
  - codice
  - xadrez
  - fundamentos
---

# Capítulo 1: O Tabuleiro, as Peças e as Regras Especiais

> **Livro:** [[Livros/xadrez/00 - Roadmap.md|Xadrez do Zero ao Plano: Regras, Táticas e Finais]] · **Fase:** Fundamentos · **Tempo estimado:** 15 min

**Objetivo:** Ler e escrever lances em notação algébrica, mover cada peça corretamente, comparar material pelo valor relativo e aplicar roque, en passant e promoção sem erro.

**Conceitos conectados:** [[Notação Algébrica]] · [[Valor das Peças]] · [[Tabuleiro]] · [[Movimento do Cavalo]] · [[Roque]] · [[En Passant]] · [[Promoção]]

---

## O tabuleiro e a notação algébrica

> [!info] Essência
> O xadrez é jogado num tabuleiro de 64 casas, alternando claras e escuras, entre dois jogadores: brancas e pretas. As brancas sempre fazem o primeiro lance e os jogadores se alternam, um lance por vez.
> 
> O tabuleiro tem um sistema de coordenadas. As **colunas** são as linhas verticais, nomeadas de `a` a `h` da esquerda para a direita (do ponto de vista das brancas). As **fileiras** são as linhas horizontais, numeradas de `1` a `8` a partir do lado das brancas. Cada casa tem um nome único: coluna + fileira, como `e4` ou `h7`.
> 
> Para montar o tabuleiro certo, lembre que a casa do canto direito de cada jogador é clara (`h1` para as brancas). Na posição inicial, as brancas ocupam as fileiras 1 e 2 e as pretas, as fileiras 7 e 8. A dama começa na casa da própria cor: dama branca em `d1`, dama preta em `d8`.
> 
> A **Notação Algébrica** é o idioma oficial para registrar partidas. Em português, as peças são abreviadas por letras maiúsculas:
> 
> - `R` rei, `D` dama, `T` torre, `B` bispo, `C` cavalo;
> - o peão não tem letra: escreve-se só a casa de destino (`e4`).
> 
> Um lance é escrito como peça + casa de destino (`Cf3`). Captura usa `x` (`Bxc6`; para peão, a coluna de origem: `exd5`). Xeque recebe `+`, xeque-mate `#`, roque pequeno `O-O` e roque grande `O-O-O`. Os lances são numerados aos pares: `1.e4 e5` é o primeiro lance das brancas seguido do primeiro das pretas.

![[xz-1-1.svg]]
*Figura 1.1 — Coordenadas do tabuleiro, posição inicial e a casa e4 destacada.*

> [!example] Tabuleiro — Leia a abertura lance a lance
> Avance com ▶ e compare cada lance com a notação ao lado. As casas destacadas no fim mostram a peça que acabou de se mover.
>
> **Lances:** 1.e4 e5 2.Cf3 Cc6 3.Bb5 a6 4.Bxc6 dxc6 5.O-O

![[xz-1-1-t1.svg]]

> [!tip] Como para uma criança — O mapa da cidade
> Pense no tabuleiro como o mapa de uma cidade com ruas verticais (de a até h) e avenidas horizontais (de 1 até 8). Para dizer onde alguém está, basta falar o cruzamento: "rua e com avenida 4". A notação é só isso: dizer qual morador (a peça) foi para qual cruzamento.

> [!example] Exemplo Técnico — Lendo uma abertura em notação
> ```text
> 1.e4 e5 2.Cf3 Cc6 3.Bb5 a6 4.Bxc6 dxc6 5.O-O
> ```
>
> 1.e4 e5: o peão branco vai a e4 e o peão preto responde indo a e5 (peão não tem letra).
> 
> 2.Cf3 Cc6: o cavalo branco de g1 salta para f3 e o cavalo preto de b8 para c6.
> 
> 3.Bb5 a6: o bispo branco de f1 vai a b5; o peão preto de a7 avança uma casa até a6, ameaçando o bispo.
> 
> 4.Bxc6 dxc6: o "x" indica captura. O bispo toma o cavalo em c6, e o peão preto da coluna d recaptura (por isso "dxc6", com a coluna de origem).
> 
> 5.O-O: as brancas fazem o roque pequeno, levando o rei para g1 e a torre para f1.

> [!question]- Checkpoint de Compreensão: Na notação "exd5", o que significa cada parte?
> **Resposta-chave:** Um peão da coluna e captura (x) uma peça em d5. Como peão não tem letra, a coluna de origem identifica quem capturou.

## Como cada peça se move e quanto ela vale

> [!info] Essência
> Cada peça tem um padrão de movimento fixo. Nenhuma pode terminar o lance numa casa ocupada por peça da mesma cor; terminar numa casa com peça adversária é capturá-la.
> 
> - **rei**: uma casa em qualquer direção. Nunca pode ir para uma casa atacada.
> - **dama**: quantas casas quiser em linha reta ou diagonal, sem pular peças.
> - **torre**: quantas casas quiser na horizontal ou vertical.
> - **bispo**: quantas casas quiser na diagonal. Por isso cada bispo fica a partida inteira em casas de uma só cor.
> - **cavalo**: salta em "L" (duas casas numa direção e uma perpendicular). É a única peça que pula outras, e a cada salto troca a cor da casa.
> - **peão**: anda uma casa para a frente (duas no primeiro lance, se o caminho estiver livre), mas captura na diagonal, uma casa à frente. Nunca anda para trás.
> 
> Para decidir trocas, use o **Valor das Peças** em unidades de peão: peão 1, cavalo 3, bispo 3, torre 5, dama 9. O rei não tem valor de troca, porque perdê-lo é perder a partida. A diferença na soma desses valores é chamada de material.
> 
> Esses números são uma regra de bolso, não uma lei. Uma peça bem colocada pode valer mais que outra presa atrás dos próprios peões. Mesmo assim, ganhar material sem compensação é a forma mais comum de vencer partidas entre iniciantes, e contar o saldo antes de cada troca evita os erros mais caros.

![[xz-1-2.svg]]
*Figura 1.2 — As oito casas do cavalo em d4 e a tabela de valor relativo das peças.*

> [!example] Tabuleiro — Experimente cada peça
> Clique em cada peça branca para ver as casas que ela alcança. Repare que o cavalo pula as outras peças, que bispo, torre e dama param ao encontrar alguém e que o peão de b2 pode andar uma ou duas casas.

![[xz-1-2-t1.svg]]

> [!tip] Como para uma criança — Cada peça tem seu meio de transporte
> A torre é um trem: só anda em trilhos retos. O bispo é um patinete que só desliza na diagonal. A dama é um carro que vai reto ou na diagonal. O cavalo é um canguru que pula por cima de tudo, sempre no mesmo formato de "L". E o rei é um senhor de bengala: anda devagar, um passo por vez, mas é quem todos protegem.

> [!example] Exemplo Técnico — Contando material antes de trocar
> ```text
> Situação: sua torre pode capturar um bispo protegido por um peão.
> 
> Você ganha:  bispo = 3
> Você perde:  torre = 5  (o peão recaptura)
> Saldo:       3 - 5 = -2
> 
> Alternativa: seu cavalo captura um peão desprotegido.
> Você ganha:  peão = 1
> Você perde:  nada
> Saldo:       +1
> ```
>
> Antes de capturar, some o que entra e subtraia o que sai, incluindo as recapturas do adversário. Tomar o bispo parece bom à primeira vista, mas a recaptura com o peão faz você trocar 5 por 3: perde o equivalente a dois peões (a chamada "perda de qualidade" é trocar torre por peça menor). Já o peão desprotegido rende +1 sem risco. O hábito de contar o saldo da sequência inteira, não só da primeira captura, é o que separa trocas boas de presentes ao adversário.

> [!question]- Checkpoint de Compreensão: Por que um bispo que começa em c1 nunca chega a uma casa clara?
> **Resposta-chave:** Porque o bispo só se move na diagonal, e casas na mesma diagonal têm sempre a mesma cor. O bispo de c1 começa numa casa escura e fica nas escuras para sempre.

## Regras especiais: roque, en passant e promoção

> [!info] Essência
> Três regras fogem do padrão de movimento e caem em quase toda partida.
> 
> O **Roque** é o único lance em que duas peças se movem juntas: o rei anda duas casas em direção a uma torre e a torre salta para o lado oposto do rei. No roque pequeno (`O-O`) o rei branco vai de e1 a g1 e a torre de h1 a f1; no roque grande (`O-O-O`), o rei vai a c1 e a torre de a1 a d1. Ele só é permitido se:
> 
> 1. nem o rei nem aquela torre se moveram antes na partida;
> 2. todas as casas entre eles estão vazias;
> 3. o rei não está em xeque, não passa por casa atacada e não termina em casa atacada.
> 
> O **En Passant** ("de passagem") vale só para peões. Se um peão avança duas casas a partir da posição inicial e para ao lado de um peão adversário, esse peão pode capturá-lo como se ele tivesse andado só uma casa. A captura tem de ser feita imediatamente, no lance seguinte; depois, o direito se perde.
> 
> A **Promoção** acontece quando um peão alcança a última fileira (8 para as brancas, 1 para as pretas). Ele é trocado, no mesmo lance, por dama, torre, bispo ou cavalo da mesma cor, à escolha do jogador, mesmo que essa peça ainda esteja no tabuleiro. Quase sempre se escolhe a dama; promover a outra peça (subpromoção) só faz sentido em casos táticos específicos.

![[xz-1-3.svg]]
*Figura 1.3 — En passant: o peão preto passa por d6 e o peão de e5 o captura como se ele tivesse parado lá.*

> [!example] Tabuleiro — Roque pequeno
> Veja como as casas entre o rei e a torre são esvaziadas antes do roque.
>
> **Lances:** 1.e4 e5 2.Cf3 Cc6 3.Bc4 Bc5 4.O-O

![[xz-1-3-t1.svg]]

> [!example] Tabuleiro — En passant
> Acompanhe até o peão preto avançar duas casas e parar ao lado do peão branco.
>
> **Lances:** 1.e4 Cf6 2.e5 d5 3.exd6

![[xz-1-3-t2.svg]]

> [!example] Tabuleiro — Promova o peão
> Leve o peão de a7 até a última fileira. Ele vira dama automaticamente.
>
> **Solução:** 1.a8=D+

![[xz-1-3-t3.svg]]

> [!tip] Como para uma criança — Atalhos com regras de uso
> O roque é como o rei entrar no castelo enquanto o guarda (a torre) fecha a porta: só funciona se ninguém tiver mexido na porta antes e o caminho estiver livre e seguro. O en passant é como pegar um colega que tentou passar correndo do seu lado na fila: você só pode chamá-lo na hora, não depois. E a promoção é o peão que atravessa o campo inteiro e ganha uma fantasia nova de super-herói.

> [!example] Exemplo Técnico — Checklist de legalidade do roque
> ```text
> Posição: brancas com Re1, Th1, casas f1 e g1 vazias.
> Um bispo preto em c4 ataca a diagonal c4–d3–e2–f1.
> 
> [ok] Re1 nunca se moveu
> [ok] Th1 nunca se moveu
> [ok] f1 e g1 vazias
> [ok] o rei não está em xeque
> [FALHA] f1 está atacada pelo bispo -> O-O é ilegal agora
> ```
>
> O rei atravessa f1 a caminho de g1, e a regra proíbe passar por casa atacada. Por isso o roque fica ilegal, mesmo sem o rei estar em xeque. A restrição é só ao rei: no roque grande, a casa b1 pode estar atacada, porque só a torre passa por ela. Basta o bispo sair dessa diagonal (ou alguém bloquear em e2 ou d3) para o roque voltar a ser legal, já que o rei e a torre continuam sem ter se movido.

> [!question]- Checkpoint de Compreensão: Um peão branco chega a e8. As brancas ainda têm a dama original no tabuleiro. Podem promover a uma segunda dama?
> **Resposta-chave:** Sim. A promoção não depende das peças capturadas; o jogador pode escolher dama mesmo que já tenha uma.

## Para se aprofundar

- [FIDE Laws of Chess](https://handbook.fide.com/chapter/E012023) — FIDE. Artigos 3 (movimento das peças) e 3.8 (roque), com en passant e promoção.
- [Lichess — Aprenda xadrez](https://lichess.org/learn) — Lichess. Minijogos para fixar o movimento de cada peça.

---

## Caderno de Prática & Suas Notas Feynman

### Por que o en passant existe e precisa ser feito imediatamente?

*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*

> [!abstract]- Explicação-modelo
> O avanço de duas casas foi introduzido para acelerar o jogo. Sem o en passant, um peão poderia usar esse salto para passar ao lado de um peão inimigo sem nunca entrar na casa onde poderia ser capturado. A regra preserva o direito de captura que existiria se o peão tivesse andado uma casa. Ela precisa ser imediata porque compensa exatamente aquele salto; depois de outra jogada, a situação já é outra.

### Recordação Ativa

> [!question]- 1. Como se escrevem, em notação algébrica, uma captura de peão, um xeque, um xeque-mate e os dois roques?
> Captura de peão usa a coluna de origem e "x" (exd5). Xeque acrescenta "+", xeque-mate "#". Roque pequeno é O-O e roque grande é O-O-O. Peças usam R, D, T, B, C; peões não têm letra.

> [!question]- 2. Liste o valor relativo das peças e explique para que ele serve.
> Peão 1, cavalo 3, bispo 3, torre 5, dama 9; o rei não tem valor de troca. Serve para avaliar trocas: somar o que se ganha, subtrair o que se perde (incluindo recapturas) e decidir se a sequência vale a pena. É uma regra prática que a posição pode alterar.

> [!question]- 3. Quais são as condições para o roque ser legal?
> O rei e a torre envolvida nunca podem ter se movido; as casas entre eles precisam estar vazias; o rei não pode estar em xeque, nem atravessar ou terminar numa casa atacada. A torre pode passar por casa atacada.

<!-- CODICE:USER-NOTES-START -->
## Minhas Conexões e Notas no Obsidian

- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.
<!-- CODICE:USER-NOTES-END -->
