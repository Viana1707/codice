import { Book } from '../types/book';

export const metaAprenderLendoBook: Book = {
  id: 'book-meta-aprender-lendo',
  slug: 'como-aprender-lendo',
  title: 'Como Aprender Lendo: O Manual Científico',
  subtitle:
    'Por que assistir vídeos e reler passivamente cria falsa confiança — e como a leitura estruturada com recordação ativa transforma estudo em domínio real.',
  topic: 'Metacognição & Ciência do Estudo',
  authorNote:
    'Baseado nas pesquisas de Delgado et al. (2018), Dunlosky et al. (2013), Allan Paivio, John Sweller e Cepeda et al.',
  estimatedTotalMinutes: 25,
  createdAt: '2026-12-08T00:00:00.000Z',
  roadmap: [
    {
      chapterId: 'meta-cap-1',
      phase: 'Fundamentos',
      title: 'A Armadilha da Tela e da Fluência',
      summary: 'Por que textos na tela parecem fáceis, mas evaporam rápido se lidos como feed.',
      estimatedMinutes: 8,
    },
    {
      chapterId: 'meta-cap-2',
      phase: 'Mecanismos',
      title: 'Recordação Ativa e Espaçamento',
      summary: 'As técnicas de alta utilidade comprovadas em laboratório e o algoritmo de revisão.',
      estimatedMinutes: 9,
    },
    {
      chapterId: 'meta-cap-3',
      phase: 'Aplicação',
      title: 'Codificação Dupla e Carga Cognitiva',
      summary: 'Como unir texto direto, diagramas e analogias simples para construir modelos mentais.',
      estimatedMinutes: 8,
    },
  ],
  chapters: [
    {
      id: 'meta-cap-1',
      order: 1,
      phase: 'Fundamentos',
      title: 'A Armadilha da Tela e da Fluência',
      objective:
        'Explicar o efeito de inferioridade da tela (Delgado et al., 2018) e por que pausas de checagem superam a leitura contínua.',
      estimatedMinutes: 8,
      prerequisites: [],
      sections: [
        {
          id: 'meta-1-1',
          heading: 'Por que seu cérebro sabota a leitura digital',
          essence:
            'Quando você abre uma tela, seu cérebro entra automaticamente em modo de **varredura rápida (skimming)** — o mesmo hábito treinado por redes sociais, feeds e mensagens instantâneas.\n\nEm 2018, Delgado, Vargas, Ackerman e Salmerón publicaram uma meta-análise com **54 estudos e mais de 170 mil participantes** (*Educational Research Review*). O resultado foi claro: em textos informativos e técnicos, quem leu no papel superou quem leu na tela ($g = -0.21$), inclusive entre jovens "nativos digitais".\n\nO motivo central é a **calibração metacognitiva falha**: na tela, você passa os olhos rápido, reconhece palavras familiares e sente uma falsa sensação de "já entendi".',
          illustration: {
            caption: 'Figura 1.1 — Leitura superficial (scroll contínuo) vs. leitura ancorada com checkpoints.',
            svg: `<svg viewBox="0 0 640 210" xmlns="http://www.w3.org/2000/svg" role="img">
  <rect x="12" y="16" width="290" height="178" rx="12" fill="#fbe8e8" stroke="#d88" stroke-width="1.5"/>
  <text x="157" y="44" text-anchor="middle" font-size="14" font-weight="700" fill="#7f1d1d">Scroll Contínuo (Skimming)</text>
  <rect x="42" y="64" width="230" height="14" rx="4" fill="#fca5a5"/>
  <rect x="42" y="88" width="210" height="14" rx="4" fill="#fca5a5"/>
  <rect x="42" y="112" width="185" height="14" rx="4" fill="#fca5a5"/>
  <path d="M 255 62 L 255 142" stroke="#991b1b" stroke-width="3" stroke-dasharray="5 4"/>
  <polygon points="255,152 248,140 262,140" fill="#991b1b"/>
  <text x="157" y="176" text-anchor="middle" font-size="12" fill="#7f1d1d">Ilusão de fluência: "acho que entendi"</text>

  <rect x="338" y="16" width="290" height="178" rx="12" fill="#e3f2e8" stroke="#6aa882" stroke-width="1.5"/>
  <text x="483" y="44" text-anchor="middle" font-size="14" font-weight="700" fill="#14532d">Página Focada + Checkpoint</text>
  <rect x="366" y="64" width="234" height="18" rx="4" fill="#86efac"/>
  <rect x="366" y="92" width="200" height="18" rx="4" fill="#86efac"/>
  <rect x="366" y="122" width="234" height="32" rx="6" fill="#15803d"/>
  <text x="483" y="143" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Parada ativa: responda sem olhar</text>
  <text x="483" y="176" text-anchor="middle" font-size="12" fill="#14532d">Calibração real do que você sabe</text>
</svg>`,
          },
          eli5: {
            title: 'O motorista que só olha as placas',
            analogy:
              'Assistir vídeos ou passar o olho num texto é como andar de carro no banco do passageiro: a paisagem passa rápido e você acha que conhece o caminho. Só quando você pega o volante na próxima esquina (tentando lembrar sem ajuda) percebe se realmente sabe virar à esquerda ou à direita.',
          },
          technicalExample: {
            title: 'Regra de design aplicada neste leitor',
            language: 'text',
            codeOrCase:
              'Fluxo padrão web: Texto longo -> Scroll rápido -> "Entendi" -> Esquece em 48h.\nFluxo Códice:      1 Página (~250 palavras) -> Diagrama -> Checkpoint obrigatório -> Próxima página.',
            walkthrough:
              'Quebrar o conteúdo em páginas finitas e exigir uma resposta antes de avançar reduz a velocidade artificial de varredura e restaura o efeito positivo da leitura em papel.',
          },
          microCheck: {
            question:
              'Segundo Delgado et al. (2018), qual hábito prejudica a compreensão em telas mesmo entre jovens acostumados com tecnologia?',
            answer:
              'A leitura superficial (skimming) combinada com excesso de confiança metacognitiva — achar que entendeu só porque o texto pareceu rápido e familiar.',
          },
        },
      ],
      furtherReading: [
        {
          "title": "Improving Students’ Learning With Effective Learning Techniques",
          "author": "Dunlosky et al., 2013",
          "url": "https://doi.org/10.1177/1529100612453266",
          "note": "Por que reler e grifar rendem pouco."
        }
      ],
      practice: {
        activeRecall: [
          {
            id: 'm1-ar-1',
            prompt: 'O que a meta-análise de Delgado et al. (2018) descobriu ao comparar leitura no papel vs. tela em textos informativos?',
            idealAnswer:
              'Em 54 estudos (>170 mil participantes), o papel superou a tela na compreensão de textos informativos (g = -0.21), especialmente sob limite de tempo, e o efeito não desapareceu em nativos digitais.',
          },
        ],
        elaboration: [
          {
            id: 'm1-el-1',
            whyQuestion: 'Por que transformar a leitura em páginas curtas com checkpoints ajuda mais do que apenas mudar a cor da tela?',
            feynmanPrompt: 'Explique em 2 frases simples como se falasse com um amigo.',
            modelAnswer:
              'Porque o problema da tela não é só brilho ou cansaço visual, mas o hábito de correr os olhos sem checar a memória. O checkpoint força uma pausa para testar se o modelo mental realmente foi construído.',
          },
        ],
        interleavedQuiz: [
          {
            id: 'm1-q-1',
            question: 'Qual situação apresenta maior risco de "ilusão de competência" durante o estudo?',
            options: [
              'Ler um parágrafo e tentar explicar com suas palavras sem olhar.',
              'Passar o marca-texto nas frases principais enquanto rola um PDF longo rapidamente.',
              'Responder a 3 perguntas difíceis no dia seguinte à leitura.',
              'Desenhar um diagrama simples conectando conceitos de dois capítulos.',
            ],
            correctIndex: 1,
            explanation:
              'Grifar e rolar textos rapidamente geram familiaridade visual imediata, mas quase zero esforço de recuperação na memória.',
          },
        ],
      },
    },
    {
      id: 'meta-cap-2',
      order: 2,
      phase: 'Mecanismos',
      title: 'Recordação Ativa e Espaçamento',
      objective:
        'Distinguir técnicas de alta utilidade das armadilhas de baixa utilidade segundo Dunlosky et al. (2013) e entender a revisão espaçada.',
      estimatedMinutes: 9,
      prerequisites: ['meta-cap-1'],
      sections: [
        {
          id: 'meta-2-1',
          heading: 'O ranking científico das 10 técnicas de estudo',
          essence:
            'Em 2013, John Dunlosky e colaboradores avaliaram 10 estratégias populares de estudo na revista *Psychological Science in the Public Interest*.\n\n- **Alta utilidade:** **Practice Testing** (testar a si mesmo / recordação ativa) e **Distributed Practice** (espaçar sessões ao longo dos dias).\n- **Utilidade moderada:** **Elaborative Interrogation** (perguntar "por que isso é verdade?"), **Self-Explanation** (explicar o raciocínio) e **Interleaved Practice** (misturar problemas diferentes).\n- **Baixa utilidade:** reler o texto, grifar/sublinhar e resumir mecanicamente.\n\nO padrão é cristalino: **o que dá sensação de facilidade na hora (reler) fixa pouco; o que exige esforço de puxar da memória (recordar) constrói caminhos neurais duráveis.**',
          illustration: {
            caption: 'Figura 1.2 — Curva do esquecimento sem revisão vs. reforço nos intervalos ideais (Cepeda et al.).',
            svg: `<svg viewBox="0 0 640 210" xmlns="http://www.w3.org/2000/svg" role="img">
  <line x1="55" y1="175" x2="600" y2="175" stroke="#64748b" stroke-width="1.5"/>
  <line x1="55" y1="25" x2="55" y2="175" stroke="#64748b" stroke-width="1.5"/>
  <text x="28" y="100" text-anchor="middle" font-size="11" fill="#475569" transform="rotate(-90 28 100)">Retenção (%)</text>
  <text x="330" y="198" text-anchor="middle" font-size="11" fill="#475569">Tempo (dias após a leitura)</text>

  <path d="M 60 38 Q 130 140 280 165 T 580 172" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="6 4"/>
  <text x="415" y="156" font-size="11" fill="#dc2626">Sem revisão espaçada</text>

  <path d="M 60 38 Q 95 95 130 105 L 130 42 Q 190 80 250 88 L 250 40 Q 350 64 430 68 L 430 38 Q 510 50 580 54" fill="none" stroke="#15803d" stroke-width="3"/>
  <circle cx="130" cy="42" r="4.5" fill="#15803d"/>
  <circle cx="250" cy="40" r="4.5" fill="#15803d"/>
  <circle cx="430" cy="38" r="4.5" fill="#15803d"/>
  <text x="132" y="28" font-size="11" font-weight="700" fill="#15803d">Dia 1</text>
  <text x="252" y="28" font-size="11" font-weight="700" fill="#15803d">Dia 3</text>
  <text x="432" y="28" font-size="11" font-weight="700" fill="#15803d">Dia 7+</text>
</svg>`,
          },
          eli5: {
            title: 'O músculo da trilha na floresta',
            analogy:
              'Ler um livro pela primeira vez abre uma trilha fininha no mato. Se você passa por ela 5 vezes no mesmo minuto (reler), a trilha quase não muda. Mas se você volta no dia seguinte, depois de 3 dias e depois de 1 semana tendo que achar o caminho sozinho, a trilha vira uma estrada asfaltada.',
          },
          technicalExample: {
            title: 'Como o Códice agenda suas revisões',
            language: 'typescript',
            codeOrCase:
              'Qualidade "Bom":  repetição 1 -> 1 dia | repetição 2 -> 3 dias | depois: intervalo * 2.5\nQualidade "Errei": zera repetições -> volta amanhã (1 dia) com fator reduzido',
            walkthrough:
              'Cada cartão que você avalia no Caderno de Prática entra automaticamente na Fila de Revisão Espaçada. Você nunca precisa decidir manualmente o que revisar hoje.',
          },
          codeExercises: [
            {
              "id": "meta-c-2-1",
              "title": "O agendador de revisões",
              "prompt": "Implemente proximaRevisao(cartao, acertou), que devolve o novo cartão { repeticoes, intervaloDias }. Se acertou: a 1ª repetição agenda para 1 dia, a 2ª para 3 dias e as seguintes multiplicam o intervalo anterior por 2,5 (arredondado). Se errou: repetições voltam a 0 e o intervalo volta a 1 dia.",
              "language": "typescript",
              "starterCode": "type Cartao = { repeticoes: number; intervaloDias: number };\n\nfunction proximaRevisao(cartao: Cartao, acertou: boolean): Cartao {\n  // ...\n}\n",
              "solution": "type Cartao = { repeticoes: number; intervaloDias: number };\n\nfunction proximaRevisao(cartao: Cartao, acertou: boolean): Cartao {\n  if (!acertou) return { repeticoes: 0, intervaloDias: 1 };\n  const repeticoes = cartao.repeticoes + 1;\n  const intervaloDias = repeticoes === 1 ? 1 : repeticoes === 2 ? 3 : Math.round(cartao.intervaloDias * 2.5);\n  return { repeticoes, intervaloDias };\n}\n",
              "tests": [
                {
                  "description": "cartão novo, acertou: 1 dia",
                  "code": "assertEqual(proximaRevisao({ repeticoes: 0, intervaloDias: 0 }, true), { repeticoes: 1, intervaloDias: 1 });"
                },
                {
                  "description": "segundo acerto: 3 dias",
                  "code": "assertEqual(proximaRevisao({ repeticoes: 1, intervaloDias: 1 }, true), { repeticoes: 2, intervaloDias: 3 });"
                },
                {
                  "description": "acertos seguintes multiplicam por 2,5: 3 → 8 → 20",
                  "code": "const a = proximaRevisao({ repeticoes: 2, intervaloDias: 3 }, true);\nassertEqual(a, { repeticoes: 3, intervaloDias: 8 });\nassertEqual(proximaRevisao(a, true), { repeticoes: 4, intervaloDias: 20 });"
                },
                {
                  "description": "errar volta para amanhã",
                  "code": "assertEqual(proximaRevisao({ repeticoes: 5, intervaloDias: 40 }, false), { repeticoes: 0, intervaloDias: 1 });"
                }
              ],
              "hint": "Trate o erro primeiro. Depois decida o intervalo pelo número da repetição."
            }
          ],
          microCheck: {
            question: 'Quais foram as duas únicas técnicas classificadas com "alta utilidade" por Dunlosky et al. (2013)?',
            answer:
              'Practice Testing (recordação ativa / testar-se) e Distributed Practice (prática espaçada ao longo do tempo).',
          },
        },
      ],
      furtherReading: [
        {
          "title": "Test-Enhanced Learning",
          "author": "Roediger e Karpicke, 2006",
          "url": "https://doi.org/10.1111/j.1467-9280.2006.01693.x",
          "note": "Testar-se vence reler, mesmo sem feedback."
        },
        {
          "title": "Distributed practice in verbal recall tasks",
          "author": "Cepeda et al., 2006",
          "url": "https://doi.org/10.1037/0033-2909.132.3.354",
          "note": "Quanto espaçar as revisões."
        },
        {
          "title": "Learning Concepts and Categories: Is Spacing the \"Enemy of Induction\"?",
          "author": "Kornell e Bjork, Psychological Science, 2008",
          "url": "https://doi.org/10.1111/j.1467-9280.2008.02127.x",
          "note": "O experimento que mostrou o ganho da prática intercalada."
        }
      ],
      practice: {
        activeRecall: [
          {
            id: 'm2-ar-1',
            prompt: 'Cite duas técnicas de baixa utilidade e explique por que estudantes ainda as usam tanto.',
            idealAnswer:
              'Releitura passiva e grifar/sublinhar. Estudantes as usam porque exigem pouco esforço e criam uma ilusão de competência pela familiaridade imediata com o texto.',
          },
        ],
        elaboration: [
          {
            id: 'm2-el-1',
            whyQuestion: 'Por que errar tentando lembrar antes de ver a resposta ajuda mais do que ler a resposta pronta direto?',
            feynmanPrompt: 'Explique com uma analogia curta.',
            modelAnswer:
              'Tentar lembrar ativa os circuitos relacionados ao conceito e sinaliza para o cérebro qual peça exata estava faltando, tornando a correção imediata muito mais aderente.',
          },
        ],
        interleavedQuiz: [
          {
            id: 'm2-q-1',
            question: 'Você estudou um capítulo novo hoje. Qual agenda gera maior retenção em 30 dias com o mesmo tempo total?',
            options: [
              'Reler o capítulo 4 vezes seguidas hoje à noite.',
              'Ler uma vez hoje e praticar recordação ativa nos dias 1, 3 e 10.',
              'Assistir 3 horas de vídeo sobre o mesmo tema sem pausar.',
              'Copiar todas as definições palavra por palavra hoje.',
            ],
            correctIndex: 1,
            explanation:
              'Distribuir sessões curtas com recuperação ativa (Cepeda et al. / Dunlosky et al.) supera o estudo concentrado em bloco único (cramming).',
          },
          {
            id: 'm2-q-2',
            question: 'Revisão do Cap. 1: Qual é a função do micro-checkpoint ao fim de cada página deste leitor?',
            options: [
              'Aumentar a quantidade de texto da tela.',
              'Quebrar o piloto automático do skimming e calibrar a compreensão real.',
              'Substituir completamente a prática espaçada.',
              'Servir apenas como decoração visual.',
            ],
            correctIndex: 1,
            explanation:
              'Delgado et al. (2018) apontam que telas induzem excesso de confiança e leitura superficial; o checkpoint força verificação ativa.',
            reviewsPreviousChapter: true,
          },
        ],
      },
    },
    {
      id: 'meta-cap-3',
      order: 3,
      phase: 'Aplicação',
      title: 'Codificação Dupla e Carga Cognitiva',
      objective:
        'Entender como unir texto conciso, ilustrações úteis e analogias simples respeita a memória de trabalho.',
      estimatedMinutes: 8,
      prerequisites: ['meta-cap-2'],
      sections: [
        {
          id: 'meta-3-1',
          heading: 'Menos ruído, dois canais de memória',
          essence:
            'A **Teoria da Carga Cognitiva** (John Sweller) lembra que nossa memória de trabalho é pequena: se um texto despeja 15 termos novos sem ordem nem contexto, ela trava.\n\nPor isso, todo livro do Códice separa o conteúdo em um **Roadmap progressivo** (controlando a *carga intrínseca*), remove enfeites e conversa fiada (reduzindo a *carga extrínseca*) e combina texto + diagrama (**Teoria da Codificação Dupla**, de Allan Paivio).\n\nQuando um conceito técnico ganha uma **analogia simples** ("como para uma criança") junto a um **exemplo técnico real**, você ancora o novo conhecimento em algo que já domina antes de lidar com a sintaxe ou detalhes avançados.',
          eli5: {
            title: 'A mochila pequena da atenção',
            analogy:
              'Sua atenção de curto prazo é uma mochila pequena onde só cabem 3 ou 4 bloquinhos por vez. Se alguém joga 20 bloquinhos soltos de uma vez, tudo cai no chão. Mas se você junta vários bloquinhos em uma caixa fechada com desenho na tampa (uma analogia + diagrama), ela ocupa o espaço de 1 bloquinho só!',
          },
          technicalExample: {
            title: 'Anatomia de uma página ideal do Códice',
            language: 'text',
            codeOrCase:
              '1. Essência direta       -> Canal verbal enxuto (Sweller: baixa carga extrínseca)\n2. Diagrama SVG          -> Canal visual integrado (Paivio: codificação dupla)\n3. Modo Criança (ELI5)   -> Ponte com esquemas prévios da memória de longo prazo\n4. Exemplo Técnico       -> Transferência para código/caso real\n5. Micro-checkpoint      -> Anti-skimming (Delgado et al.)',
            walkthrough:
              'Cada bloco tem um papel científico específico. Nada está na página por acaso.',
          },
          microCheck: {
            question: 'Qual é o ganho de combinar explicação verbal concisa com um diagrama relevante segundo Allan Paivio?',
            answer:
              'Ativa dois subsistemas complementares (verbal e visual/não-verbal), criando conexões duplas na memória e facilitando a construção do modelo mental.',
          },
        },
      ],
      furtherReading: [
        {
          "title": "Cognitive Load During Problem Solving",
          "author": "John Sweller, 1988",
          "url": "https://doi.org/10.1207/s15516709cog1202_4",
          "note": "Carga intrínseca, extrínseca e por que menos distração ajuda."
        },
        {
          "title": "Mental Representations: A Dual Coding Approach",
          "author": "Allan Paivio, 1986",
          "note": "Codificação dupla em profundidade."
        }
      ],
      practice: {
        activeRecall: [
          {
            id: 'm3-ar-1',
            prompt: 'Diferencie carga intrínseca de carga extrínseca na Teoria da Carga Cognitiva de Sweller.',
            idealAnswer:
              'Carga intrínseca é a complexidade natural do assunto em si (gerenciada por ordem/roadmap); carga extrínseca é o esforço desperdiçado por má apresentação, ruído ou desorganização.',
          },
        ],
        elaboration: [
          {
            id: 'm3-el-1',
            whyQuestion: 'Por que explicações "como para uma criança" ajudam até em assuntos técnicos avançados?',
            feynmanPrompt: 'Resuma em 2 frases como a analogia ajuda a memória de trabalho.',
            modelAnswer:
              'Porque a analogia reutiliza um esquema mental já consolidado na memória de longo prazo, liberando espaço na memória de trabalho para absorver os detalhes técnicos sem sobrecarga.',
          },
        ],
        interleavedQuiz: [
          {
            id: 'm3-q-1',
            question: 'Um livro técnico coloca uma foto decorativa aleatória de um café ao lado de um texto complexo sobre redes. Isso aplica bem a Codificação Dupla?',
            options: [
              'Sim, qualquer imagem ajuda a memória.',
              'Não; imagem sem relação estrutural com o conceito aumenta carga extrínseca e distrai.',
              'Sim, desde que a fonte seja grande.',
              'Só se o leitor já souber o assunto.',
            ],
            correctIndex: 1,
            explanation:
              'Paivio e Sweller mostram que o visual precisa representar a relação do conceito (diagrama/fluxo) para gerar codificação dupla útil; imagens decorativas geram carga extrínseca.',
          },
        ],
      },
    },
  ],
  references: [
    {
      "title": "Improving Students’ Learning With Effective Learning Techniques",
      "author": "Dunlosky et al., Psychological Science in the Public Interest, 2013",
      "url": "https://doi.org/10.1177/1529100612453266",
      "note": "A revisão que avaliou 10 técnicas de estudo; base de todo o livro."
    },
    {
      "title": "Test-Enhanced Learning",
      "author": "Roediger e Karpicke, Psychological Science, 2006",
      "url": "https://doi.org/10.1111/j.1467-9280.2006.01693.x",
      "note": "O experimento clássico do efeito de testagem (recordação ativa)."
    },
    {
      "title": "Distributed practice in verbal recall tasks",
      "author": "Cepeda et al., Psychological Bulletin, 2006",
      "url": "https://doi.org/10.1037/0033-2909.132.3.354",
      "note": "Meta-análise sobre o espaçamento das revisões."
    },
    {
      "title": "Cognitive Load During Problem Solving: Effects on Learning",
      "author": "John Sweller, Cognitive Science, 1988",
      "url": "https://doi.org/10.1207/s15516709cog1202_4",
      "note": "A origem da teoria da carga cognitiva."
    },
    {
      "title": "Mental Representations: A Dual Coding Approach",
      "author": "Allan Paivio, Oxford University Press, 1986",
      "note": "A teoria da codificação dupla (palavra + imagem)."
    }
  ],
};
