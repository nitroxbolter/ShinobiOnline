# Combos do Rock Lee (referência War of Shinobi)

As entradas abaixo vêm de [Lee.cmd](war-of-shinobi/chars/Lee/Lee.cmd). Os estados estão em [Lee.cns](war-of-shinobi/chars/Lee/Lee.cns) e os quadros em [Lee.air](war-of-shinobi/chars/Lee/Lee.air). `a` e `x` são botões do MUGEN, não teclas fixas do Shinobi Online. `Frente` é a direção do adversário.

| Combo | Entrada e posição | Estados | Quadros normais | Variante |
| --- | --- | --- | --- | --- |
| 1 | `a` no chão, repetir após contato | 200 → 201 → 202 → 203 → 204 → 205 | [29 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-1/) | [29 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-1/) |
| 2 | `Baixo + a` no chão, repetir após contato | 210 → 211 → 212 → 213 → 214 | [27 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-2/) | [27 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-2/) |
| 3 | `Frente + a` no chão, repetir após contato | 220 → 221 → 222 → 223 → 224 → 225 → 226 → 227 → 228 | [58 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-3/) | [58 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-3/) |
| 4 | `a` no ar, repetir após contato | 230 → 231 → 232 → 233 | [16 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-4/) | [16 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-4/) |
| 5 | `x` no chão, repetir após contato | 240 → 241 → 242 → 243 → 244 | [27 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-5/) | [27 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-5/) |
| 6 | `Baixo + x` no chão, repetir após contato | 250 → 251 → 252 → 253 → 254 | [33 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-6/) | [33 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-6/) |
| 7 | `Frente + x` no chão, repetir após contato | 260 → 261 → 262 → 263 → 264 → 265 → 266 | [36 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-7/) | [36 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-7/) |
| 8 | `x` no ar, repetir após contato | 270 → 271 → 272 → 273 | [17 PNGs](war-of-shinobi/chars/Lee/combos/normal/combo-8/) | [17 PNGs](war-of-shinobi/chars/Lee/combos/variante/combo-8/) |

O avanço entre golpes depende de `movecontact` e do tempo indicado para cada estado em `Lee.cmd`. Alguns estados trocam automaticamente: 221 → 222, 262 → 263 e os finais 204 → 205, 227 → 228 e 265 → 266. Os estados 225 e 226 continuam a animação 224; o estado 242 reutiliza a animação 240, e o estado 272 reutiliza a animação 244. A variante usa a fórmula `anim = número + var(0) * 10000` quando presente no `Lee.cns`; os demais estados usam a mesma animação nas duas versões.

Os arquivos de cada combo estão numerados na ordem dos quadros de suas animações principais. O [índice de quadros](war-of-shinobi/chars/Lee/combos/frames.csv) registra estado, animação, duração em ticks, deslocamento e linhas vazias do `.air` (grupo `-1`, sem PNG). Os [1.290 sprites PNG completos](war-of-shinobi/chars/Lee/pngs/) incluem poses e efeitos fora dessas cadeias. Efeitos sobrepostos pelo código do jogo não foram remontados nas pastas dos combos. A sequência de arquivos é uma referência das animações; o jogo original pode interromper ou trocar estados conforme o contato e os comandos.

O [arquivo original de definição](war-of-shinobi/chars/Lee/Lee.def) restringe o uso do personagem fora do War of Shinobi. Esta extração serve como referência; confira as permissões antes de reutilizar a arte.
