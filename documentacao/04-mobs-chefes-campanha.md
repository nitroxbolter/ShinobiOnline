# Mobs, Chefes e Campanha do StickManFight (Shinobi Online)

A campanha de **Shinobi Online** divide-se em **8 áreas distintas**, cada qual contendo múltiplos andares/salas de combate estruturados em hordas de lacaios (*mobs*) e encerrados por chefes formidáveis.

---

## 1. Visão Geral das 8 Áreas da Campanha

| # | ID da Área | Nome da Área | Subtítulo / Temática | Nível Recomendado |
| :-: | :--- | :--- | :--- | :---: |
| 1 | `forest` | Floresta Esquecida | Patrulhas da Folha entre raízes antigas | Nível 1 |
| 2 | `mountain` | Esconderijo da Montanha | Patrulhas entre as fortalezas de pedra | Nível 4 |
| 3 | `bridge` | Deserto | Dunas, criaturas da areia e ruínas soterradas | Nível 6 |
| 4 | `akatsuki` | Esconderijo Akatsuki | Exilados e arautos protegem o profeta | Nível 9 |
| 5 | `sound` | Aldeia do Som | Guardas treinados em ataques de ressonância | Nível 12 |
| 6 | `mist` | Aldeia da Névoa | Domínio dos espadachins | Nível 15 |
| 7 | `orochimaru` | Esconderijo de Orochimaru | Guerreiros com a Marca da Maldição | Nível 18 |
| 8 | `tree` | Árvore da Vida da Kaguya | Criaturas das raízes guardam a regente lunar | Nível 22 |

---

## 2. Catálogo de Inimigos Comuns (Mobs e Lacaios)

Os inimigos comuns possuem padrões variados de combate corporal, velocidade, alcance e projéteis:

- **Batedor da Folha (`leaf` / `moss-scout`)**: Ninja ágil de patrulha básica. Altura 100px, velocidade 107 px/s, dano moderado 8.
- **Tecelão da Areia (`sand`)**: Atirador de projéteis à distância. Alcance de 244px, velocidade de projétil 300 px/s, dano 8.
- **Lâmina da Névoa (`mist`)**: Espadachim veloz com golpes cortantes de alcance 132px, dano 10.
- **Punho da Nuvem (`cloud`)**: Combatente veloz equipado com técnica de avanço (*dash* a 415 px/s), dano 12.
- **Guardião da Pedra (`stone`)**: Tanque pesado com ataques em área no solo (`areaAttack: true`), dano 15, HP elevado.
- **Ninja de Manto (`cloak`)**: Exilado misterioso com velocidade e ataques precisos, dano 10.
- **Ninja com Marca da Maldição (`curse`)**: Guerreiro corrompido com fator de HP aumentado (1.25x), dano 15.
- **Criatura das Raízes (`beast`)**: Fera silvestre pesada, dano 14, alto fator de resistência.
- **Kaguya Minion (`moon`)**: Entidade lunar com projéteis de longo alcance (360 px/s) e ataques em área, dano 23.

---

## 3. Chefes de Campanha por Área

Cada área da campanha culmina em um confronto contra um chefe marcante na última sala:

1. **Colosso da Floresta** (`boss-forest-colossus` - Área 1)
   - *Atributos*: HP 240+ (escalonado), Dano 19, Altura 150px, Ataque em área (`areaAttack: true`).
   - *Descrição*: Guardião colossal das raízes ancestrais da floresta.
2. **Titã de Ferro / Sentinela da Montanha** (`boss-iron-titan` / `mountain-chief` - Área 2)
   - *Atributos*: HP 275+, Dano 21, Resistência pesada.
   - *Descrição*: Mestre da fortaleza de pedra com golpes esmagadores de martelo.
3. **Guardião de Pedra do Deserto** (`desert-stone-boss` - Área 3)
   - *Atributos*: HP 228+, Dano 19, Ataques sísmicos em área.
   - *Descrição*: Titã soterrado sob as dunas do deserto implacável.
4. **Profeta dos Seis Caminhos** (`boss-six-path-prophet` - Área 4)
   - *Atributos*: HP 335+, Dano 23, Projéteis a 365 px/s.
   - *Descrição*: Arauto exilado com domínio sobre técnicas proibidas.
5. **Mestre da Ressonância** (`sound-chief` - Área 5)
   - *Atributos*: HP 280+, Dano 18, Ataques sônicos em área.
   - *Descrição*: Líder dos ninjas do som com ondas de choque ressonantes.
6. **Xogum das Lâminas / Espada Errante** (`boss-blade-shogun` / `boss-wandering-blade` - Área 6)
   - *Atributos*: HP 285–300+, Dano 21–22, Dash veloz a 270–300 px/s.
   - *Descrição*: Mestre supremo dos espadachins da névoa.
7. **Senhor das Serpentes** (`boss-serpent-lord` / `orochimaru` - Área 7)
   - *Atributos*: HP 339–350+, Dano 23–24, Projéteis venenosos a 385 px/s.
   - *Descrição*: O ninja renegado imerso no poder das cobras e da maldição.
8. **Imperatriz Lunar** (`boss-moon-empress` / `kaguya` - Área 8)
   - *Atributos*: HP 399–1460+, Dano 23–48, Chefia final da campanha.
   - *Descrição*: A progenitora do chakra e regente lunar guardada pela Árvore da Vida.
