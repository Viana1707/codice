---
name: gerar-livro
description: Transforma qualquer tema enviado pelo usuário em um livro interativo e imprimível do Códice em src/books/generated/<slug>.json, aplicando ciência cognitiva (roadmap progressivo, analogia nível criança, exemplo técnico, diagrama SVG e caderno de prática).
---

# Gerar Livro para o Códice

Sempre que o usuário pedir para estudar ou gerar um material sobre um tema neste workspace (`D:\learn_system`):

1. **Estruture como Roadmap Progressivo (Sweller):**
   - Cubra o tema do zero ao domínio em 4 a 6 capítulos distribuídos pelas fases `Fundamentos`, `Mecanismos`, `Aplicação` e `Domínio`.
   - Sem conversa fiada: cada capítulo deve ter um `objective` claro e seções curtas (~150–300 palavras por página).

2. **Construa cada Seção com Codificação Dupla e Dual-Lens:**
   - `essence`: explicação direta e rigorosa.
   - `illustration`: inclua um diagrama `<svg viewBox="0 0 640 200" ...>` limpo e didático (sem `<script>` ou handlers inline) em pelo menos 1 seção por capítulo.
   - `eli5`: analogia cotidiana ("como se fosse para uma criança") que conecte o conceito novo a algo familiar.
   - `technicalExample`: código real, caso arquitetural ou exemplo numérico resolvido passo a passo (`walkthrough`).
   - `microCheck`: pergunta curta anti-skimming e resposta-chave para calibrar a compreensão antes de virar a página.
   - `concepts`: array com 2 a 4 nomes curtos de conceitos atômicos (ex: `["RAG", "Embeddings", "Busca Híbrida"]`) para conectar o conteúdo no Grafo do Obsidian. Trechos em **negrito** só viram conceito se começarem com maiúscula (ou forem um apelido conhecido do exportador); use `concepts` para tudo que deve aparecer no grafo.

3. **Feche cada Capítulo com Prática Baseada em Evidência (Dunlosky et al., 2013):**
   - `activeRecall`: 1 a 3 perguntas abertas para responder sem olhar o texto.
   - `elaboration`: pergunta de "Por quê?" (`whyQuestion`) + desafio Feynman (`feynmanPrompt`).
   - `interleavedQuiz`: questões de múltipla escolha com explicação; do capítulo 2 em diante, inclua pelo menos 1 questão com `reviewsPreviousChapter: true`.

4. **Onde salvar e validar:**
   - Salve o JSON respeitando exatamente a interface `Book` de `src/types/book.ts` em `src/books/generated/<slug>.json`.
   - O arquivo será carregado automaticamente em `src/books/index.ts` via `import.meta.glob('./generated/*.json')`.
   - Execute `npm.cmd test` e `npm.cmd run build` para confirmar que o livro passou no `validateBook` e o app compila sem erros.
