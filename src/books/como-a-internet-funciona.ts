import { Book } from '../types/book';

export const comoInternetFuncionaBook: Book = {
  id: 'book-internet-do-cabo-a-api',
  slug: 'como-a-internet-funciona',
  title: 'Como a Internet Realmente Funciona: Do Cabo à API',
  subtitle:
    'Um roadmap direto ao ponto de como seus dados saem do navegador, cruzam roteadores, viram requisições HTTP e sobrevivem a falhas reais.',
  topic: 'Redes & Arquitetura Web',
  authorNote:
    'Exemplo completo de livro técnico no Códice: começa do básico absoluto e avança até práticas de sistemas reais.',
  estimatedTotalMinutes: 32,
  createdAt: '2026-12-08T00:00:00.000Z',
  roadmap: [
    {
      chapterId: 'net-cap-1',
      phase: 'Fundamentos',
      title: 'Pacotes IP e Roteadores',
      summary: 'Por que a internet fatia dados em pacotes numerados em vez de mandar tudo inteiro.',
      estimatedMinutes: 8,
    },
    {
      chapterId: 'net-cap-2',
      phase: 'Mecanismos',
      title: 'DNS e o Aperto de Mão TCP',
      summary: 'Como nomes viram endereços e como duas máquinas combinam uma entrega confiável.',
      estimatedMinutes: 8,
    },
    {
      chapterId: 'net-cap-3',
      phase: 'Aplicação',
      title: 'HTTP, Headers e APIs JSON',
      summary: 'A anatomia real de uma requisição e resposta entre cliente e servidor.',
      estimatedMinutes: 8,
    },
    {
      chapterId: 'net-cap-4',
      phase: 'Domínio',
      title: 'Latência, Cache e Resiliência',
      summary: 'Por que distância física importa e como evitar que picos derrubem um serviço.',
      estimatedMinutes: 8,
    },
  ],
  chapters: [
    {
      id: 'net-cap-1',
      order: 1,
      phase: 'Fundamentos',
      title: 'Pacotes IP e Roteadores',
      objective: 'Entender por que dados são divididos em pacotes e como roteadores encaminham cada parte.',
      estimatedMinutes: 8,
      prerequisites: [],
      sections: [
        {
          id: 'net-1-1',
          heading: 'Por que fatiar uma mensagem em pacotes?',
          essence:
            'Quando você envia uma foto ou abre um site, os dados não viajam em um bloco gigante contínuo. A rede fatia tudo em milhares de pedaços pequenos chamados **pacotes**.\n\nCada pacote leva um **cabeçalho IP** com endereço de origem, endereço de destino e posição na fila. **Roteadores** no caminho leem apenas o destino do envelope e decidem o próximo salto mais livre naquele milissegundo.\n\nSe um cabo submarino congestionar no meio do caminho, pacotes diferentes da mesma página podem pegar rotas distintas e se reagrupar no destino.',
          illustration: {
            caption: 'Figura 2.1 — Uma mensagem fatiada em pacotes cruzando roteadores por caminhos independentes.',
            svg: `<svg viewBox="0 0 640 190" xmlns="http://www.w3.org/2000/svg" role="img">
  <rect x="20" y="65" width="95" height="60" rx="8" fill="#e0eaff" stroke="#1d4ed8" stroke-width="1.5"/>
  <text x="67" y="92" text-anchor="middle" font-size="12" font-weight="700" fill="#1e3a8a">Seu PC</text>
  <text x="67" y="110" text-anchor="middle" font-size="10" fill="#1e3a8a">10.0.0.5</text>

  <circle cx="245" cy="48" r="24" fill="#f4eee1" stroke="#9a4a24" stroke-width="1.5"/>
  <text x="245" y="52" text-anchor="middle" font-size="11" font-weight="700" fill="#24211d">R1</text>

  <circle cx="245" cy="142" r="24" fill="#f4eee1" stroke="#9a4a24" stroke-width="1.5"/>
  <text x="245" y="146" text-anchor="middle" font-size="11" font-weight="700" fill="#24211d">R2</text>

  <circle cx="400" cy="95" r="26" fill="#f4eee1" stroke="#9a4a24" stroke-width="1.5"/>
  <text x="400" y="99" text-anchor="middle" font-size="11" font-weight="700" fill="#24211d">R3</text>

  <rect x="515" y="65" width="105" height="60" rx="8" fill="#dcfce7" stroke="#15803d" stroke-width="1.5"/>
  <text x="567" y="92" text-anchor="middle" font-size="12" font-weight="700" fill="#14532d">Servidor</text>
  <text x="567" y="110" text-anchor="middle" font-size="10" fill="#14532d">93.184.216.34</text>

  <path d="M 115 84 L 221 52" stroke="#1d4ed8" stroke-width="2"/>
  <path d="M 115 106 L 221 138" stroke="#9a4a24" stroke-width="2" stroke-dasharray="4 3"/>
  <path d="M 269 52 L 374 88" stroke="#1d4ed8" stroke-width="2"/>
  <path d="M 269 138 L 374 102" stroke="#9a4a24" stroke-width="2" stroke-dasharray="4 3"/>
  <path d="M 426 95 L 515 95" stroke="#15803d" stroke-width="2.5"/>

  <rect x="135" y="34" width="54" height="20" rx="4" fill="#1d4ed8"/>
  <text x="162" y="48" text-anchor="middle" font-size="10" fill="#fff">Pkt #1</text>
  <rect x="135" y="138" width="54" height="20" rx="4" fill="#9a4a24"/>
  <text x="162" y="152" text-anchor="middle" font-size="10" fill="#fff">Pkt #2</text>
</svg>`,
          },
          eli5: {
            title: 'Mudança de casa em caixas numeradas',
            analogy:
              'Em vez de tentar passar um guarda-roupa gigante inteiro por uma porta estreita (travando o corredor para todos os vizinhos), você desmonta em 50 caixinhas etiquetadas: "Caixa 1 de 50 — Sala". Cada entregador pode ir por uma rua diferente, e no apartamento novo você remonta tudo na ordem certa.',
          },
          technicalExample: {
            title: 'Estrutura simplificada de um Pacote IP',
            language: 'text',
            codeOrCase:
              '+-------------------------------------------+\n' +
              '| IP Origem: 192.168.1.14  | TTL: 64 saltos |\n' +
              '| IP Destino: 142.250.79.4 | Protocolo: TCP |\n' +
              '+-------------------------------------------+\n' +
              '| Payload (até ~1500 bytes de dados úteis)  |\n' +
              '+-------------------------------------------+',
            walkthrough:
              'O campo TTL (Time To Live) impede que um pacote fique preso em loop infinito entre roteadores: cada salto subtrai 1; se chegar a 0, o pacote é descartado.',
          },
          microCheck: {
            question: 'Por que pacotes de uma mesma requisição não precisam seguir exatamente o mesmo caminho físico?',
            answer:
              'Porque cada pacote carrega seu próprio endereço de destino no cabeçalho IP, permitindo que roteadores escolham o próximo salto disponível de forma independente.',
          },
        },
      ],
      furtherReading: [
        {
          "title": "High Performance Browser Networking — Primer on Latency and Bandwidth",
          "author": "Ilya Grigorik",
          "url": "https://hpbn.co/",
          "note": "Como pacotes atravessam a rede e de onde vem o atraso."
        }
      ],
      practice: {
        activeRecall: [
          {
            id: 'n1-ar-1',
            prompt: 'Para que serve o campo TTL (Time To Live) dentro de um pacote IP?',
            idealAnswer:
              'Limita o número máximo de saltos entre roteadores (decrementando 1 a cada salto) para evitar que pacotes perdidos circulem em loop infinito pela rede.',
          },
        ],
        elaboration: [
          {
            id: 'n1-el-1',
            whyQuestion: 'Por que a internet compartilha cabos usando pacotes pequenos em vez de reservar um fio exclusivo para cada usuário?',
            feynmanPrompt: 'Explique em 2 frases simples.',
            modelAnswer:
              'Porque se um usuário ficasse com o cabo reservado enquanto lê ou pensa, o cabo ficaria ocioso. Fatiando em pacotes, milhares de pessoas intercalam suas mensagens no mesmo cabo sem bloquear ninguém.',
          },
        ],
        interleavedQuiz: [
          {
            id: 'n1-q-1',
            question: 'O que acontece se o Pacote #2 chegar ao destino antes do Pacote #1?',
            options: [
              'A página web exibe metade invertida para sempre.',
              'O protocolo de transporte (como o TCP) usa a numeração de sequência para reordenar antes de entregar à aplicação.',
              'O roteador apaga a conexão inteira.',
              'O navegador reinicia o computador.',
            ],
            correctIndex: 1,
            explanation:
              'A camada IP entrega pacotes sem garantia de ordem; camadas superiores como TCP reordenam os segmentos pelo número de sequência.',
          },
        ],
      },
    },
    {
      id: 'net-cap-2',
      order: 2,
      phase: 'Mecanismos',
      title: 'DNS e o Aperto de Mão TCP',
      objective: 'Traçar passo a passo a tradução de um domínio para IP e a abertura de conexão confiável via TCP.',
      estimatedMinutes: 8,
      prerequisites: ['net-cap-1'],
      sections: [
        {
          id: 'net-2-1',
          heading: 'Do nome legível à conversa confiável',
          essence:
            'Roteadores não entendem nomes como `github.com` — eles só entendem números IP. O **DNS (Domain Name System)** funciona como uma lista telefônica distribuída com cache: traduz o nome para o IP correspondente.\n\nCom o IP em mãos, o navegador precisa garantir que nenhum pacote perdido estrague o arquivo recebido. Para isso, o protocolo **TCP** executa o **Three-Way Handshake** (aperto de mão em 3 passos): `SYN` → `SYN-ACK` → `ACK` antes de enviar o primeiro dado útil.',
          illustration: {
            caption: 'Figura 2.2 — Sequência do Three-Way Handshake TCP antes do envio de dados.',
            svg: `<svg viewBox="0 0 640 190" xmlns="http://www.w3.org/2000/svg" role="img">
  <rect x="70" y="16" width="110" height="32" rx="6" fill="#e0eaff" stroke="#1d4ed8"/>
  <text x="125" y="37" text-anchor="middle" font-size="12" font-weight="700" fill="#1e3a8a">Cliente</text>
  <line x1="125" y1="48" x2="125" y2="175" stroke="#94a3b8" stroke-width="2"/>

  <rect x="460" y="16" width="110" height="32" rx="6" fill="#dcfce7" stroke="#15803d"/>
  <text x="515" y="37" text-anchor="middle" font-size="12" font-weight="700" fill="#14532d">Servidor</text>
  <line x1="515" y1="48" x2="515" y2="175" stroke="#94a3b8" stroke-width="2"/>

  <line x1="130" y1="70" x2="508" y2="95" stroke="#1d4ed8" stroke-width="2"/>
  <text x="320" y="74" text-anchor="middle" font-size="11" font-weight="700" fill="#1d4ed8">1. SYN ("Posso falar? Seq=100")</text>

  <line x1="510" y1="108" x2="132" y2="133" stroke="#15803d" stroke-width="2"/>
  <text x="320" y="112" text-anchor="middle" font-size="11" font-weight="700" fill="#15803d">2. SYN-ACK ("Pode! Ouvi 100, meu Seq=500")</text>

  <line x1="130" y1="146" x2="508" y2="170" stroke="#9a4a24" stroke-width="2"/>
  <text x="320" y="150" text-anchor="middle" font-size="11" font-weight="700" fill="#9a4a24">3. ACK ("Combinado! Ouvi 500")</text>
</svg>`,
          },
          eli5: {
            title: 'Ligação telefônica com confirmação',
            analogy:
              'Antes de ditar a senha do Wi-Fi pelo telefone, você confirma se a outra pessoa está ouvindo:\n1) "Alô, tá me ouvindo?" (SYN)\n2) "Tô sim! E você tá me ouvindo?" (SYN-ACK)\n3) "Tô ouvindo, lá vai!" (ACK). Só depois disso vocês começam a conversa de verdade.',
          },
          technicalExample: {
            title: 'Custo real de latência na abertura',
            language: 'text',
            codeOrCase:
              'Consulta DNS (se sem cache):  ~20 ms\nHandshake TCP (1 ida e volta): ~40 ms\nHandshake TLS (HTTPS):        ~40 ms\n--------------------------------------\nTotal antes do 1º byte HTTP: ~100 ms',
            walkthrough:
              'Por isso conexões modernas reutilizam o mesmo túnel TCP (HTTP Keep-Alive / HTTP/2) em vez de refazer os 3 passos a cada imagem da página.',
          },
          microCheck: {
            question: 'Qual é a diferença de papel entre DNS e TCP?',
            answer:
              'O DNS descobre qual é o endereço IP de um nome de domínio; o TCP cria uma conexão confiável entre cliente e servidor garantindo ordem e retransmissão de pacotes perdidos.',
          },
        },
      ],
      furtherReading: [
        {
          "title": "DNS",
          "author": "MDN Web Docs",
          "url": "https://developer.mozilla.org/en-US/docs/Glossary/DNS",
          "note": "O que é e como funciona a resolução de nomes."
        },
        {
          "title": "RFC 9293 — Transmission Control Protocol",
          "author": "IETF",
          "url": "https://www.rfc-editor.org/rfc/rfc9293",
          "note": "O handshake de três vias na fonte."
        }
      ],
      practice: {
        activeRecall: [
          {
            id: 'n2-ar-1',
            prompt: 'Quais são as 3 mensagens trocadas na abertura de uma conexão TCP?',
            idealAnswer: 'SYN (cliente -> servidor), SYN-ACK (servidor -> cliente) e ACK (cliente -> servidor).',
          },
        ],
        elaboration: [
          {
            id: 'n2-el-1',
            whyQuestion: 'Por que abrir uma nova conexão TCP para cada pequeno arquivo de um site deixaria a navegação muito lenta?',
            feynmanPrompt: 'Explique considerando a distância física.',
            modelAnswer:
              'Porque cada nova conexão exige uma viagem completa de ida e volta (RTT) só para o handshake TCP (além do TLS no HTTPS) antes de transferir qualquer dado útil.',
          },
        ],
        interleavedQuiz: [
          {
            id: 'n2-q-1',
            question: 'Revisão do Cap. 1 + Cap. 2: Por que o TCP precisa existir se o protocolo IP já entrega pacotes até o destino?',
            options: [
              'Porque o IP só traduz nomes de sites.',
              'Porque o IP é "melhor esforço": pacotes podem chegar fora de ordem, duplicados ou se perder, e o TCP corrige isso.',
              'Porque o IP não aceita números.',
              'Porque o TCP substitui cabos de fibra óptica.',
            ],
            correctIndex: 1,
            explanation:
              'O IP apenas roteia pacotes independentes sem garantia; o TCP adiciona numeração, confirmações (ACK) e retransmissão.',
            reviewsPreviousChapter: true,
          },
        ],
      },
    },
    {
      id: 'net-cap-3',
      order: 3,
      phase: 'Aplicação',
      title: 'HTTP, Headers e APIs JSON',
      objective: 'Ler e montar uma requisição HTTP completa com método, caminho, headers, corpo e código de status.',
      estimatedMinutes: 8,
      prerequisites: ['net-cap-2'],
      sections: [
        {
          id: 'net-3-1',
          heading: 'A língua oficial entre cliente e servidor',
          essence:
            'Depois que o túnel TCP está aberto, cliente e servidor finalmente conversam usando **HTTP** (Texto estruturado sobre o túnel).\n\nUma requisição tem 4 partes claras: **Método + Caminho** (`GET /livros`), **Headers** (metadados como formato aceito e autenticação) e **Body** opcional (dados enviados em `POST`/`PUT`).\n\nA resposta volta com um **Status Code** numérico que resume o resultado em 3 dígitos: `2xx` (sucesso), `3xx` (redirecionamento), `4xx` (erro do cliente, ex: `404` não encontrado) e `5xx` (erro interno do servidor).',
          eli5: {
            title: 'O pedido no balcão do restaurante',
            analogy:
              'O método HTTP é o tipo de pedido ("Quero ver o cardápio" = GET, "Quero fazer um pedido novo" = POST). Os Headers são os avisos extras ("Sou alérgico a amendoim / Quero a resposta em JSON"). E o Status Code é a placa que a cozinha devolve: 200 ("Prato pronto!"), 404 ("Esse prato não existe") ou 500 ("O fogão quebrou lá dentro").',
          },
          technicalExample: {
            title: 'Requisição e resposta HTTP/1.1 real',
            language: 'http',
            codeOrCase:
              'POST /api/estudo/revisoes HTTP/1.1\n' +
              'Host: api.codice.local\n' +
              'Content-Type: application/json\n\n' +
              '{ "cardId": "n1-ar-1", "qualidade": "good" }\n\n' +
              '--- Resposta ---\n' +
              'HTTP/1.1 200 OK\n' +
              'Content-Type: application/json\n\n' +
              '{ "proximaRevisaoDias": 3 }',
            walkthrough:
              'O header Content-Type avisa o servidor para interpretar o corpo como JSON. O código 200 OK confirma que a atualização foi processada com sucesso.',
          },
          codeExercises: [
            {
              "id": "net-c-3-1",
              "title": "Lendo a linha de status HTTP",
              "prompt": "Implemente lerStatus(linha), que recebe algo como 'HTTP/1.1 404 Not Found' e devolve { versao, codigo, motivo } (codigo como número; o motivo pode ter espaços), e categoria(codigo), que devolve 'informativo' (1xx), 'sucesso' (2xx), 'redirecionamento' (3xx), 'erro do cliente' (4xx) ou 'erro do servidor' (5xx).",
              "language": "typescript",
              "starterCode": "function lerStatus(linha: string) {\n  // ...\n}\n\nfunction categoria(codigo: number): string {\n  // ...\n}\n",
              "solution": "function lerStatus(linha: string) {\n  const [versao, codigo, ...motivo] = linha.trim().split(' ');\n  return { versao, codigo: Number(codigo), motivo: motivo.join(' ') };\n}\n\nfunction categoria(codigo: number): string {\n  const nomes = ['informativo', 'sucesso', 'redirecionamento', 'erro do cliente', 'erro do servidor'];\n  return nomes[Math.floor(codigo / 100) - 1];\n}\n",
              "tests": [
                {
                  "description": "lê 'HTTP/1.1 404 Not Found'",
                  "code": "assertEqual(lerStatus('HTTP/1.1 404 Not Found'), { versao: 'HTTP/1.1', codigo: 404, motivo: 'Not Found' });"
                },
                {
                  "description": "lê 'HTTP/2 200 OK'",
                  "code": "assertEqual(lerStatus('HTTP/2 200 OK'), { versao: 'HTTP/2', codigo: 200, motivo: 'OK' });"
                },
                {
                  "description": "categorias de 200, 301, 404 e 503",
                  "code": "assertEqual([200, 301, 404, 503].map(categoria), ['sucesso', 'redirecionamento', 'erro do cliente', 'erro do servidor']);"
                }
              ],
              "hint": "split(\" \") separa as partes; o motivo é tudo o que sobra depois do código."
            }
          ],
          microCheck: {
            question: 'Qual família de status HTTP indica que o problema está na requisição enviada pelo cliente (e não em uma falha interna do servidor)?',
            answer:
              'Códigos 4xx (como 400 Bad Request, 401 Unauthorized ou 404 Not Found). Erros internos do servidor usam 5xx.',
          },
        },
      ],
      furtherReading: [
        {
          "title": "An overview of HTTP",
          "author": "MDN Web Docs",
          "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview",
          "note": "Mensagens, métodos e headers com exemplos."
        },
        {
          "title": "RFC 9110 — HTTP Semantics",
          "author": "IETF",
          "url": "https://www.rfc-editor.org/rfc/rfc9110",
          "note": "Referência oficial de status codes."
        }
      ],
      practice: {
        activeRecall: [
          {
            id: 'n3-ar-1',
            prompt: 'Diferencie o significado das famílias de status HTTP 2xx, 4xx e 5xx.',
            idealAnswer:
              '2xx indica sucesso; 4xx indica erro causado pela requisição do cliente (ex: rota inexistente ou falta de permissão); 5xx indica falha no servidor ao processar uma requisição válida.',
          },
        ],
        elaboration: [
          {
            id: 'n3-el-1',
            whyQuestion: 'Por que o header Content-Type é essencial quando enviamos dados no corpo de um POST?',
            feynmanPrompt: 'Explique como se estivesse explicando para alguém que nunca programou.',
            modelAnswer:
              'Porque pela rede tudo chega como uma sequência de bytes; o Content-Type funciona como a etiqueta na caixa avisando se aqueles bytes são texto simples, JSON ou uma imagem.',
          },
        ],
        interleavedQuiz: [
          {
            id: 'n3-q-1',
            question: 'Uma API retorna `401 Unauthorized`. Onde está a causa imediata desse retorno?',
            options: [
              'O servidor caiu por falta de memória.',
              'O cliente não enviou credenciais válidas de autenticação na requisição.',
              'O DNS não encontrou o domínio.',
              'O pacote IP excedeu o TTL.',
            ],
            correctIndex: 1,
            explanation:
              '401 pertence à família 4xx e sinaliza falta ou invalidade de autenticação do cliente.',
          },
        ],
      },
    },
    {
      id: 'net-cap-4',
      order: 4,
      phase: 'Domínio',
      title: 'Latência, Cache e Resiliência',
      objective: 'Entender limites físicos da latência e como cache e retries com backoff protegem sistemas reais.',
      estimatedMinutes: 8,
      prerequisites: ['net-cap-3'],
      concepts: ['Latência', 'Cache'],
      sections: [
        {
          id: 'net-4-1',
          heading: 'A velocidade da luz e a arte de não refazer trabalho',
          essence:
            'Mesmo na melhor fibra óptica do planeta, a luz não ultrapassa ~200.000 km/s no vidro. Uma ida e volta entre São Paulo e Virgínia (EUA) leva no mínimo ~110 ms por pura física.\n\nPara tornar sistemas rápidos e estáveis, engenheiros aplicam duas alavancas centrais:\n- **Cache (`Cache-Control` / CDN):** guardar cópias perto do usuário para responder sem cruzar o oceano nem reconsultar o banco.\n- **Retry com Exponential Backoff + Jitter:** se uma chamada falhar por sobrecarga momentânea, esperar 1s, 2s, 4s (+ atraso aleatório) em vez de bombardear o servidor em pânico.',
          eli5: {
            title: 'A geladeira de casa vs. ir ao mercado',
            analogy:
              'Buscar o mesmo arquivo no servidor distante toda vez é como ir ao supermercado a cada gole de água. O Cache é ter uma garrafa na geladeira de casa. E se o mercado estiver lotado na porta, voltar de 1 em 1 segundo buzinando (retry sem backoff) só piora o engarrafamento; esperar um tempinho crescente deixa a fila andar.',
          },
          technicalExample: {
            title: 'Cabeçalho de Cache HTTP + Cálculo de Backoff',
            language: 'typescript',
            codeOrCase:
              '// Resposta HTTP cacheável por 5 minutos na CDN/navegador\n' +
              'Cache-Control: public, max-age=300\n\n' +
              '// Espera antes de tentar novamente (com jitter aleatório)\n' +
              'const delayMs = Math.min(30_000, 500 * 2 ** tentativa) + Math.random() * 250;',
            walkthrough:
              'Multiplicar por 2^tentativa espaça as tentativas e o jitter aleatório evita que milhares de clientes tentem reconectar no exato mesmo milissegundo (thundering herd).',
          },
          codeExercises: [
            {
              "id": "net-c-4-1",
              "title": "Retry com backoff exponencial",
              "prompt": "Implemente atrasoMs(tentativa, aleatorio) = mínimo entre 30.000 e 500 × 2^tentativa, mais aleatorio() × 250 de jitter (aleatorio é uma função como Math.random, recebida por parâmetro para poder ser testada). Implemente também deveTentarDeNovo(status): true para 429 e para qualquer 5xx; false para o resto.",
              "language": "typescript",
              "starterCode": "function atrasoMs(tentativa: number, aleatorio: () => number = Math.random): number {\n  // ...\n}\n\nfunction deveTentarDeNovo(status: number): boolean {\n  // ...\n}\n",
              "solution": "function atrasoMs(tentativa: number, aleatorio: () => number = Math.random): number {\n  return Math.min(30_000, 500 * 2 ** tentativa) + aleatorio() * 250;\n}\n\nfunction deveTentarDeNovo(status: number): boolean {\n  return status === 429 || (status >= 500 && status <= 599);\n}\n",
              "tests": [
                {
                  "description": "sem jitter: 500, 1000, 4000 ms",
                  "code": "const zero = () => 0;\nassertEqual([0, 1, 3].map((t) => atrasoMs(t, zero)), [500, 1000, 4000]);"
                },
                {
                  "description": "o teto de 30 s vale a partir da 6ª tentativa",
                  "code": "assertEqual(atrasoMs(6, () => 0), 30_000);\nassertEqual(atrasoMs(20, () => 0), 30_000);"
                },
                {
                  "description": "o jitter soma até 250 ms",
                  "code": "assertEqual(atrasoMs(0, () => 1), 750);"
                },
                {
                  "description": "repete em 429 e 503; não repete em 400 e 404",
                  "code": "assertEqual([429, 503, 400, 404].map(deveTentarDeNovo), [true, true, false, false]);"
                }
              ],
              "hint": "Math.min faz o teto. 2 ** n é potência em JavaScript."
            }
          ],
          microCheck: {
            question: 'Por que adicionamos "jitter" (um atraso aleatório) ao retry com backoff exponencial?',
            answer:
              'Para evitar que todos os clientes que falharam juntos tentem reconectar exatamente no mesmo instante e derrubem o servidor novamente.',
          },
        },
      ],
      furtherReading: [
        {
          "title": "HTTP caching",
          "author": "MDN Web Docs",
          "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching",
          "note": "Cache-Control, validação e boas práticas."
        },
        {
          "title": "Latency",
          "author": "MDN Web Docs",
          "url": "https://developer.mozilla.org/en-US/docs/Glossary/Latency",
          "note": "Definição e fatores que aumentam a latência."
        }
      ],
      practice: {
        activeRecall: [
          {
            id: 'n4-ar-1',
            prompt: 'O que define o limite mínimo de latência entre duas cidades e qual estratégia reduz o impacto desse limite para dados repetidos?',
            idealAnswer:
              'A distância física e a velocidade da luz na fibra óptica definem o piso de latência; usar Cache (no navegador ou CDN próxima ao usuário) evita a viagem repetida até a origem.',
          },
        ],
        elaboration: [
          {
            id: 'n4-el-1',
            whyQuestion: 'Por que um sistema sem backoff nos retries pode transformar um pequeno soluço do servidor em uma queda total?',
            feynmanPrompt: 'Explique com suas palavras.',
            modelAnswer:
              'Porque quando o servidor fica lento, os clientes começam a reenviar pedidos imediatamente em loop, multiplicando o tráfego justo no momento em que o servidor tem menos capacidade para responder.',
          },
        ],
        interleavedQuiz: [
          {
            id: 'n4-q-1',
            question: 'Revisão geral: Em qual ordem os protocolos atuam quando você acessa `https://api.exemplo.com/dados` pela primeira vez?',
            options: [
              'HTTP -> TCP -> DNS -> IP',
              'DNS (acha o IP) -> TCP/TLS (abre túnel confiável) -> HTTP (envia GET /dados)',
              'TCP -> HTTP -> DNS -> IP',
              'Cache -> IP -> HTTP -> DNS',
            ],
            correctIndex: 1,
            explanation:
              'Primeiro o DNS resolve o nome em IP, depois TCP (+ TLS) estabelece a conexão confiável sobre IP, e então a requisição HTTP trafega pelo túnel.',
            reviewsPreviousChapter: true,
          },
        ],
      },
    },
  ],
  references: [
    {
      "title": "High Performance Browser Networking",
      "author": "Ilya Grigorik, O'Reilly (gratuito online)",
      "url": "https://hpbn.co/",
      "note": "TCP, TLS, HTTP e latência explicados em profundidade."
    },
    {
      "title": "An overview of HTTP",
      "author": "MDN Web Docs",
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview",
      "note": "Introdução clara a requisições, respostas e headers."
    },
    {
      "title": "RFC 9110 — HTTP Semantics",
      "author": "IETF",
      "url": "https://www.rfc-editor.org/rfc/rfc9110",
      "note": "A especificação oficial de métodos, status codes e headers."
    },
    {
      "title": "RFC 9293 — Transmission Control Protocol",
      "author": "IETF",
      "url": "https://www.rfc-editor.org/rfc/rfc9293",
      "note": "A especificação atual do TCP, incluindo o handshake."
    }
  ],
};
