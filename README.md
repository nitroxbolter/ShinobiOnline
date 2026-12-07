# Shinobi Online

Jogo de plataforma 2D com interface em HTML5 Canvas. O servidor Node.js executa a simulação da arena e valida o progresso, as compras e as habilidades. O navegador envia os controles e desenha o estado recebido.

## Executar localmente

Requer Node.js 18 ou mais recente.

No Windows, clique em `Servidor Shinobi Corrigido.exe` na pasta do projeto para iniciar o servidor e abrir o jogo no navegador. Clique no mesmo executável novamente para encerrar o servidor que ele iniciou. Se outra instância do Shinobi já estiver respondendo na porta 3000, o iniciador apenas abre o jogo; encerre essa instância pelo processo que a iniciou. O Node.js precisa estar instalado e disponível no `PATH`. Ligue também o MySQL/MariaDB no XAMPP; a conexão privada fica em `database.local.json`. Ao instalar em outro computador, execute `npm ci` para instalar o driver do banco.

```bash
npm start
```

Abra `http://localhost:3000`. Também é possível definir a porta usada pelo host:

```bash
PORT=8080 npm start
```

## Controles

- `A` / `D` ou `←` / `→`: andar.
- `W`, `↑` ou `Espaço`: pular.
- `S` ou `↓`: agachar.
- `L`: ataque básico. Um toque executa a sequência de soco, chute e soco.
- `1` a `4`: jutsus equipados no Grimório Elemental.
- `Q`: usa uma Poção de Vida e recupera até 35% da vida máxima.

As magias também respondem ao clique e ao teclado numérico. A recarga individual começa ao ativar cada magia e aparece no slot. Durante a execução, outras ações de ataque aguardam a recuperação. O custo de chakra varia por técnica e aparece no grimório. A barra de vida do jogador aparece no painel inferior, acima dos slots.

## Campanha

A campanha começa no País do Fogo. Em **Iniciar mapa**, selecione uma das dez fases da Aldeia da Folha. Cada fase contém salas de combate: após vencer uma sala intermediária, siga a seta para a direita e atravesse a saída para a próxima. O cenário escurece e retorna com os inimigos da nova sala. Na última sala, a fase termina assim que todos os inimigos, incluindo o chefe quando houver, são derrotados, sem seta nem travessia. Derrote Danzō no Fácil para abrir os caminhos até outros territórios. Cada travessia tem dez batalhas e libera o cartão do destino ao ser concluída no Fácil. O servidor salva cada fase vencida e registra o progresso por dificuldade.

As rotas da Folha levam à Areia, Chuva, Grama e Grande Ponte Naruto. Para entrar na Quarta Guerra, chegue à Nuvem e conclua também os esconderijos de Orochimaru, da Akatsuki e de Pain. A vitória sobre Kaguya abre a travessia para a Dimensão Ōtsutsuki.

O Ninja usa os quadros em `public/assets/personagem/`. Cabelo e equipamentos são desenhados em camadas sobre os quadros do corpo com a mesma orientação do personagem.

A trilha Shippuden, fornecida pelo usuário, começa após a primeira interação e toca em repetição. Em **Configurações**, ajuste a música e os efeitos sonoros separadamente ou desligue o som do jogo. O botão **Som** na arena permite silenciar e reativar todo o áudio durante a partida.

## Sistemas RPG

Na primeira visita, use **Criar conta**, informe login, senha e confirmação. Entre na conta, escolha um dos até seis personagens em **Configurações → Conta** usando as setas e o retrato frontal, e clique em **Jogar** para criar seu Ninja com nome, cabelo, tom de pele e caminho inicial: um elemento ou Taijutsu. A escolha é permanente; Taijutsu bloqueia jutsus elementais. Nome e aparência continuam editáveis em **Jogador → Aparência**. Na mesma aba da conta, é possível excluir o personagem ativo e todos os seus itens e progresso com confirmação.

