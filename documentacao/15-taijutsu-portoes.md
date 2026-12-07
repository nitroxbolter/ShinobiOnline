# Taijutsu e Oito Portões

Na criação do ninja, **Taijutsu** é um caminho inicial ao lado dos cinco elementos. Quem escolhe Taijutsu começa com **Punho Rápido** no grau 1 e no primeiro atalho. Esse personagem não pode aprender, melhorar nem equipar jutsus elementais. Um ninja elemental também pode investir pontos na aba Taijutsu. A escolha inicial não muda ao resetar os pontos.

O Grimório compartilha uma reserva de **5 pontos de habilidade por nível**. Cada técnica física custa 1 ponto para aprender e mais 1 por melhoria, até o grau 5. É necessário atingir o nível do ninja e aprender a técnica anterior do ramo. As técnicas usam chakra, recarga e os quatro atalhos comuns. Seu dano escala com **Ataque físico**, incluindo o atributo Taijutsu e bônus de Ataque dos itens. Jutsus elementais escalam com **Poder elemental**, que cresce com o atributo Chakra. A mesma defesa, chance de crítico e resistência dos inimigos se aplica a ambos.

## Dez técnicas físicas

| Técnica | Nível | Dano base por impacto | Chakra | Recarga | Comportamento |
|---|---:|---:|---:|---:|---|
| Punho Rápido | 1 | 22 | 5 | 2,5 s | Soco frontal rápido |
| Chute Ascendente | 3 | 31 | 7 | 4 s | Chute com lançamento |
| Rasteira Circular | 6 | 25 | 8 | 5 s | Área próxima e desequilíbrio |
| Investida Relâmpago | 10 | 37 | 10 | 6 s | Avanço por inimigos alinhados |
| Punho Demolidor | 15 | 48 | 12 | 7 s | Golpe frontal e repulsão |
| Combo Aéreo | 20 | 19 | 14 | 8 s | Três golpes e lançamento |
| Furacão de Chutes | 30 | 15 | 18 | 10 s | Cinco impactos ao redor |
| Passo das Sombras | 40 | 54 | 20 | 11 s | Avanço longo e desequilíbrio |
| Lótus Primária | 55 | 78 | 27 | 15 s | Golpe concentrado e lançamento |
| Lótus Oculta | 75 | 32 | 38 | 22 s | Quatro impactos em área |

O grau 2 amplia alcance ou área; o grau 3 reduz custo de chakra; o grau 4 reduz recarga; o grau 5 aumenta o dano base da técnica física em aproximadamente 15%. Cada grau acima do primeiro também recebe o multiplicador comum de dano `1 + 0,12 × (grau − 1)`.

## Oito Portões

Cada portão custa **1 ponto** para aprender, tem grau único e exige o anterior e o nível mínimo. Deve ser equipado em um dos quatro atalhos. Ativá-lo dá bônus temporário a **dano físico, corrida e velocidade do combo**, e drena vida continuamente; não consome chakra na ativação. Abrir outro portão substitui o efeito anterior; os bônus e o custo de vida não se somam. O custo não reduz a vida abaixo de 1 por si só, mas ataques inimigos ainda podem derrotar o ninja.

| Portão | Nível | Chakra | Duração | Recarga | Dano físico | Velocidade | Vida máxima/s |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1º Abertura | 5 | 0 | 12 s | 26 s | +8% | +3% | −0,5% |
| 2º Cura | 10 | 0 | 11,55 s | 31 s | +16% | +7% | −1% |
| 3º Vida | 20 | 0 | 11,1 s | 36 s | +24% | +11% | −1,5% |
| 4º Dor | 30 | 0 | 10,65 s | 41 s | +32% | +15% | −2% |
| 5º Limite | 45 | 0 | 10,2 s | 46 s | +40% | +19% | −2,5% |
| 6º Visão | 60 | 0 | 9,75 s | 51 s | +48% | +23% | −3% |
| 7º Maravilha | 75 | 0 | 9,3 s | 56 s | +56% | +27% | −3,5% |
| 8º Morte | 100 | 0 | 8,85 s | 61 s | +64% | +31% | −4% |

Fórmula de vida consumida em um intervalo `Δt`: `vida máxima × taxa do portão × Δt`. Por exemplo, com 100 de vida máxima e o 4º portão aberto por 5 s, o custo é `100 × 0,02 × 5 = 10 HP`. O dano físico usa `Ataque físico × (1 + bônus do portão)` antes do crítico e da defesa do alvo. O bônus não altera o poder elemental.

Consulte a [projeção de progressão](14-projecao-progressao-niveis.md) para os pontos disponíveis nos níveis de referência.
