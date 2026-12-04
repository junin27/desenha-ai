# Spec Delta

## Purpose

Deixar o visitante escolher quanto tempo tem para desenhar em cada rodada, inclusive sem limite, sem que a escolha mude a justiça do ranking.

## ADDED Requirements

### Requirement: Escolha da duração na tela do apelido
A tela do apelido SHALL mostrar a escolha da duração da rodada:
- atalhos "10 s", "20 s", "30 s", "60 s" e "Ilimitado";
- um campo numérico de segundos.

A duração escolhida SHALL valer para as 3 rodadas da partida. Sem escolha salva, a duração SHALL ser 20 s.

#### Scenario: Padrão de 20 s
- **WHEN** a tela do apelido abre num navegador sem escolha salva
- **THEN** o atalho "20 s" aparece marcado e o campo mostra 20

#### Scenario: Atalho escolhido
- **WHEN** o visitante toca em "60 s" e começa a partida
- **THEN** as 3 rodadas da partida têm 60 s de desenho

### Requirement: Duração livre entre 5 e 300 segundos
O campo SHALL aceitar inteiros de 5 a 300. Um valor fora desse intervalo, vazio ou não inteiro SHALL deixar "Começar partida" desabilitado e mostrar "Escolha de 5 a 300 segundos".

#### Scenario: Valor livre válido
- **WHEN** o visitante digita 45 no campo
- **THEN** nenhum atalho fica marcado e a partida começa com 45 s por rodada

#### Scenario: Valor fora do intervalo
- **WHEN** o visitante digita 3 no campo
- **THEN** "Começar partida" fica desabilitado e aparece "Escolha de 5 a 300 segundos"

### Requirement: Duração ilimitada
Com "Ilimitado":
- a etapa `desenhando` SHALL NOT terminar por tempo; ela termina pelo botão "Pronto!" ou pela vitória antecipada;
- a rodada sem nenhum traço SHALL NOT ser encerrada sozinha;
- o relógio da tela de desenho SHALL mostrar os segundos decorridos desde o primeiro traço, em vez dos restantes.

#### Scenario: Sem tempo esgotado
- **WHEN** a duração é "Ilimitado" e se passam 400 s de desenho sem vitória antecipada
- **THEN** a rodada continua em `desenhando`

#### Scenario: Relógio crescente
- **WHEN** a duração é "Ilimitado" e o primeiro traço foi há 12 s
- **THEN** o relógio mostra 12

### Requirement: Duração lembrada no navegador
A última duração escolhida SHALL ficar salva no navegador do estande e voltar marcada na próxima vez que a tela do apelido abrir, inclusive "Ilimitado". Um valor salvo inválido SHALL ser trocado por 20 s.

#### Scenario: Recarregar a página
- **WHEN** a duração 30 s foi usada e a página é recarregada
- **THEN** a tela do apelido abre com "30 s" marcado

#### Scenario: Valor salvo corrompido
- **WHEN** o valor salvo é "abc"
- **THEN** a tela do apelido abre com 20 s
