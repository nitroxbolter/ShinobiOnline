'use strict';

const { randomUUID } = require('node:crypto');
const config = require('../public/js/catalogos/rpg-config');
const database = require('../public/js/catalogos/item-database');
const elements = require('../public/js/catalogos/elements');
const { lootTable } = require('./creature-rules');
const fail = reason => ({ ok: false, reason });

function createProfile(stored, onChange, lootOverrides = {}) {
  const audioVolumes = { musicVolume: 35, effectsVolume: 65 };
  const normalizeVolume = (value, fallback) => Number.isFinite(Number(value))
    ? Math.round(Math.max(0, Math.min(100, Number(value))))
    : fallback;
  const normalizeNinjaName = value => typeof value === 'string'
    ? [...value.replace(/[\s\p{Cc}]+/gu, ' ').trim()].slice(0, config.ninjaNameLimit).join('').trim()
    : '';
  const defaults = () => ({
    version: config.version,
    accountType: 'player',
    level: 1,
    xp: 0,
    coins: 0,
    selectedArea: 0,
    selectedDifficulty: 0,
    campaignClears: {}, stageClears: {},
    hero: 'ninja',
    upgrades: { strength: 0, defense: 0, vitality: 0, dodge: 0, critical: 0, attackSpeed: 0 },
    attributes: { taijutsu: 0, chakra: 0, defense: 0, agility: 0 },
    attributePoints: 0,
    revision: 0,
    baseElement: null,
    learnedElements: [],
    skillRanks: {},
    purchasedSkillUnlocks: [],
    usesSkillTree: true,
    skillPoints: 0,
    loadout: [null, null, null, null],
    supplies: { potion: 0, scroll: 0 },
    inventory: [],
    killsWithoutDrop: 0,
    equipment: { weapon: null, helmet: null, armor: null, gloves: null, pants: null, boots: null, back: null, accessory: null, scroll: null },
    ninjaHair: 'short', ninjaHairColor: config.defaultHairColor,
    ninjaSkinTone: config.defaultSkinTone,
    ninjaName: 'Ninja',
    ninjaTrialKit: [],
    settings: { reducedFlashes: false, effects: true, particles: 'high', screenShake: true, soundEnabled: true, ...audioVolumes },
  });


  const state = { ...defaults(), ...stored };
  state.attributes = { ...defaults().attributes, ...(stored?.attributes || {}) };
  const attributePointsEarned = Math.max(0, state.level - 1) * config.attributePointsPerLevel;
  const attributePointsSpent = Object.values(state.attributes)
    .reduce((sum, value) => sum + Math.max(0, Math.floor(Number(value) || 0)), 0);
  const savedAttributePoints = Number.isFinite(Number(stored?.attributePoints))
    ? Math.max(0, Math.floor(Number(stored.attributePoints)))
    : 0;
  // Reconcile old or partially migrated profiles without erasing spent points.
  state.attributePoints = Math.max(savedAttributePoints, attributePointsEarned - attributePointsSpent, 0);
  const validHairColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  if (!validHairColor(stored?.ninjaHairColor))
    state.ninjaHairColor = state.ninjaHair === 'silver' ? '#b8bbc9' : config.defaultHairColor;

  if (stored && (stored.version || 1) < 10) {
    const imported = new Set(stored.inheritedPlaces || []);
    if ((stored.version || 1) < 9 || imported.size) {
      // Version 9 copied entire local tracks from the old campaign without recording wins.
      // Keep the original counters because imported and earned full tracks can look identical.
      state.previousCampaign = {
        version: stored.version, clears: stored.campaignClears || {},
        stages: { ...stored.stageClears }, places: [...imported],
      };
      state.stageClears = { ...stored.stageClears };
      for (const id of imported) {
        const place = config.areas.find(area => area.id === id);
        if (!place || id === 'tree') continue; // The old migration never pre-filled Kaguya.
        const children = config.areas.filter(area => area.parent === id);
        const usedRoad = children.some(area => state.stageClears['road/' + area.id + ':0'] > 0);
        for (let tier = 0; tier < config.difficulties.length; tier++) {
          const key = 'local/' + id + ':' + tier;
          const next = state.stageClears['local/' + id + ':' + (tier + 1)];
          if (state.stageClears[key] === 10 && !(tier === 0 && usedRoad) && !(next > 0 && next < 10)) {
            delete state.stageClears[key];
          }
        }
      }
      state.campaignClears = {};
      for (const place of config.areas) {
        let tier = 0;
        while (tier < config.difficulties.length && state.stageClears['local/' + place.id + ':' + tier] === 10) tier++;
        if (tier) state.campaignClears[place.id] = tier;
      }
      if (!config.canEnterArea(state, state.selectedArea)) state.selectedArea = 0;
      if (!isDifficultyUnlocked(state.selectedArea, state.selectedDifficulty)) state.selectedDifficulty = 0;
    }
    delete state.inheritedPlaces;
    state.version = config.version;
  }

  state.settings = {...defaults().settings,...state.settings};
  if (stored && !stored.usesSkillTree) {
    for (const id of state.learnedElements) {
      for (const skill of elements.byElement[id].skills) {
        if (state.level >= skill.level && !state.skillRanks[skill.id]) state.skillRanks[skill.id] = 1;
      }
    }
    state.usesSkillTree = true;
  }
  const oldSlots = state.loadout;
  state.loadout = [0,1,2,3].map(slot => {
    const id = oldSlots?.[slot];
    return id && oldSlots.indexOf(id) === slot && canEquip(id) ? id : null;
  });

  function persist() {
    state.revision++;
    onChange(state);
  }

  const { xpNeeded } = config;

  function addRewards(coins, xp) {
    state.coins += Math.max(0, Math.round(coins));
    state.xp += Math.max(0, Math.round(xp));
    let levels = 0;
    while (state.xp >= xpNeeded(state.level)) {
      state.xp -= xpNeeded(state.level);
      state.level++;
      levels++;
    }
    state.skillPoints += levels * elements.pointsPerLevel;
    state.attributePoints += levels * config.attributePointsPerLevel;
    return { levels };
  }

  function combatStats() {
    const u = state.upgrades;
    const a = state.attributes;
    const levelBonus = state.level - 1;
    const gear = equipmentStats();
    const agilitySpeed = a.agility * config.attributeGrowth.agilitySpeed;
    const gearSpeed = gear.speed || 0;
    const adjustedSpeed = bonus => Math.max(.75, 1 + bonus);
    return {
      maxHp: config.baseStats.maxHp + u.vitality * 12 + levelBonus * 8 + (gear.maxHp || 0),
      attack: config.baseStats.attack + u.strength * 1.5 + a.taijutsu * config.attributeGrowth.taijutsuAttack + levelBonus + (gear.attack || 0),
      elementalPower: config.baseStats.attack + a.chakra * config.attributeGrowth.taijutsuAttack + levelBonus,
      defense: config.baseStats.defense + u.defense * 1.1 + a.defense * config.attributeGrowth.defense + levelBonus * .25 + (gear.defense || 0),
      maxChakra: config.chakra.max + a.chakra * config.attributeGrowth.chakraMax,
      chakraRegen: config.chakra.regenPerSecond + a.chakra * config.attributeGrowth.chakraRegen + (gear.chakraRegen || 0),
      dodge: Math.min(.35, config.baseStats.dodge + u.dodge * .01 + (gear.dodge || 0)),
      critical: Math.min(.5, config.baseStats.critical + u.critical * .01 + (gear.critical || 0)),
      lifeSteal: Math.min(.20, gear.lifeSteal || 0),
      criticalDamage: config.baseStats.criticalDamage + (gear.criticalDamage || 0),
      speedMultiplier: adjustedSpeed(agilitySpeed + gearSpeed),
      attackSpeedMultiplier: adjustedSpeed((u.attackSpeed || 0) * .025 + agilitySpeed + gearSpeed),
    };
  }

  function equipmentStats() {
    const totals = {};
    for (const instance of Object.values(state.equipment)) {
      const template = database.resolve(instance);
      if (!template) continue;
      for (const [key, value] of Object.entries(template.stats || {})) totals[key] = (totals[key] || 0) + value;
    }
    return totals;
  }

  function createInstance(templateId) {
    return { instanceId: randomUUID(), templateId };
  }

  function grantNinjaKit() {
    let changed = false;
    const owned = new Set([...state.inventory, ...Object.values(state.equipment)].filter(Boolean).map(item => item.templateId));
    for (const { id, starter } of database.items) {
      if (!starter) continue;
      if (state.ninjaTrialKit.includes(id)) continue;
      if (!owned.has(id)) {
        if (state.inventory.length >= config.inventorySize) continue;
        state.inventory.push(createInstance(id));
      }
      state.ninjaTrialKit.push(id);
      changed = true;
    }
    if (changed) persist();
  }

  function setNinjaHair(style) {
    if (!Object.hasOwn(config.ninjaHairStyles, style) || style === state.ninjaHair) return;
    state.ninjaHair = style;
    persist();
  }

  function setNinjaHairColor(value) {
    if (!validHairColor(value)) return fail('Cor de cabelo inválida.');
    state.ninjaHairColor = value.toLowerCase();
    persist();
  }

  function setNinjaSkinTone(tone) {
    if (!Object.hasOwn(config.ninjaSkinTones, tone) || tone === state.ninjaSkinTone) return;
    state.ninjaSkinTone = tone;
    persist();
  }

  function setNinjaName(value) {
    const name = normalizeNinjaName(value) || 'Ninja';
    if (name !== state.ninjaName) {
      state.ninjaName = name;
      persist();
    }
    return name;
  }

  function addItem(templateId, traits) {
    if (!Object.hasOwn(database.byId, templateId)) return { ok: false, reason: 'Item inválido.' };
    if (state.inventory.length >= config.inventorySize) return { ok: false, reason: 'Inventário cheio.' };
    const instance = { ...createInstance(templateId), ...traits };
    state.inventory.push(instance);
    return { ok: true, instance };
  }

  function equipItem(instanceId) {
    const index = state.inventory.findIndex(item => item.instanceId === instanceId);
    const instance = state.inventory[index];
    const template = instance && database.byId[instance.templateId];
    if (!template) return { ok: false, reason: 'Item não encontrado.' };
    if (state.level < template.requiredLevel) return { ok: false, reason: `Requer nível ${template.requiredLevel}.` };
    const previous = state.equipment[template.category];
    state.inventory.splice(index, 1);
    if (previous) state.inventory.push(previous);
    state.equipment[template.category] = instance;
    persist();
    return { ok: true };
  }

  function unequip(slot) {
    const instance = Object.hasOwn(state.equipment, slot) ? state.equipment[slot] : null;
    if (!instance) return { ok: false, reason: 'Nada equipado nesse espaço.' };
    if (state.inventory.length >= (state.training ? database.items.length + 18 : config.inventorySize)) return { ok: false, reason: 'Inventário cheio.' };
    state.inventory.push(instance);
    state.equipment[slot] = null;
    persist();
    return { ok: true };
  }

  const sellPrice = template => Math.max(1, Math.round(template.price * .45));

  function sellItem(instanceId) {
    const index = state.inventory.findIndex(item => item.instanceId === instanceId);
    const template = database.resolve(state.inventory[index]);
    if (!template) return { ok: false, reason: 'Item não encontrado.' };
    state.inventory.splice(index, 1);
    const value = sellPrice(template);
    state.coins += value;
    persist();
    return { ok: true, value };
  }

  function inventorySale() {
    let count = 0;
    let value = 0;
    for (const instance of state.inventory) {
      const template = database.resolve(instance);
      if (!template) continue;
      count++;
      value += sellPrice(template);
    }
    return { count, value };
  }

  function sellInventory() {
    const { count, value } = inventorySale();
    if (!count) return { ok: false, reason: 'Nenhum item para vender.' };
    state.inventory = state.inventory.filter(instance => !database.byId[instance.templateId]);
    state.coins += value;
    persist();
    return { ok: true, count, value };
  }

  function buyItem(templateId, displayedPrice) {
    if (!Object.hasOwn(database.byId, templateId)) return fail('Item não encontrado.');
    const template = database.byId[templateId];
    const price = database.shopPrice(template);
    if (price === null) return fail('Este equipamento não está à venda.');
    if (price !== displayedPrice) return fail('O preço mudou. Recarregue o jogo para atualizar a loja.');
    if (state.inventory.length >= config.inventorySize) return { ok: false, reason: 'Inventário cheio.' };
    if (state.coins < price) return { ok: false, reason: 'Moedas insuficientes.' };
    state.coins -= price;
    const instance = createInstance(templateId);
    state.inventory.push(instance);
    persist();
    return { ok: true, instance };
  }

  function rollDrop(kind, heavy, elite, difficulty, boss) {
    const table = lootTable(kind, heavy, boss, lootOverrides);
    const chance = (elite && !boss ? table.eliteChance : table.chance) * config.difficulties[difficulty].drop;
    if (!table.items.length || chance <= 0 || state.inventory.length >= config.inventorySize) return null;
    const guaranteed = table.guaranteedOnKill && state.killsWithoutDrop + 1 >= table.guaranteedOnKill;
    if (!guaranteed && Math.random() >= Math.min(1, chance)) {
      if (table.guaranteedOnKill) state.killsWithoutDrop++;
      return null;
    }
    const pool = table.items;
    const templateId = pool[Math.floor(Math.random() * pool.length)];
    const luck = difficulty * 2;
    const roll = Math.random();
    let rank = 0;
    if (roll < .002 + luck * .002 + (elite ? .025 : 0)) rank = 4;
    else if (roll < .025 + luck * .009 + (elite ? .14 : 0)) rank = 3;
    else if (elite || roll < .11 + luck * .022) rank = 2;
    else if (roll < .38 + luck * .024) rank = 1;
    const affixes = Object.keys(database.affixes).filter(id => rank >= (database.affixes[id].minRank || 1));
    const result = addItem(templateId, { rarity: database.qualities[rank],
      affix: rank ? affixes[Math.floor(Math.random() * affixes.length)] : null });
    if (!result.ok) return null;
    state.killsWithoutDrop = 0;
    return database.resolve(result.instance);
  }

  function setSelectedArea(id) {
    if (!isAreaUnlocked(id)) return fail('Mapa bloqueado.');
    if (id === state.selectedArea) return;
    state.selectedArea = id;
    state.selectedDifficulty = 0;
    persist();
  }

  function isAreaUnlocked(index) {
    return config.canEnterArea(state, index);
  }

  function isDifficultyUnlocked(index, difficulty) {
    return isAreaUnlocked(index) && Number.isInteger(difficulty) && difficulty >= 0 &&
      difficulty < config.difficulties.length && difficulty <= (state.campaignClears[config.areas[index].id] ?? 0);
  }

  function setSelectedDifficulty(difficulty) {
    if (!isDifficultyUnlocked(state.selectedArea, difficulty)) return fail('Dificuldade bloqueada.');
    if (state.selectedDifficulty === difficulty) return;
    state.selectedDifficulty = difficulty;
    persist();
  }

  function completeStage(mission, difficulty) {
    const {key, stage, road, areaIndex} = mission;
    const progressKey = key + ':' + difficulty;
    if ((state.stageClears[progressKey] || 0) !== stage) return false;
    state.stageClears[progressKey] = stage + 1;
    if (!road && stage === 9) {
      const id = config.areas[areaIndex].id;
      state.campaignClears[id] = Math.max(state.campaignClears[id] || 0, difficulty + 1);
    }
    persist();
    return true;
  }

  function setSetting(key, value) {
    if (!Object.hasOwn(state.settings, key)) return fail('Configuração inválida.');
    if (Object.hasOwn(audioVolumes, key)) value = normalizeVolume(value, audioVolumes[key]);
    else if (key === 'particles') value = value === 'low' ? 'low' : 'high';
    else if (typeof value !== 'boolean') return fail('Configuração inválida.');
    if (value === state.settings[key]) return;
    state.settings[key] = value;
    persist();
  }


  function createCharacter(input) {
    if (state.baseElement) return fail('O elemento inicial já foi escolhido.');
    const { element, name, hair, skin, hairColor } = input || {};
    const normalized = normalizeNinjaName(name);
    if (!normalized || !Object.hasOwn(elements.byElement, element)) return fail('Informe o nome e escolha um elemento.');
    state.ninjaName = normalized;
    if (validHairColor(hairColor)) state.ninjaHairColor = hairColor.toLowerCase();
    if (Object.hasOwn(config.ninjaHairStyles, hair)) state.ninjaHair = hair;
    if (Object.hasOwn(config.ninjaSkinTones, skin)) state.ninjaSkinTone = skin;
    state.baseElement = element;
    if (element === 'taijutsu') state.skillRanks[elements.physical[0].id] = 1;
    else unlockElement(element);
    state.loadout[0] = elements.byElement[element].skills[0].id;
    grantNinjaKit();
    persist();
    return { ok: true };
  }

  function unlockElement(id) {
    state.learnedElements.push(id);
    state.skillRanks[elements.byElement[id].skills[0].id] = 1;
  }

  function learnElement(id) {
    const requirement = elements.elementRequirement(state, id);
    if (requirement) return fail(requirement);
    if (state.skillPoints < elements.elementCost) return fail(`${elements.byElement[id].name} requer ${elements.elementCost} pontos; você tem ${state.skillPoints}.`);
    state.skillPoints -= elements.elementCost;
    unlockElement(id);
    persist();
    return { ok: true };
  }

  function upgradeSkill(id) {
    if (!Object.hasOwn(elements.skills, id)) return fail('Técnica desconhecida.');
    const requirement = elements.trainingRequirement(state, elements.skills[id]);
    if (requirement) return fail(requirement);
    const rank = state.skillRanks[id] || 0;
    if (rank >= (elements.skills[id].gate ? 1 : elements.rankCap)) return fail('Nível máximo da técnica.');
    if (state.skillPoints < 1) return fail('Pontos insuficientes.');
    state.skillPoints--;
    if (!rank) state.purchasedSkillUnlocks.push(id);
    state.skillRanks[id] = rank + 1;
    persist();
    return { ok: true };
  }

  function resetSkills() {
    const branches = new Set(state.learnedElements.filter(id => id !== state.baseElement && Object.hasOwn(elements.byElement,id)));
    const starter = elements.byElement[state.baseElement]?.skills[0].id;
    if (!starter || (!branches.size && Object.entries(state.skillRanks).every(([id, rank]) => id === starter && rank === 1))) return { ok:true, refunded:0 };
    let refunded = branches.size * elements.elementCost;
    let unknownUnlocks = 0;
    for (const [id, rank] of Object.entries(state.skillRanks)) {
      const skill = elements.skills[id];
      if (!skill || !rank) continue;
      refunded += rank - 1;
      if (state.purchasedSkillUnlocks.includes(id)) refunded++;
      else if (elements.byElement[skill.element].skills[0].id !== id) unknownUnlocks++;
    }
    // Older saves also received free ranks by level. Only reimburse untracked first
    // ranks up to the missing balance of points actually earned by leveling.
    const missing = (state.level - 1) * elements.pointsPerLevel - state.skillPoints - refunded;
    refunded += Math.min(unknownUnlocks, Math.max(0, missing));
    state.skillPoints += refunded;
    state.skillRanks = { [starter]:1 };
    state.learnedElements = state.baseElement === 'taijutsu' ? [] : [state.baseElement];
    state.purchasedSkillUnlocks = [];
    const starterSlot = state.loadout.indexOf(starter);
    state.loadout = [null, null, null, null];
    state.loadout[Math.max(0, starterSlot)] = starter;
    persist();
    return { ok:true, refunded };
  }

  function canEquip(id) {
    return Object.hasOwn(elements.skills, id) && state.skillRanks[id] > 0 &&
      !elements.trainingRequirement(state, elements.skills[id]);
  }

  function equipSkill(slot, id) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= state.loadout.length) return fail('Atalho inválido.');
    if (id !== null && !canEquip(id)) return fail('Técnica bloqueada.');
    if (state.loadout[slot] === id) return { ok: true };
    const previous = state.loadout.indexOf(id);
    if (id && previous >= 0) state.loadout[previous] = state.loadout[slot];
    state.loadout[slot] = id;
    persist();
    return { ok: true };
  }

  function spendAttribute(id) {
    if (!Object.hasOwn(config.attributes, id)) return fail('Atributo inválido.');
    if (state.attributePoints < 1) return fail('Você não tem pontos de atributo disponíveis.');
    state.attributePoints--;
    state.attributes[id]++;
    persist();
    return { ok: true };
  }

  function resetAttributes() {
    const ids = Object.keys(config.attributes);
    const refunded = ids.reduce((total, id) => total + Math.max(0, Math.floor(Number(state.attributes[id]) || 0)), 0);
    if (!refunded) return { ok: true, refunded: 0 };
    state.attributePoints += refunded;
    state.attributes = Object.fromEntries(ids.map(id => [id, 0]));
    persist();
    return { ok: true, refunded };
  }

  function buySupply(id) {
    if (!Object.hasOwn(config.supplies, id)) return fail('Item inválido.');
    const offer = config.supplies[id];
    if (state.coins < offer.price) return fail('Moedas insuficientes.');
    if (state.supplies[id] >= 99) return fail('Limite de consumíveis atingido.');
    state.coins -= offer.price;
    state.supplies[id]++;
    persist();
    return { ok: true };
  }

  function usePotion() {
    if (state.supplies.potion <= 0) return false;
    state.supplies.potion--;
    persist();
    return true;
  }

  function rewardEnemy(kind, heavy, elite, area, difficulty, boss) {
    const range = elite ? { coins: [30, 60], xp: [50, 100] } : heavy ? { coins: [12, 22], xp: [20, 35] } : { coins: [5, 12], xp: [10, 20] };
    const regionalScale = 1 + area * .3;
    const roll = ([min, max], scale) => Math.round((min + Math.random() * (max - min)) * scale);
    const coins = roll(range.coins, regionalScale + difficulty * .16);
    const xp = roll(range.xp, regionalScale * config.difficulties[difficulty].xp);
    const { levels } = addRewards(coins, xp);
    const item = rollDrop(kind, heavy, elite, difficulty, boss);
    persist();
    return { coins, xp, levels, item };
  }

  const actions = {
    createCharacter, learnElement, upgradeSkill, resetSkills, equipSkill, spendAttribute, resetAttributes, buySupply,
    selectArea: setSelectedArea, selectDifficulty: setSelectedDifficulty,
    setNinjaHair, setNinjaHairColor, setNinjaSkinTone, setNinjaName, setSetting,
    equipItem, unequip, sellItem, sellInventory, buyItem,
  };
  return {
    data: state,
    grantDeveloperAccess() {
      if (state.accountType === 'developer') return;
      state.accountType = 'developer';
      persist();
    },
    xpNeeded,
    combatStats,
    rewardEnemy,
    usePotion,
    completeStage,
    isDifficultyUnlocked,
    apply(action, args) {
      if (!Object.hasOwn(actions, action)) return fail('Ação inválida.');
      if (!state.baseElement && !['createCharacter', 'setSetting'].includes(action)) return fail('Crie seu Ninja primeiro.');
      const result = actions[action](...args);
      if (action === 'setNinjaName') return { ok: true, name: result };
      return result ?? { ok: true };
    },
  };
}

module.exports = { createProfile };
