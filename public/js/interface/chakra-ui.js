(() => {
  'use strict';
  const book = document.getElementById('spellbook');
  const catalog = window.ShinobiElements;
  const save = window.RPGSaveSystem;
  const icon = skill => window.ElementalArt.icon(skill);
  let selectedId, activeSlot = null, busy = false;

  function point(angle, radius) {
    const radians = angle * Math.PI / 180;
    return { x: 50 + Math.cos(radians) * radius, y: 50 + Math.sin(radians) * radius };
  }
  const position = ({ x, y }) => `left:${x}%;top:${y}%`;
  const line = (a, b, attrs = '') =>
    `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" ${attrs}/>`;
  function wheel(state, selected) {
    let paths = '', controls = '';
    const rings = [8.7, 9.5, 14.2, 23.1, 31.9, 40.7, 44, 46.8, 48.6, 49.1]
      .map(r => `<circle cx="50" cy="50" r="${r}"/>`).join('');
    let ticks = '';
    for (let i = 0; i < 120; i++) ticks += line(point(i * 3, i % 6 ? 47.6 : 46.8), point(i * 3, 48.5));
    const ornaments = [-90, 0, 90, 180].map(angle => {
      const {x, y} = point(angle, 48.6);
      return `<rect x="${x - .72}" y="${y - .72}" width="1.44" height="1.44" transform="rotate(45 ${x} ${y})"/>`;
    }).join('');
    catalog.elements.forEach((element, sector) => {
      const angle = sector * 72 - 90;
      const active = selected.element === element.id;
      const nodes = element.skills.map((skill, i) => point(angle + (i % 2 ? 16 : -16), 14.2 + (skill.tier - 1) * 8.85));
      const paint = `--ink:${element.color}`;
      const a = point(angle - 36, 46.6), b = point(angle + 36, 46.6);
      paths += `<g style="${paint}"><path class="seal-sector ${active ? 'active' : ''}" d="M50 50 L${a.x} ${a.y} A46.6 46.6 0 0 1 ${b.x} ${b.y} Z" fill="url(#seal-sector-${element.id})"/>`;
      element.skills.forEach((skill, i) => {
        const rank = state.skillRanks[skill.id] || 0;
        const available = !catalog.trainingRequirement(state, skill);
        const p = nodes[i];
        const origin = i ? nodes[Math.max(0, i - 2)] : point(angle - 16, 8.8);
        paths += line(origin, p, `class="seal-link ${rank ? 'known' : available ? 'open' : ''}"`);
        const selectedNode = skill.id === selected.id;
        const status = rank ? `Grau ${rank} de 5` : available ? 'Disponível para aprender' : 'Bloqueado';
        controls += `<div class="seal-node ${rank ? 'known' : available ? 'open' : 'locked'} ${selectedNode ? 'chosen' : ''}" style="${paint};${position(p)}">
          <button type="button" data-action="select" data-id="${skill.id}" aria-pressed="${selectedNode}" aria-label="${skill.name} · ${status}" title="${skill.name} · ${status}"><img src="${icon(skill)}" alt=""></button>
          ${activeSlot === null && selectedNode && available && rank < catalog.rankCap && state.skillPoints > 0 ? `<button class="seal-plus" data-action="upgradeSkill" data-id="${skill.id}" aria-label="Treinar ${skill.name}">+</button>` : rank ? `<span class="seal-rank">${rank}</span>` : ''}</div>`;
      });
      paths += '</g>';
      controls += `<button type="button" data-action="tab" data-id="${element.id}" class="seal-label" style="${paint};${position(point(angle,44.8))}" aria-pressed="${active}">${element.name}</button>`;
    });
    const gradients = catalog.elements.map(element => `<radialGradient id="seal-sector-${element.id}" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="47">
      <stop stop-color="${element.color}" stop-opacity=".08"/><stop offset=".72" stop-color="${element.color}" stop-opacity=".25"/>
      <stop offset="1" stop-color="${element.color}" stop-opacity=".54"/>
    </radialGradient>`).join('');
    return `<div class="seal-map" role="group" aria-label="Árvores dos cinco elementos">
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <defs>${gradients}</defs>${paths}<g class="seal-rings">${rings}</g><g class="seal-ticks">${ticks}</g>
        <g class="seal-ornaments">${ornaments}</g>
      </svg>
      <div class="seal-core" aria-hidden="true">忍</div>${controls}</div>`;
  }

  function detail(state, skill) {
    const element = catalog.byElement[skill.element], rank = state.skillRanks[skill.id] || 0;
    const stats = catalog.ranked(skill.id, rank || 1);
    const known = state.learnedElements.includes(element.id);
    const elementGate = known ? '' : catalog.elementRequirement(state, element.id);
    const reason = catalog.trainingRequirement(state, skill);
    const canTrain = !reason && rank < catalog.rankCap && state.skillPoints > 0;
    const pips = Array.from({length:catalog.rankCap}, (_,i) => `<i class="${i < rank ? 'filled' : ''}"></i>`).join('');
    const hint = !known ? (elementGate || `Aprender ${element.style} libera ${element.skills[0].name}.`)
      : reason || (rank === catalog.rankCap ? 'Domínio máximo alcançado.' : !state.skillPoints ? 'Ganhe pontos ao subir de nível.' : '');
    const action = known ? `<button class="seal-invest" data-action="upgradeSkill" data-id="${skill.id}" ${canTrain ? '' : 'disabled'}>${rank ? 'Melhorar' : 'Aprender'} · 1 ponto</button>`
      : `<button class="seal-invest" data-action="learnElement" data-id="${element.id}" ${!elementGate && state.skillPoints >= catalog.elementCost ? '' : 'disabled'}>Aprender ${element.style} · ${catalog.elementCost} pontos</button>`;
    return `<aside class="seal-detail" style="--ink:${element.color}">
      <header class="seal-detail-head">
        <img class="seal-art" src="${icon(skill)}" alt="">
        <div><small>${element.style} · ${catalog.categories[skill.tier - 1]}</small><h3>${skill.name}</h3></div>
      </header>
      <p>${skill.description}</p>
      <div class="seal-mastery"><span>Grau ${rank}/${catalog.rankCap}</span><div>${pips}</div></div>
      <dl><div><dt>Chakra</dt><dd>${stats.chakraCost}</dd></div><div><dt>Recarga</dt><dd>${stats.cooldown} s</dd></div></dl>
      ${hint ? `<p class="seal-hint">${hint}</p>` : ''}
      ${action}${rank && !reason ? `<div class="seal-equip"><small>Equipar no atalho</small><div>${state.loadout.map((id, i) =>
        `<button data-action="equipSkill" data-id="${skill.id}" data-slot="${i+1}" aria-label="Equipar ${skill.name} no atalho ${i+1}" aria-pressed="${id === skill.id}" ${id === skill.id ? 'disabled' : ''}>${i+1}</button>`).join('')}</div></div>` : ''}
    </aside>`;
  }

  function shortcuts(state) {
    const buttons = state.loadout.map((id, index) => {
      const slot = index + 1;
      const equipped = catalog.skills[id];
      const label = `Atalho ${slot} · ${equipped?.name || 'Vazio'}`;
      return `<button type="button" class="seal-shortcut" data-action="chooseSlot" data-id="${slot}"
        aria-label="${label}" title="${label}" aria-expanded="${activeSlot === slot}" aria-controls="seal-slot-picker"
        style="--slot-ink:${equipped?.color || '#917044'}">
        <span class="seal-shortcut-key">${slot}</span>${equipped ? `<img src="${icon(equipped)}" alt="">` : '<span class="seal-shortcut-empty" aria-hidden="true">+</span>'}
      </button>`;
    });
    const starter = catalog.byElement[state.baseElement]?.skills[0].id;
    const invested = state.learnedElements.length > 1 || Object.entries(state.skillRanks).some(([id, rank]) => id !== starter || rank > 1);
    const reset = `<button type="button" class="seal-reset" data-action="resetSkills" data-id="points" ${invested ? '' : 'disabled'}>Resetar pontos</button>`;
    return `<div class="seal-shortcuts" role="group" aria-label="Atalhos de jutsus">${buttons.join('')}${reset}</div>`;
  }

  function shortcutPicker(state) {
    if (activeSlot === null) return '<section id="seal-slot-picker" hidden></section>';
    const options = Object.values(catalog.skills).filter(skill => state.skillRanks[skill.id] && !catalog.trainingRequirement(state, skill));
    const equippedId = state.loadout[activeSlot - 1];
    const rows = options.map(skill => {
      const equipped = skill.id === equippedId;
      return `<li><button type="button" data-action="equipSkill" data-id="${skill.id}" aria-current="${equipped}" style="--ink:${skill.color}">
        <img src="${icon(skill)}" alt=""><span><strong>${skill.name}</strong>
        <small>${catalog.byElement[skill.element].name} · Grau ${state.skillRanks[skill.id]}${equipped ? ' · Equipado' : ''}</small></span>
      </button></li>`;
    });
    return `<section id="seal-slot-picker" class="seal-picker" aria-labelledby="seal-picker-title">
      <header><h3 id="seal-picker-title">Equipar no atalho ${activeSlot}</h3>
      <button type="button" class="seal-picker-close" data-action="closePicker" data-id="${activeSlot}" aria-label="Fechar lista">×</button></header>
      ${rows.length ? `<ul>${rows.join('')}</ul>` : '<p>Aprenda um jutsu na roda para equipá-lo.</p>'}
    </section>`;
  }

  function focusShortcut(slot) {
    book.querySelector(`[data-action="chooseSlot"][data-id="${slot}"]`)?.focus({preventScroll:true});
  }

  function render(state) {
    if (!selectedId) selectedId = catalog.byElement[state.baseElement || 'fire'].skills[0].id;
    const skill = catalog.skills[selectedId];
    const focus = book.contains(document.activeElement) ? document.activeElement.dataset : null;
    document.getElementById('skill-points').textContent = state.skillPoints;
    book.innerHTML = `<div class="seal-layout">${shortcuts(state)}${wheel(state, skill)}${shortcutPicker(state)}
      ${activeSlot === null ? detail(state, skill) : ''}</div>`;
    if (focus?.action) {
      const target = book.querySelector(`[data-action="${focus.action}"][data-id="${focus.id}"]:not(:disabled)`)
        || book.querySelector(`[data-action="select"][data-id="${selectedId}"]`);
      target?.focus({preventScroll:true});
    }
  }
  book.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || activeSlot === null || busy) return;
    event.stopPropagation();
    closePicker();
  });

  function closePicker() {
    const slot = activeSlot;
    activeSlot = null;
    render(save.get());
    focusShortcut(slot);
  }

  book.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || busy) return;
    const {id} = button.dataset;
    let action = button.dataset.action;
    if (activeSlot !== null && action === 'select' && save.get().skillRanks[id]) action = 'equipSkill';
    if (action === 'closePicker' || (action === 'chooseSlot' && activeSlot === Number(id))) {
      closePicker();
      return;
    }
    if (action === 'chooseSlot') {
      activeSlot = Number(id);
      render(save.get());
      const picker = book.querySelector('#seal-slot-picker');
      const firstOption = picker.querySelector('[aria-current="true"]') || picker.querySelector('li button');
      (firstOption || picker.querySelector('.seal-picker-close')).focus({preventScroll:true});
      return;
    }
    if (action === 'select' || action === 'tab') {
      activeSlot = null;
      selectedId = action === 'tab' ? catalog.byElement[id].skills[0].id : id;
      render(save.get());
      return;
    }
    if (action === 'resetSkills' && !window.confirm('Devolver os pontos investidos e fechar os outros elementos? Apenas o primeiro jutsu do elemento inicial ficará no grau 1 e equipado.')) return;
    busy = true;
    const slot = activeSlot;
    try {
      const args = action === 'equipSkill' ? [Number(button.dataset.slot || slot) - 1, id] : action === 'resetSkills' ? [] : [id];
      const result = await save.action(action, ...args);
      if (!result.ok) window.RPG.showMessage(result.reason);
      else if (action === 'resetSkills') {
        activeSlot = null;
        selectedId = catalog.byElement[save.get().baseElement].skills[0].id;
        window.RPG.showMessage(`${result.refunded} ponto(s) devolvido(s).`);
      }
      else if (action === 'equipSkill' && slot !== null) {
        selectedId = id;
        activeSlot = null;
      }
    } finally {
      busy = false;
      render(save.get());
      if (slot !== null && activeSlot === null) focusShortcut(slot);
    }
  });
  window.ChakraUI = {render};
})();
