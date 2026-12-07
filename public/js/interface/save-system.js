(() => {
  'use strict';

  const config = window.RPG_CONFIG;
  const database = window.ItemDatabase;
  let state = {
    revision: -1, ninjaName: 'Ninja', ninjaHair: 'short', ninjaHairColor: config.defaultHairColor, ninjaSkinTone: config.defaultSkinTone,
    baseElement: null, learnedElements: [], skillRanks: {}, skillPoints: 0, loadout: [null, null, null, null],
    attributes: { taijutsu: 0, chakra: 0, defense: 0, agility: 0 }, attributePoints: 0,
    level: 1, xp: 0, coins: 0, inventory: [], equipment: {}, supplies: { potion: 0, scroll: 0 },
    selectedArea: 0, selectedDifficulty: 0, campaignClears: {},
    settings: { soundEnabled: true, musicVolume: 35, effectsVolume: 65, effects: true, screenShake: true, particles: 'high' },
  };
  let stats = { ...config.baseStats, elementalPower: config.baseStats.attack, maxChakra: config.chakra.max, chakraRegen: config.chakra.regenPerSecond, speedMultiplier: 1, attackSpeedMultiplier: 1 };
  let queue = Promise.resolve();

  function accept(response) {
    if (response.profile && (response.profile.revision > state.revision || Boolean(response.profile.training) !== Boolean(state.training))) {
      state = response.profile;
      const receivedStats = response.stats || {};
      const fallbackChakra = config.chakra.max + (Number(state.attributes?.chakra) || 0) * config.attributeGrowth.chakraMax;
      stats = {
        ...stats,
        ...receivedStats,
        maxChakra: Number.isFinite(Number(receivedStats.maxChakra)) ? Number(receivedStats.maxChakra) : fallbackChakra,
      };
      window.dispatchEvent(new CustomEvent('rpg:changed', { detail: state }));
    }
    return response;
  }

  async function request(route, data) {
    const options = data === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    };
    const response = await fetch('api/' + route, options);
    const content = await response.json();
    return accept(content);
  }

  function action(name, ...args) {
    const next = queue.then(() => request('profile/action', { action: name, args }))
      .catch(() => ({ ok: false, reason: 'Não foi possível conectar ao servidor.' }));
    queue = next;
    return next;
  }

  function isAreaUnlocked(index) {
    return config.canEnterArea(state, index);
  }

  const sellPrice = template => Math.max(1, Math.round(template.price * .45));
  const ready = request('profile');
  window.RPGSaveSystem = {
    ready, action, request, whenIdle: () => queue, get: () => state, combatStats: () => stats,
    xpNeeded: config.xpNeeded,
    isAreaUnlocked,
    isDifficultyUnlocked: (area, tier) => isAreaUnlocked(area) && tier <= (state.campaignClears[config.areas[area].id] ?? 0),
    sellPrice,
    inventorySale() {
      const items = state.inventory.map(database.resolve).filter(Boolean);
      return { count: items.length, value: items.reduce((sum, item) => sum + sellPrice(item), 0) };
    },
    startRun: mission => queue.then(() => request('run/start', mission)),
  };
})();
