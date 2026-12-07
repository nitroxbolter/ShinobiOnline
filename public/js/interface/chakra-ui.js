(() => {
  'use strict';
  const book = document.getElementById('spellbook');
  const catalog = window.ShinobiElements;
  const save = window.RPGSaveSystem;
  const icon = skill => window.ElementalArt.icon(skill);
  let selectedId, activeSlot = null, busy = false, school = 'elemental';
  let selectedElementId, selectedPhysicalId;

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
    const physical = skill.element === 'taijutsu';
    const known = physical || state.learnedElements.includes(element.id);
    const elementGate = known ? '' : catalog.elementRequirement(state, element.id);
    const reason = catalog.trainingRequirement(state, skill);
    const cap = skill.gate ? 1 : catalog.rankCap;
    const canTrain = !reason && rank < cap && state.skillPoints > 0;
    const pips = Array.from({length:cap}, (_,i) => `<i class="${i < rank ? 'filled' : ''}"></i>`).join('');
    const hint = !known ? (elementGate || `Aprender ${element.style} libera ${element.skills[0].name}.`)
      : reason || (rank === cap ? 'Domínio máximo alcançado.' : !state.skillPoints ? 'Ganhe pontos ao subir de nível.' : '');
    const action = known ? `<button class="seal-invest" data-action="upgradeSkill" data-id="${skill.id}" ${canTrain ? '' : 'disabled'}>${rank ? 'Melhorar' : 'Aprender'} · 1 ponto</button>`
      : `<button class="seal-invest" data-action="learnElement" data-id="${element.id}" ${!elementGate && state.skillPoints >= catalog.elementCost ? '' : 'disabled'}>Aprender ${element.style} · ${catalog.elementCost} pontos</button>`;
    return `<aside class="seal-detail" style="--ink:${skill.gate ? window.ElementalArt.gateColor(skill.gate) : element.color}">
      <header class="seal-detail-head">
        <img class="seal-art" src="${icon(skill)}" alt="">
        <div><small>${physical ? (skill.gate ? 'Oito Portões' : 'Taijutsu') : element.style} · Nível ${skill.level}</small><h3>${skill.name}</h3></div>
      </header>
      <p>${skill.description}</p>
      <div class="seal-mastery"><span>Grau ${rank}/${cap}</span><div>${pips}</div></div>
      <dl><div><dt>Chakra</dt><dd>${stats.chakraCost}</dd></div><div><dt>Recarga</dt><dd>${stats.cooldown} s</dd></div>${physical ? `<div><dt>${skill.gate ? 'Bônus físico' : 'Dano base'}</dt><dd>${skill.gate ? '+'+Math.round(skill.physicalBonus*100)+'%' : stats.damage}</dd></div>` : ''}</dl>
      ${skill.gate ? `<p class="seal-hint">Duração ${stats.duration.toFixed(1)} s · Velocidade +${Math.round(stats.speedBonus*100)}% · Vida −${(stats.healthDrain*100).toFixed(1)}%/s</p>` : ''}
      ${hint ? `<p class="seal-hint">${hint}</p>` : ''}
      ${action}${rank && !reason ? `<div class="seal-equip"><small>Equipar no atalho</small><div>${state.loadout.map((id, i) =>
        `<button data-action="equipSkill" data-id="${skill.id}" data-slot="${i+1}" aria-label="Equipar ${skill.name} no atalho ${i+1}" aria-pressed="${id === skill.id}" ${id === skill.id ? 'disabled' : ''}>${i+1}</button>`).join('')}</div></div>` : ''}
    </aside>`;
  }

  function taijutsuTree(state) {
    const card = (skill, index) => {
      const rank = state.skillRanks[skill.id] || 0;
      const reason = catalog.trainingRequirement(state, skill);
      const chosen = selectedId === skill.id;
      const name = skill.gate ? skill.name.replace(/^\d+º Portão: /, '') : skill.name;
      const label = skill.gate ? `Portão ${String(skill.gate).padStart(2,'0')}` : `Técnica ${String(index + 1).padStart(2,'0')}`;
      const status = rank ? skill.gate ? 'Aberto' : `Grau ${rank}/5` : `Nível ${skill.level}`;
      return `<button type="button" class="tai-card ${skill.gate ? 'tai-gate-card' : ''} ${rank ? 'known' : reason ? 'locked' : 'open'}" data-action="select" data-id="${skill.id}" aria-pressed="${chosen}" aria-label="${skill.name} · ${status}" title="${reason || skill.description}" style="--tai-accent:${skill.gate ? window.ElementalArt.gateColor(skill.gate) : '#e7bd78'}">
        <span class="tai-card-label">${label}</span><span class="tai-card-icon"><img src="${icon(skill)}" alt=""></span><strong>${name}</strong><small>${status}</small></button>`;
    };
    return `<div class="tai-tree"><header><span class="eyebrow">COMBATE CORPORAL</span><h3>Técnicas de Taijutsu</h3><p>Aprenda por pontos, melhore até o grau 5 e equipe nos atalhos.</p></header>
      <div class="tai-card-grid">${catalog.physical.map(card).join('')}</div>
      <header><span class="eyebrow">CAMINHO DOS PORTÕES</span><h3>Os Oito Portões</h3><p>Abra em sequência. Cada portão custa um ponto; o efeito dura alguns segundos em combate.</p></header>
      <div class="tai-card-grid tai-gates">${catalog.gates.map(card).join('')}</div></div>`;
  }

  function shortcuts(state) {
    const buttons = state.loadout.map((id, index) => {
      const slot = index + 1;
      const equipped = catalog.skills[id];
      const label = `Atalho ${slot} · ${equipped?.name || 'Vazio'}`;
      return `<button type="button" class="seal-shortcut" data-action="chooseSlot" data-id="${slot}"
        aria-label="${label}" title="${label}" aria-expanded="${activeSlot === slot}" aria-controls="seal-slot-picker"
        style="--slot-ink:${equipped?.gate ? window.ElementalArt.gateColor(equipped.gate) : equipped?.color || '#917044'}">
        <span class="seal-shortcut-key">${slot}</span>${equipped ? `<img src="${icon(equipped)}" alt="">` : '<span class="seal-shortcut-empty" aria-hidden="true">+</span>'}
      </button>`;
    });
    const starter = catalog.byElement[state.baseElement]?.skills[0].id;
    const invested = state.learnedElements.length > 1 || Object.entries(state.skillRanks).some(([id, rank]) => id !== starter || rank > 1);
    const reset = `<button type="button" class="seal-reset" data-action="resetSkills" data-id="points" ${invested ? '' : 'disabled'}>Resetar pontos</button>`;
    return `<div class="seal-shortcuts" role="group" aria-label="Atalhos de técnicas">${buttons.join('')}${reset}</div>`;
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
    if (state.baseElement === 'taijutsu') school = 'taijutsu';
    if (!selectedId) selectedId = catalog.byElement[state.baseElement || 'fire'].skills[0].id;
    if (state.baseElement === 'taijutsu' && catalog.skills[selectedId]?.element !== 'taijutsu') selectedId = catalog.physical[0].id;
    const skill = catalog.skills[selectedId];
    const focus = book.contains(document.activeElement) ? document.activeElement.dataset : null;
    document.getElementById('skill-points').textContent = state.skillPoints;
    book.innerHTML = `<div class="grimoire-tabs" role="tablist" aria-label="Tipos de técnicas">
      <button type="button" role="tab" data-action="school" data-id="elemental" aria-selected="${school === 'elemental'}" ${state.baseElement === 'taijutsu' ? 'disabled title="Bloqueado para ninjas de Taijutsu"' : ''}>Ninjutsu Elemental</button>
      <button type="button" role="tab" data-action="school" data-id="taijutsu" aria-selected="${school === 'taijutsu'}">Taijutsu</button>
      ${state.baseElement === 'taijutsu' ? '<small>Jutsus elementais bloqueados neste caminho.</small>' : ''}</div>
      <div class="seal-layout ${school === 'taijutsu' ? 'tai-layout' : ''}">${shortcuts(state)}${school === 'taijutsu' ? taijutsuTree(state) : wheel(state, skill)}${shortcutPicker(state)}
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
    if (action === 'school') {
      if (save.get().baseElement === 'taijutsu' && id === 'elemental') return;
      if (school !== id) {
        if (school === 'taijutsu') selectedPhysicalId = selectedId;
        else selectedElementId = selectedId;
        school = id;
        selectedId = id === 'taijutsu' ? selectedPhysicalId || catalog.physical[0].id
          : selectedElementId || catalog.byElement[save.get().baseElement || 'fire'].skills[0].id;
      }
      activeSlot = null;
      render(save.get());
      return;
    }
    if (action === 'select' || action === 'tab') {
      activeSlot = null;
      selectedId = action === 'tab' ? catalog.byElement[id].skills[0].id : id;
      render(save.get());
      return;
    }
    if (action === 'resetSkills' && !window.confirm('Devolver os pontos investidos em jutsus, Taijutsu e portões? Apenas o primeiro jutsu do elemento inicial ficará no grau 1 e equipado.')) return;
    busy = true;
    const slot = activeSlot;
    try {
      const args = action === 'equipSkill' ? [Number(button.dataset.slot || slot) - 1, id] : action === 'resetSkills' ? [] : [id];
      const result = await save.action(action, ...args);
      if (!result.ok) window.RPG.showMessage(result.reason);
      else if (action === 'resetSkills') {
        activeSlot = null;
        school = save.get().baseElement === 'taijutsu' ? 'taijutsu' : 'elemental';
        selectedElementId = selectedId = catalog.byElement[save.get().baseElement].skills[0].id;
        selectedPhysicalId = null;
        window.RPG.showMessage(`${result.refunded} ponto(s) devolvido(s).`);
      }
      else if (action === 'equipSkill' && slot !== null) {
        selectedId = id;
        school = catalog.skills[id]?.element === 'taijutsu' ? 'taijutsu' : 'elemental';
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
