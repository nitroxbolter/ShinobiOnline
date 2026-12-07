(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const areaSelect = $('dev-area');
  const roomSelect = $('dev-room');
  const difficultySelect = $('dev-difficulty');
  const creatureList = $('dev-creatures');
  const creatureArea = $('dev-creature-area');
  const canvas = $('dev-size-grid');
  const ctx = canvas.getContext('2d');
  const routeSelect = $('dev-route');
  const tabs = [...document.querySelectorAll('[data-dev-tab]')];
  const db = window.ItemDatabase;
  const labels = { maxHp:'Vida', attack:'Ataque', critical:'Crítico', dodge:'Esquiva', defense:'Defesa', speed:'Velocidade',
    criticalDamage:'Dano crítico', lifeSteal:'Roubo de vida', chakraRegen:'Regeneração de chakra' };
  const whole = new Set(['attack', 'maxHp', 'defense']);
  const format = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const percent = n => format(100 * n) + '%';
  const value = (key, n) => key === 'chakraRegen' ? format(n) + '/s' : whole.has(key) ? format(n) : percent(n);
  let catalog, selectedCreature, request = 0;

  function openTab(key) {
    for (const tab of tabs) {
      const active = tab.dataset.devTab === key;
      tab.setAttribute('aria-pressed', String(active));
      $(tab.getAttribute('aria-controls')).hidden = !active;
    }
  }

  function drawGrid(creature) {
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#101719';
    ctx.fillRect(0, 0, width, height);
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 20) {
      ctx.strokeStyle = x % 100 === 0 ? '#537080' : '#263940';
      ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, height); ctx.stroke();
    }
    for (let y = 0; y <= height; y += 20) {
      ctx.strokeStyle = y % 100 === 0 ? '#537080' : '#263940';
      ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(width, y + .5); ctx.stroke();
    }
    ctx.fillStyle = '#c1d8df';
    ctx.font = '12px monospace';
    ctx.fillText('1 quadrado = 20 px', 12, 19);
    if (!creature) return;

    const floor = height - 10;
    const left = Math.round(width / 2 - creature.width / 2);
    const top = floor - creature.height;
    const frame = window.enemyFrames[creature.art]?.walk?.[0];
    if (frame) {
      const image = frame.image;
      const scale = frame.scale * (creature.boss ? 1.15 : 1);
      ctx.imageSmoothingEnabled = false;
      ctx.filter = creature.filter;
      ctx.drawImage(image, width / 2 - frame.anchor * scale, floor - frame.feet * scale,
        image.width * scale, image.height * scale);
      ctx.filter = 'none';
    }
    ctx.fillStyle = '#6be5ff22';
    ctx.fillRect(left, top, creature.width, creature.height);
    ctx.strokeStyle = '#81e8ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(left + 1, top + 1, creature.width - 2, creature.height - 2);
    ctx.fillStyle = '#fff0d8';
    ctx.fillText(`${creature.width} × ${creature.height} px`, left, Math.max(38, top - 8));
    ctx.fillStyle = '#d2a875';
    ctx.fillRect(20, floor, width - 40, 2);
  }

  function itemCard(item, note) {
    return `<article class="dev-item"><img loading="lazy" src="${item.asset}" alt=""><div><strong>${item.name}</strong><small>${note}</small></div></article>`;
  }

  function showCreature(id) {
    const c = catalog.creatures.find(entry => entry.id === id);
    if (!c) return;
    selectedCreature = id;
    for (const button of creatureList.children) button.setAttribute('aria-pressed', String(button.dataset.creature === id));
    $('dev-creature-title').textContent = c.name;
    $('dev-size-grid').setAttribute('aria-label', `${c.name} em repouso, colisão de ${c.width} por ${c.height} pixels`);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    window.enemyFrames.ready.then(() => { if (selectedCreature === id) drawGrid(c); });
    $('dev-creature-detail').innerHTML = `<div class="dev-metrics"><span>HP base<b>${c.hp}</b></span><span>Dano base<b>${c.damage}</b></span><span>Defesa<b>${c.defense}</b></span></div>
      ${c.boss ? 'Chefe' : c.heavy ? 'Criatura pesada' : 'Criatura comum'} · ${c.speed} px/s · Alcance ${c.attackRange} px<br>
      Efeito próprio por acerto: ${c.effect ? catalog.effects[c.effect].name : 'nenhum'}<br>
      Locais: ${c.maps.join(', ') || 'sem estágio atribuído'}`;
    const guarantee = c.guaranteedOnKill && !c.boss
      ? ` O ${c.guaranteedOnKill}º abate de criatura com tabela padrão garante um item se os anteriores ficaram sem drop.` : '';
    $('dev-drop-rate').textContent = `Chance no Fácil: ${percent(c.chance)} por abate${c.boss ? '' : ' · '+percent(c.eliteChance)+' se for elite'}. É preciso ter espaço no inventário.${guarantee}`;
    $('dev-drops').innerHTML = c.items.map(itemId => itemCard(db.byId[itemId], percent(1 / c.items.length) + ' entre os drops desta criatura')).join('') || 'Nenhum item configurado.';
    const editor = $('dev-loot-editor');
    editor.hidden = !catalog.canEditLoot;
    editor.open = false;
    if (catalog.canEditLoot) {
      $('dev-loot-status').textContent = '';
      $('dev-chance').value = Number((c.chance * 100).toFixed(2));
      $('dev-elite-chance').value = Number((c.eliteChance * 100).toFixed(2));
      $('dev-elite-label').hidden = c.boss;
      $('dev-loot-options').innerHTML = '<legend>Itens possíveis</legend>' + catalog.items.map(i =>
        `<label><input type="checkbox" value="${i.id}" ${c.items.includes(i.id) ? 'checked' : ''}> ${i.name}</label>`).join('');
    }
  }

  $('dev-loot-form').addEventListener('submit', async event => {
    event.preventDefault();
    const kind = selectedCreature;
    const button = event.currentTarget.querySelector('button');
    button.disabled = true;
    const chance = Number($('dev-chance').value) / 100;
    const eliteChance = Number($('dev-elite-chance').value) / 100;
    const items = [...$('dev-loot-options').querySelectorAll(':checked')].map(input => input.value);
    try {
      const response = await fetch('api/dev/loot', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({kind, items, chance, eliteChance}) });
      if (!response.ok) throw Error();
      const {table} = await response.json();
      Object.assign(catalog.creatures.find(c => c.id === kind), { guaranteedOnKill: null }, table);
      if (selectedCreature === kind) {
        showCreature(kind);
        $('dev-loot-editor').open = true;
        $('dev-loot-status').textContent = ' Drops salvos.';
      }
    } catch {
      if (selectedCreature === kind) $('dev-loot-status').textContent = ' Falha ao salvar os drops.';
    } finally { button.disabled = false; }
  });

  function renderCatalog(data) {
    creatureArea.replaceChildren(new Option('Todos os locais','all'), ...data.areas.map(area => new Option(area.name,area.id)));
    renderCreatureList();
    $('dev-items').innerHTML = data.items.map(i => itemCard(i, [db.families.find(f => f.id === i.family)?.label || i.family, db.rarity[i.rarity].label, 'Nível ' + i.requiredLevel, i.price + ' ◆',
      ...Object.entries(i.stats).map(([k,n]) => labels[k] + ' ' + value(k,n))].join(' · '))).join('');
    $('dev-jutsus').innerHTML = data.skills.map(s => `<article class="dev-item"><img loading="lazy" src="${window.ElementalArt.icon(window.ShinobiElements.skills[s.id])}" alt=""><div><strong>${s.name}</strong><small>${s.description}</small><span>Dano ${s.damage} · Recarga ${s.cooldown}s · Chakra ${s.chakraCost}</span>${s.effects.map(id => data.effects[id].name).join(' · ')}</div></article>`).join('');
    $('dev-effects').innerHTML = Object.entries(data.effects).map(([id,e]) => `<article class="dev-item"><div><strong>${e.name}</strong><span>${e.description}</span><small>Jutsus: ${data.skills.filter(s => s.effects.includes(id)).map(s => s.name).join(', ')}</small><small>Criaturas: ${data.creatures.filter(c => c.effect === id).map(c => c.name).join(', ')}</small></div></article>`).join('');
    $('dev-specials').innerHTML = `<table class="dev-table"><thead><tr><th>Atributo</th>${db.qualities.map(q => '<th>' + db.rarity[q].label + '</th>').join('')}</tr></thead><tbody>${Object.values(db.affixes).map(a =>
      `<tr><th>${labels[a.stat]}</th>${db.qualities.map((_,rank) => '<td>' + (rank >= (a.minRank || 1) ? '+' + value(a.stat, a.value * rank) : '—') + '</td>').join('')}</tr>`).join('')}</tbody></table>`;
  }

  function renderCreatureList() {
    if (!catalog) return;
    const filtered = catalog.creatures.filter(c => creatureArea.value === 'all' || c.mapIds.includes(creatureArea.value));
    $('dev-creature-count').textContent = `(${filtered.length} / ${catalog.creatures.length})`;
    creatureList.innerHTML = filtered.map(c => `<button type="button" data-creature="${c.id}"><strong>${c.name}</strong><span>${c.boss ? 'Chefe' : c.heavy ? 'Pesada' : 'Comum'} · HP ${c.hp} · ${c.maps.join(', ') || 'Sem local'}</span></button>`).join('') || '<p>Nenhuma criatura neste local.</p>';
    showCreature(filtered.some(c => c.id === selectedCreature) ? selectedCreature : filtered[0]?.id);
  }

  function updatePhaseOptions() {
    const area = catalog.areas[Number(areaSelect.value)];
    routeSelect.options[1].disabled = !area.parent;
    if (!area.parent) routeSelect.value = '0';
    const previous = roomSelect.value || '0';
    roomSelect.replaceChildren(...area.labels.map((label,i) => new Option(routeSelect.value === '1' ? 'Trecho ' + (i + 1) : (i + 1) + ' · ' + label, i)));
    roomSelect.value = previous;
  }

  function renderWaves(data) {
    const byId = Object.fromEntries(data.creatures.map(c => [c.id,c]));
    const total = data.waves.reduce((sum,wave) => sum + wave.length, 0);
    const diff = data.difficulties[data.selection.difficulty];
    $('dev-stage-total').textContent = `${data.waves.length} estágios · ${total} criaturas · Elite ${percent(diff.eliteChance)} · Drop ×${format(diff.drop)}`;
    $('dev-waves').innerHTML = `<table class="dev-table"><thead><tr><th>Estágio</th><th>Total</th><th>Criaturas</th></tr></thead><tbody>${data.waves.map((wave,i) => {
      const counts = new Map();
      for (const id of wave) counts.set(id, (counts.get(id) || 0) + 1);
      const roster = [...counts].map(([id,n]) => `<button class="dev-wavelink" type="button" data-inspect="${id}">${n} × ${byId[id].name}</button>`).join(' · ');
      return `<tr><td>${i+1}</td><td>${wave.length}</td><td>${roster}</td></tr>`;
    }).join('')}</tbody></table>`;
  }

  async function load() {
    const current = ++request;
    const query = new URLSearchParams({ area:areaSelect.value || 0, difficulty:difficultySelect.value || 0, room:roomSelect.value || 0, road:routeSelect.value });
    try {
      const response = await fetch('api/dev/catalog?' + query);
      if (!response.ok) throw Error('Falha ao consultar o servidor.');
      const data = await response.json();
      if (current !== request) return;
      const first = !catalog;
      catalog = data;
      if (first) {
        areaSelect.replaceChildren(...data.areas.map((area,i) => new Option(area.name,i)));
        difficultySelect.replaceChildren(...data.difficulties.map((d,i) => new Option(d.name,i)));
        updatePhaseOptions();
        renderCatalog(data);
      } else renderCreatureList();
      renderWaves(data);
      $('dev-summary').textContent = '';
    } catch (error) {
      if (current === request) $('dev-summary').textContent = 'Erro ao carregar catálogo. ' + error.message;
    }
  }

  tabs.forEach(tab => tab.addEventListener('click', () => openTab(tab.dataset.devTab)));
  areaSelect.addEventListener('change', () => { roomSelect.value = '0'; updatePhaseOptions(); load(); });
  routeSelect.addEventListener('change', () => { updatePhaseOptions(); load(); });
  for (const select of [roomSelect, difficultySelect]) select.addEventListener('change', load);
  creatureList.addEventListener('click', event => {
    const button = event.target.closest('[data-creature]');
    if (button) showCreature(button.dataset.creature);
  });
  creatureArea.addEventListener('change', renderCreatureList);
  $('dev-waves').addEventListener('click', event => {
    const button = event.target.closest('[data-inspect]');
    if (button) { creatureArea.value = 'all'; renderCreatureList(); openTab('creatures'); showCreature(button.dataset.inspect); }
  });
  let trainingBusy = false;
  function renderTraining() {
    const active=Boolean(window.RPGSaveSystem.get().training);
    $('training-enter').hidden=active;
    $('training-start').disabled=!active || trainingBusy;
    $('training-return').disabled=!active || trainingBusy;
    document.querySelectorAll('[data-training-menu]').forEach(button=>{button.disabled=!active;});
  }
  async function trainingAction(data,button) {
    if(trainingBusy)return false;
    trainingBusy=true;button.disabled=true;$('training-status').textContent='';
    try {
      if(data.action==='preset'&&!window.RPGSaveSystem.get().training){
        const enter=await window.RPGSaveSystem.request('dev/training',{action:'enter'});
        if(!enter.ok)throw Error(enter.reason);
      }
      const result=await window.RPGSaveSystem.request('dev/training',data);
      if(!result.ok)throw Error(result.reason);
      renderTraining();
      return true;
    }catch(error){$('training-status').textContent=error.message;return false;}
    finally{trainingBusy=false;button.disabled=false;}
  }
  $('training-enter').addEventListener('click',event=>trainingAction({action:'enter'},event.currentTarget));
  document.querySelectorAll('[data-training-preset]').forEach(button=>button.addEventListener('click',()=>trainingAction({action:'preset',preset:button.dataset.trainingPreset},button)));
  $('training-exit').addEventListener('click',async event=>{if(await trainingAction({action:'leave'},event.currentTarget))window.RPG.openMenu('developer');});
  document.querySelectorAll('[data-training-menu]').forEach(button=>button.addEventListener('click',()=>window.RPG.openMenu(button.dataset.trainingMenu)));
  async function saveAndStartTraining(button) {
    if(trainingBusy || !window.RPGSaveSystem.get().training)return;
    trainingBusy=true;button.disabled=true;
    const label=button.textContent;button.textContent='Salvando…';
    try {
      const previous=await window.RPGSaveSystem.whenIdle();
      if(previous?.ok===false)throw Error(previous.reason||'Não foi possível salvar a build.');
      const result=await window.RPGSaveSystem.request('dev/training',{action:'save'});
      if(!result.ok)throw Error(result.reason);
      window.dispatchEvent(new CustomEvent('training:start'));
    }catch(error){window.RPG.showMessage(error.message);}
    finally{trainingBusy=false;button.textContent=label;renderTraining();}
  }
  $('training-start').addEventListener('click',event=>saveAndStartTraining(event.currentTarget));
  $('training-return').addEventListener('click',event=>saveAndStartTraining(event.currentTarget));
  window.addEventListener('rpg:changed',renderTraining);
  const oldLoad=load;
  window.DevUI={open(){renderTraining();return oldLoad();}};
})();
