# Sistema de Combate e Fórmulas do StickManFight (Shinobi Online)

O sistema de combate do **Shinobi Online** opera em tempo real a 60 quadros por segundo, combinando ações físicas de combo básico, pulos, esquivas, uso de poções e lançamento de jutsus elementais baseados em consumo e regeneração de Chakra.

---

## 1. Estatísticas de Combate do Jogador (`combatStats`)

### Pontos distribuíveis de atributo

Cada nível concede cinco pontos de atributo, independentes dos pontos do Grimório. Não há limite por atributo. A aba Jogador → Herói mostra os pontos restantes, os bônus efetivos somados com nível e equipamento e a opção de devolver os pontos distribuídos.

| Atributo | Ganho por ponto | Fórmula adicional |
|---|---:|---|
| Taijutsu | +0,35 de ataque físico | Ataque físico = 15 + Força antiga × 1,5 + Taijutsu × 0,35 + (nível − 1) + equipamento |
| Chakra | +3 de Chakra máximo, +0,01 de regeneração por segundo e +0,35 de poder elemental | Chakra máximo = 50 + Chakra × 3; regeneração normal = 2 + Chakra × 0,01 + equipamento; poder elemental = 15 + Chakra × 0,35 + (nível − 1) |
| Defesa | +0,4 de defesa | Defesa = 5 + Defesa antiga × 1,1 + Defesa × 0,4 + (nível − 1) × 0,25 + equipamento |
| Agilidade | +0,4% de velocidade de movimento e combo | Movimento = max(0,75; 1 + Agilidade × 0,004 + velocidade do equipamento). Combo = max(0,75; 1 + velocidade de ataque antiga × 0,025 + Agilidade × 0,004 + velocidade do equipamento) |

Com 50 pontos em Agilidade, o ganho dos atributos é +20%, antes dos itens. Não há teto superior de velocidade; o limite inferior do multiplicador é 0,75. A redução de dano recebido usa defesa × 4 / (100 + defesa × 4), de modo que cada novo ponto de defesa tem retorno menor conforme o personagem fica mais resistente.

O resumo separa ataque físico e poder elemental. Taijutsu e o ataque dos itens afetam somente combo básico e técnicas de Taijutsu. O atributo Chakra aumenta o dano dos jutsus elementais, além do recurso máximo e da regeneração. Agilidade afeta movimento, ataques básicos e a recuperação do combo.

Os atributos efetivos do ninja na arena são calculados combinando os bônus fixos de nível, a distribuição de pontos de atributos nos melhoramentos de base e os bônus somados de todos os itens equipados:

$$\text{Max HP} = 100 + (\text{Vitality} \times 12) + ((\text{Level} - 1) \times 8) + \text{Gear HP}$$

$$\text{Attack} = 15 + (\text{Strength} \times 1.5) + (\text{Taijutsu} \times 0.35) + (\text{Level} - 1) + \text{Gear Attack}$$

$$\text{Elemental Power} = 15 + (\text{Chakra Attribute} \times 0.35) + (\text{Level} - 1)$$

$$\text{Defense} = 5 + (\text{Defense Stat} \times 1.1) + (\text{Defense Attribute} \times 0.4) + ((\text{Level} - 1) \times 0.25) + \text{Gear Defense}$$

$$\text{Dodge} = \min\left(0.35, \, 0.03 + (\text{Dodge Stat} \times 0.01) + \text{Gear Dodge}\right)$$

$$\text{Critical} = \min\left(0.50, \, 0.05 + (\text{Critical Stat} \times 0.01) + \text{Gear Critical}\right)$$

$$\text{Critical Damage} = 1.5 + \text{Gear Critical Damage}$$

$$\text{Movement Speed Multiplier} = \max\left(0.75, \, 1 + (\text{Agility} \times 0.004) + \text{Gear Speed}\right)$$

$$\text{Attack Speed Multiplier} = \max\left(0.75, \, 1 + (\text{Attack Speed Stat} \times 0.025) + (\text{Agility} \times 0.004) + \text{Gear Speed}\right)$$

