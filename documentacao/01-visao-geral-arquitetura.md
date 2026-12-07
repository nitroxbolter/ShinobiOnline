# Visão Geral da Arquitetura do StickManFight (Shinobi Online)

O **StickManFight** (comercialmente estruturado como **Shinobi Online**) é um jogo web imersivo de ação, RPG e combate ninja em estilo arcade 2D, combinando mecânicas de beat 'em up, progressão de perfil de jogador, sistemas de itens procedurais com afixos, árvore de elementos e ciclos de combate dinâmicos em tempo real.

---

## 1. Visão Geral do Sistema e Arquitetura

A arquitetura do projeto é dividida em duas camadas principais: um **Servidor em Node.js puro** (sem frameworks pesados como Express) que gerencia persistência de contas e personagens no MySQL/MariaDB, sessões seguras com cookies httpOnly, simulação determinística de partidas e regras de API; e uma **Camada de Cliente baseada em módulos vanilla JavaScript**, canvas HTML5 acelerado, áudio sintetizado via Web Audio API e interface de usuário modular.

```
┌────────────────────────────────────────────────────────┐
│                        CLIENTE                         │
│  (HTML5 Canvas, RPG UI, Save System, Audio, Game Loop) │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP JSON / Cookies (POST/GET)
                            ▼
┌────────────────────────────────────────────────────────┐
│                        SERVIDOR                        │
│            (Node.js http.createServer / API)           │
├──────────────────────────┬─────────────────────────────┤
│      profile.js          │          combat.js          │
│ (Gerencia XP, Nível,     │  (Simulação de Arena 60fps, │
│  Inventário, Equipamentos,│  Ondas, IA de Inimigos e   │
│  Atributos de Combate)   │   Resolução de Golpes)      │
└──────────────────────────┴─────────────────────────────┘
                            │ Persistência Segura
                            ▼
                  [MariaDB: banco shinobi]
```

---

## 2. Componentes do Servidor

O backend reside na raiz e na pasta `server/`, estruturado nos seguintes módulos:

- **`server.js`**: Ponto de entrada HTTP do servidor Node.js. Configurado na porta padrão `3000` (customizável via variável de ambiente `PORT` ou `HOST`), gerencia cabeçalhos de segurança estritos (`X-Content-Type-Options: nosniff`, `Cache-Control: no-cache`), roteamento de arquivos estáticos da pasta `public/` e despacho de rotas para a API de jogo.
- **`server/api.js`**: Núcleo de atendimento da API REST e gerenciamento de sessões. Implementa:
  - Sistema de sessões baseado em cookies seguros (`shinobi_profile`, `HttpOnly`, `SameSite=Strict`).
  - Persistência assíncrona de perfis completos no banco, com gravações agrupadas por personagem e confirmação antes da resposta da API. Consulte [contas e banco](10-contas-banco.md).
  - Loop de simulação em segundo plano (`setInterval` a 60 ticks por segundo) que atualiza as partidas ativas (`run`) e limpa sessões inativas após 15 minutos.
  - Endpoints de catálogo de desenvolvimento (`/api/dev/catalog`), consulta de perfil (`/api/profile`), ações de perfil (`/api/profile/action`), início de partidas (`/api/run/start`), envio de comandos de input em tempo real (`/api/run/input`) e encerramento de partidas (`/api/run/stop`).
- **`server/profile.js`**: Gerencia o estado completo do ninja do jogador. Controla a experiência (`xp`), subidas de nível (`level`), ganho de moedas (`coins`), progressão de atributos de melhoria de base (Força, Defesa, Vitalidade, Esquiva, Crítico, Velocidade de Ataque), desbloqueio de áreas e dificuldades da campanha, gestão do inventário de até 30 itens (`inventory`), equipamentos em 9 slots (`equipment`), poções e suprimentos (`supplies`), além do cálculo dinâmico de atributos de combate somando bônus de nível, atributos investidos e estatísticas dos itens equipados.
- **`server/combat.js`**: Motor autoritativo de simulação de combate de arena. Gerencia o posicionamento em 2D, física de salto e gravidade, detecção de colisões de golpes corporais e projéteis de jutsus, inteligência artificial de patrulhas e chefes, controle de ondas de inimigos (incluindo levas laterais na dificuldade Hardcore) e geração de recompensas de XP, moedas e itens com afixos e raridades.

