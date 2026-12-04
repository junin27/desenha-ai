## Why

A revisão de qualidade e segurança de 04/12/2026 (`docs/revisao-de-codigo-2026-12-04/`; Mantis, Ponytail e untangle) achou quatro problemas para corrigir antes do estande:

- O visitante consegue mandar ordens ao Zé pelos marcadores do modelo, e a resposta vai à tela e à voz sem filtro.
- Um apelido ofensivo fica o dia todo no ranking.
- O `.gitignore` ignora uma pasta de código.
- O navegador do estande sai da tela cheia com F11 e mostra a área de trabalho do notebook.

O que o público vê e ouve sem filtro é o risco mais visível no evento.

## What Changes

- **Pergunte ao Zé, entrada:** a pergunta perde as sequências `<|` e `|>` e as tags `<think>` e `</think>` antes de entrar no prompt, nas duas linguagens (`entradaPergunta` e `entrada_pergunta`), com casos novos em `contratos/conversa.json`.
- **Pergunte ao Zé, saída:** a fala ao vivo e a resposta final do Zé passam pela mesma lista de bloqueio das perguntas.
  - Se a resposta tiver palavra bloqueada, a tela troca o texto pela resposta-modelo de bloqueio, e a voz não lê o texto do modelo.
  - Assim que a fala ao vivo tiver palavra bloqueada, ela some da tela.
- **Apelido:** caracteres invisíveis (categoria Unicode `Cf`: espaço de largura zero, inversão de direção etc.) saem do apelido, nas duas linguagens, com casos no contrato `contratos/regras.json`. Um apelido com palavra da lista de bloqueio é recusado antes da partida começar, com a mensagem "Esse apelido não vale, sô! Escolha outro.".
- **Navegador do estande:** abre com `--kiosk`, além de `--app` e do perfil próprio, para F11 e Esc não saírem da tela cheia.
- **`.gitignore`:** as regras `demo/` e `modelos/` passam a valer só na raiz (`/demo/` e `/modelos/`). O código em `ml/src/desenha_ml/demo/` volta a ser rastreado para arquivos novos.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `pontuacao-e-placar`: "Nome no placar" passa a remover caracteres invisíveis; novo requisito recusa apelido com palavra da lista de bloqueio.
- `pergunte-ao-ze` (da change `bancada-do-ze`, ainda não arquivada): novos requisitos para a pergunta sem marcadores do modelo e para a resposta ofensiva que não chega ao público.
- `inicializacao-da-demo` (da change `demo-offline`, ainda não arquivada): novo requisito para o navegador em modo quiosque.

## Fora do escopo

- **Desligar o DevTools por política do Chrome** (`DeveloperToolsAvailability`): isso muda o registro do Windows e vale para o Chrome pessoal do notebook, não só para o perfil do estande. Fica como item do checklist do estande: travar a tela com Win+L ao sair de perto (ver design D4).
- **Os outros 12 achados da revisão**, de qualidade e manutenção: botão ativo enquanto o Zé responde, câmera que pode ficar ligada, métricas lidas duas vezes, configurações espalhadas, CSS acima de 500 linhas, duplicações da vitrine e dos notebooks, testes que nunca rodam e código morto. Ficam para changes próprias.
- **Ampliar a lista de bloqueio.** A lista continua curta e conservadora (D4 da `bancada-do-ze`); esta change só a aplica em mais lugares.
- **Filtrar as charadas e os vereditos do Zé.** Esses textos não carregam nada que o visitante digitou; só a conversa livre carrega.
- **Retreinar o Zé.** A limpeza da pergunta acontece antes do prompt e não muda o formato de treino.

Disciplina: **Small Language Models**, pela segurança da conversa com o SLM: injeção de prompt e filtro da saída.

## Impact

- **App:** `app/src/domain/ze/conversa.ts` (`entradaPergunta`), `app/src/domain/ze/bloqueio.ts` (função de bloqueio para qualquer texto), `app/src/application/conversa-com-o-ze.ts` (fala ao vivo e resposta), `app/src/domain/rodada/pontuacao.ts` (`limparNome`), `app/src/domain/rodada/erros.ts` (código `nome_bloqueado`), `app/src/application/partida.ts` (`comecar`) e `app/src/presentation/telas/tela-inicio.ts` (mensagem).
- **Python:** `ml/src/desenha_ml/conversa.py` (`entrada_pergunta`), `ml/src/desenha_ml/pontuacao.py` (`limpar_nome`), os geradores de contrato e `ml/src/desenha_ml/demo/navegador.py`.
- **Contratos:** `contratos/conversa.json` e `contratos/regras.json` regenerados.
- **Repositório:** `.gitignore`.
- **Dependências:** nenhuma nova.
