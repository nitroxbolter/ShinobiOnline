# Itens, Equipamentos e Afixos do StickManFight (Shinobi Online)

O sistema de itens de **Shinobi Online** abrange dezenas de equipamentos divididos em categorias de armas, proteções, acessórios e suprimentos, enriquecidos por um sistema procedural de raridades e afixos.

---

## 1. Níveis de Raridade (`rarity`)

Os itens e equipamentos dropados ou adquiridos classificam-se em 5 categorias de raridade, cada qual com um multiplicador de atributos e cor distintivos:

| Raridade | Rótulo (`label`) | Cor Padrão | Fator Multiplicador de Atributos |
| :--- | :--- | :---: | :---: |
| **common** | Comum | `#aeb4b7` | $1.00\times$ |
| **uncommon** | Incomum | `#6edb73` | $1.18\times$ |
| **rare** | Raro | `#68a9f8` | $1.45\times$ |
| **epic** | Épico | `#c88bfa` | $1.80\times$ |
| **legendary** | Lendário | `#ffc35d` | $2.25\times$ |

---

## 2. Slots de Equipamento (`equipment`)

O ninja possui **9 slots de equipamento** ativos no perfil:

1. **`weapon`** (Armas): Kunais, Shurikens, Ninjatō, Kames, Sais, Lâminas de Chakra e Espadas lendárias. Concedem bônus de Ataque (`attack`).
2. **`helmet`** (Capacetes e Capuzes): Capuz Shinobi, Kabutos, Elmos de Ferro, Máscaras ANBU e Bijū. Concedem Defesa e HP.
3. **`armor`** (Armaduras e Mantos): Coletes Shinobi, Armaduras Samurai de Ferro, Rubra, de Jade, Manto Kage e dos Seis Caminhos. Concedem Defesa e HP máximo.
4. **`pants`** (Calças): Calças de pano, Calças Shinobi da Sombra e Calças Samurai Reforçadas. Concedem HP e Defesa.
5. **`boots`** (Botas): Sandálias Genin, Botas Chunin, Botas da Névoa e Botas da Guarda Solar. Concedem Velocidade (`speed`) e Esquiva (`dodge`).
6. **`gloves`** (Luvas e Braçadeiras): Braçadeiras Chunin e Manoplas Kage. Concedem Ataque e Defesa.
7. **`back`** (Costas): Bolsas de Kunai, Bolsas Táticas e Mantos. Concedem HP e Defesa.
8. **`accessory`** (Acessórios): Cintos Táticos, Anéis do Sábio, Amuleto do Selo, Anel Rinne e Orbe da Verdade. Concedem Chance Crítica (`critical`) e Defesa.
9. **`scroll`** (Pergaminhos): Pergaminhos Básicos, de Selo, das Sombras, de Invocação e da Criação. Concedem Ataque e HP.

---

## 3. Sistema de Afixos (`affixes`)

Itens de raridade superior podem vir acompanhados de um afixo afixado ao nome e que potencializa estatísticas adicionais baseadas no rank da raridade:

- **do Vigor** (`vigor`): Adiciona bônus ao atributo `maxHp` (+5 por rank de raridade).
- **da Guarda** (`guard`): Adiciona bônus ao atributo `defense` (+1 por rank de raridade).
- **da Presa** (`fang`): Adiciona bônus ao atributo `attack` (+1 por rank de raridade).
- **do Foco** (`focus`): Adiciona bônus à taxa de acerto crítico `critical` (+0.007 por rank de raridade).
- **do Reflexo** aumenta a esquiva em 0,6 ponto percentual por grau de raridade.
- **da Meditação** aumenta a regeneração de chakra em 0,12 ponto por segundo por grau de raridade. O identificador interno `siphon` foi preservado para que itens já salvos recebam o novo efeito.
- **da Drenagem** recupera vida equivalente a 0,8% do dano efetivo por grau de raridade.

Incomum vale um grau, raro vale dois, épico vale três e lendário vale quatro. Roubo de vida e regeneração pelo afixo **da Meditação** aparecem a partir de raro. O roubo de vida total equipado tem limite de 20%; dano excedente em um golpe fatal não gera recuperação de vida. Os pergaminhos também concedem regeneração de chakra como atributo próprio, que cresce com o modelo e a raridade. A regeneração dos itens é somada à taxa básica e ao bônus do atributo Chakra.

### Drops por criatura

Em **Desenvolvedor → Criaturas**, filtre por local para ver as espécies presentes em cada região; a lista também mostra os locais de cada criatura. Selecione a espécie e abra **Editar drops desta criatura** no servidor local. A ficha controla a lista de equipamentos e a chance por abate. O jogo escolhe um único item com pesos iguais entre os marcados. Desmarcar todos desativa as entregas daquela espécie. O grau de raridade do drop é sorteado separadamente. As alterações ficam em `data/creature-loot.json` na instalação padrão.

---

## 4. Suprimentos e Loja (`supplies`)

A loja oferece equipamentos de raridade **Comum**. Para calcular o preço de compra, multiplique o valor base do item por `2 + nível necessário²`. Um Kunai custa 48 moedas, a Clava de Raiz Retorcida custa 216 e a Máscara da Coruja ANBU custa 484. Os itens de outras raridades são obtidos em combate.

- **Poção de Vida** (`potion`): Recupera 35% do HP máximo do ninja. Pode ser utilizada na arena pressionando a tecla `Q`. Preço base: 30 moedas.
- **Pergaminho de Melhoria** (`scroll`): Item guardado para futuras melhorias de equipamento. Preço base: 85 moedas.
- **Venda de Inventário**: O inventário suporta até 30 itens. Itens indesejados podem ser vendidos na loja por 45% do valor base de mercado (`sellPrice = max(1, round(template.price * 0.45))`).
