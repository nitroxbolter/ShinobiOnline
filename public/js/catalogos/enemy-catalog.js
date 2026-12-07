// Sprites importados, disponíveis para compor as salas da campanha.
// Cada PNG contém três quadros de caminhada e três de ataque (256 × 256).
(() => {
  const common = { attackDuration: .68, impactAt: .39, recovery: .82 };
  const enemies = {
    'trail-raider': { name: 'Saqueador da Trilha', h: 105, w: 49, speed: 107, attackRange: 82, damage: 7, color: '#bd8370' },
    'falls-scarf': { name: 'Mensageira do Lenço Rubro', h: 105, w: 49, speed: 108, attackRange: 225, damage: 11, projectileSpeed: 325, color: '#d78778' },
    'seal-infiltrator': { name: 'Infiltradora do Selo Violeta', h: 105, w: 49, speed: 110, attackRange: 108, damage: 13, color: '#c29ddb' },
    'grass-bow': { name: 'Arqueira de Bambu', h: 105, w: 49, speed: 98, attackRange: 262, damage: 10, projectileSpeed: 320, projectileArt: 'arrow', impactFrame: 2, color: '#c5ab75' },
    'shadow-kunai': { name: 'Batedora da Nuvem Rubra', h: 105, w: 49, speed: 114, attackRange: 106, damage: 14, color: '#ce8586' },
    'bridge-blade': { name: 'Espadachim da Travessia', h: 105, w: 49, speed: 105, attackRange: 137, damage: 12, walkFrames: [0, 1], attackFrames: [2, 3, 4, 5], impactFrame: 1, color: '#b8c6d7' },
    'steam-dual': { name: 'Duelista das Fontes', h: 105, w: 49, speed: 119, attackRange: 127, damage: 13, color: '#e99caa' },
    'rain-bow': { name: 'Arqueira da Chuva', h: 105, w: 49, speed: 96, attackRange: 295, damage: 11, projectileSpeed: 370, projectileArt: 'arrow', walkFrames: [0, 5], attackFrames: [1, 2, 3, 4, 5], impactFrame: 2, color: '#9cb4cf' },
    'iron-lancer': { name: 'Lanceira da Fortaleza', h: 105, w: 49, speed: 86, attackRange: 151, damage: 15, heavy: true, walkFrames: [0, 1], attackFrames: [2, 3, 4, 5], impactFrame: 1, color: '#c1a485' },
    'violet-channeler': { name: 'Renegada do Chakra Violeta', h: 105, w: 49, speed: 84, attackRange: 273, damage: 14, projectileSpeed: 350, walkFrames: [0, 1], attackFrames: [2, 3, 4, 5], impactFrame: 2, color: '#bf87f2' },
    'moss-scout': { name: 'Batedor do Musgo', h: 105, w: 49, speed: 107, attackRange: 205, damage: 8, projectileSpeed: 290, color: '#9bc569' },
    'straw-wanderer': { name: 'Errante do Chapéu de Palha', h: 107, w: 50, speed: 91, attackRange: 130, damage: 10, color: '#b4c9d5' },
    'fur-hunter': { name: 'Caçador da Pele de Fera', h: 105, w: 50, speed: 113, attackRange: 132, damage: 10, color: '#a0c6e5' },
    'violet-oracle': { name: 'Oráculo Violeta', h: 108, w: 49, speed: 90, attackRange: 230, damage: 11, projectileSpeed: 300, color: '#c496df' },
    'dune-wanderer': { name: 'Nômade das Dunas', h: 105, w: 49, speed: 108, attackRange: 215, damage: 9, projectileSpeed: 290, color: '#d4ae7c' },
    'crimson-exile': { name: 'Exilado Carmesim', h: 108, w: 50, speed: 104, attackRange: 235, damage: 12, projectileSpeed: 325, color: '#c5798b' },
    'lunar-priestess': { name: 'Sacerdotisa Lunar', h: 115, w: 54, speed: 85, attackRange: 250, damage: 13, projectileSpeed: 310, color: '#c9b5eb' },
    'dune-scout': { name: 'Explorador das Dunas', h: 104, w: 48, speed: 114, attackRange: 225, damage: 9, projectileSpeed: 305, color: '#d1ad7a' },
    'red-herald': { name: 'Arauto Rubro', h: 106, w: 50, speed: 103, attackRange: 230, damage: 12, projectileSpeed: 320, color: '#cf798b' },
    'iron-samurai': { name: 'Samurai de Ferro', h: 114, w: 55, speed: 90, attackRange: 145, damage: 13, heavy: true, color: '#bb8e76' },
    'mist-silver-blade': { name: 'Lâmina Prateada da Névoa', h: 111, w: 53, speed: 98, attackRange: 148, damage: 15, color: '#b8c7d3' },
    'mist-twin-fang': { name: 'Presa Dupla da Névoa', h: 113, w: 57, speed: 119, attackRange: 132, damage: 16, color: '#c2b3d6' },
    'mist-great-blade': { name: 'Cutelo da Névoa', h: 119, w: 62, speed: 83, attackRange: 155, damage: 18, heavy: true, areaAttack: true, color: '#ccb2a0' },
    'mist-iron-reaver': { name: 'Demolidor da Névoa', h: 125, w: 67, speed: 76, attackRange: 155, damage: 19, heavy: true, areaAttack: true, color: '#cba89f' },
    'mist-tide-hunter': { name: 'Caçador das Marés', h: 116, w: 56, speed: 95, attackRange: 245, damage: 16, projectileSpeed: 325, color: '#9dc9db' },
    'mist-storm-runner': { name: 'Corredor da Tempestade', h: 112, w: 54, speed: 124, attackRange: 245, damage: 17, projectileSpeed: 355, color: '#a9a8ec' },
    'pale-hunter': { name: 'Caçador Pálido', h: 103, w: 53, speed: 122, attackRange: 115, damage: 12, color: '#c9c4d5' },
    'forest-wolf': { name: 'Lobo da Floresta', h: 91, w: 95, speed: 132, attackRange: 111, damage: 13, heavy: true, color: '#aa8dcb' },
    'root-ent': { name: 'Ente das Raízes', h: 121, w: 83, speed: 62, attackRange: 123, damage: 14, heavy: true, color: '#99bc69' },
    'moss-golem': { name: 'Golem de Musgo', h: 128, w: 89, speed: 56, attackRange: 135, damage: 16, heavy: true, areaAttack: true, color: '#95b481' },
    'dune-scorpion': { name: 'Escorpião das Dunas', h: 88, w: 101, speed: 111, attackRange: 114, damage: 14, heavy: true, color: '#b99a79' },
    'cursed-mummy': { name: 'Múmia Amaldiçoada', h: 112, w: 58, speed: 96, attackRange: 122, damage: 15, color: '#c9b29a' },
    'sand-lizard': { name: 'Lagarto da Areia', h: 88, w: 104, speed: 128, attackRange: 210, damage: 15, projectileSpeed: 310, color: '#d5ba92' },
    'boss-forest-colossus': { name: 'Colosso da Floresta', h: 150, w: 96, speed: 54, attackRange: 145, damage: 19, hp: 240, heavy: true, areaAttack: true, boss: true, color: '#a2c785' },
    'boss-iron-titan': { name: 'Titã de Ferro', h: 152, w: 94, speed: 57, attackRange: 152, damage: 21, hp: 275, heavy: true, areaAttack: true, boss: true, color: '#beb3ab' },
    'boss-blade-shogun': { name: 'Xogum das Lâminas', h: 148, w: 70, speed: 104, attackRange: 172, damage: 21, hp: 285, dashSpeed: 270, boss: true, color: '#d6a4a2' },
    'boss-moon-empress': { name: 'Imperatriz Lunar', h: 155, w: 72, speed: 78, attackRange: 265, damage: 23, hp: 320, projectileSpeed: 355, boss: true, color: '#dbc6f3' },
    'boss-six-path-prophet': { name: 'Profeta dos Seis Caminhos', h: 145, w: 67, speed: 100, attackRange: 260, damage: 23, hp: 335, projectileSpeed: 365, boss: true, color: '#e49b6c' },
    'boss-serpent-lord': { name: 'Senhor das Serpentes', h: 148, w: 68, speed: 105, attackRange: 270, damage: 24, hp: 350, projectileSpeed: 365, boss: true, color: '#b3a2bb' },
    'boss-wandering-blade': { name: 'Espada Errante', h: 150, w: 70, speed: 113, attackRange: 172, damage: 22, hp: 300, dashSpeed: 300, boss: true, color: '#b1c9dc' },
  };
  for (const enemy of Object.values(enemies)) Object.assign(enemy, { ...common, ...enemy });
  if (typeof module !== 'undefined' && module.exports) module.exports = enemies;
  else window.enemyCatalog = enemies;
})();