Cada nível concede cinco pontos de atributo em **Jogador → Herói**. Distribua-os entre Taijutsu, Chakra, Defesa e Agilidade, sem limite por atributo. A mesma aba mostra os bônus finais e permite redefinir a distribuição para testar outras builds.

O ninja começa com 50 de chakra máximo. Ele regenera continuamente: 2 pontos por segundo como base, mais 0,01 por ponto investido em Chakra e os bônus de regeneração dos equipamentos. Agachar acrescenta 6 pontos por segundo. Golpes de taijutsu não devolvem chakra; pergaminhos e o afixo **da Meditação** reforçam a regeneração. O dash consome 10 de chakra e os jutsus custam 20% mais que os valores anteriores, arredondados para cima.

No **Grimório**, a aba Ninjutsu Elemental reúne oito jutsus por elemento. A aba Taijutsu reúne dez golpes físicos e os Oito Portões. As técnicas são aprendidas por pontos e equipadas nos quatro atalhos; os portões aumentam dano físico e velocidade por alguns segundos, consumindo vida por segundo. Ataque e atributo Taijutsu aumentam apenas o dano físico; o atributo Chakra aumenta o dano dos jutsus elementais. Consulte o [grimório elemental](documentacao/07-grimorio-danos-e-comportamentos.md) e [Taijutsu e Oito Portões](documentacao/15-taijutsu-portoes.md).

Aprender um elemento custa cinco pontos e exige um vizinho no ciclo **Fogo ↔ Água ↔ Vento ↔ Raio ↔ Terra ↔ Fogo**. Depois do elemento inicial, o segundo fica disponível no nível 10, o terceiro no 25, o quarto no 50 e o quinto no 75. O caminho inicial Taijutsu não aprende elementos. Veja a [projeção de progressão](documentacao/14-projecao-progressao-niveis.md) para os pontos e técnicas disponíveis em cada marco. Em **Desenvolvedor → Criaturas**, há filtro por local e cada espécie mostra onde aparece.

O servidor guarda contas, sessões e personagens no MariaDB/MySQL, banco `shinobi`. Cada personagem tem seu próprio progresso, atributos, itens e jutsus. O navegador usa um cookie de sessão HttpOnly. A configuração local está em `database.local.json`; a VPS usa `SHINOBI_DB_CONFIG`. Consulte [contas e banco](documentacao/10-contas-banco.md).

O inventário comporta 30 itens. A grade exibe 20 espaços e permite rolar até as peças seguintes. Na aba Equipamentos, selecione uma peça no inventário e pressione **Equipar** para vesti-la, ou selecione uma peça já no personagem e pressione **Desequipar** para devolvê-la ao inventário. O kit inicial entra no inventário na criação do Ninja.

A loja vende equipamentos comuns, poções de vida e pergaminhos de melhoria. Equipamentos de raridade Incomum ou superior são obtidos em combate. O preço de compra sobe conforme o nível necessário para equipar o item. Peças podem ser vendidas pelo inventário. Os pergaminhos ficam no estoque para o futuro sistema de aprimoramento de equipamentos.

## Onde editar

