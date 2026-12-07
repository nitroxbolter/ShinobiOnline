# Documentação do Shinobi Online (StickManFight)

Bem-vindo à documentação técnica e de design do **Shinobi Online** (desenvolvido sob a base de código do **StickManFight**). Este repositório de documentação detalha a arquitetura do sistema, as fórmulas matemáticas de combate, a árvore de elementos e jutsus, o catálogo de inimigos e chefes da campanha, e o sistema completo de itens, equipamentos e afixos.

---

## Índice dos Documentos

1. **[Visão Geral da Arquitetura](01-visao-geral-arquitetura.md)**
   - Estrutura do projeto, organização dos módulos do Servidor Node.js e do Cliente Web, fluxo de requisições HTTP/JSON e sessões seguras com cookies.
2. **[Sistema de Combate e Fórmulas](02-sistema-combate-formulas.md)**
   - Cálculo detalhado de atributos de combate (`combatStats`), fórmulas de dano físico e crítico, gerenciamento e regeneração de Chakra, progressão de XP e escalonamento de dificuldade.
3. **[Elementos, Jutsus e Magias](03-elementos-jutsus-magias.md)**
   - O circuito elemental circular (Fogo, Água, Vento, Raio, Terra), regras de aprendizado por pontos de habilidade, e o desbloqueio das 40 técnicas e a organização dos quatro atalhos.
4. **[Mobs, Chefes e Campanha](04-mobs-chefes-campanha.md)**
   - Registro da campanha anterior de oito áreas e dos comportamentos dos inimigos.
5. **[Itens, Equipamentos e Afixos](05-itens-equipamentos-afixos.md)**
   - Tabela de raridades (Comum ao Lendário), os 9 slots de equipamento, sistema procedural de afixos (`do Vigor`, `da Guarda`, `da Presa`, `do Foco`) e suprimentos.
6. **[Progressão da campanha atual](06-progressao-da-campanha.md)**
   - Ordem de desbloqueio dos 18 locais, travessias e inimigos de cada estágio nas quatro dificuldades.
7. **[Grimório de combate](07-grimorio-danos-e-comportamentos.md)**
   - Dano dos 40 jutsus nos cinco níveis, total por uso, alcance, chakra, recarga e efeitos por alvo.
8. **[Experiência por nível](08-experiencia-por-nivel.md)**
   - XP necessário para cada subida e total acumulado para alcançar os níveis de 1 a 100.
9. **[Produção e acesso à VPS](09-producao-vps.md)**
   - Conexão SSH, pasta do jogo, serviço e armazenamento das contas e perfis.
10. **[Contas e banco de dados](10-contas-banco.md)**
    - Contas, sessões e persistência no MariaDB/MySQL.
11. **[Sala de teste do desenvolvedor](11-sala-de-teste.md)**
    - Treino com personagem temporário e bonecos de teste.
12. **[Combos do Konohamaru](12-combos-konohamaru.md)**
    - Sequências de comandos, estados e quadros extraídos do War of Shinobi.
13. **[Combos do Rock Lee](13-combos-rock-lee.md)**
    - Comandos, estados e quadros das versões normal e variante.
14. **[Projeção de progressão por nível](14-projecao-progressao-niveis.md)**
    - Pontos de habilidade e atributos, elementos, jutsus e custos nos níveis 5, 10, 20, 30, 50, 75 e 100.
15. **[Taijutsu e Oito Portões](15-taijutsu-portoes.md)**
    - Caminho inicial, dez técnicas físicas, desbloqueio sequencial dos portões, bônus e custo de vida por segundo.

---

## Executando o Projeto

Ligue o MySQL no XAMPP e configure a conexão conforme [Contas e banco](10-contas-banco.md). Para iniciar o servidor localmente:

```bash
node server.js
```

O servidor estará disponível em `http://localhost:3000`.

## Referência visual externa

O repositório [War of Shinobi](https://github.com/gurami98/war-of-shinobi) é uma referência visual externa. Sua cópia local em `documentacao/war-of-shinobi/` e os PNGs extraídos não são publicados neste repositório. Para usar os caminhos locais citados abaixo, clone a referência separadamente nessa pasta.

- [Personagens](war-of-shinobi/chars/): sprites e animações dos lutadores em arquivos MUGEN `.sff` e `.air`.
- [Cenários](war-of-shinobi/stages/): sprites dos estágios em arquivos `.sff`.
- [Imagens de personagens](war-of-shinobi/data/Images/Characters/) e [retratos](war-of-shinobi/data/Images/Portraits/): imagens comuns para consulta rápida.
- [Sprites do Sasuke de Shippuden extraídos em PNG](war-of-shinobi/chars/Sasuke/pngs/): 2.083 quadros individuais e um índice `sprites.csv` com grupo, número e eixo de alinhamento. Esta coleção não contém o Sasuke criança da fase clássica. Para repetir a extração a partir da raiz do projeto, execute `python scripts/extrair-sff-v2.py documentacao/war-of-shinobi/chars/Sasuke/Sasuke.sff documentacao/war-of-shinobi/chars/Sasuke/pngs`.

O [ReadMe original](war-of-shinobi/ReadMe.txt) atribui a arte de Naruto aos respectivos titulares e restringe o uso dos personagens fora do jogo War of Shinobi. Trate esta cópia como referência visual; verifique as permissões antes de reutilizar qualquer recurso no Shinobi Online.
