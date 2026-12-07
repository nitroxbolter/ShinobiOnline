# Projeção da progressão por nível

Este quadro permite analisar o ritmo de liberação de elementos, jutsus e atributos do Shinobi Online. Os números representam o máximo disponível ao atingir cada nível, partindo de um personagem novo, sem pontos gastos em outras escolhas. O primeiro elemento e seu primeiro jutsu são escolhidos gratuitamente na criação. Os quatro atalhos limitam apenas os jutsus equipados ao mesmo tempo, não a quantidade aprendida.

## Regras usadas no cálculo

- Cada subida de nível concede **5 pontos de habilidade** para o Grimório e **5 pontos de atributo** para Herói. No nível `L`, cada reserva acumulada é `5 × (L − 1)`.
- O segundo elemento exige **nível 10**, o terceiro **25**, o quarto **50** e o quinto **75**. Cada um custa **5 pontos de habilidade** e deve ser vizinho de algum elemento conhecido no circuito. A ordem das afinidades pode variar; a quantidade máxima é igual para qualquer elemento inicial.
- Cada elemento tem oito jutsus. Seus níveis mínimos são `1, 3, 6, 9, 13, 17, 22, 28`. Aprender um elemento concede o primeiro jutsu desse elemento no grau 1. Cada outro jutsu custa **1 ponto** para aprender, exige a técnica anterior do ramo e pode ser elevado até o grau 5 por **1 ponto por grau**.
- Os atributos Taijutsu, Chakra, Defesa e Agilidade não têm teto individual. É possível concentrar todos os pontos de atributo acumulados em apenas um deles ou distribuí-los livremente.

Se `E(L)` é o número máximo de elementos disponíveis no nível `L` e `J(L)` é o número de jutsus por elemento cujo nível mínimo já foi atingido:

```text
E(L) = 1 + [L ≥ 10] + [L ≥ 25] + [L ≥ 50] + [L ≥ 75]
J(L) = quantidade de valores ≤ L em {1, 3, 6, 9, 13, 17, 22, 28}
Pontos de habilidade = pontos de atributo = 5 × (L − 1)
Jutsus aprendíveis = E(L) × J(L)
Custo para aprender todos = 5 × (E(L) − 1) + (Jutsus aprendíveis − E(L))
Custo para deixar todos no grau 5 = custo para aprender todos + 4 × Jutsus aprendíveis
XP acumulado para chegar ao nível L = soma de [300 + 125 × (n − 1) + 5 × (n − 1)²], para n = 1 até L − 1
```

Os colchetes `[condição]` valem 1 quando a condição é verdadeira e 0 caso contrário. O custo de aprender todos conta cada novo elemento e todos os jutsus, exceto o primeiro gratuito de cada elemento. A tabela supõe que os caminhos de pré-requisito são aprendidos em ordem e que há pontos suficientes, o que ocorre nos marcos mostrados.

## Marcos de progressão

| Nível | XP acumulado | Pontos de habilidade ganhos | Pontos de atributo ganhos | Elementos disponíveis | Jutsus aprendíveis | Custo para aprender todos | Custo para todos no grau 5 | Pontos de habilidade restantes após grau 5 |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 5 | 2.020 | 20 | 20 | 1 | 2 | 1 | 9 | 11 |
| 10 | 8.220 | 45 | 45 | 2 | 8 | 11 | 43 | 2 |
| 20 | 37.620 | 95 | 95 | 2 | 12 | 15 | 63 | 32 |
| 30 | 98.020 | 145 | 145 | 3 | 24 | 31 | 127 | 18 |
| 50 | 351.820 | 245 | 245 | 4 | 32 | 43 | 171 | 74 |
| 75 | 1.021.570 | 370 | 370 | 5 | 40 | 55 | 215 | 155 |
| 100 | 2.228.820 | 495 | 495 | 5 | 40 | 55 | 215 | 280 |

**Exemplo no nível 10:** há 45 pontos de habilidade. Aprender o segundo elemento custa 5 e concede seu primeiro jutsu. Os seis jutsus restantes disponíveis custam 6. Melhorar os oito jutsus do grau 1 ao grau 5 custa mais 32. O gasto total é `5 + 6 + 32 = 43`, deixando 2 pontos.

**Atributos para simular builds:** cada ponto de Taijutsu acrescenta `0,35` ao ataque; Chakra acrescenta `3` ao chakra máximo e `0,01` ponto por segundo à regeneração; Defesa acrescenta `0,4` à defesa; Agilidade acrescenta `0,004` aos multiplicadores de movimento e velocidade de combo. Por exemplo, no nível 50, os 245 pontos de atributo poderiam ser todos postos em Agilidade, dando `245 × 0,004 = 0,98` ao multiplicador antes dos equipamentos. Se todos fossem postos em Chakra, a regeneração passiva seria `2 + 245 × 0,01 = 4,45` pontos por segundo antes dos itens, com 785 pontos de chakra máximo. Os atributos também recebem os bônus fixos de nível e de equipamento descritos em [Sistema de Combate e Fórmulas](02-sistema-combate-formulas.md).

**Pontos para avaliar o balanceamento:** depois de todos os jutsus disponíveis estarem no grau 5, sobram 11 pontos de habilidade no nível 5, 32 no 20, 18 no 30 e 280 no 100. Com os requisitos atuais, a árvore completa é maximizada até o nível 75. A ausência de teto por atributo permite concentrações muito altas nos níveis finais. Esses valores são consequências das fórmulas atuais, não metas de balanceamento.