---

## 3. Componentes do Cliente

A interface e a renderização gráfica rodam diretamente no navegador, alimentadas pelos módulos em `public/`:

- **`public/js/arena/game.js`**: Motor principal do cliente. Gerencia o loop de renderização do canvas em 60 FPS, sincronização com o estado do servidor, entrada do teclado e controles touch de toque na tela, renderização de partículas, efeitos flutuantes de dano e barra de atalhos de jutsus.
- **`public/js/catalogos/rpg-config.js`**: Arquivo central de configuração de balanceamento do jogo. Contém os limites de nível, mapas da campanha (`forest`, `mountain`, `bridge`, `akatsuki`, `sound`, `mist`, `orochimaru`, `tree`), tabela de dificuldades, configurações de chakra e fórmulas de desbloqueio de áreas.
- **`public/js/catalogos/item-database.js`**: Banco de dados de itens e equipamentos. Define os 5 níveis de raridade (Comum, Incomum, Raro, Épico, Lendário), famílias de armas, armaduras, calças, botas, capacetes, luvas, costas, acessórios e pergaminhos, além do sistema de afixos geradores de bônus (`do Vigor`, `da Guarda`, `da Presa`, `do Foco`).
- **`public/js/catalogos/elements.js`**: Define os 5 elementos fundamentais do universo shinobi (Água/Suiton, Fogo/Katon, Vento/Fūton, Raio/Raiton, Terra/Doton), suas 4 técnicas progressivas por elemento, custos de chakra, recargas e efeitos especiais.
- **`public/js/catalogos/enemy-catalog.js` & `public/js/arena/enemy-frames.js`**: Catálogo de monstros, lacaios e chefes de campanha, detalhando suas caixas de colisão, velocidades, alcances de ataque, pontos de impacto e animações.
- **`public/js/arena/ninja-doll.js`**: Sistema modular de renderização do boneco do ninja e seus equipamentos customizáveis em camadas (cabelo, tom de pele, camisa, colete, calças, botas, capacete, luvas, arma e capa).
- **`public/js/arena/game-audio.js`**: Sintetizador procedural baseado na Web Audio API e reprodução em loop de trilha MP3 via elemento de áudio ligado à Web Audio API, gerando efeitos sonoros dinâmicos para saltos, golpes, jutsus e telas de vitória/derrota.
- **`public/js/interface/rpg-ui.js` & `public/js/interface/dev-ui.js`**: Gerenciamento de telas de interface de usuário, painéis de gerenciamento de inventário, loja, árvore de jutsus, e painel de desenvolvimento/inspeção de entidades.

---

## 4. Fluxo de Execução e Comunicação Cliente-Servidor

1. **Autenticação e Sessão**: Ao carregar a página pela primeira vez (`/`), o cliente exibe login e cadastro. Após autenticação, recebe um cookie HttpOnly (`shinobi_account`); o servidor recupera do banco o personagem selecionado. Uma conta pode ter até seis personagens independentes.
2. **Preparação no Hub**: Na interface principal (`rpg-ui.js`), o jogador distribui pontos de atributos, equipa itens do inventário, seleciona jutsus para a barra de atalhos e escolhe a área e dificuldade da campanha.
3. **Início da Partida**: O cliente chama `/api/run/start`. O servidor instancia um motor de combate (`createRun`) isolado na sessão, gerando os inimigos da primeira sala e retornando o snapshot inicial do mundo.
4. **Loop de Jogo em Tempo Real**:
   - A cada frame (60 FPS), o cliente envia suas teclas pressionadas e ações via `/api/run/input`.
   - O servidor avança a física e IA (`engine.tick(dt)`), processando colisões, cálculo de dano, uso de chakra e regeneração.
   - O servidor responde com o snapshot atualizado (`world`), permitindo que o cliente renderize animações fluidas.
5. **Conclusão e Recompensas**: Quando todas as salas do mapa são limpas, o servidor calcula as recompensas totais de XP e moedas, concede os bônus ao perfil do jogador e desbloqueia novas dificuldades ou mapas conforme as regras de progressão.
