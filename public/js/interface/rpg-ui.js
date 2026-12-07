(() => {
  'use strict';

  const config = window.RPG_CONFIG;
  const save = window.RPGSaveSystem;
  const database = window.ItemDatabase;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const elements = window.ShinobiElements;
  let creationDraft = null;
  let selectedItemId = null;
  let shopFilter = 'all';
  let ninjaLook;
  let previewRequest = 0;
  let displayedArea = save.get().selectedArea;
  let campaignReady = false;
  const areaCard = $('#area-card');
  const areaPrev = $('#area-prev');
  const areaNext = $('#area-next');
  const startButton = $('#start-button');
  const playerName = $('#ninja-name-input');
  const skinPalette = $('#ninja-skin-palette');
  const hairStyles = Object.keys(config.ninjaHairStyles);
  const sidePreview = $('#ninja-side');
  const appearancePage = $('[data-player-panel="appearance"]');
  let playerTab = 'hero';
  const shopPicker = $('#shop-family');
  const hub = $('#start-card');
  const welcome = $('#welcome');
  const welcomePlay = $('#welcome-play');
  const welcomeStatus = $('#welcome-status');
  const createButton = $('#create-ninja');

  const statLabels = { attack: 'Ataque', defense: 'Defesa', maxHp: 'HP', dodge: 'Esquiva', critical: 'Crítico', criticalDamage: 'Dano crítico', speed: 'Velocidade', lifeSteal: 'Roubo de vida', chakraRegen: 'Regeneração de chakra' };
  const slotLabels = { weapon: 'ARMA', helmet: 'CAPACETE', armor: 'ARMADURA', gloves: 'LUVAS', pants: 'CALÇAS', boots: 'BOTAS', back: 'COSTAS', accessory: 'ACESSÓRIO', scroll: 'PERGAMINHO' };
  function formatStat(key, value) {
    const percent = ['dodge', 'critical', 'criticalDamage', 'speed', 'lifeSteal'].includes(key);
    const amount = key === 'chakraRegen' ? value.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '/s'
      : percent ? (value * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%' : Number(value.toFixed(1));
    return `${statLabels[key] || key} ${value >= 0 ? '+' : ''}${amount}`;
  }

  function renderEquipmentHero() {
    const canvas = $('#equipment-hero');
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.imageSmoothingEnabled = false;
    context.translate(canvas.width / 2, canvas.height * .82);
    context.scale(2.35, 2.35);
    window.ninjaDoll.draw(context, 'idle', 0, ninjaLook);
    context.restore();
  }

  function animateNinjaPreview(now) {
    previewRequest = 0;
    if (!appearancePage.classList.contains('active') || $('#start-card').classList.contains('hidden')) return;
    const context = sidePreview.getContext('2d');
    const frameCount = window.ninjaDoll.poses.idle?.length || 1;
    context.clearRect(0, 0, sidePreview.width, sidePreview.height);
    context.save();
    context.imageSmoothingEnabled = false;
    context.translate(sidePreview.width / 2, sidePreview.height - 12);
    window.ninjaDoll.draw(context, 'idle', Math.floor(now / 420) % frameCount, ninjaLook);
    context.restore();
    previewRequest = requestAnimationFrame(animateNinjaPreview);
  }

  function renderNinjaOptions(state) {
    const look = window.ninjaDoll.look(creationDraft ? {
      ...state, ninjaHair: creationDraft.hair, ninjaHairColor: creationDraft.hairColor, ninjaSkinTone: creationDraft.skin,
    } : state);
    const creating = Boolean(creationDraft);
    $('#appearance-title').textContent = creating ? 'CRIE SEU NINJA' : 'APARÊNCIA DO NINJA';
    $('#base-choice').hidden = !creating;
    $('#save-ninja-name').hidden = creating;
    createButton.hidden = !creating;
    const note = $('#base-element-note');
    note.hidden = !state.baseElement;
    const base = elements.byElement[state.baseElement];
    note.textContent = base ? `Elemento inicial · ${base.name}` : '';
    for (const button of $('#creation-elements').children) {
      button.setAttribute('aria-pressed', String(button.dataset.element === creationDraft?.element));
    }
    if (!ninjaLook || Object.keys(look).some(key => look[key] !== ninjaLook[key])) {
      ninjaLook = look;
      window.ninjaDoll.prepare(look).then(() => {
        if (ninjaLook === look) {
          renderEquipmentHero();
          renderNinjaOptions(save.get());
        }
      }, error => console.warn(error.message));
    }
    $('#ninja-hair-color').value = look.hairColor;
    $('#ninja-hair-name').textContent = config.ninjaHairStyles[look.hair];
    $('#ninja-skin-name').textContent = config.ninjaSkinTones[look.skin].label;
    for (const button of skinPalette.children) {
      button.setAttribute('aria-pressed', String(button.dataset.skinTone === look.skin));
    }
    $$('[data-ninja-name]').forEach(node => { node.textContent = creationDraft ? creationDraft.name.trim() || 'Ninja' : state.ninjaName; });
    $('#ninja-helmet-hint').hidden = !look.helmet || window.ninjaDoll.showsHair(look.helmet);
    const hairCanvas = $('#ninja-hair-preview');
    const hairContext = hairCanvas.getContext('2d');
    hairContext.clearRect(0, 0, hairCanvas.width, hairCanvas.height);
    hairContext.save();
    hairContext.imageSmoothingEnabled = false;
    hairContext.translate(hairCanvas.width / 2, 78);
    window.ninjaDoll.draw(hairContext, 'idle', 0, { hair: look.hair, hairColor: look.hairColor, skin: look.skin });
    hairContext.restore();
    if (!previewRequest && appearancePage.classList.contains('active')) {
      previewRequest = requestAnimationFrame(animateNinjaPreview);
    }
  }

  async function changeAppearance(field, value) {
    if (creationDraft) {
      creationDraft[field] = value;
      renderNinjaOptions(save.get());
      return;
    }
    const result = await save.action(({hair:'setNinjaHair', hairColor:'setNinjaHairColor', skin:'setNinjaSkinTone'})[field], value);
    if (!result.ok) showMessage(result.reason);
  }

  function cycleHair(direction) {
    const index = hairStyles.indexOf(creationDraft?.hair ?? save.get().ninjaHair);
    changeAppearance('hair', hairStyles[(index + direction + hairStyles.length) % hairStyles.length]);
  }

  const difficultyIcons = [
    '<path d="M12 3 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6l-8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    '<path d="m4 4 5 1 11 12-3 3L5 9 4 4Zm12 0 4-1-1 5-4 4m-4 4-5 5-3-3 5-5m6 4 4-4M6 13l5 5"/>',
    '<path d="M12 22c-5 0-8-3-8-7 0-3 2-5 4-7 0 2 1 3 2 4 2-4 3-6 2-10 4 2 7 6 7 9l1-1c1 2 1 3 1 5 0 4-4 7-9 7Z"/><path d="M10 20c-1-2 0-4 2-6 0 2 1 2 2 3 1 1 1 2 0 3"/>',
    '<path d="M12 3a8 8 0 0 0-4 15v3h8v-3a8 8 0 0 0-4-15ZM10 18v3m4-3v3"/><circle cx="8.5" cy="11" r="1"/><circle cx="15.5" cy="11" r="1"/><path d="m11 15 1-2 1 2"/>',
  ];
  const difficultyButtons = config.difficulties.map(({ name, hp, damage, quantity, eliteChance, xp, drop }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'difficulty-button';
    button.title = `${name} · Vida ${Math.round(hp*100)}% · Dano ${Math.round(damage*100)}% · Inimigos ${Math.round(quantity*100)}% · Elite ${Math.round(eliteChance*100)}% · XP ×${xp} · Drop ×${drop}`;
    button.setAttribute('aria-label', name);
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${difficultyIcons[index]}</svg>`;
    button.addEventListener('click', () => save.action('selectDifficulty', index));
    $('#difficulty-list').append(button);
    return button;
  });

  function renderCampaign(state) {
    const area = config.areas[displayedArea];
    const unlocked = save.isAreaUnlocked(displayedArea);
    areaPrev.disabled = displayedArea === 0;
    areaNext.disabled = displayedArea === config.areas.length - 1;
    areaCard.style.setProperty('--area-bg', `url("${new URL(area.background, document.baseURI).href}")`);
    areaCard.style.setProperty('--area-filter', area.filter || 'brightness(1)');
    areaCard.classList.toggle('locked', !unlocked);
    areaCard.querySelector('strong').textContent = area.country;
    areaCard.querySelector('small').textContent = unlocked ? area.name
      : `${area.name} · Conclua a rota a partir de ${config.areas.find(a => a.id === area.parent)?.name} no Fácil`;
    areaCard.querySelector('.area-state').textContent = unlocked ? 'SELECIONADO' : 'BLOQUEADO';
    difficultyButtons.forEach((button, index) => {
      button.disabled = !save.isDifficultyUnlocked(displayedArea, index);
      button.setAttribute('aria-pressed', String(unlocked && index === state.selectedDifficulty));
    });
    startButton.disabled = !campaignReady || !state.baseElement || !unlocked || state.selectedArea !== displayedArea;
  }

  function browseArea(direction) {
    const next = Math.max(0, Math.min(displayedArea + direction, config.areas.length - 1));
    if (next === displayedArea) return;
    displayedArea = next;
    const state = save.get();
    renderCampaign(state);
    if (save.isAreaUnlocked(next)) {
      save.action('selectArea', next).then(result => {
        if (!result.ok) showMessage(result.reason);
      });
    }
  }

  function renderItems(state) {
    const inventory = $('#inventory-grid');
    if (!inventory) return;
    const instances = state.inventory;
    inventory.innerHTML = Array.from({ length: Math.max(20, instances.length) }, (_, index) => {
      const instance = instances[index];
      const item = database.resolve(instance);
      if (!item) return `<button type="button" class="inventory-slot empty" disabled aria-label="Espaço ${index + 1} vazio"><span>${index + 1}</span></button>`;
      return `<button type="button" class="inventory-slot${selectedItemId === instance.instanceId ? ' selected' : ''}" data-instance="${instance.instanceId}" title="${item.name}" aria-label="${item.name}" style="--rarity:${database.rarity[item.rarity].color}"><img src="${item.asset}" alt=""><span>${index + 1}</span></button>`;
    }).join('');
    $('#inventory-count').textContent = state.training ? `${instances.length} itens de teste` : `${instances.length} / ${config.inventorySize}`;
    $('#sell-inventory').disabled = !save.inventorySale().count;
    renderEquipmentHero();

    $$('[data-equip]').forEach(slot => {
      const instance = state.equipment[slot.dataset.equip];
      const item = database.resolve(instance);
      slot.classList.toggle('filled', Boolean(item));
      slot.classList.toggle('selected', Boolean(item) && selectedItemId === instance.instanceId);
      slot.title = item?.name || slotLabels[slot.dataset.equip];
      slot.innerHTML = item ? `<img src="${item.asset}" alt=""><span>${item.name}</span>` : `<span>${slotLabels[slot.dataset.equip]}</span>`;
    });

    const detail = $('#item-detail');
    const equipped = Object.values(state.equipment).find(entry => entry?.instanceId === selectedItemId);
    const instance = equipped || instances.find(entry => entry.instanceId === selectedItemId);
    const item = database.resolve(instance);
    if (!item) {
      selectedItemId = null;
      detail.innerHTML = '<p>Selecione um item para ver seus atributos.</p>';
    } else {
      const stats = Object.entries(item.stats).map(([key, value]) => `<span>${formatStat(key, value)}</span>`).join('');
      const actions = equipped
        ? `<button type="button" data-item-action="unequip" data-slot="${item.category}">DESEQUIPAR</button>`
        : `<button type="button" data-item-action="equip">EQUIPAR</button><button type="button" data-item-action="sell">VENDER ${save.sellPrice(item)} ◆</button>`;
      detail.innerHTML = `<img src="${item.asset}" alt=""><div><strong style="color:${database.rarity[item.rarity].color}">${item.name}</strong><small>${database.rarity[item.rarity].label} · nível ${item.requiredLevel}</small><div class="item-stats">${stats}</div></div><div class="item-actions">${actions}</div>`;
    }

    const shop = $('#shop-grid');
    if (shop) {
      const catalog = database.shop.filter(item => shopFilter === 'all' || item.family === shopFilter);
      shop.innerHTML = catalog.map(item => {
        const price = database.shopPrice(item);
        const unavailable = state.coins < price || state.inventory.length >= config.inventorySize;
        return `<article class="shop-item" style="--rarity:${database.rarity.common.color}">
          <img src="${item.asset}" alt="" loading="lazy">
          <div><strong>${item.name}</strong><small>Nível ${item.requiredLevel}</small><span>${Object.entries(item.stats).filter(([, value]) => value > 0).map(([key, value]) => formatStat(key, value)).join(' · ')}</span></div>
          <button type="button" data-buy-item="${item.id}" ${unavailable ? 'disabled' : ''}>${price.toLocaleString('pt-BR')} ◆</button>
        </article>`;
      }).join('');
    }
  }

  function renderSupplies(state) {
    $('#supply-shop').innerHTML = Object.entries(config.supplies).map(([id, item]) =>
      `<article class="shop-item supply-item"><span class="supply-icon" aria-hidden="true">${item.icon}</span><div><strong>${item.name}</strong><small>${item.description}</small><span>Em estoque: ${state.supplies[id]}</span></div><button type="button" data-buy-supply="${id}" ${state.coins < item.price ? 'disabled' : ''}>${item.price} ◆</button></article>`
    ).join('');
  }

  function showMessage(text) {
    const node = $('#rpg-message');
    if (!node) return;
    node.textContent = text;
    node.classList.add('show');
    clearTimeout(showMessage.timeout);
    showMessage.timeout = setTimeout(() => node.classList.remove('show'), 1800);
  }

  function openPage(name) {
    if (name === 'developer' && save.get().accountType !== 'developer') name = 'settings';
    if ($$('[data-player-tab]').some(button => button.dataset.playerTab === name)) {
      playerTab = name;
      name = 'player';
    }
    const navPage = name === 'journey' ? 'play' : name === 'developer' ? 'settings' : name;
    $$('[data-menu]').forEach(button => {
      button.classList.toggle('active', button.dataset.menu === navPage);
      if (button.dataset.menu === navPage) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    $$('[data-page]').forEach(page => page.classList.toggle('active', page.dataset.page === name));
    for (const panel of $$('[data-player-panel]')) panel.classList.toggle('active', name === 'player' && panel.dataset.playerPanel === playerTab);
    for (const tab of $$('[data-player-tab]')) tab.setAttribute('aria-pressed', String(tab.dataset.playerTab === playerTab));
    if (name === 'player') $('[data-page="player"]').scrollTop = 0;
    if (name === 'player' && playerTab === 'appearance') {
      playerName.value = creationDraft?.name ?? save.get().ninjaName;
      renderNinjaOptions(save.get());
    }
    if (name === 'skills') window.ChakraUI.render(save.get());
    if (name === 'developer') window.DevUI.open();
  }

  function render() {
    const state = save.get();
    $('#training-banner').hidden = !state.training;
    $('#start-card').classList.toggle('training-mode', Boolean(state.training));
    $$('[data-character-select]').forEach(select => {
      const activeOption = select.selectedOptions[0];
      if (activeOption) activeOption.textContent = `${state.ninjaName} · Nível ${state.level}${state.baseElement ? '' : ' · Criar ninja'}`;
    });
    const developer = state.accountType === 'developer';
    $('#developer-access-form').hidden = developer;
    $('#open-developer').hidden = !developer;
    const stats = save.combatStats();
    const needed = save.xpNeeded(state.level);
    $$('[data-rpg-coins]').forEach(node => { node.textContent = state.coins.toLocaleString('pt-BR'); });
    $$('[data-rpg-level]').forEach(node => { node.textContent = state.level; });
    const xpText = $('#hero-xp-text');
    const xpFill = $('#hero-xp-fill');
    if (xpText) xpText.textContent = `${state.xp} / ${needed} XP`;
    if (xpFill) xpFill.style.width = `${Math.min(100, state.xp / needed * 100)}%`;
    const summary = $('#hero-stat-summary');
    if (summary) summary.innerHTML = `<span>HP <b>${Math.round(stats.maxHp)}</b></span><span>ATQ <b>${stats.attack.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}</b></span><span>DEF <b>${Math.round(stats.defense)}</b></span><span>CRÍT <b>${Math.round(stats.critical * 100)}%</b></span><span>VEL. ATQ <b>+${((stats.attackSpeedMultiplier - 1) * 100).toFixed(1)}%</b></span>`;
    renderAttributes(state, stats);

    renderCampaign(state);
    renderSupplies(state);
    if ($('[data-page="skills"]').classList.contains('active')) window.ChakraUI.render(state);

    $$('[data-setting]').forEach(input => {
      const value = state.settings[input.dataset.setting];
      if (input.type === 'checkbox') input.checked = Boolean(value);
      else input.value = value;
      if (input.type === 'range') input.closest('.volume-setting').querySelector('output').textContent = `${value}%`;
    });
    renderNinjaOptions(state);
    renderItems(state);
  }

  function renderAttributes(state, stats) {
    const points = $('#attribute-points');
    const grid = $('#attribute-grid');
    const summary = $('#attribute-bonus-summary');
    if (!points || !grid || !summary) return;
    const attributes = config.attributes;
    const values = { taijutsu: 0, chakra: 0, defense: 0, agility: 0, ...state.attributes };
    const remaining = Math.max(0, Number(state.attributePoints) || 0);
    points.textContent = remaining;
    $('#reset-attributes').disabled = !Object.keys(attributes).some(id => Number(values[id]) > 0);
    const details = {
      taijutsu: `Ataque ${stats.attack.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} · +${config.attributeGrowth.taijutsuAttack.toLocaleString('pt-BR')}/pt`,
      chakra: `Chakra ${Math.round(stats.maxChakra)} · ${stats.chakraRegen.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}/s`,
      defense: `Defesa ${stats.defense.toFixed(1)} · +${config.attributeGrowth.defense}/pt`,
      agility: `Movimento e combo +${(values.agility * config.attributeGrowth.agilitySpeed * 100).toFixed(1)}% · +0,4%/pt`,
    };
    grid.innerHTML = Object.entries(attributes).map(([id, item]) => {
      const value = values[id];
      return `<article class="attribute-card">
        <div><h4>${item.label}</h4><p>${item.description}</p><small>${details[id]}</small></div>
        <div class="attribute-control"><output>${value}</output>
          <button type="button" data-spend-attribute="${id}" aria-label="Adicionar um ponto em ${item.label}" ${!remaining ? 'disabled' : ''}>+</button>
        </div>
      </article>`;
    }).join('');
    const attackBonus = stats.attack / config.baseStats.attack - 1;
    const defenseReduction = stats.defense * 4 / (100 + stats.defense * 4);
    const speedBonus = stats.speedMultiplier - 1;
    const attackSpeedBonus = stats.attackSpeedMultiplier - 1;
    summary.innerHTML = `<span>Ataque <b>+${(attackBonus * 100).toFixed(1)}%</b></span>
      <span>Dano reduzido <b>${(defenseReduction * 100).toFixed(1)}%</b></span>
      <span>Movimento <b>+${(speedBonus * 100).toFixed(1)}%</b></span>
      <span>Vel. de ataque <b>+${(attackSpeedBonus * 100).toFixed(1)}%</b></span>
      <span>Chakra <b>${Math.round(stats.maxChakra)} · ${stats.chakraRegen.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}/s</b></span>`;
  }

  $$('[data-menu]').forEach(button => button.addEventListener('click', () => openPage(button.dataset.menu)));
  $$('[data-player-tab]').forEach(button => button.addEventListener('click', () => openPage(button.dataset.playerTab)));
  $('#attribute-grid')?.addEventListener('click', async event => {
    const button = event.target.closest('[data-spend-attribute]');
    if (!button || button.disabled) return;
    const result = await save.action('spendAttribute', button.dataset.spendAttribute);
    if (!result.ok) showMessage(result.reason);
  });
  $('#reset-attributes')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    if (button.disabled) return;
    button.disabled = true;
    const result = await save.action('resetAttributes');
    if (!result.ok) showMessage(result.reason);
    else showMessage(`${result.refunded} ponto${result.refunded === 1 ? '' : 's'} devolvido${result.refunded === 1 ? '' : 's'}.`);
    render();
  });
  $('#open-developer').addEventListener('click', () => openPage('developer'));
  $('#developer-access-form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    try {
      const input = $('#developer-password');
      const result = await save.request('dev/access', {password:input.value});
      input.value = '';
      $('#developer-access-status').textContent = result.ok ? '' : result.reason;
      if (result.ok) openPage('developer');
      else input.focus();
    } catch {
      $('#developer-access-status').textContent = 'Falha na conexão com o servidor.';
    } finally { button.disabled = false; }
  });
  areaPrev.addEventListener('click', () => browseArea(-1));
  areaNext.addEventListener('click', () => browseArea(1));
  $$('[data-setting]').forEach(input => input.addEventListener('change', () => save.action('setSetting', input.dataset.setting, input.type === 'checkbox' ? input.checked : input.value)));
  $$('.volume-setting input').forEach(input => input.addEventListener('input', () => {
    input.closest('.volume-setting').querySelector('output').textContent = `${input.value}%`;
    window.GameAudio.setSettings({ ...save.get().settings, [input.dataset.setting]: input.valueAsNumber });
  }));
  $('#ninja-hair-color').addEventListener('change', event => changeAppearance('hairColor', event.target.value));
  $('#hair-prev').addEventListener('click', () => cycleHair(-1));
  $('#hair-next').addEventListener('click', () => cycleHair(1));
  for (const [tone, { label, shades }] of Object.entries(config.ninjaSkinTones)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.skinTone = tone;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.style.setProperty('--skin-tone', `rgb(${shades[1].join(' ')})`);
    button.addEventListener('click', () => changeAppearance('skin', tone));
    skinPalette.append(button);
  }
  for (const element of elements.circuit.map(id => elements.byElement[id])) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.element = element.id;
    button.style.setProperty('--element', element.color);
    button.innerHTML = `<span aria-hidden="true">${element.icon}</span> ${element.name}`;
    button.addEventListener('click', () => {
      if (creationDraft) {
        creationDraft.element = element.id;
        renderNinjaOptions(save.get());
      }
    });
    $('#creation-elements').append(button);
  }

  welcomePlay.addEventListener('click', () => {
    const state = save.get();
    welcome.hidden = true;
    hub.classList.remove('hidden');
    if (state.baseElement) {
      openPage('play');
      return;
    }
    let oldLook;
    try {
      oldLook = JSON.parse(localStorage.getItem('trilha-da-aurora:rpg-save'));
    } catch {}
    creationDraft = {
      name: typeof oldLook?.ninjaName === 'string' && oldLook.ninjaName !== 'Ninja' ? oldLook.ninjaName.slice(0, 24) : '',
      hairColor: state.ninjaHairColor || config.defaultHairColor,
      hair: hairStyles.includes(oldLook?.ninjaHair) ? oldLook.ninjaHair : state.ninjaHair,
      skin: Object.hasOwn(config.ninjaSkinTones, oldLook?.ninjaSkinTone) ? oldLook.ninjaSkinTone : state.ninjaSkinTone,
      element: null,
    };
    hub.classList.add('creating');
    openPage('appearance');
    playerName.focus();
  });

  playerName.addEventListener('input', () => {
    if (creationDraft) {
      creationDraft.name = playerName.value;
      renderNinjaOptions(save.get());
    }
  });
  $('#ninja-name-form').addEventListener('submit', async event => {
    event.preventDefault();
    const draft = creationDraft;
    if (draft && !draft.element) {
      showMessage('Escolha seu elemento inicial.');
      $('#creation-elements button').focus();
      return;
    }
    const submit = draft ? createButton : $('#save-ninja-name');
    submit.disabled = true;
    const result = draft
      ? await save.action('createCharacter', { ...draft, name: playerName.value })
      : await save.action('setNinjaName', playerName.value);
    submit.disabled = false;
    if (!result.ok) {
      showMessage(result.reason);
      return;
    }
    playerName.value = save.get().ninjaName;
    if (draft) {
      creationDraft = null;
      hub.classList.remove('creating');
      openPage('play');
      render();
    } else {
      showMessage('Nome salvo.');
    }
  });
  $('#inventory-grid')?.addEventListener('click', event => {
    const button = event.target.closest('[data-instance]');
    if (!button) return;
    selectedItemId = button.dataset.instance;
    render();
  });
  $('.equipment-slots')?.addEventListener('click', event => {
    const slot = event.target.closest('[data-equip]');
    if (!slot) return;
    const instance = save.get().equipment[slot.dataset.equip];
    if (!instance) return;
    selectedItemId = instance.instanceId;
    render();
  });
  $('#item-detail')?.addEventListener('click', async event => {
    const button = event.target.closest('[data-item-action]');
    if (!button || !selectedItemId) return;
    if (button.dataset.itemAction === 'equip') {
      const result = await save.action('equipItem', selectedItemId);
      showMessage(result.ok ? 'Item equipado.' : result.reason);
    } else if (button.dataset.itemAction === 'unequip') {
      const result = await save.action('unequip', button.dataset.slot);
      showMessage(result.ok ? 'Item devolvido ao inventário.' : result.reason);
    } else {
      const result = await save.action('sellItem', selectedItemId);
      showMessage(result.ok ? `Item vendido por ${result.value} moedas.` : result.reason);
    }
  });
  $('#sell-inventory')?.addEventListener('click', async () => {
    const { count, value } = save.inventorySale();
    if (!count || !window.confirm(`Vender todos os itens do inventário (${count}) por ${value} moedas? Os itens equipados serão mantidos.`)) return;
    const result = await save.action('sellInventory');
    showMessage(result.ok ? `Venda concluída. Você recebeu ${result.value} moedas.` : result.reason);
  });
  $('#shop-grid')?.addEventListener('click', async event => {
    const button = event.target.closest('[data-buy-item]');
    if (!button) return;
    const item = database.byId[button.dataset.buyItem];
    const result = await save.action('buyItem', item.id, database.shopPrice(item));
    showMessage(result.ok ? 'Item comprado e enviado ao inventário.' : result.reason);
  });
  $('#supply-shop').addEventListener('click', async event => {
    const button = event.target.closest('[data-buy-supply]');
    if (!button) return;
    const result = await save.action('buySupply', button.dataset.buySupply);
    showMessage(result.ok ? 'Suprimento comprado.' : result.reason);
  });
  shopPicker?.addEventListener('change', () => {
    shopFilter = shopPicker.value;
    render();
  });
  const stockedFamilies = new Set(database.shop.map(item => item.family));
  shopPicker.append(...database.families.filter(family => stockedFamilies.has(family.id))
    .map(family => new Option(family.label, family.id)));
  window.addEventListener('rpg:changed', () => {
    if (!document.querySelector('.game-shell').classList.contains('is-playing')) render();
  });

  window.RPG = {
    setCampaignReady() {
      campaignReady = true;
      renderCampaign(save.get());
    },
    render,
    openMenu: openPage,
    displayArea(index) { displayedArea = index; renderCampaign(save.get()); },
    showMessage,
  };

  function selectSettingsTab(name) {
    $$('[data-settings-tab]').forEach(button => {
      const active = button.dataset.settingsTab === name;
      button.setAttribute('aria-selected', String(active));
      button.setAttribute('aria-pressed', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    $$('[data-settings-panel]').forEach(panel => { panel.hidden = panel.dataset.settingsPanel !== name; });
  }
  $$('[data-settings-tab]').forEach(button => {
    button.addEventListener('click', () => selectSettingsTab(button.dataset.settingsTab));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const name = event.key === 'Home' ? 'general' : event.key === 'End' ? 'account' : button.dataset.settingsTab === 'general' ? 'account' : 'general';
      selectSettingsTab(name);
      $(`[data-settings-tab="${name}"]`).focus();
    });
  });

  function renderAccount(username, characters = [], characterId = null) {
    welcomePlay.hidden = !username;
    for (const panel of $$('[data-account-panel]')) {
      const welcomePanel = panel.classList.contains('welcome-account');
      panel.classList.toggle('is-connected', Boolean(username) && welcomePanel);
      panel.innerHTML = username
        ? welcomePanel
          ? '<button type="button" class="welcome-disconnect" data-account-logout>Desconectar</button>'
          : `<header class="account-identity"><span class="eyebrow">CONTA CONECTADA</span><strong data-account-name></strong></header>
             <div class="account-characters"><div class="account-section-heading"><h3>Seus personagens</h3><small>${characters.length} / 6</small></div>
             <label>Personagem ativo<select data-character-select></select></label>
             <button type="button" data-character-create>+ Novo personagem</button></div>
             <button type="button" class="account-disconnect" data-account-logout>Desconectar da conta</button>`
        : `<form class="account-login">
            <label>Login<input name="username" autocomplete="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_\\-]{3,24}"></label>
            <label>Senha<input type="password" name="password" autocomplete="current-password" required minlength="8" maxlength="128"></label>
            <label data-confirm hidden>Confirmar senha<input type="password" name="confirmPassword" autocomplete="new-password" minlength="8" maxlength="128" disabled></label>
            <div><button type="submit" value="login">Jogar</button><button type="button" data-register-toggle>Criar conta</button></div>
          </form>`;
      if (username && !welcomePanel) {
        panel.querySelector('[data-account-name]').textContent = username;
        const select = panel.querySelector('[data-character-select]');
        for (const character of characters) {
          const option = new Option(`${character.name} · Nível ${character.level}${character.element ? '' : ' · Criar ninja'}`,character.id);
          option.selected = character.id === characterId; select.add(option);
        }
        panel.querySelector('[data-character-create]').disabled = characters.length >= 6;
      }
      const status = document.createElement('p');
      status.setAttribute('role','status'); panel.append(status); panel.hidden = false;
      async function submit(button, action, data) {
        if (panel.dataset.busy) return;
        panel.dataset.busy = '1'; button.disabled = true;
        try {
          const result = await save.request('account/' + action, data);
          if (result.ok) {
            if (action === 'select' || action === 'create') sessionStorage.setItem('shinobi:enter-character', '1');
            window.location.reload(); return;
          }
          status.textContent = result.reason;
        } catch { status.textContent = 'Não foi possível conectar ao servidor.'; }
        delete panel.dataset.busy; button.disabled = false;
      }
      panel.querySelector('[data-register-toggle]')?.addEventListener('click', event => {
        const confirmation = panel.querySelector('[data-confirm]');
        const registering = confirmation.hidden;
        confirmation.hidden = !registering;
        confirmation.querySelector('input').disabled = !registering;
        confirmation.querySelector('input').required = registering;
        const submitButton = panel.querySelector('[type=submit]');
        submitButton.value = registering ? 'register' : 'login';
        submitButton.textContent = registering ? 'Criar conta' : 'Jogar';
        event.currentTarget.textContent = registering ? 'Já tenho conta' : 'Criar conta';
      });
      panel.querySelector('form')?.addEventListener('submit', event => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const button = event.submitter || event.currentTarget.querySelector('[type=submit]');
        submit(button, button.value, fields);
      });
      panel.querySelector('[data-account-logout]')?.addEventListener('click', event => submit(event.currentTarget, 'logout', {}));
      panel.querySelector('[data-character-create]')?.addEventListener('click', event => submit(event.currentTarget,'create',{}));
      panel.querySelector('[data-character-select]')?.addEventListener('change', event => submit(event.currentTarget,'select',{id:event.currentTarget.value}));
    }
  }

  save.ready.then(result => {
    if (!result.profile) throw new Error(result.reason);
    displayedArea = save.get().selectedArea;
    welcomePlay.disabled = false;
    welcomeStatus.textContent = '';
    renderAccount(result.username, result.characters, result.characterId);
    render();
    if (result.username && sessionStorage.getItem('shinobi:enter-character')) {
      sessionStorage.removeItem('shinobi:enter-character');
      welcomePlay.click();
    }
  }).catch(() => {
    welcomeStatus.textContent = 'Servidor indisponível. Recarregue a página para tentar novamente.';
  });

  render();
  window.ninjaDoll.ready.then(renderEquipmentHero, () => {});
  window.ninjaDoll.ready.then(() => renderNinjaOptions(save.get()), () => {});
})();
