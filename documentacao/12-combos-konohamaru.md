# Combos do Konohamaru (referência War of Shinobi)

Os comandos abaixo vêm de [Konohamaru.cmd](war-of-shinobi/chars/Konohamaru/Konohamaru.cmd); os estados e animações vêm de [Konohamaru.cns](war-of-shinobi/chars/Konohamaru/Konohamaru.cns) e [Konohamaru.air](war-of-shinobi/chars/Konohamaru/Konohamaru.air). `a` e `x` são nomes de botões do MUGEN, não teclas fixas do nosso jogo. `Frente` significa a direção do adversário.

| Combo | Entrada e posição | Sequência de estados | Quadros separados |
| --- | --- | --- | --- |
| 1 | `a` no chão, repetir após contato | 801 → 802 → 803 → 823 | [12 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-1/) |
| 2 | `Baixo + a` no chão, repetir após contato | 805 → 806 → 807 → 790 | [10 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-2/) |
| 3 | `Frente + a` no chão, repetir após contato | 809 → 810 → 811 → 791 | [10 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-3/) |
| 4 | `a` no ar, repetir após contato | 813 → 814 → 815 | [9 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-4/) |
| 5 | `x` no chão, repetir após contato | 817 → 818 → 819 | [16 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-5/) |
| 6 | `Baixo + x` no chão, repetir após contato | 819 → 844 → 846 → 847 | [16 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-6/) |
| 7 | `Frente + x` no chão, repetir após contato | 821 → 822 → 833 → 795 | [10 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-7/) |
| 8 | `x` no ar, repetir após contato | 826 → 827 → 828 | [9 PNGs](war-of-shinobi/chars/Konohamaru/combos/combo-8/) |

O próximo golpe da maioria das cadeias exige `movecontact` (golpe tocou o adversário) e mais de 4 ticks no estado atual. A extensão do combo 6 exige mais de 10 ticks; seus estados 846 e 847 seguem automaticamente após o 844. As etapas finais 790 e 791 exigem pelo menos 150 de poder; a etapa 795 do combo 7 exige 200 e contato do auxiliar 834. O estado 815 usa a animação 811 no arquivo original.

Os arquivos nas pastas dos combos estão numerados na ordem de reprodução das animações principais. Consulte [frames.csv](war-of-shinobi/chars/Konohamaru/combos/frames.csv) para cada quadro, sua animação, duração em ticks e deslocamento. Os [644 sprites em PNG](war-of-shinobi/chars/Konohamaru/pngs/) incluem também poses, retratos e efeitos. Auxiliares e efeitos sobrepostos pelo código do jogo não foram remontados nas pastas dos combos.

O [arquivo original de definição](war-of-shinobi/chars/Konohamaru/Konohamaru.def) restringe o uso do personagem fora do War of Shinobi. Esta extração serve como referência; confira as permissões antes de reutilizar a arte.
