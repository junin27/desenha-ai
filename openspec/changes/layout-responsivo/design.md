## Context

Auditoria de 02/12/2026 (proposal.md). `app/src/estilo.css` (1540 linhas), `presentation/vitrine/*.css` e `ze/ze.css` usam grades de 2 a 3 colunas (`.tela-inicio`, `.tela-desenho` com `auto auto 1fr`, `.resultado`, `.tela-placar`) e a abertura posiciona tudo em porcentagem (`left: 48.5%`, `top: 70%`) sobre uma cena de proporção 16:9. `html, body` têm `overflow: hidden`. Não existe `@media` de largura.

## Goals / Non-Goals

**Goals:** jogo jogável e bonito em 375×812 e 768×1024; alvos de toque ≥ 44 px; telas largas idênticas.
**Non-Goals:** ver "Fora do escopo" em proposal.md.

## Decisions

**D1. Um ponto de quebra: `max-width: 900px`.** Cobre o celular (375) e o tablet em pé (768) com a mesma regra de coluna única; 1280×600 e acima ficam como estão. Constante nomeada `LARGURA_MAXIMA_DA_FAIXA_ESTREITA` num comentário e em um teste, pois CSS não tem constante (a custom property não vale dentro de `@media`). *Descartado:* dois pontos de quebra (600 e 900): o tablet em 768 também não cabe nas 3 colunas do desenho (quadro 577 + paleta), então teria a mesma regra do celular; um ponto só é mais simples. *Descartado:* `aspect-ratio < 1`: um monitor girado ou janela estreita no desktop também cairia aqui, o que é desejável, mas a medida em px é mais fácil de testar e prever.

**D2. Rolagem vertical só na faixa estreita e só em apelido, veredito e placar (decisão a confirmar com o usuário).** O CLAUDE.md e a spec do jogo-web pedem "sem rolagem" em 1366×768 e 1920×1080; esses tamanhos não mudam. Em 375×812, apelido (campo + 3 apelidos + modo + 2 botões + "Pergunte ao Zé" com 3 perguntas prontas e campo) soma mais de 812 px em coluna única; encolher tudo para caber violaria o alvo de 44 px. Então nessas 3 telas o `.tela` ganha `overflow-y: auto` na faixa estreita. A abertura continua sem rolagem (cabe com 2 desenhos). **Revisado na implementação:** o desenho também rola, mas só o painel de cores e os palpites ficam abaixo da primeira tela: relógio, modo, palavra, charada, quadro e Limpar/Pronto! cabem em 812 px acima da barra do rodapé. Com paleta de 44 px por cor (3 fileiras) não havia como caber tudo sem rolagem. *Descartado:* esconder o "Pergunte ao Zé" no celular (perde funcionalidade que o usuário quis); *descartado:* rolagem global (tira o ar de jogo e conflita com o gesto da vitrine).

**D3. Abertura em fluxo no lugar de porcentagem, só na faixa estreita.** Dentro da `@media`, `.acoes-da-abertura`, o título, o Zé e o crédito passam de `position: absolute` em % para uma coluna flex centralizada (`flex-direction: column`), com `translate: none`; o título quebra em duas linhas ("DESENHA AÍ," / "SÔ!") com `font-size: clamp(40px, 12vw, 56px)` (437 px a 56 px passa a ~210 px); o Zé a 96 px sem o balão em cima (o balão vira uma linha abaixo dele); `.desenho-da-abertura.posicao-3` fica `display: none` (restam sol e peixe). O crédito vem por último no fluxo, nunca sob os botões do canto, que ocupam uma faixa fixa de 44 px no rodapé. A animação de entrada em GSAP (`entrada-da-abertura.ts`) anima escala e opacidade, não posição em %; conferir na tarefa 3.4 que ela não fixa `left/top`. *Risco:* se animar `x/y`, a tarefa 3.4 ajusta a animação só na faixa estreita (via `matchMedia`).

**D4. Como testar CSS no vitest.** O happy-dom não calcula layout, então um teste de geometria direto não funciona. Duas camadas: (1) teste unitário que lê o CSS (arquivo) e prova que existem as regras da `@media (max-width: 900px)` para cada seletor da lista da spec e que os `min-width/min-height` dos alvos são ≥ 44 px (falha antes do CSS existir); (2) conferência de geometria real em navegador headless: estender `scripts/capturar_telas.mjs` (que já usa o Edge) para medir `getBoundingClientRect` em 375×812, 768×1024 e nas 3 telas largas e reprovar fora da tela. O resultado da (2) vira o `docs/capturas/` desta change. *Descartado:* Playwright como dependência nova (precisa de OK do usuário e de download).

**D5. Alvos de toque sem mudar o desenho.** Espessuras (34 px) e cores (26 px) ganham área clicável de 44 px por `padding` ou pseudo-elemento `::before` com `inset: -9px`, mantendo o visual, na faixa estreita ou `pointer: coarse`. Na faixa estreita a paleta de 4 colunas × 26 px vira faixa horizontal de 44 px por cor com rolagem horizontal contida (`overflow-x: auto`), só dentro da paleta. "Voz do Zé" e "Bastidores" sobem de 40 para 44 px em todos os tamanhos (4 px a mais; a spec exige nos três tamanhos largos).

**D3b. Item estático pinta abaixo do SVG absoluto (achado nas capturas).** Ao trocar `position: absolute` por `static`, o crédito da licença ficou coberto pelo SVG da mancha (que é absoluto e, por isso, pinta por cima de item não posicionado; só os itens animados pelo GSAP, com `transform`, escapavam). A solução é `position: relative; inset: auto; z-index: 3` em título, botões, Zé e crédito (o `inset: auto` anula os `left/top` em % herdados). `scripts/medir_layout.mjs` passou a reprovar crédito coberto (`elementFromPoint`).

**D3c. `<main id="jogo">` tem 29 px de padding lateral em 375 px**, o que deixava 317 px para o jogo e fazia o quadro (100vw − 32) passar da coluna. Na faixa estreita o padding é 12 px e o quadro usa `min(100%, 460px)` (porcentagem da coluna, não da janela).

**D6. Sem nova dependência.** Só CSS, mais uma classe/atributo se preciso. A arquitetura hexagonal não muda (só `presentation/`).

## Risks / Trade-offs

- A vitrine de 11 capítulos em celular fica como está (fora do escopo): quem tocar em "Ver tutorial" no celular vê o layout largo. Mitigação: registrar como follow-up; avisar o usuário.
- Mexer em `estilo.css` (1540 linhas, acima do limite de 300) piora o arquivo grande; a regra do projeto diz sinalizar. Mitigação: o CSS novo vai num arquivo próprio, `app/src/presentation/layout-estreito.css`, importado por último.
- Não medi o contraste, a ordem de foco nem o modo mão; esta change não os cobre.
- O navegador embutido do app roda animações a poucos fps: transições (abertura, portal do apelido) precisam ser vistas no Chrome do usuário.
