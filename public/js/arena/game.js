(() => {
  'use strict';

  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const shell = document.querySelector('.game-shell');
  const skillButtons = [...document.querySelectorAll('[data-skill]')];
  const physicalIcons = new Map();
  const save = window.RPGSaveSystem;
  const { skills } = window.ShinobiElements;
  const ui = {
    layer: document.getElementById('screen-layer'),
    start: document.getElementById('start-card'),
    end: document.getElementById('end-card'),
    startButton: document.getElementById('start-button'),
    restartButton: document.getElementById('restart-button'),
    nextPhaseButton: document.getElementById('next-phase-button'),
    menuButton: document.getElementById('menu-button'),
    exitButton: document.getElementById('exit-room'),
    endTitle: document.getElementById('end-title'),
    endCopy: document.getElementById('end-copy'),
    endEyebrow: document.getElementById('end-eyebrow'),
    endSymbol: document.getElementById('end-symbol'),
    roomTitle: document.getElementById('room-title'),
    roomProgress: document.getElementById('room-progress'),
    hpText: document.getElementById('hp-text'),
    hpFill: document.getElementById('hp-fill'),
    chakraText: document.getElementById('chakra-text'),
    chakraFill: document.getElementById('chakra-fill'),
    gateStatus: document.getElementById('gate-status'),
    toast: document.getElementById('room-toast'),
    toastTitle: document.getElementById('toast-title'),
    toastCopy: document.getElementById('toast-copy'),
    comboFloat: document.getElementById('combo-float'),
  };

  const { areas, difficulties, gameplayPace, arena: { width, height } } = window.RPG_CONFIG;
  const roomBackgrounds = new Map();
  const roomBackgroundsReady = [...new Set(areas.map(area => area.background))].map(background => {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Não foi possível carregar o cenário ${background}.`));
      roomBackgrounds.set(background, image);
      image.src = background;
    });
  });


  let clock = 0;
  let gameState = 'menu';
  let areaIndex = 0;
  let difficultyIndex = 0;
  let cameraX = 0;
  let viewWidth = width;
  let player;
  let enemies = [];
  let particles = [];
  let floaters = [];
  let impactWaves = [];
  let projectiles = [];
  let enemyProjectiles = [];
  let loadout = [];
  let ninjaLook = window.ninjaDoll.look(save.get());
  let toastTimeout;
  let comboTimeout;
  let runId;
  let awaitingRun = false;
  let lastEvent = 0;
  let priorWorld;
  let world;
  let receivedAt = 0;
  const keys = new Set();
  const pressedMovementCodes = new Set();
  let lastMoveDirection = 'right';
  const touchPointers = new Map();
  const actions = [];

  const groundY = () => height - 124;
  const area = () => areas[areaIndex];

  const mobileGraphics = matchMedia('(pointer: coarse)').matches;
  let lastPaint = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, mobileGraphics ? 1 : 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const portrait = rect.height > rect.width * 1.05;
    const scale = Math.min(canvas.width / (portrait ? 700 : width), canvas.height / height);
    viewWidth = Math.min(width, canvas.width / scale);
    const offsetX = viewWidth >= width ? (canvas.width - width * scale) / 2 : 0;
    const offsetY = (canvas.height - height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  function updateSkillbar() {
    const active = gameState === 'playing' && player;
    const comboCancelable = Boolean(player?.comboSequence) || clock * 1000 < (player?.comboRecoveryUntil || 0);
    const busy = world?.transition || player?.ninjaAction || player?.backDashRemaining > 0 || clock < player?.stunnedUntil ||
      (!comboCancelable && player?.nextAttackAt > clock * 1000);
    for (const button of skillButtons) {
      const slot = Number(button.dataset.skill) - 1;
      const move = window.ShinobiElements.ranked(loadout[slot],save.get().skillRanks[loadout[slot]]||1);
      const remaining = Math.max(0, (player?.skillReadyAt[slot] || 0) - clock * 1000);
      button.disabled = !active || !move || Boolean(busy) || remaining > 0 || player.chakra < move.chakraCost;
      button.style.setProperty('--cooldown', move ? String(Math.min(1, remaining / (move.cooldown * 1000))) : '0');
      button.classList.toggle('is-active', active && player.ninjaAction?.slot === slot);
      button.querySelector('.skill-cooldown').textContent = remaining > 0 ? `${Math.ceil(remaining / 1000)}s` : '';
    }
  }

  function paintSkillIcons() {
    for (const button of skillButtons) {
      const slot = Number(button.dataset.skill) - 1;
      const move = window.ShinobiElements.ranked(loadout[slot],save.get().skillRanks[loadout[slot]]||1);
      const icon = button.querySelector('canvas');
      const iconCtx = icon.getContext('2d');
      iconCtx.clearRect(0, 0, icon.width, icon.height);
      button.setAttribute('aria-label', move ? `${slot + 1}: ${move.name}` : `Atalho ${slot + 1} vazio`);
      button.title = move?.name || 'Atalho vazio';
      button.classList.toggle('taijutsu-slot', move?.element === 'taijutsu');
      button.classList.toggle('gate-slot', Boolean(move?.gate));
      if (move?.gate) button.style.setProperty('--gate-ink', window.ElementalArt.gateColor(move.gate));
      else button.style.removeProperty('--gate-ink');
      if (!move) continue;
      if (move.element === 'taijutsu') {
        let image = physicalIcons.get(move.id);
        if (!image) {
          image = new Image();
          physicalIcons.set(move.id, image);
          image.onload = paintSkillIcons;
          image.src = window.ElementalArt.icon(move);
        }
        if (image.complete && image.naturalWidth) iconCtx.drawImage(image, 8, 8, 104, 104);
        continue;
      }
      const sprite = window.JutsuEffects.frame(move.id, 3);
      if (sprite) {
        iconCtx.save();
        iconCtx.shadowColor = move.color;
        iconCtx.shadowBlur = 18;
        iconCtx.drawImage(sprite, 8, 2, 104, 104);
        iconCtx.restore();
      }
    }
  }

  function showToast(title, copy, duration = 2400) {
    clearTimeout(toastTimeout);
    ui.toastTitle.textContent = title;
    ui.toastCopy.textContent = copy;
    ui.toast.classList.remove('fade');
    toastTimeout = setTimeout(() => ui.toast.classList.add('fade'), duration);
  }

  function showCombo(text) {
    ui.comboFloat.textContent = text;
    ui.comboFloat.classList.add('show');
    clearTimeout(comboTimeout);
    comboTimeout = setTimeout(() => ui.comboFloat.classList.remove('show'), 620);
  }

  function updateHud() {
    if (!player) return;
    const hp = Math.max(0, Math.ceil(player.hp));
    ui.hpText.textContent = `${hp} / ${Math.ceil(player.maxHp || 100)}`;
    ui.hpFill.style.width = `${Math.min(100, hp / (player.maxHp || 100) * 100)}%`;
    ui.chakraText.textContent = `${Math.floor(player.chakra)} / ${player.maxChakra}`;
    ui.chakraFill.style.width = `${Math.min(100, player.chakra / player.maxChakra * 100)}%`;
    ui.gateStatus.hidden = !player.gateNumber;
    if (player.gateNumber) ui.gateStatus.textContent = `PORTÃO ${player.gateNumber} · ${Math.ceil(Math.max(0, player.gateUntil - clock))}s · −${(player.gateDrain * 100).toFixed(1)}% vida/s`;
    updateSkillbar();
  }


  function presentResult(result, roomIndex) {
    shell.classList.remove('is-playing', 'shake');
    ui.layer.classList.remove('hidden');
    ui.start.classList.add('hidden');
    ui.end.classList.remove('hidden');
    ui.endEyebrow.textContent = `${area().name} · ${difficulties[difficultyIndex].name}`;
    ui.endTitle.textContent = result.won ? 'FASE CONCLUÍDA' : 'VOCÊ FOI DERROTADO';
    const rewards = `${result.xp} XP e ${result.coins} moedas`;
    const unlocks = [result.unlockDifficulty && `${result.unlockDifficulty} liberado neste mapa.`, result.unlockMap && `${result.unlockMap} liberado.`].filter(Boolean).join(' ');
    ui.endCopy.textContent = result.won ? `Fase ${roomIndex + 1} concluída! Você recebeu ${rewards}. ${unlocks}`
      : `Você chegou à fase ${roomIndex + 1} e recebeu ${rewards}.`;
    ui.endSymbol.textContent = result.won ? '✦' : '✹';
    const { origin, difficulty, key, stage } = activeMission;
    ui.nextPhaseButton.hidden = !result.won ||
      !window.ShinobiJourney.mission(save.get(), origin, difficulty, key, stage + 1);
  }

  const introPanel = document.querySelector('.boss-intro');
  const portraitCanvas = introPanel.querySelector('canvas');
  introPanel.querySelector('button').addEventListener('click', () => pushAction('skipIntro'));
  function renderIntro(intro) {
    introPanel.hidden = !intro;
    if (!intro) return;
    introPanel.querySelector('strong').textContent = intro.name;
    const frames = window.enemyFrames[intro.art]?.attack;
    if (!frames?.length) return;
    const sprite = frames[Math.min(frames.length - 1, Math.floor((2.5 - intro.remaining) * 1.8))];
    const brush = portraitCanvas.getContext('2d');
    brush.clearRect(0, 0, 240, 190);
    brush.imageSmoothingEnabled = false;
    const size = Math.min(235 / sprite.image.width, 188 / sprite.image.height);
    const w = sprite.image.width * size, h = sprite.image.height * size;
    brush.drawImage(sprite.image, (240 - w) / 2, 190 - h, w, h);
  }

  let previousEnemies = new Map();
  function receive(next) {
    renderIntro(next.transition ? null : next.bossIntro);
    const changedRoom = !world || world.roomIndex !== next.roomIndex;
    priorWorld = changedRoom ? null : world;
    previousEnemies = new Map((priorWorld?.enemies || []).map(e=>[e.id,e]));
    receivedAt = performance.now();
    world = next;
    const previousState = gameState;
    ({ clock, gameState, areaIndex, difficultyIndex, player, enemies, particles, floaters, impactWaves, projectiles, enemyProjectiles, loadout } = next);
    if (changedRoom) {
      window.DashEffects.clear();
      ui.exitButton.setAttribute('aria-label', next.training ? 'Voltar à build de treino' : 'Voltar ao mapa');
      ui.roomTitle.hidden = next.training;
      ui.roomProgress.hidden = next.training;
      ui.toast.hidden = next.training;
      ui.roomTitle.textContent = next.training ? 'SALA DE TREINO' : activeMission?.key?.startsWith('road/') ? 'Rota · '+area().name : area().labels[next.roomIndex];
      paintSkillIcons();
    }
    const waveProgress = `Sala ${next.waveIndex + 1}/${next.waveCount} · Inimigos restantes: ${next.waveRemaining}/${next.waveEnemies}`;
    ui.roomProgress.textContent = next.training ? '' : `${difficulties[difficultyIndex].name} · Fase ${next.roomIndex + 1}/${area().rooms.length} · ${waveProgress}`;
    for (const { id, type, value, copy, duration } of next.events) {
      lastEvent = id;
      if (type === 'toast') showToast(value, copy, duration);
      else if (type === 'combo') showCombo(value);
      else if (type === 'audio') window.GameAudio.play(value);
      else if ((type === 'dashStart' || type === 'dashEnd') && save.get().settings.effects) {
        window.DashEffects.spawn(type === 'dashEnd', value, ninjaLook);
      }
      else if (type === 'shake' && !mobileGraphics) {
        shell.classList.remove('shake');
        void shell.offsetWidth;
        shell.classList.add('shake');
      }
    }
    updateHud();
    if (next.result && previousState === 'playing') presentResult(next.result, next.roomIndex);
  }

  let activeMission;
  async function startRun(mission) {
    if (ui.startButton.disabled || awaitingRun) return;
    awaitingRun = true;
    ui.menuButton.disabled = true;
    try {
      const result = await save.startRun(mission);
      if (!result.ok) {
        window.RPG.showMessage(result.reason);
        return;
      }
      document.getElementById('asset-status').textContent = '';
      activeMission = mission;
      runId = result.id;
      world = priorWorld = null;
      lastEvent = 0;
      keys.clear();
      touchPointers.clear();
      document.querySelectorAll('.touch-controls .pressed').forEach(button => button.classList.remove('pressed'));
      actions.length = 0;
      shell.classList.add('is-playing');
      ui.layer.classList.add('hidden');
      ui.start.classList.remove('hidden');
      ui.end.classList.add('hidden');
      receive(result.world);
      poll(runId);
    } catch {
      document.getElementById('asset-status').textContent = 'Não foi possível iniciar a partida.';
    } finally {
      awaitingRun = false;
      ui.menuButton.disabled = false;
    }
  }

  async function poll(id) {
    if (runId !== id || gameState !== 'playing') return;
    const held = movementState();
    try {
      const packet = await save.request('run/input', { id, held, actions: actions.splice(0, 6), after: lastEvent, revision: save.get().revision });
      if (runId !== id) return;
      if (!packet.ok) {
        returnToMenu();
        document.getElementById('asset-status').textContent = packet.reason;
        return;
      }
      receive(packet.world);
      setTimeout(() => poll(id), 40);
    } catch {
      keys.clear();
      pressedMovementCodes.clear();
      actions.length = 0;
      if (runId !== id) return;
      showToast('CONEXÃO PAUSADA', 'A partida fica pausada enquanto o servidor não responde.');
      setTimeout(() => poll(id), 550);
    }
  }

  function returnToMenu() {
    const id = runId;
    runId = null;
    introPanel.hidden = true;
    if (id) save.request('run/stop', { id }).catch(() => {});
    gameState = 'menu';
    window.DashEffects.clear();
    world = priorWorld = null;
    player = null;
    keys.clear();
    touchPointers.clear();
    document.querySelectorAll('.touch-controls .pressed').forEach(button => button.classList.remove('pressed'));
    actions.length = 0;
    shell.classList.remove('is-playing', 'shake');
    ui.layer.classList.remove('hidden');
    ui.start.classList.remove('hidden');
    ui.end.classList.add('hidden');
    window.RPG.render();
    if (save.get().training) window.RPG.openMenu('developer');
    else window.JourneyMap.resume();
  }

  let skyCache;
  let skyCacheKey;
  function drawSky() {
    const map = area();
    const image = roomBackgrounds.get(map.background);
    if (!image?.complete || !image.naturalWidth) {
      ctx.fillStyle = '#14221e';
      ctx.fillRect(0, 0, width, height);
      return;
    }
    const scale = groundY() / (image.naturalHeight * map.groundRatio);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    const skyKey = [map.background, map.filter, drawWidth, drawHeight].join('|');
    if (mobileGraphics) {
      if (skyCacheKey !== skyKey) {
        skyCache = document.createElement('canvas');
        skyCache.width = width; skyCache.height = height;
        const brush = skyCache.getContext('2d');
        if (map.filter) brush.filter = map.filter;
        brush.drawImage(image, (width - drawWidth) / 2, 0, drawWidth, drawHeight);
        skyCacheKey = skyKey;
      }
      ctx.drawImage(skyCache, 0, 0);
    } else {
      ctx.save();
      if (map.filter) ctx.filter = map.filter;
      ctx.drawImage(image, (width - drawWidth) / 2, 0, drawWidth, drawHeight);
      ctx.restore();
    }
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgba(4,10,12,.08)');
    shade.addColorStop(.68, 'rgba(4,10,12,.02)');
    shade.addColorStop(1, 'rgba(4,10,12,.25)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    drawMapDetails(map.terrain);
  }

  function drawMapDetails(terrain) {
    const floor = groundY();
    if (terrain === 'bridge') {
      ctx.fillStyle = '#4d3430';
      ctx.fillRect(0, floor - 48, width, 8);
      for (let x = -10; x < width; x += 122) {
        ctx.fillRect(x, floor - 56, 11, 58);
        ctx.fillStyle = '#947059';
        ctx.fillRect(x, floor - 56, 11, 3);
        ctx.fillStyle = '#4d3430';
      }
    } else if (terrain === 'vault') {
      for (let i = 0; i < 4; i++) {
        const x = width * (i + .5) / 4;
        ctx.fillStyle = '#18131d9c';
        ctx.fillRect(x - 17, 0, 33, floor);
        ctx.fillStyle = '#4f3b54';
        ctx.fillRect(x - 11, floor * .42, 22, 46);
        ctx.fillStyle = '#d28c62';
        ctx.fillRect(x - 4, floor * .42 + 9, 8, 27);
      }
    } else if (terrain === 'roots') {
      ctx.strokeStyle = '#3527419c';
      ctx.lineWidth = 17;
      for (const side of [-1, 1]) {
        const x = width * (.5 + side * .43);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + side * 130, floor * .52, x - side * 150, floor * .60, x - side * 230, floor);
        ctx.stroke();
      }
    }
  }

  const terrainPalettes = {
    forest: { base: '#183c34', edge: '#6caa4d', seam: '#a6cf53', tile: '#25483a', alt: '#1e4137', detail: '#89b54d', flora: '#9dbb52' },
    stone: { base: '#303343', edge: '#9a9eaa', seam: '#b7bcc9', tile: '#3a3c4b', alt: '#373744', detail: '#c5c7d1', flora: '#848d9a' },
    bridge: { base: '#4c312a', edge: '#a77b59', seam: '#c29b73', tile: '#795137', alt: '#6a4533', detail: '#d5ad75', flora: '#ae946b' },
    desert: { base: '#60422c', edge: '#d2a366', seam: '#f1c781', tile: '#806045', alt: '#735238', detail: '#e9bd7c', flora: '#c69d61' },
    mist: { base: '#1c3943', edge: '#678e9a', seam: '#9ebfc8', tile: '#29444c', alt: '#243e47', detail: '#a1cbcc', flora: '#8fa6ac' },
    vault: { base: '#241b2b', edge: '#745267', seam: '#ac7691', tile: '#39273b', alt: '#2e2334', detail: '#bd7da3', flora: '#866c84' },
    roots: { base: '#332641', edge: '#926d9f', seam: '#c7a5d4', tile: '#4e3859', alt: '#40314f', detail: '#cfa7da', flora: '#ad83be' },
  };

  function drawGround() {
    const floor = groundY();
    const terrain = area().terrain;
    const palettes = terrainPalettes[terrain];
    ctx.fillStyle = palettes.base; ctx.fillRect(0, floor, width, height - floor);
    ctx.fillStyle = palettes.edge; ctx.fillRect(0, floor, width, 7);
    ctx.fillStyle = palettes.seam; ctx.fillRect(0, floor + 7, width, 3);
    const first = Math.floor(cameraX / 62) * 62 - cameraX;
    for (let x = first; x < width + 62; x += 62) {
      const worldTile = Math.floor((cameraX + x) / 62);
      ctx.fillStyle = worldTile % 3 === 0 ? palettes.tile : palettes.alt;
      ctx.fillRect(x, floor + 13, 60, 36);
      ctx.fillStyle = 'rgba(14,25,20,.42)';
      ctx.fillRect(x + 6, floor + 31, 17, 2);
      ctx.fillStyle = palettes.detail;
      ctx.globalAlpha = .32;
      ctx.fillRect(x + 36, floor + 18, 5, 2);
      ctx.globalAlpha = 1;
    }
    // Ambient tufts (or ice glints) along the walkable edge.
    for (let i = 0; i < 28; i++) {
      const x = ((i * 97 - cameraX * .92) % (width + 100) + width + 100) % (width + 100) - 50;
      ctx.strokeStyle = i % 2 ? palettes.flora : palettes.seam;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, floor + 2);
      if (terrain === 'stone' || terrain === 'vault') {
        ctx.lineTo(x + (i % 2 ? 4 : -4), floor - 6 - i % 5);
        ctx.lineTo(x, floor + 2);
      } else {
        ctx.lineTo(x - 3, floor - 5 - i % 4);
      }
      ctx.stroke();
    }
  }

  function drawRoomExit() {
    if (!world?.gateOpen || world?.transition || gameState !== 'playing') return;
    const edge = width - cameraX;
    if (edge > 0 && edge < viewWidth + 70) {
      ctx.fillStyle = 'rgba(241,190,104,.22)';
      ctx.fillRect(edge - 43, groundY() - 120, 43, 120);
      ctx.strokeStyle = '#f5c57d';
      ctx.lineWidth = 4;
      ctx.strokeRect(edge - 43, groundY() - 120, 43, 120);
    }
    const x = Math.min(viewWidth - 60, edge - 45);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#f5a943';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffe6a8';
    ctx.font = 'bold 68px "Barlow Condensed", sans-serif';
    ctx.fillText('➜', x, groundY() - 138);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 19px "Barlow Condensed", sans-serif';
    ctx.fillText(world.waveIndex === world.waveCount - 1 ? 'CONCLUIR FASE' : 'PRÓXIMA SALA', x, groundY() - 112);
    ctx.restore();
  }

  function drawRoomTransition() {
    const transition = world?.transition;
    if (!transition) return;
    const alpha = transition.swapped
      ? Math.max(0, (transition.endAt - clock) / (transition.endAt - transition.swapAt))
      : Math.min(1, (clock - transition.startAt) / (transition.swapAt - transition.startAt));
    ctx.save();
    ctx.fillStyle = `rgba(3,8,12,${alpha})`;
    ctx.fillRect(0, 0, viewWidth, height);
    if (alpha > .65) {
      ctx.fillStyle = `rgba(245,224,184,${(alpha - .65) / .35})`;
      ctx.textAlign = 'center';
      ctx.font = 'bold 38px "Barlow Condensed", sans-serif';
      ctx.fillText(`SALA ${world.waveIndex + 1} / ${world.waveCount}`, viewWidth / 2, height / 2);
    }
    ctx.restore();
  }

  function drawNinja() {
    const p = player, doll = window.ninjaDoll;
    const sequence = p.comboSequence;
    const skill = p.ninjaAction;
    let action = 'idle';
    let index = Math.floor(clock / .5) % 2;
    if (skill) {
      const move = skills[skill.id];
      const startup = move.prep;
      action = skill.elapsed < startup ? move.prepare : move.pose;
      const elapsed = skill.elapsed < startup ? skill.elapsed : skill.elapsed - startup;
      index = Math.floor(elapsed / (skill.elapsed < startup ? .07 : move.tier === 4 ? .16 : .1));
    } else if (sequence) {
      action = 'combo';
      const elapsed = (clock * 1000 - sequence.startAt) * (sequence.rate ?? 1);
      const comboFrameTimes = [0, 50, 100, 165, 235, 305, 350, 415, 480, 545, 600, 665];
      index = 0;
      while (index + 1 < comboFrameTimes.length && elapsed >= comboFrameTimes[index + 1]) index++;
    } else if (!p.grounded) {
      action = 'jump';
      index = p.vy < -540 ? 0 : p.vy < -140 ? 1 : p.vy < 180 ? 2 : 3;
    } else if (p.ninjaCrouch > 0) {
      action = 'crouch';
      index = Math.min(2, Math.floor(p.ninjaCrouch / .07));
    } else if (Math.abs(p.vx) > 5) {
      action = p.ninjaRunTime < .26 ? 'walk' : 'run';
      const count = doll.poses[action]?.length || 1;
      index = Math.floor(p.anim * (action === 'walk' ? .85 : 1.4)) % count;
    }
    ctx.save();
    ctx.translate(Math.round(p.x - cameraX), Math.round(p.y + p.h));
    const size = 1.5;
    const held = movementState();
    const desiredFacing = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    const renderFacing = !p.backDashRemaining && clock >= p.stunnedUntil && desiredFacing ? desiredFacing : p.facing;
    ctx.scale(renderFacing * size, size);
    if (save.get().settings.effects) ctx.globalAlpha *= window.DashEffects.opacity(p.backDashRemaining);
    if (!save.get().settings.reducedFlashes && p.invulnerable > 0 && Math.floor(clock * 18) % 2 === 0) ctx.globalAlpha *= .45;
    if (clock < p.shieldUntil) {
      ctx.strokeStyle='#dfaa74';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-32,28,36,0,0,Math.PI*2);ctx.stroke();
    }
    if (p.channelingChakra) {
      const pulse = Math.sin(clock * 8) * 3;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.shadowColor = '#63d9ff';
      ctx.shadowBlur = mobileGraphics ? 0 : 18;
      ctx.strokeStyle = '#78e7ffbb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -4, 25 + pulse, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const drift = (clock * 24 + i * 17) % 55;
        const x = Math.sin(i * 2.4 + clock * 2) * 23;
        ctx.fillStyle = `rgba(115, 230, 255, ${.25 + (1 - drift / 55) * .55})`;
        ctx.beginPath();
        ctx.arc(x, -8 - drift, 1.5 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.imageSmoothingEnabled = false;
    doll.draw(ctx, action, index, ninjaLook);
    ctx.restore();
  }

  function drawProjectiles(shots) {
    for (const shot of shots) {
      const radius = shot.radius;
      const tick = Math.floor((shot.age || 0) * 12);
      const cycles = shot.type === 'water-orbs' || shot.type === 'wind-disc';
      const sprite = window.JutsuEffects.frame(shot.type, cycles ? tick % 4 : Math.min(3, tick));
      ctx.save();
      ctx.translate(shot.x - cameraX, shot.y);
      ctx.scale(shot.facing, 1);
      if (shot.art === 'arrow') {
        ctx.fillStyle = '#996c43';
        ctx.fillRect(-17, -1, 22, 2);
        ctx.fillStyle = '#dedbd1';
        ctx.beginPath();
        ctx.moveTo(10, 0); ctx.lineTo(2, -3); ctx.lineTo(2, 3); ctx.closePath();
        ctx.fill();
        ctx.fillRect(-18, -3, 5, 2);
        ctx.fillRect(-18, 1, 5, 2);
        ctx.restore();
        continue;
      }
      if (sprite) {
        const size = Math.max(76, radius * 4);
        ctx.shadowColor = shot.color;
        ctx.shadowBlur = mobileGraphics || save.get().settings.reducedFlashes ? 0 : 16;
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
        continue;
      }
      ctx.shadowColor = shot.color;
      ctx.shadowBlur = mobileGraphics ? 0 : 15;
      const trail = ctx.createLinearGradient(-radius * 4, 0, radius, 0);
      trail.addColorStop(0, shot.color + '00');
      trail.addColorStop(.64, shot.color);
      trail.addColorStop(1, '#fff6d4');
      ctx.fillStyle = trail;
      ctx.beginPath();
      ctx.moveTo(-radius * 4, 0);
      ctx.quadraticCurveTo(-radius, -radius * .85, 0, -radius * .62);
      ctx.bezierCurveTo(radius * 1.35, -radius * .65, radius * 1.35, radius * .65, 0, radius * .62);
      ctx.quadraticCurveTo(-radius, radius * .85, -radius * 4, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  const trainingDummyImage = new Image();
  trainingDummyImage.src = 'assets/inimigos/boneco-treino.svg?v=1';
  function drawTrainingDummy(enemy) {
    const x=enemy.x-cameraX, floor=enemy.y+enemy.h;
    if (trainingDummyImage.complete && trainingDummyImage.naturalWidth)
      ctx.drawImage(trainingDummyImage,x-35,floor-enemy.h,70,enemy.h);
    window.StatusEffects.drawBurn(ctx,enemy,clock,cameraX,save.get().settings);
    ctx.fillStyle='#17201b';ctx.fillRect(x-30,enemy.y-13,60,5);
    ctx.fillStyle='#d2b574';ctx.fillRect(x-29,enemy.y-12,58*Math.max(0,enemy.hp/enemy.maxHp),3);
  }
  function drawEnemy(enemy) {
    if (enemy.trainingDummy) { drawTrainingDummy(enemy); return; }
    const atlas = window.enemyFrames[enemy.art];
    const attacking = enemy.attackTime > 0 && !enemy.dead && enemy.hurtTime <= 0;
    const frames = atlas?.[attacking ? 'attack' : 'walk'];
    if (!frames?.length) return;
    let index = 0;
    if (attacking && atlas.impactFrame != null) {
      const elapsed = enemy.attackDuration - enemy.attackTime;
      const impact = atlas.impactFrame;
      index = elapsed < enemy.impactAt
        ? Math.floor(impact * elapsed / enemy.impactAt)
        : Math.min(frames.length - 1, impact + Math.floor((frames.length - impact) *
          (elapsed - enemy.impactAt) / (enemy.attackDuration - enemy.impactAt)));
    } else if (attacking && enemy.attackDuration - enemy.attackTime >= enemy.impactAt) {
      index = enemy.attackTime < .13 / gameplayPace && frames.length > 2 ? 2 : 1;
    } else if (!attacking && enemy.animation === 'walk' && !enemy.dead && enemy.hurtTime <= 0) {
      index = Math.floor(enemy.animationTime * (enemy.heavy ? 6 : 9) * gameplayPace) % frames.length;
    }
    const frame = frames[index];
    const scale = frame.scale * (enemy.elite ? 1.15 : 1);
    ctx.save();
    ctx.translate(enemy.x - cameraX, groundY());
    if (!enemy.dead && enemy.riftX != null) {
      ctx.save();
      ctx.translate(enemy.riftX - enemy.x, -3);
      ctx.strokeStyle = '#f4a3ff'; ctx.fillStyle = '#8c37b966'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 60, 12, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (enemy.puppet && !enemy.dead) {
      const master = enemies.find(other => other.puppeteer && !other.dead);
      if (master) {
        ctx.strokeStyle = '#8de6df99'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -enemy.h * .65);
        ctx.lineTo(master.x - enemy.x, -master.h * .5); ctx.stroke();
      }
    }
    if (enemy.concealed && !attacking) ctx.globalAlpha = .2;
    ctx.scale(enemy.facing, 1);
    if (enemy.elite && attacking && !enemy.attackDone) {
      const progress = (enemy.attackDuration - enemy.attackTime) / enemy.impactAt;
      const ranged = enemy.projectileSpeed && (!enemy.areaAttack || enemy.attackCount % 2 === 0);
      const reach = ranged ? 28 + enemy.projectileSpeed * 1.1 : enemy.attackRange;
      const left = !ranged && enemy.areaAttack ? -reach : ranged ? 28 : -20;
      const y = ranged ? -enemy.h * .49 : -6;
      ctx.fillStyle = 'rgba(255,85,55,.35)';
      ctx.fillRect(left, y - 5, reach - left, 10);
      ctx.fillStyle = '#ffd487';
      ctx.fillRect(left, y + 3, (reach - left) * Math.min(1, progress), 3);
      ctx.rotate(-.1 * progress);
    } else if (enemy.elite && attacking) {
      ctx.rotate(.12 * Math.min(1, enemy.attackTime / .2));
    }
    if (enemy.filter) ctx.filter = enemy.filter;
    if (enemy.dead) { ctx.globalAlpha = Math.max(0, 1 - enemy.deathTime / .65); ctx.rotate(enemy.deathTime * 1.1); }
    else if (enemy.hurtTime > 0) ctx.globalAlpha = .5 + Math.sin(clock * 70) * .15;
    ctx.imageSmoothingEnabled = !atlas.pixelArt;
    ctx.drawImage(frame.image, -frame.anchor * scale, -frame.feet * scale, frame.image.width * scale, frame.image.height * scale);
    ctx.restore();
    window.StatusEffects.drawBurn(ctx, enemy, clock, cameraX, save.get().settings);
    if (!enemy.dead && (clock<enemy.controlUntil || clock<enemy.slowUntil || clock<enemy.curseUntil || clock<enemy.illusionUntil)) {
      ctx.save();ctx.strokeStyle=clock<enemy.illusionUntil?'#e18bf4':clock<enemy.curseUntil?'#e55985':enemy.control==='spark'&&clock<enemy.controlUntil?'#dba4ff':'#88dcff';
      ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(enemy.x-cameraX,enemy.y+enemy.h*.5,enemy.w*.6,enemy.h*.53,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if (enemy.dead || (enemy.concealed && !attacking)) return;
    const barWidth = enemy.elite ? 84 : enemy.heavy ? 66 : 52;
    const barX = enemy.x - cameraX - barWidth / 2;
    ctx.fillStyle = '#181d1b'; ctx.fillRect(barX, enemy.y - 12, barWidth, 5);
    ctx.fillStyle = enemy.color;
    ctx.fillRect(barX + 1, enemy.y - 11, (barWidth - 2) * Math.max(0, enemy.hp / enemy.maxHp), 3);
    if (enemy.elite || enemy.displayName) {
      ctx.fillStyle = '#f4e5c2'; ctx.textAlign = 'center'; ctx.font = 'bold 10px sans-serif';
      ctx.fillText(enemy.name.toUpperCase(), enemy.x - cameraX, enemy.y - 19); ctx.textAlign = 'left';
    }
  }

  function drawParticles() {
    for (const p of (mobileGraphics ? particles.slice(-60) : particles)) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - cameraX, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const f of floaters) {
      ctx.globalAlpha = Math.min(1, Math.max(0, f.life / (f.maxLife || 1)));
      ctx.fillStyle = f.color;
      ctx.font = `${f.critical ? 900 : 800} ${f.critical ? 27 : 23}px "Barlow Condensed", sans-serif`;
      ctx.lineWidth = f.critical ? 5 : 4;
      ctx.strokeStyle = f.critical ? '#752c20' : '#342521';
      ctx.shadowColor = f.critical ? '#f79b35' : '#10140e'; ctx.shadowBlur = mobileGraphics ? 0 : (f.critical ? 15 : 8);
      ctx.strokeText(f.text, f.x - cameraX, f.y);
      ctx.fillText(f.text, f.x - cameraX, f.y);
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.textAlign = 'left';
  }

  function render() {
    if (!width || !height) return;
    cameraX = viewWidth < width ? Math.max(0, Math.min(width - viewWidth, (player?.x ?? width / 2) - viewWidth / 2)) : 0;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#101914';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, viewWidth, height);
    ctx.clip();
    ctx.save();
    ctx.translate(-cameraX, 0);
    drawSky();
    ctx.restore();
    drawGround();
    if (gameState === 'playing' || player) {
      const quiet=mobileGraphics || save.get().settings.reducedFlashes;
      for(const rock of world?.falling||[]){
        const index = Math.max(0, Math.min(3, Math.floor((1-rock.remaining/.46)*4)));
        if (!window.JutsuEffects.draw(ctx, rock.type, index, rock.x-cameraX, rock.y, 78, 78, rock.dir))
          window.ElementalArt.paint(ctx,'meteor',rock.x-cameraX,rock.y,22,'#ff9855',clock,rock.dir,quiet);
      }
      const drawnFields = new Set();
      for(const f of world?.fields||[]){
        if(!['mine','wall','golem','vortex','inferno','blades','tornado','tsunami'].includes(f.mode))continue;
        if (window.JutsuEffects.field(ctx, f, f.x-cameraX, groundY(), quiet)) drawnFields.add(f.type);
        else window.ElementalArt.paint(ctx,f.mode,f.x-cameraX,groundY(),f.radius,skills[f.type].color,clock,f.facing,quiet);
      }
      for (const wave of impactWaves) {
        if(wave.shape){
          if (drawnFields.has(wave.type) && wave.shape !== 'golem') continue;
          ctx.save();ctx.globalAlpha=(quiet?.32:.86)*Math.min(1,wave.life*5);
          const index = Math.min(3, Math.max(0, Math.floor(4*(1-wave.life/wave.maxLife))));
          // After a field expires its last hit persists briefly at the impact position.
          const sprite = window.JutsuEffects.impact(ctx, wave, cameraX, index) ||
            window.JutsuEffects.field(ctx, {type:wave.type,radius:wave.radius,age:.3,facing:wave.fromX}, wave.x-cameraX, wave.y, quiet);
          if(!sprite && wave.shape==='arc'){
            ctx.beginPath();ctx.strokeStyle=wave.color;ctx.lineWidth=quiet?2:5;
            ctx.moveTo(wave.fromX-cameraX,wave.fromY);
            for(let i=1;i<6;i++){const t=i/6;ctx.lineTo(wave.fromX+(wave.x-wave.fromX)*t-cameraX,wave.fromY+(wave.y-wave.fromY)*t+(i%2?8:-8));}
            ctx.lineTo(wave.x-cameraX,wave.y);ctx.stroke();
          }else if (!sprite) window.ElementalArt.paint(ctx,wave.shape,wave.x-cameraX,wave.y,wave.radius,wave.color,clock,wave.fromX||1,quiet);
          ctx.restore();continue;
        }
        const maxLife = wave.maxLife || .5;
        const progress = Math.max(0, Math.min(1, 1 - wave.life / maxLife));
        const sprite = window.JutsuEffects.frame(wave.type, Math.min(3, Math.floor(progress * 4)));
        ctx.save(); ctx.globalAlpha = Math.max(0, wave.life / maxLife);
        if (sprite) {
          const size = Math.max(130, (wave.radius || 120) * 2);
          ctx.shadowColor = wave.color;
          ctx.shadowBlur = mobileGraphics ? 0 : 18;
          ctx.drawImage(sprite, wave.x - cameraX - size / 2, wave.y - size * .78, size, size);
        }
        ctx.strokeStyle = wave.color || '#ffc95a'; ctx.lineWidth = 3 + wave.life * 6;
        ctx.beginPath(); ctx.ellipse(wave.x - cameraX, wave.y, progress * (wave.radius || 230), progress * (wave.height || 32) + 3, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      for (const enemy of enemies) drawEnemy(enemy);
      drawProjectiles(projectiles);
      drawProjectiles(enemyProjectiles);
      window.DashEffects.draw(ctx, cameraX, false);
      if (player) drawNinja();
      window.DashEffects.draw(ctx, cameraX, true);
      drawParticles();
    }
    drawRoomExit();
    drawRoomTransition();
    ctx.restore();
  }


  function frame(now) {
    if (document.hidden || (mobileGraphics && now - lastPaint < 1000 / 60 - .5) || (gameState !== 'playing' && now - lastPaint < 1000 / 15)) {
      requestAnimationFrame(frame); return;
    }
    lastPaint = now;
    if (world && priorWorld && gameState === 'playing') {
      const blend = Math.max(0, Math.min(1, (now - receivedAt) / 43));
      const interpolate = (current, prior) => prior ? {
        ...current, x: prior.x + (current.x - prior.x) * blend, y: prior.y + (current.y - prior.y) * blend,
      } : current;
      player = interpolate(world.player, priorWorld.player);
      enemies = world.enemies.map(enemy => interpolate(enemy, previousEnemies.get(enemy.id)));
    }
    render();
    requestAnimationFrame(frame);
  }

  const movementKeys = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'crouch', KeyS: 'crouch' };
  const actionKeys = { ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyL: 'attack', KeyQ: 'potion',
    Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4 };
  function pushAction(action) {
    if (gameState === 'playing' && (!world?.bossIntro || action === 'skipIntro') && actions.length < 6) actions.push(action);
  }

  function movementState() {
    const held = Object.fromEntries([...new Set([...keys, ...[...touchPointers.values()].map(entry => entry.move)])].map(key => [key, true]));
    // When switching directions with overlapping fingers/keys, the latest press wins.
    if (held.left && held.right) delete held[lastMoveDirection === 'left' ? 'right' : 'left'];
    return held;
  }

  function clearTouchControls() {
    touchPointers.clear();
    document.querySelectorAll('.touch-controls .pressed').forEach(button => button.classList.remove('pressed'));
  }

  for (const button of document.querySelectorAll('[data-hold]')) {
    button.addEventListener('pointerdown', event => {
      if (gameState !== 'playing' || world?.bossIntro) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      const direction = button.dataset.hold;
      if (['left','right'].includes(direction)) lastMoveDirection = direction;
      if (['left','right'].includes(direction) && !keys.has(direction) &&
          ![...touchPointers.values()].some(entry => entry.move === direction)) {
        pushAction(direction === 'left' ? 'tapLeft' : 'tapRight');
      }
      touchPointers.set(event.pointerId, { button, move: direction });
      button.classList.add('pressed');
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(name, event => {
        if (touchPointers.get(event.pointerId)?.button !== button) return;
        touchPointers.delete(event.pointerId);
        button.classList.toggle('pressed', [...touchPointers.values()].some(entry => entry.button === button));
      });
    }
  }
  for (const button of document.querySelectorAll('[data-touch-action]')) {
    button.addEventListener('pointerdown', event => {
      if (gameState !== 'playing' || world?.bossIntro) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      button.classList.add('pressed');
      pushAction(button.dataset.touchAction);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(name, () => button.classList.remove('pressed'));
    }
  }

  const fullscreenButtons = [...document.querySelectorAll('[data-fullscreen]')];
  const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  function syncFullscreen() {
    const active = Boolean(fullscreenElement());
    for (const button of fullscreenButtons) {
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', active ? 'Sair da tela cheia' : 'Ativar tela cheia');
      button.textContent = active ? 'SAIR TELA CHEIA' : 'TELA CHEIA';
    }
    resize();
  }
  async function toggleFullscreen() {
    try {
      if (fullscreenElement()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (!exit) throw new Error('fullscreen unsupported');
        await exit.call(document);
      } else {
        const enter = shell.requestFullscreen || shell.webkitRequestFullscreen;
        if (!enter) throw new Error('fullscreen unsupported');
        await enter.call(shell);
      }
      syncFullscreen();
    } catch {
      const message = 'Tela cheia não disponível neste navegador.';
      if (gameState === 'playing') showToast('TELA CHEIA', message, 1800);
      else document.getElementById('asset-status').textContent = message;
    }
  }

  document.addEventListener('keydown', event => {
    if (gameState !== 'playing') return;
    const move = movementKeys[event.code];
    const action = actionKeys[event.code];
    if (!move && !action) return;
    event.preventDefault();
    if (move) {
      pressedMovementCodes.add(event.code);
      if (['left','right'].includes(move) && !event.repeat) lastMoveDirection = move;
      if (!event.repeat && !keys.has(move) && ['left','right'].includes(move)) {
        pushAction(move === 'left' ? 'tapLeft' : 'tapRight');
      }
      keys.add(move);
    }
    if (action && !event.repeat) pushAction(action);
  });
  document.addEventListener('keyup', event => {
    const move = movementKeys[event.code];
    pressedMovementCodes.delete(event.code);
    if (![...pressedMovementCodes].some(code => movementKeys[code] === move)) keys.delete(move);
  });
  window.addEventListener('blur', () => { keys.clear(); pressedMovementCodes.clear(); clearTouchControls(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); pressedMovementCodes.clear(); clearTouchControls(); } });
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('webkitfullscreenchange', syncFullscreen);
  window.addEventListener('training:start', () => startRun({training:true}));
  ui.startButton.addEventListener('click', () => window.JourneyMap.open());
  document.getElementById('journey-fight').addEventListener('click', () => window.JourneyMap.play(startRun));
  ui.restartButton.addEventListener('click', () => startRun(activeMission));
  ui.nextPhaseButton.addEventListener('click', () => {
    if (!ui.nextPhaseButton.hidden && gameState === 'victory') {
      startRun({ ...activeMission, stage: activeMission.stage + 1 });
    }
  });
  ui.menuButton.addEventListener('click', returnToMenu);
  ui.exitButton.addEventListener('click', returnToMenu);
  fullscreenButtons.forEach(button => button.addEventListener('click', toggleFullscreen));
  skillButtons.forEach(button => button.addEventListener('click', () => pushAction(Number(button.dataset.skill))));

  Promise.all([window.enemyFrames.ready, window.ninjaDoll.ready, window.JutsuEffects.ready, ...roomBackgroundsReady]).then(() => {
    document.getElementById('asset-status').textContent = '';
    window.RPG.setCampaignReady();
  }).catch(error => {
    document.getElementById('asset-status').textContent = error.message + ' Atualize a página.';
  });
  window.addEventListener('rpg:changed', event => {
    const look = window.ninjaDoll.look(event.detail);
    if (!Object.keys(look).some(key => look[key] !== ninjaLook[key])) return;
    ninjaLook = look;
    window.ninjaDoll.prepare(look).then(() => {
      if (look === ninjaLook) paintSkillIcons();
    }).catch(error => console.warn(error.message));
  });
  resize();
  requestAnimationFrame(frame);
})();
