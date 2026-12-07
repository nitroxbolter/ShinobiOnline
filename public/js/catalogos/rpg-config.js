(() => {
  'use strict';

  const journey = typeof module === 'object' ? require('./journey') : window.ShinobiJourney;
  const config = Object.freeze({
    version: 11,
    gameplayPace: 1.1,
    xpNeeded(level) {
      const levelsGained = level - 1;
      return 300 + 125 * levelsGained + 5 * levelsGained ** 2;
    },
    areas: journey.areas,
    canEnterArea: journey.canEnterArea,
    ninjaHairStyles: { short: 'Espetado', tied: 'Preso', silver: 'Franja lateral', mohawk: 'Moicano', topknot: 'Coque espetado', braid: 'Trança baixa', bowl: 'Tigela', buns: 'Coque duplo', crest: 'Topete alto', bald: 'Careca' },
    ninjaSkinTones: {
      porcelain: { label: 'Porcelana', shades: [[69,49,51], [225,197,184], [255,245,233]] },
      peach: { label: 'Pêssego claro', shades: [[56,29,15], [248,176,119], [255,220,174]] },
      beige: { label: 'Bege', shades: [[59,39,30], [206,159,120], [247,209,163]] },
      tan: { label: 'Bronze', shades: [[46,27,24], [162,107,70], [221,166,111]] },
      brown: { label: 'Marrom', shades: [[35,20,20], [113,70,49], [173,116,84]] },
      dark: { label: 'Marrom escuro', shades: [[26,16,17], [76,47,38], [131,85,66]] },
      deep: { label: 'Preto', shades: [[16,13,19], [43,32,32], [95,69,62]] },
    },
    defaultHairColor: '#51465c',
    defaultSkinTone: 'peach',
    ninjaNameLimit: 24,
    baseStats: { maxHp: 100, attack: 15, defense: 5, strength: 10, dodge: .03, critical: .05, criticalDamage: 1.5, speed: 1 },
    chakra: { max: 50, regenPerSecond: 2, crouchRegenPerSecond: 8 },
    attributePointsPerLevel: 5,
    attributes: Object.freeze({
      taijutsu: { label: 'Taijutsu', description: 'Aumenta o dano do combo básico e das técnicas de Taijutsu.' },
      chakra: { label: 'Chakra', description: 'Aumenta chakra máximo, regeneração e dano dos jutsus elementais.' },
      defense: { label: 'Defesa', description: 'Reduz o dano recebido.' },
      agility: { label: 'Agilidade', description: 'Acelera o combo do taijutsu e o movimento.' },
    }),
    attributeGrowth: Object.freeze({ taijutsuAttack: .35, chakraMax: 3, chakraRegen: .01, defense: .4, agilitySpeed: .004 }),
    arena: { width: 1280, height: 720 },
    supplies: {
      potion: { name: 'Poção de Vida', description: 'Recupera 35% do HP máximo. Use Q na arena.', price: 30, icon: '✚' },
      scroll: { name: 'Pergaminho de Melhoria', description: 'Guardado para as futuras melhorias de equipamento.', price: 85, icon: '▤' },
    },
    difficulties: journey.difficulties,
    inventorySize: 30,
  });
  if (typeof module === 'object') module.exports = config;
  else window.RPG_CONFIG = config;
})();