| Conteúdo | Pasta ou arquivo | Como editar |
| --- | --- | --- |
| Itens | [Ícones](public/assets/itens/icones/) e [peças equipadas](public/assets/itens/equipados/) | O ícone aparece na loja e no inventário. A peça é desenhada sobre o ninja. O campo `visual` no [catálogo de itens](public/js/catalogos/item-database.js) identifica a peça de cada item. |
| Personagem | [Corpo, poses e cabelos](public/assets/personagem/) | Mantenha as células de 96 × 96 px do corpo e das roupas animadas. O arquivo `poses.json` define os quadros e pontos de encaixe. |
| Inimigos | [Sprites comuns](public/assets/inimigos/) | Cada PNG tem três colunas e duas linhas. A primeira linha contém a caminhada e a segunda, o ataque. Preserve a transparência e o alinhamento dos pés. |
| Chefes | [Folhas próprias de chefes](public/assets/chefes/) | Kaguya usa `boss-moon-empress.png`, Pain usa `boss-six-path-prophet.png` e Orochimaru usa `boss-serpent-lord.png`. Alguns chefes compartilham uma folha comum, como Danzō com `inimigos/leaf.png`. O campo `art` em [combat.js](server/combat.js) identifica a folha usada. |
| Estágios | [Templates da campanha](public/assets/estagios/templates.js), [cenários](public/assets/estagios/cenarios/) e [mapa](public/assets/estagios/mapa/) | Cada registro define um local, seu antecessor, chefe, criaturas e nomes das dez fases. O cenário JPG usa o ID do local. Preserve IDs e a ordem dos locais existentes para manter a compatibilidade com os perfis salvos. |
| Jutsus | [Quadros PNG](public/assets/jutsu/) | Cada técnica tem uma pasta com quatro quadros transparentes de 128 × 128, de `0.png` até `3.png`. O último também é o ícone do grimório e dos atalhos. Dano e comportamento estão no [catálogo elemental](public/js/catalogos/elements.js). |
| Música e menu | [Áudio](public/assets/audio/) e [interface](public/assets/interface/) | A trilha atual é shippuden.mp3; os créditos e a fonte ficam em public/assets/audio/README.md. |

Para trocar uma imagem, edite o arquivo da categoria e recarregue o navegador. Em **Configurações**, use a senha de acesso restrito para habilitar o perfil de desenvolvedor. No painel, a opção **Criaturas → Editar drops desta criatura** permite alterar os drops ao jogar no servidor local.

O arsenal tem 108 itens. As cinco folhas novas de equipamentos e cabelo estão em [arte-fonte/arsenal-shinobi](arte-fonte/arsenal-shinobi/). Após editar essas folhas ou reexportar o corpo e o arsenal antigos, rode `python scripts/export-arsenal-shinobi.py` com Pillow e NumPy instalados. O exportador recorta os ícones, monta as roupas e botas para cada pose, neutraliza os cabelos para a tintura. O short rasgado está pintado diretamente nos 53 quadros de `public/assets/personagem/body.png`. Para reexportar o corpo a partir da folha original, o exportador do personagem usa o [desenho do short por pose](arte-fonte/personagem/short-rasgado-poses.png). O jogador escolhe a cor em **Aparência → Cor do cabelo**.

As folhas originais, máscaras e referências usadas na produção ficam em [arte-fonte](arte-fonte/). Os scripts de importação e exportação ficam em [scripts](scripts/). Ao exportar novamente, os scripts sobrescrevem os PNGs correspondentes.

## Código e dados

- [public/js/catalogos](public/js/catalogos/) reúne os catálogos compartilhados pelo navegador e pelo servidor.
- [public/js/arena](public/js/arena/) contém o desenho, as animações e o áudio. [public/js/interface](public/js/interface/) reúne as telas e a comunicação com a API. Os estilos ficam em [public/css](public/css/).
- [server](server/) contém a API, o combate e a persistência. O ponto de entrada é [server.js](server.js).
- [documentacao](documentacao/README.md) reúne os guias de progressão, combate e equipamentos.
- `data/` guarda os perfis e as configurações locais de drop. No Linux, use um volume persistente ou configure `SHINOBI_DATA_DIR`.

## Sala de treino

No painel Desenvolvedor, abra **Sala de teste**. Ative o treino, escolha o conjunto básico ou avançado e monte a build pelas telas normais de Equipamentos e Grimório. O personagem temporário é nível 100 e tem todos os jutsus e itens disponíveis. A arena tem cinco bonecos próximos que não atacam; não há fases, objetivos ou recompensas. Encerrar teste restaura seu personagem normal. Consulte [sala de teste](documentacao/11-sala-de-teste.md).
