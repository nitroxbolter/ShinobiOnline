(() => {
  'use strict';

  const rarity = {
    common: { label: 'Comum', color: '#aeb4b7' },
    uncommon: { label: 'Incomum', color: '#6edb73' },
    rare: { label: 'Raro', color: '#68a9f8' },
    epic: { label: 'Épico', color: '#c88bfa' },
    legendary: { label: 'Lendário', color: '#ffc35d' },
  };

  // Descrições de arte também usadas para exportar os PNGs. Recortes usam
  // coluna/linha. Tecidos usam máscara animada, ícone de referência e paleta.
  const cut = (sheet, column, row) => ({ sheet, column, row });
  const cloth = (mask, column, row, dark, light) => ({ ...cut('clothes', column, row), mask, dark, light });
  const groups = [
    ['kunai', 'Kunais', 'weapon', [
      ['kunai', 'Kunai', null, 'kunai'],
      ['kunai-sombra', 'Kunai da Sombra', cut('throwing', 1, 0)],
      ['kunai-jade', 'Kunai de Jade', cut('throwing', 2, 0)],
      ['kunai-brasa', 'Kunai de Brasa', cut('throwing', 3, 0)],
      ['kunai-geada', 'Kunai de Geada', cut('throwing', 4, 0)],
    ]],
    ['shuriken', 'Shurikens', 'weapon', [
      ['shuriken-aco', 'Shuriken de Aço', cut('throwing', 0, 1)],
      ['shuriken-ambar', 'Shuriken de Âmbar', cut('throwing', 1, 1)],
      ['shuriken-vento', 'Shuriken do Vento', cut('throwing', 2, 1)],
      ['shuriken-rubro', 'Shuriken Rubro', cut('throwing', 3, 1)],
      ['shuriken-geada', 'Shuriken de Geada', cut('throwing', 4, 1)],
    ]],
    ['ninja-weapon', 'Armas ninja', 'weapon', [
      ['ninjato', 'Ninjatō Noturno', cut('arms', 0, 0)],
      ['kama', 'Kama Carmesim', cut('arms', 1, 0)],
      ['sai', 'Sai de Prata', cut('arms', 2, 0)],
      ['lamina-crescente', 'Lâmina Crescente', cut('arms', 3, 0)],
      ['nunchaku', 'Nunchaku Âmbar', cut('arms', 4, 0)],
    ]],
    ['vest', 'Coletes shinobi', 'armor', [
      ['shinobi-vest', 'Colete Shinobi', null, 'vest'],
      ['colete-noite', 'Colete Noturno', cloth('vest', 1, 0, '192c43', '729ece')],
      ['colete-dunas', 'Colete das Dunas', cloth('vest', 0, 0, '544026', 'e1bd70')],
      ['colete-rubro', 'Colete Rubro', cloth('vest', 0, 0, '441e25', 'ee7962')],
      ['colete-nevoa', 'Colete da Névoa', cloth('vest', 1, 0, '2f4251', 'afbfcf')],
    ]],
    ['samurai', 'Armaduras samurai', 'armor', [
      ['samurai-ferro', 'Armadura de Ferro', cloth('samurai', 3, 0, '292936', 'a3b4bd')],
      ['samurai-rubra', 'Armadura Lacada Rubra', cloth('samurai', 2, 0, '461020', 'be4951')],
      ['samurai-jade', 'Armadura de Jade', cloth('samurai', 2, 0, '15372b', '68b49a')],
      ['samurai-violeta', 'Armadura do Crepúsculo', cloth('samurai', 3, 0, '28203c', 'a47bca')],
      ['samurai-dourada', 'Armadura do Sol', cloth('samurai', 2, 0, '553819', 'e8b65b')],
    ]],
    ['pants', 'Calças', 'pants', [
      ['ninja-pants', 'Calça Azul de Pano', null, 'pants'],
      ['shinobi-pants', 'Calça Shinobi', null, 'shinobi-pants'],
      ['calca-dunas', 'Calça de Pano das Dunas', cloth('pants', 0, 1, '543b29', 'dabb88')],
      ['calca-sombra', 'Calça Shinobi da Sombra', cloth('shinobi-pants', 1, 1, '282333', '9d81b8')],
      ['calca-samurai', 'Calça Samurai Reforçada', cloth('shinobi-pants', 1, 1, '522835', 'da9c83')],
    ]],
    ['boots', 'Botas', 'boots', [
      ['bota-shinobi', 'Botas Shinobi', cloth('boots', 2, 1, '27362e', '94b785')],
      ['bota-couro', 'Botas de Couro', cloth('boots', 3, 1, '4c2b20', 'ca8d57')],
      ['bota-nevoa', 'Botas da Névoa', cloth('boots', 2, 1, '2d4155', 'a7d2de')],
      ['bota-samurai', 'Botas Samurai', cloth('boots', 3, 1, '422431', 'da8372')],
      ['bota-dourada', 'Botas da Guarda Solar', cloth('boots', 3, 1, '58421e', 'ffe28e')],
    ]],
    ['helmet', 'Capacetes', 'helmet', [
      ['capuz-shinobi', 'Capuz Shinobi', cut('arms', 0, 1)],
      ['kabuto-rubro', 'Kabuto Rubro', cut('arms', 1, 1)],
      ['elmo-ferro', 'Elmo de Ferro', cut('arms', 2, 1)],
      ['kabuto-marfim', 'Kabuto de Marfim', cut('arms', 3, 1)],
      ['kabuto-dourado', 'Kabuto Dourado', cut('arms', 4, 1)],
    ]],
  ];

  // Células do catálogo novo. Os itens que já existem usam o ID antigo.
  const catalog = [
    [
      ['sandalia-genin', 'Sandálias Genin', 'boots', 'boots', 'boots', '493124', 'e2a970'],
      ['calca-genin', 'Calça Genin', 'pants', 'pants', 'shinobi-pants', '262b44', '9caad0'],
      ['bolsa-kunai', 'Bolsa de Kunai', 'back', 'bags'],
      ['bandana-folha', 'Bandana da Folha', 'helmet', 'helmet'],
      null, null, null,
      ['pergaminho-basico', 'Pergaminho Básico', 'scroll', 'scrolls'],
    ],
    [
      ['bota-chunin', 'Botas Chunin', 'boots', 'boots', 'boots', '222639', '8d9bbd'],
      ['calca-chunin', 'Calça Chunin', 'pants', 'pants', 'shinobi-pants', '272636', '877d9d'],
      ['bolsa-tatica', 'Bolsa Tática', 'back', 'bags'],
      ['bracadeira-chunin', 'Braçadeiras Chunin', 'gloves', 'bracers'],
      ['colete-chunin', 'Colete Chunin', 'armor', 'vest', 'vest', '293821', 'a2b373'],
      ['kunai-raio', 'Kunai do Raio', 'weapon', 'kunai'],
      null,
      ['pergaminho-selo', 'Pergaminho de Selo', 'scroll', 'scrolls'],
    ],
    [
      ['mascara-anbu', 'Máscara ANBU', 'helmet', 'helmet'],
      ['capuz-anbu', 'Capuz ANBU', 'helmet', 'helmet'],
      ['colete-jonin', 'Colete Jonin', 'armor', 'vest', 'vest', '232837', '9baccb'],
      ['cinto-tatico', 'Cinto Tático', 'accessory', 'accessories'],
      ['katana-shinobi', 'Katana Shinobi', 'weapon', 'ninja-weapon'],
      ['lamina-chakra', 'Lâmina de Chakra', 'weapon', 'ninja-weapon'],
      ['shuriken-fuuma', 'Shuriken Fūma', 'weapon', 'shuriken'],
      ['pergaminho-sombras', 'Pergaminho das Sombras', 'scroll', 'scrolls'],
    ],
    [
      ['manto-kage', 'Manto Kage', 'armor', 'cloaks', 'vest', '66261d', 'fff0d0'],
      null,
      ['anel-sabio', 'Anel do Sábio', 'accessory', 'accessories'],
      ['amuleto-selo', 'Amuleto do Selo', 'accessory', 'accessories'],
      ['foice-selada', 'Foice Selada', 'weapon', 'ninja-weapon'],
      ['espada-chidori', 'Espada Chidori', 'weapon', 'ninja-weapon'],
      ['manopla-kage', 'Manoplas Kage', 'gloves', 'bracers'],
      ['pergaminho-invocacao', 'Pergaminho de Invocação', 'scroll', 'scrolls'],
    ],
    [
      ['manto-seis-caminhos', 'Manto dos Seis Caminhos', 'armor', 'cloaks', 'vest', '55311c', 'fff8bb'],
      ['armadura-rinne', 'Armadura Rinne', 'armor', 'samurai', 'samurai', '3a1a63', 'f1b7ff'],
      ['anel-rinne', 'Anel Rinne', 'accessory', 'accessories'],
      ['orbe-da-verdade', 'Orbe da Verdade', 'accessory', 'accessories'],
      ['cajado-rinne', 'Cajado Rinne', 'weapon', 'ninja-weapon'],
      ['espada-hagoromo', 'Espada Hagoromo', 'weapon', 'ninja-weapon'],
      ['mascara-bijuu', 'Máscara Bijū', 'helmet', 'helmet'],
      ['pergaminho-criacao', 'Pergaminho da Criação', 'scroll', 'scrolls'],
    ],
  ];

  const starters = {
    'ninja-shirt': { stats: { defense: 1 }, price: 12, rarity: 'common' },
    'ninja-pants': { stats: { maxHp: 4 }, price: 12, rarity: 'common' },
    'shinobi-vest': { stats: { defense: 2.5 }, price: 28, rarity: 'uncommon' },
    'shinobi-pants': { stats: { maxHp: 8 }, price: 24, rarity: 'uncommon' },
    kunai: { stats: { attack: 2 }, price: 16, rarity: 'common' },
  };
  function makeItem(id, name, category, family, art, visual, index) {
    const stats = {
      weapon: { attack: 2.5 + index * 1.6 },
      armor: { defense: 1.5 + index * 1.2, maxHp: family === 'samurai' ? 5 + index * 3 : 2 + index * 2 },
      pants: { maxHp: 5 + index * 4, defense: index * .4 },
      boots: { speed: .012 + index * .009, dodge: index * .004 },
      helmet: { defense: 1 + index, maxHp: 2 + index * 2 },
      gloves: { attack: 1 + index, defense: index * .7 },
      back: { maxHp: 3 + index * 4, defense: index * .5 },
      accessory: { critical: .008 + index * .008, defense: index * .5 },
      scroll: { attack: 1 + index, maxHp: 2 + index * 2, chakraRegen: .4 + index * .2 },
    }[category];
    const item = {
      id, name, category, family, art, visual: visual || id,
      stats,
      rarity: ['common', 'uncommon', 'uncommon', 'rare', 'epic'][index],
      requiredLevel: Math.max(1, index + (family === 'samurai' ? 2 : 0)),
      price: 16 + index * 17 + (family === 'samurai' ? 16 : 0),
      ...(starters[id] || {}),
    };
    return {
      ...item,
      starter: Boolean(starters[id]),
      asset: `assets/itens/icones/${item.id}.png`,
    };
  }
  // Equipamentos da campanha, na ordem de nível para vestir.
  const campaignGear = [
    ["tchaco-folha", "Tchaco do Dojô da Folha", "weapon", "ninja-weapon", 1],
    ["rolo-bambu", "Pergaminho de Bambu da Folha", "scroll", "scrolls", 1],
    ["clava-raiz", "Clava de Raiz Retorcida", "weapon", "ninja-weapon", 2],
    ["mascara-coruja", "Máscara da Coruja ANBU", "helmet", "helmet", 3],
    ["geta-junco", "Geta de Junco do Pântano", "boots", "boots", 3],
    ["armadura-bambu", "Armadura de Talas de Bambu", "armor", "samurai", 4],
    ["rolo-pacto", "Pergaminho do Pacto Animal", "scroll", "scrolls", 6],
    ["machado-pedreira", "Machado Duplo da Pedreira", "weapon", "ninja-weapon", 7],
    ["bastao-triplo", "Bastão de Três Seções", "weapon", "ninja-weapon", 7],
    ["poncho-cascata", "Poncho da Cachoeira", "armor", "cloaks", 8],
    ["couraca-kiri", "Couraça de Mergulho de Kiri", "armor", "samurai", 9],
    ["cutelo-kiri", "Cutelo dos Sete Espadachins", "weapon", "ninja-weapon", 9],
    ["rolo-cartografia", "Pergaminho de Cartografia das Marés", "scroll", "scrolls", 9],
    ["greva-lacada", "Grevas Lacadas do Ferro", "boots", "boots", 11],
    ["mascara-hannya", "Máscara Hannya da Névoa", "helmet", "helmet", 12],
    ["kimono-serpente", "Kimono da Corda da Serpente", "armor", "vest", 14],
    ["kanabo-ferro", "Kanabō do País do Ferro", "weapon", "ninja-weapon", 14],
    ["bastao-peregrino", "Bastão dos Seis Anéis", "weapon", "ninja-weapon", 15],
    ["manto-nuvens", "Manto das Nuvens Rubras", "armor", "cloaks", 16],
    ["espada-tubarao", "Espada de Pele de Tubarão", "weapon", "ninja-weapon", 16],
    ["bota-relampago", "Botas de Impulso da Nuvem", "boots", "boots", 16],
    ["foice-tripla", "Foice Tripla de Jashin", "weapon", "ninja-weapon", 17],
    ["haori-hokage", "Haori das Chamas da Folha", "armor", "cloaks", 22],
    ["mascara-espiral", "Máscara do Vórtice", "helmet", "helmet", 23],
    ["couraca-solar", "Couraça do Disco Solar", "armor", "samurai", 24],
    ["rolo-interdito", "Pergaminho Interdito das Correntes", "scroll", "scrolls", 24],
    ["gunbai-guerra", "Gunbai da Quarta Guerra", "weapon", "ninja-weapon", 25],
    ["bota-propulsora", "Botas de Mola Científicas", "boots", "boots", 26],
    ["machado-chakra", "Machado Científico de Chakra", "weapon", "ninja-weapon", 28],
    ["visor-kara", "Respirador de Kara", "helmet", "helmet", 30],
    ["jaqueta-cientifica", "Jaqueta da Divisão Científica", "armor", "vest", 31],
    ["rolo-cartucho", "Cartucho de Pergaminho Científico", "scroll", "scrolls", 32],
  ];
  const items = [
    ...campaignGear.map(([id, name, category, family, level]) => {
      const grade = level < 4 ? 0 : level < 9 ? 1 : level < 16 ? 2 : level < 24 ? 3 : 4;
      const item = makeItem(id, name, category, family, null, id, grade);
      return { ...item, requiredLevel: level, rarity: Object.keys(rarity)[grade], price: 20 + level * (8 + grade) };
    }),
    makeItem('ninja-shirt', 'Camisa Verde', 'armor', 'shirt', null, 'shirt', 0),
    ...groups.flatMap(([family, , category, entries]) =>
      entries.map(([id, name, art, visual], index) => makeItem(id, name, category, family, art, visual, index))),
    ...catalog.flatMap((cells, row) => cells.flatMap((entry, column) => {
      if (!entry) return [];
      const [id, name, category, family, mask, dark, light] = entry;
      const art = { ...cut('shinobi', column, row), mask, dark, light };
      return [{
        ...makeItem(id, name, category, family, art, null, row),
        rarity: ['common', 'uncommon', 'rare', 'epic', 'legendary'][row],
        requiredLevel: [1, 3, 6, 9, 12][row],
        price: [28, 60, 105, 175, 270][row],
      }];
    })),
  ];
  const families = [
    { id: 'shirt', label: 'Camisas' },
    ...groups.map(([id, label]) => ({ id, label })),
    { id: 'cloaks', label: 'Mantos' },
    { id: 'bracers', label: 'Braçadeiras e manoplas' },
    { id: 'bags', label: 'Bolsas' },
    { id: 'accessories', label: 'Acessórios' },
    { id: 'scrolls', label: 'Pergaminhos' },
  ];
  const byId = Object.fromEntries(items.map(item => [item.id, item]));
  const qualities = Object.keys(rarity);
  const affixes = {
    vigor: { name: 'do Vigor', stat: 'maxHp', value: 5 },
    guard: { name: 'da Guarda', stat: 'defense', value: 1 },
    fang: { name: 'da Presa', stat: 'attack', value: 1 },
    evasion: { name: 'do Reflexo', stat: 'dodge', value: .006 },
    siphon: { name: 'da Meditação', stat: 'chakraRegen', value: .25, minRank: 2 },
    leech: { name: 'da Drenagem', stat: 'lifeSteal', value: .008, minRank: 2 },
    focus: { name: 'do Foco', stat: 'critical', value: .007 },
  };
  function resolve(instance) {
    const base = byId[instance?.templateId];
    if (!base || !Object.hasOwn(rarity, instance.rarity)) return base;
    const rank = qualities.indexOf(instance.rarity);
    const factor = [1, 1.18, 1.45, 1.8, 2.25][rank];
    const stats = Object.fromEntries(Object.entries(base.stats).map(([key, value]) =>
      [key, Math.round(value * factor * 1000) / 1000]));
    const affix = affixes[instance.affix];
    if (affix) stats[affix.stat] = (stats[affix.stat] || 0) + affix.value * rank;
    return { ...base, name: affix ? base.name + ' ' + affix.name : base.name,
      stats, rarity: instance.rarity, price: Math.round(base.price * factor) };
  }
  const shopPrice = item => item.rarity === 'common' ? item.price * (2 + item.requiredLevel ** 2) : null;
  const shop = items.filter(item => shopPrice(item) !== null)
    .sort((a, b) => shopPrice(a) - shopPrice(b));
  const database = Object.freeze({ items, byId, rarity, qualities, affixes, resolve, families, shop, shopPrice });
  if (typeof module === 'object') module.exports = database;
  if (typeof window === 'object') window.ItemDatabase = database;
})();