---

## 2. Fórmulas de Dano e Golpes

O dano final usa **Ataque físico** para combo básico e técnicas de Taijutsu, e **Poder elemental** para jutsus elementais. Assim, pontos em Taijutsu ou itens com Ataque não aumentam jutsus elementais; pontos em Chakra não aumentam golpes físicos.

$$\text{Dano Bruto} = \text{Dano base} \times \left(\frac{\text{Ataque físico ou Poder elemental}}{15}\right) \times \left(1 + \max(0, \text{Grau da técnica} - 1) \times 0.12\right)$$

Enquanto um dos Oito Portões está aberto, o ataque físico é multiplicado por `1 + bônus físico do portão`; velocidade de corrida e combo recebem o bônus de velocidade do portão. O custo de vida é `vida máxima × taxa do portão × segundos`, continuamente, até o portão fechar. A vida não cai abaixo de 1 apenas pelo custo do portão. Veja [Taijutsu e Oito Portões](15-taijutsu-portoes.md).

$$\text{Dano Final} = \begin{cases} 
\text{Dano Bruto} \times \text{Critical Damage} & (\text{se } \text{Random} < \text{Critical Rate}) \\ 
\text{Dano Bruto} & (\text{caso contrário}) 
\end{cases}$$

- **Movimento horizontal.** A corrida base é de 182,5 px/s. Nos primeiros 0,26 s no chão, o personagem anda a 60% dessa velocidade (109,5 px/s). O multiplicador de velocidade do personagem se aplica às duas velocidades.
- **Ataques básicos.** Sem bônus, o combo acerta aos 200, 700 e 1.200 ms. A animação termina aos 1.400 ms e o próximo combo fica disponível aos 2.000 ms. Divida esses tempos pelo multiplicador de velocidade de ataque do personagem para obter os tempos com equipamento e melhorias. O taijutsu não devolve chakra ao acertar.
- **Esquiva (`Dodge`)**: Antes de aplicar o dano ao jogador, o sistema verifica se a taxa de esquiva evita totalmente o golpe recebido (`Math.random() < stats.dodge`).

---

## 3. Gestão de Chakra

O Chakra é o recurso vital utilizado para canalizar técnicas elementais (Jutsus). Suas regras de funcionamento na arena são:

- **Capacidade Máxima**: 50 pontos padrão, mais 3 por ponto investido no atributo Chakra (`config.chakra.max` e `attributeGrowth.chakraMax`).
- **Regeneração Passiva**: `2 + 0,01 × pontos em Chakra + bônus dos itens` pontos por segundo em pé ou em movimento. O valor é calculado em `combatStats().chakraRegen`.
- **Regeneração Agachada**: acrescenta 6 pontos por segundo à taxa passiva. Sem investimento ou itens, são 8 pontos por segundo.
- **Equipamentos**: pergaminhos concedem regeneração fixa a partir de 0,2 ponto por segundo no modelo básico; o afixo **da Meditação** acrescenta 0,12 ponto por segundo por grau de raridade, a partir de Raro. Esses bônus se somam. Veja [itens e afixos](05-itens-equipamentos-afixos.md).
- **Taijutsu**: acertar um golpe não gera chakra. A taxa por segundo é a mesma durante o combo e fora dele.
- **Treino**: a sala de teste usa a mesma fórmula de regeneração do combate normal, para que a build possa ser avaliada com o ritmo real do jogo.
- **Dash**: consome 10 pontos de chakra a cada uso, quando a recarga permite.
- **Custos dos jutsus** variam por técnica e foram multiplicados por 1,2, arredondados para cima. No nível 3 da técnica, o custo diminui. Jutsus cujo custo supera 50 exigem investir em Chakra para uso. Consulte os valores no [grimório](07-grimorio-danos-e-comportamentos.md).

Exemplo: 50 pontos em Chakra e um item com +0,5 ponto por segundo dão `2 + 50 × 0,01 + 0,5 = 3` pontos por segundo normalmente e 9 ao agachar. Os 50 pontos também elevam o chakra máximo de 50 para 200.

