# Checklist do evento (30/11/2026)

O que **não dá para conferir por programa**. O que dá está em `Conferir Desenha Aí.bat`: rode-o por último e só abra o estande com "Pronto para o evento".

## Na véspera (29/11), com internet

- [ ] `scripts/preparar_demo.py` rodou com o GGUF do Zé destilado (sem ele a demo fica em modo ensaio e o Zé não tem fine-tuning).
- [ ] Voz pt-BR instalada: Configurações → Hora e idioma → Fala → Adicionar vozes → Português (Brasil) → **Microsoft Maria**. Sem ela o jogo funciona, só que mudo.
- [ ] Políticas do navegador do quiosque: `ml/.venv/Scripts/python scripts/politicas_do_quiosque.py` (grava no HKCU do usuário do Windows: desliga as ferramentas do desenvolvedor, bloqueia downloads e impressão e deixa o navegador só no endereço do jogo). Não pede administrador. Feche e abra o navegador depois, porque ele só lê as políticas ao abrir. Sem elas o `Iniciar Desenha Aí.bat` recusa abrir o quiosque e diz qual script rodar (ele confere só o navegador que vai abrir, Chrome ou Edge).
- [ ] Ensaio completo: uma partida inteira de 3 rodadas, com o painel técnico (F2) aberto, e a comparação base × destilado.
- [ ] Banner e pitch impressos ou no celular (`docs/banner.md`, `docs/pitch.md`).

## No estande, antes de abrir

- [ ] **Carregador** ligado na tomada e notebook em "Alto desempenho" (a CPU precisa de fôlego para o Zé).
- [ ] **Wi-Fi desligado** durante o teste: a demo tem de funcionar sem rede.
- [ ] **Brilho** no máximo e **escala da tela em 100%** (Configurações → Sistema → Tela). Com outra escala o canvas muda de tamanho.
- [ ] **Mouse e caneta** funcionando (se houver mesa digitalizadora, desenhe uma rodada de teste).
- [ ] **Som** do notebook ligado e no volume do ambiente; o Zé fala a cada veredito.
- [ ] **Portas 8080 e 8081 livres**: serviços como Apache/XAMPP/EDB PEM usam a 8080 (no ensaio, um `httpd.exe` do EDB PEM ocupava). Pare o serviço antes (`services.msc`); o `Conferir Desenha Aí.bat` avisa se a porta estiver tomada.
- [ ] **Outros programas fechados** (navegador pessoal, Teams, Spotify): o Qwen3 base só sobe com memória sobrando.
- [ ] `Conferir Desenha Aí.bat` terminou com **Pronto para o evento**.
- [ ] `Iniciar Desenha Aí.bat` aberto, jogo em tela cheia. Fechar o navegador (pelo X, por exemplo) encerra os servidores e a janela do lançador junto: não precisa de Ctrl+C.
- [ ] **Placar zerado**: na tela de início, Ctrl+Shift+Z.
- [ ] **Nunca deixe o estande sozinho destravado**: ao sair de perto, **Win+L**. O jogo abre em modo quiosque (F11 e Esc não saem da tela cheia), mas pelo teclado ainda dá para fechar a janela (Alt+F4) ou abrir as ferramentas do navegador e mexer no placar.

## Plano B (se algo falhar na hora)

- [ ] **Zé não respondeu:** o jogo continua sozinho com a **reserva** (charadas e narrações prontas). Pode seguir a partida e consertar depois.
- [ ] **Jogo travou:** F5 recarrega; o placar fica guardado no perfil da demo.
- [ ] **Servidor caiu:** feche a janela do terminal, abra `Iniciar Desenha Aí.bat` de novo (leva ~1 min).
- [ ] **Sem som:** a narração aparece escrita na tela do mesmo jeito.

## Depois do evento

- [ ] `ml/.venv/Scripts/python scripts/politicas_do_quiosque.py --remover` apaga só as políticas que o script gravou; as outras configurações do Chrome e do Edge não mudam. Depois, feche e abra o navegador.