---

## 4. Progressão de Nível e Experiência (`XP`)

A cada nível, aumenta o XP necessário para a próxima subida. Use \(n = \text{nível atual} - 1\).

$$\text{XP necessário} = 300 + 125n + 5n^2$$

Consulte os custos individuais e o total acumulado desde o nível 1 na [tabela de experiência por nível](08-experiencia-por-nivel.md).

Cada subida de nível concede **5 pontos de habilidade** (`elements.pointsPerLevel`) para o Grimório e **5 pontos de atributo** (`attributePoints`) para distribuir em Jogador → Herói. São reservas independentes.

---

## 5. Escalonamento de Dificuldade da Campanha

| Dificuldade | Vida | Dano | Quantidade | Chance de elite | XP | Chance de drop |
|---|---:|---:|---:|---:|---:|---:|
| Fácil | 100% | 100% | 100% | 0% | 1× | 1× |
| Médio | 130% | 125% | 110% | 5% | 1,3× | 1,2× |
| Difícil | 170% | 160% | 120% | 10% | 1,7× | 1,5× |
| Hardcore | 220% | 200% | 130% | 20% | 2,2× | 2× |

A quantidade é arredondada por fase e limitada a 15 por estágio. A promoção é sorteada por inimigo comum. Um promovido recebe mais 35% de vida e 15% de dano, resiste à interrupção de golpes e pode recuar diante de um jutsu. Chefes mantêm a vaga reservada no último estágio.

No Médio, atiradores recuam enquanto preparam outro disparo. No Difícil, os inimigos também reagem aos projéteis do jogador. No Hardcore, alternam ataques com recuperação curta e longa. As técnicas próprias dos locais se aplicam desde o Fácil.

O multiplicador de XP incide sobre a recompensa do mesmo tipo de inimigo na mesma região. No Fácil, as chances padrão de equipamento por abate são de 5% para comuns, 8% para pesados, 15% para elites promovidos e 100% para chefes. As outras dificuldades aplicam o multiplicador da tabela. O item sempre vem da lista da criatura derrotada.

Após 17 abates de criaturas com tabela padrão sem receber equipamento, a próxima criatura com tabela padrão garante um item. A contagem acompanha o personagem entre fases e sessões, pausa com o inventário cheio e volta a zero ao receber um drop. Criaturas com tabela personalizada na aba Desenvolvedor usam as chances configuradas e ficam fora da garantia.

Consulte as mecânicas de cada região e as contagens de cada estágio no [guia de progressão](06-progressao-da-campanha.md).

## Dash direcional

Toque duas vezes em até 0,30 s na mesma direção (A/D, setas ou botões de movimento do mobile). O dash avança nessa direção, para frente ou para trás em relação à orientação inicial. O primeiro toque define a orientação de referência mesmo se a caminhada virar o personagem antes do segundo. Custa 10 de chakra, tem recarga de 2 segundos e dura 0,18 s, a 850 px/s (cerca de 153 px em condições normais). Respeita os limites da arena e efeitos de lentidão. Funciona no chão e no ar, durante a subida ou a queda do salto. O dash é horizontal e mantém a gravidade e a velocidade vertical do salto. Exige não estar atordoado, em combo ou conjurando. Durante o dash, golpes, jutsus e salto ficam bloqueados. Não concede invulnerabilidade. Não há ícone, mensagem ou contador de recarga.

A orientação responde durante combos e preparação dos jutsus; técnicas já emitidas mantêm sua trajetória. No cliente, a sprite acompanha a direção pressionada sem aguardar a próxima resposta HTTP. Ao sobrepor direções no teclado ou no toque, a última pressionada prevalece. Isso não aumenta a velocidade dos ataques.

O dash usa uma animação de substituição: a sprite desaparece durante o deslocamento, deixa silhuetas residuais que se dissolvem e reaparece com fumaça na chegada. Os efeitos respeitam a opção de efeitos visuais e a redução de flashes, com menos nuvens no mobile. A animação é cosmética, sem alterar custo, recarga, dano ou invulnerabilidade.
