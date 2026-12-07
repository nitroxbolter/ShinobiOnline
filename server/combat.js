'use strict';

const config = require('../public/js/catalogos/rpg-config');
const { regionalLoadout } = require('./regional-combat');
const { encounterPlan } = require('../public/js/catalogos/journey');
const database = require('../public/js/catalogos/item-database');
const elements = require('../public/js/catalogos/elements');
const { ranked } = elements;
const { createJutsuEngine } = require('./jutsu-engine');
const { rules, lootTable } = require('./creature-rules');
const { effects, inflictOnPlayer } = require('./elemental-status');
const importedEnemies = require('../public/js/catalogos/enemy-catalog');
const random = (min, max) => min + Math.random() * (max - min);
const pace = config.gameplayPace;
const baseRunSpeed = 182.5 * pace;
const baseComboRate = .5 * pace;

const enemyTypes = {
  leaf: { h: 100, w: 45, speed: 126, attackRange: 86, attackDuration: .47, impactAt: .23, recovery: .65, damage: 8, color: '#b8db75' },
  sand: { h: 100, w: 45, speed: 69, attackRange: 244, attackDuration: .88, impactAt: .57, recovery: 1.35, damage: 8, color: '#f6bf71', projectileSpeed: 300 },
  mist: { h: 100, w: 45, speed: 86, attackRange: 132, attackDuration: .73, impactAt: .45, recovery: .9, damage: 10, color: '#80d6cf' },
  cloud: { h: 100, w: 45, speed: 116, attackRange: 90, attackDuration: .74, impactAt: .40, recovery: 1.05, damage: 12, color: '#d0a2ff', dashSpeed: 415 },
  stone: { h: 122, w: 64, speed: 59, attackRange: 118, attackDuration: 1.06, impactAt: .65, recovery: 1.25, damage: 15, color: '#eb9b72', heavy: true, areaAttack: true },
  cloak: { h: 103, w: 45, speed: 96, attackRange: 100, attackDuration: .61, impactAt: .35, recovery: .72, damage: 10, color: '#e47885' },
  curse: { h: 104, w: 47, speed: 115, attackRange: 112, attackDuration: .62, impactAt: .34, recovery: .77, damage: 15, color: '#d692ff', hpFactor: 1.25, dashSpeed: 235 },
  beast: { h: 84, w: 70, speed: 91, attackRange: 94, attackDuration: .59, impactAt: .34, recovery: .72, damage: 14, color: '#9ecd91', hpFactor: 1.32, heavy: true },
  moon: { h: 120, w: 55, speed: 75, attackRange: 284, attackDuration: 1.13, impactAt: .66, recovery: 1.24, damage: 23, color: '#ded6ff', projectileSpeed: 360, areaAttack: true },
  ...importedEnemies,
};
const creatureNames = {
  leaf: 'Batedor da Folha', sand: 'Tecelão da Areia',
  mist: 'Lâmina da Névoa', cloud: 'Punho da Nuvem', stone: 'Guardião da Pedra',
  cloak: 'Ninja de Manto', curse: 'Ninja com a Marca da Maldição', beast: 'Criatura das Raízes', moon: 'Guardião Lunar',
};
const variants = {
  ...Object.fromEntries([
    ['danzo','Danzō','leaf'],['sasori','Sasori','sand'],['konan','Konan','cloak'],
    ['zabuza','Zabuza','mist'],['kisame','Kisame','mist'],['itachi','Itachi','cloak'],
    ['pain','Pain','boss-six-path-prophet'],['raikage','Terceiro Raikage','cloud'],['madara','Madara','cloak'],
    ['momoshiki','Momoshiki','moon'],['kakuzu','Kakuzu','cloak'],['karin','Karin','curse'],
    ['deidara','Deidara','sand'],['mifune','Mifune','iron-samurai'],['hidan','Hidan','cloak'],['kimimaro','Kimimaro','curse']
  ].map(([id,name,art]) => [id,{art,name,boss:true}])),
  'zetsu-hunter': { art:'pale-hunter', name:'Zetsu Branco · Caçador' },
  'zetsu-root': { art:'root-ent', name:'Zetsu Branco · Raiz' },
  rogue: { art: 'leaf', name: 'Ninja Patife', damage: 7, attackRange: 75, speed: 109 },
  'rogue-leader': { art: 'leaf', name: 'Chefe dos Patifes', hp: 144, damage: 11, attackRange: 98, dashSpeed: 275, filter: 'hue-rotate(332deg) saturate(1.4)', boss: true },
  'mountain-chief': { art: 'stone', name: 'Sentinela da Montanha', hp: 188, damage: 17, attackRange: 135, boss: true },
  'bridge-duelist': { art: 'mist', name: 'Duelista da Ponte', hp: 202, damage: 16, attackRange: 147, dashSpeed: 265, boss: true },
  'desert-stone-boss': { art: 'stone', name: 'Guardião de Pedra do Deserto', hp: 228, damage: 19, attackRange: 145, areaAttack: true, boss: true },
  'akatsuki-clay': { art: 'cloak', name: 'Artesão de Argila', hp: 191, damage: 15, attackRange: 240, projectileSpeed: 270, attackDuration: .91, impactAt: .55, recovery: 1.14, color: '#ffb779', filter: 'hue-rotate(40deg)', boss: true },
  'akatsuki-sea': { art: 'mist', name: 'Espadachim do Abismo', hp: 208, damage: 17, attackRange: 154, color: '#79d9ff', filter: 'hue-rotate(35deg)', boss: true },
  'akatsuki-reaper': { art: 'cloak', name: 'Ceifador Rubro', hp: 220, damage: 17, attackRange: 110, dashSpeed: 435, color: '#ff7474', filter: 'saturate(1.65)', boss: true },
  'akatsuki-thread': { art: 'cloak', name: 'Tecelão de Fios', hp: 235, damage: 17, attackRange: 234, projectileSpeed: 400, color: '#efc285', filter: 'hue-rotate(65deg)', boss: true },
  'akatsuki-eye': { art: 'cloak', name: 'Portador do Olho Carmesim', hp: 266, damage: 20, attackRange: 146, attackDuration: 1.03, impactAt: .58, areaAttack: true, color: '#eba1ff', filter: 'hue-rotate(292deg)', boss: true },
  'sound-guard': { art: 'cloud', name: 'Ninja do Som', color: '#8de1da', filter: 'hue-rotate(280deg)' },
  'sound-chief': { art: 'cloud', name: 'Mestre da Ressonância', hp: 280, damage: 18, attackRange: 144, attackDuration: .90, impactAt: .53, areaAttack: true, color: '#9deee4', filter: 'hue-rotate(280deg)', boss: true },
  'mist-master': { art: 'mist', name: 'Mestre dos Espadachins', hp: 306, damage: 20, attackRange: 168, dashSpeed: 300, color: '#a7ffe7', boss: true },
  orochimaru: { art: 'boss-serpent-lord', name: 'Orochimaru', hp: 339, damage: 23, attackRange: 264, projectileSpeed: 385, dashSpeed: 0, attackDuration: .97, impactAt: .55, recovery: 1.03, filter: 'brightness(1.16)', boss: true },
  kaguya: { art: 'boss-moon-empress', name: 'Kaguya', hp: 399, boss: true },
};

function enemyCombatStats(type, map, difficulty, roomIndex, promoted = false) {
  const roomHp = map.hp + roomIndex * map.hpPerRoom;
  const baseHp = type.boss
    ? Math.max(type.hp || 0, map.bossHp + roomIndex * 30)
    : type.hp ?? roomHp * (type.hpFactor ?? (type.heavy ? 1.5 : 1));
  const baseDamage = Math.max(type.damage + map.damageBonus, map.minDamage);
  return {
    hp: 2 * Math.round(Math.round(baseHp * difficulty.hp * (type.boss ? 1.55 : 1)) * (promoted ? 1.35 : 1)),
    damage: Math.round((type.boss ? Math.max(baseDamage, map.bossDamage) : baseDamage) * difficulty.damage),
  };
}

function encounterWaves(areaIndex, road, stage, difficultyIndex) {
  const area = config.areas[areaIndex];
  const room = area.rooms[road ? Math.min(stage, 8) : stage];
  const foes = difficultyIndex >= 2 ? room.concat(area.hardEnemies || []) : room;
  const isBoss = id => variants[id]?.boss || enemyTypes[id]?.boss;
  const boss = foes.find(isBoss);
  const regular = foes.filter(id => !isBoss(id));
  const counts = encounterPlan(areaIndex, road, stage, difficultyIndex);
  return counts.map((count, wave) => Array.from({ length: count }, (_, slot) => {
    if (boss && wave === counts.length - 1 && slot === count - 1) return boss;
    if (area.id === 'war') return slot % 2 ? 'zetsu-root' : 'zetsu-hunter';
    return regular[(wave * 2 + slot) % regular.length];
  }));
}

function createRun(profile, mission, difficultyIndex) {
  const { areaIndex, road, stage } = mission;
  const training = mission.training === true;
  const { width, height } = config.arena;
  const { areas, difficulties } = config;
  const loadout = [...profile.data.loadout];
  const keys = new Set();
  const backDash = { cost: 10, cooldown: 2, duration: .18, speed: 850 * pace, tapWindow: .30 };
  let lastDirectionTap = null;
  let gameState = 'playing';
  let clock = 0;
  let roomIndex = 0;
  let kills = 0;
  let gateOpen = false;
  let waveIndex = 0;
  let waveTarget = 0;
  const waves = training ? [Array(5).fill('leaf')] : encounterWaves(areaIndex, road, stage, difficultyIndex);
  const wavePlan = waves.map(wave => wave.length);
  const roomEnemies = wavePlan.reduce((total, count) => total + count, 0);
  let transition = null;
  let enemies = [];
  let particles = [];
  const freeParticles = [];
  let floaters = [];
  let impactWaves = [];
  const moveFor = id => ranked(id, profile.data.skillRanks[id] || 1);
  let enemyProjectiles = [];
  let result = null;
  let bossIntro = null;
  const runRewards = { coins: 0, xp: 0 };
  const events = [];
  let eventId = 0;
  const groundY = () => height - 124;
  const area = () => areas[areaIndex];
  const difficulty = () => difficulties[difficultyIndex];
  const player = newPlayer();
  const magic = createJutsuEngine({
    player, enemies:()=>enemies, width, floor:groundY, now:()=>clock, move:moveFor,
    strike:(enemy,id,power)=>performStrike(id,power,0,{special:true,target:enemy}),
    visual:(s,shape,x,y,radius,fromX,fromY)=>{
      if (impactWaves.length>=40) impactWaves.shift();
      impactWaves.push({type:s.id,shape,x,y,radius,fromX,fromY,color:s.color,life:.32,maxLife:.32});
    }
  });
  const projectiles = magic.shots;

  function emit(type, value, copy = '', duration = 0) {
    events.push({ id: ++eventId, type, value, copy, duration });
    if (events.length > 48) events.shift();
  }

  const showToast = (title, copy, duration) => emit('toast', title, copy, duration);
  const showCombo = text => emit('combo', text);

  function finishRun(won) {
    if (gameState !== 'playing' || training) return;
    gameState = won ? 'victory' : 'gameover';
    emit('audio', won ? 'victory' : 'defeat');
    const firstClear = won && profile.completeStage(mission, difficultyIndex);
    result = {
      won, ...runRewards,
      unlockDifficulty: firstClear && !road && stage === 9 ? difficulties[difficultyIndex + 1]?.name : null,
      unlockMap: firstClear && road && stage === 9 && difficultyIndex === 0 ? areas[areaIndex].name : null,
    };
  }

  function useSkill(slot) {
    const move = moveFor(loadout[slot]);
    const now = clock * 1000;
    const interruptedCombo = Boolean(player.comboSequence) || now < player.comboRecoveryUntil;
    if (!move || player.backDashRemaining > 0 || player.ninjaAction ||
        gameState !== 'playing' || (!interruptedCombo && now < player.nextAttackAt) ||
        now < player.skillReadyAt[slot]) return;
    if (player.chakra < move.chakraCost) {
      showToast('CHAKRA INSUFICIENTE', `${move.name} precisa de ${move.chakraCost} chakra.`, 1300);
      return;
    }
    player.comboSequence = null;
    player.comboRecoveryUntil = 0;
    player.chakra -= move.chakraCost;
    player.nextAttackAt = Infinity;
    player.ninjaAction = { slot, id: move.id, elapsed: interruptedCombo ? move.prep : 0, emitted: 0, facing: player.facing };
    player.skillReadyAt[slot] = now + move.cooldown * 1000;
    showCombo(move.name.toUpperCase());
    if (interruptedCombo) castNinjaAction(player.ninjaAction, move);
  }

  function faceDirection(axis) {
    if (!axis || player.backDashRemaining > 0 || clock < player.stunnedUntil) return;
    player.facing = axis;
    if (player.comboSequence) player.comboSequence.facing = axis;
    if (player.ninjaAction && !player.ninjaAction.emitted) player.ninjaAction.facing = axis;
  }

  function tapDirection(axis) {
    const previous = lastDirectionTap;
    if (previous && previous.axis === axis && clock - previous.at <= backDash.tapWindow) {
      lastDirectionTap = null;
      if (clock < player.backDashReadyAt ||
          player.backDashRemaining > 0 || player.comboSequence || player.ninjaAction ||
          clock < player.stunnedUntil || player.chakra < backDash.cost) return;
      player.chakra -= backDash.cost;
      player.backDashRemaining = backDash.duration;
      player.backDashDirection = axis;
      player.backDashFacing = previous.facing;
      player.facing = previous.facing;
      player.backDashReadyAt = clock + backDash.cooldown;
      emit('dashStart', { x: player.x, y: player.y + player.h, facing: player.facing, direction: axis, airborne: !player.grounded });
      return;
    }
    // Keep the facing from the first tap: normal movement may turn the ninja
    // before the second tap arrives.
    lastDirectionTap = { axis, at: clock, facing: player.facing };
  }

  function jump() {
    if (!player.grounded || player.ninjaAction || player.backDashRemaining > 0) return;
    player.vy = -player.jumpPower;
    player.grounded = false;
    emit('audio', 'jump');
    burst(player.x, player.y + player.h, '#d5d19e', 7, 85);
  }

  function drinkPotion() {
    const now = clock * 1000;
    if (player.hp >= player.maxHp || now < player.potionReadyAt || !profile.usePotion()) return;
    player.potionReadyAt = now + 1000;
    const amount = Math.min(player.maxHp - player.hp, Math.ceil(player.maxHp * .35));
    player.hp += amount;
    floaters.push({ x: player.x, y: player.y - 8, text: `+${Math.ceil(amount)} HP`, color: '#9be2a0', life: 1 });
    burst(player.x, player.y + 25, '#9be2a0', 12, 100);
  }

  function newPlayer() {
    const stats = profile.combatStats();
    const h = 96;
    return {
      x: 170, y: groundY() - h, h, hp: stats.maxHp, maxHp: stats.maxHp, vx: 0, vy: 0,
      chakra: stats.maxChakra, maxChakra: stats.maxChakra, chakraRegen: stats.chakraRegen, channelingChakra: false,
      speed: baseRunSpeed * stats.speedMultiplier, jumpPower: 650, facing: 1, grounded: true,
      poisonTicks:0, nextPoisonAt:0, poisonDamage:0, stunnedUntil:0, resistStunUntil:0,
      invulnerable: 0, nextAttackAt: 0,
      backDashRemaining: 0, backDashDirection: 0, backDashFacing: 1, backDashReadyAt: 0,
      comboSequence: null, comboRecoveryUntil: 0,
      ninjaAction: null, ninjaRunTime: 0, ninjaCrouch: 0,
      gateNumber: 0, gateUntil: 0, gatePhysical: 1, gateSpeed: 1, gateDrain: 0, gateDrainTick: 0,
      anim: 0, skillReadyAt: [0, 0, 0, 0], potionReadyAt: 0,
    };
  }

  function spawnEnemy(kind, index, i, left, position) {
    const custom = variants[kind];
    const boss = Boolean(custom?.boss || enemyTypes[kind]?.boss);
    const art = custom?.art || kind;
    const kit = regionalLoadout(area().id, i, boss);
    const type = { ...enemyTypes[art], ...custom, ...kit };
    const promoted = !boss && Math.random() < difficulty().eliteChance;
    const elite = boss || promoted;
    const name = (!boss && !kind.startsWith('zetsu-') && kit.displayName) || type.name || creatureNames[kind] || kind;
    if (boss) bossIntro = { art, name, remaining: 2.5 };
    const stats = enemyCombatStats(type, area(), difficulty(), roomIndex, promoted);
    const health = stats.hp;
    const h = Math.round(type.h * (elite ? 1.15 : 1));
    const inset = 70 + position * Math.min(76, width * .28 / Math.ceil(wavePlan[index] / 2));
    const x = left ? inset : width - inset;
    enemies.push({
      ...type,
      kind, defense: rules[kind].defense, inflicts: rules[kind].effect,
      art, elite, boss, promoted, name: promoted ? name+' · Elite' : name,
      nextWarpAt: clock + 3 + i * .7, nextEvadeAt:clock + 2,
      facing: left ? 1 : -1, animation: 'walk', animationTime: random(0, .4), deathTime: 0,
      damage: Math.round(stats.damage * (promoted ? 1.15 : 1)),
      attackDuration: (elite ? Math.max(type.impactAt, .85) + .4 : type.attackDuration) / pace,
      impactAt: (elite ? Math.max(type.impactAt, .85) : type.impactAt) / pace,
      recovery: type.recovery / pace,
      projectileSpeed: type.projectileSpeed ? type.projectileSpeed * pace : 0,
      dashSpeed: type.dashSpeed ? type.dashSpeed * pace : 0,
      attackDone: false,
      attackCount: 0,
      id: `${roomIndex}-${index}-${left ? 'L' : 'R'}-${i}`,
      x,
      y: groundY() - h,
      h,
      hp: health,
      maxHp: health,
      speed: (type.speed + roomIndex * 3 + random(-5, 5)) * (kit.speedFactor || 1) * pace,
      attackWait: random(.5, 1.5) / pace,
      attackTime: 0,
      hurtTime: 0,
      dead: false,
    });
  }

  function spawnWave(index) {
    if (training) {
      for (let i=0;i<5;i++) {
        spawnEnemy('leaf',index,i,false,i);
        const dummy=enemies[enemies.length-1];
        Object.assign(dummy,{trainingDummy:true,trainingIndex:i+1,name:'Boneco de treino '+(i+1),displayName:true,x:500+i*65,homeX:500+i*65,
          hp:100000,maxHp:100000,damage:0,speed:0,defense:0,elite:false,boss:false,promoted:false,armor:0,frontalGuard:false,
          inflicts:null,onHit:null,attackTime:0,attackWait:Infinity,damageTaken:0});
      }
      return;
    }
    const count = waves[index].length;
    const minLeft = Math.max(1, Math.floor(count / 2) - 1);
    const maxLeft = Math.min(count - 1, Math.ceil(count / 2) + 1);
    const leftCount = count > 1 ? minLeft + Math.floor(Math.random() * (maxLeft - minLeft + 1)) : Math.round(Math.random());
    const sides = Array.from({length:count},(_,i)=>i<leftCount);
    for(let i=sides.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[sides[i],sides[j]]=[sides[j],sides[i]];}
    let leftPosition = 0, rightPosition = 0;
    for (let i = 0; i < count; i++) {
      const kind = waves[index][i];
      const left = sides[i];
      spawnEnemy(kind, index, i, left, left ? leftPosition++ : rightPosition++);
    }
    const boss = enemies.find(enemy => !enemy.dead && enemy.boss);
    showToast(boss?.name || `Fase ${roomIndex + 1} · Estágio ${index + 1}/${wavePlan.length}`,
      `Derrote os ${count} inimigos deste estágio.`, 3000);
  }

  function buildRoom(index) {
    roomIndex = index;
    kills = 0;
    gateOpen = false;
    waveIndex = 0;
    waveTarget = wavePlan[0];
    transition = null;
    enemies = [];
    particles = [];
    floaters = [];
    impactWaves = [];
    projectiles.length = 0;
    enemyProjectiles = [];
    player.comboSequence = null;
    player.comboRecoveryUntil = 0;
    player.ninjaAction = null;
    player.ninjaRunTime = 0;
    player.ninjaCrouch = 0;
    player.nextAttackAt = 0;
    player.x = training ? 350 : width / 2;
    player.y = groundY() - player.h;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = true;
    spawnWave(0);
  }

  function enterNextRoom() {
    waveIndex++;
    waveTarget += wavePlan[waveIndex];
    gateOpen = false;
    enemies = [];
    particles = [];
    floaters = [];
    impactWaves = [];
    projectiles.length = 0;
    magic.entities.length = 0;
    magic.falling.length = 0;
    enemyProjectiles = [];
    player.comboSequence = null;
    player.comboRecoveryUntil = 0;
    player.ninjaAction = null;
    player.ninjaRunTime = 0;
    player.nextAttackAt = 0;
    player.backDashRemaining = 0;
    player.x = width * .32;
    player.y = groundY() - player.h;
    player.vx = player.vy = 0;
    player.facing = 1;
    player.grounded = true;
    spawnWave(waveIndex);
  }


  function attack() {
    const now = clock * 1000;
    if (gameState !== 'playing' || player.backDashRemaining > 0 || now < player.nextAttackAt) return;
    player.nextAttackAt = Infinity;
    player.comboRecoveryUntil = 0;
    const rate = baseComboRate * profile.combatStats().attackSpeedMultiplier * player.gateSpeed;
    player.comboSequence = { nextIndex: 0, nextAt: now + 100 / rate, startAt: now, rate, facing: player.facing };
  }

  function rollDamage(type, baseDamage, stats) {
    const skillBonus = 1 + Math.max(0, (profile.data.skillRanks[type] || 1) - 1) * .12;
    const critical = Math.random() < stats.critical;
    const physical = !elements.skills[type] || elements.skills[type].element === 'taijutsu';
    const power = physical ? stats.attack * player.gatePhysical : stats.elementalPower;
    const amount = Math.max(1, Math.round(baseDamage * (power / 15) * skillBonus * (critical ? stats.criticalDamage : 1)));
    return { amount, critical };
  }

  function attackRecovery(rate = pace * profile.combatStats().speedMultiplier) {
    return Math.round(300 / rate);
  }

  function performStrike(type, damage, reach, { special = false, finisher = false, target = null, origin = null, except = null } = {}) {
    const hitY = origin ? origin.y - player.h * .43 : player.y + player.h * .57;
    const stats = profile.combatStats();
    let hitCount = 0;
    for (const enemy of enemies) {
      if (enemy.dead || enemy === except || (target && enemy !== target)) continue;
      const dx = enemy.x - (origin ? origin.x : player.x);
      const inFront = Math.sign(dx || player.facing) === player.facing;
      // O projétil já validou a colisão no trajeto.
      if (!target && (Math.abs(dx) > reach || (!special && !inFront) ||
          Math.abs(enemy.y + enemy.h * .5 - hitY) > (special ? 175 : 88))) continue;
      hitCount++;
      const dealt = rollDamage(type, damage, stats);
      if (!special && (enemy.armor || (enemy.frontalGuard && dx * enemy.facing <= 0))) {
        dealt.amount = Math.max(1, Math.round(dealt.amount * (1 - (enemy.armor || .5))));
        burst(enemy.x, enemy.y + 40, '#adbcc2', 4, 60);
      }
      const vulnerability = clock < enemy.curseUntil ? 1.2 : 1;
      dealt.amount = Math.max(1, Math.round(dealt.amount * vulnerability * 100 / (100 + 4 * enemy.defense)));
      const actualDamage = Math.min(enemy.hp, dealt.amount);
      enemy.hp -= actualDamage;
      player.hp = Math.min(player.maxHp, player.hp + actualDamage * stats.lifeSteal);
      if (!special && !enemy.elite && !enemy.trainingDummy) {
        enemy.hurtTime = .18;
        enemy.attackTime = 0;
        enemy.animation = 'beAttack';
        enemy.animationTime = 0;
        enemy.attackWait = Math.max(enemy.attackWait, .35);
        const push = type === 'kick' ? 36 : 20;
        enemy.x = Math.max(48, Math.min(width - 42, enemy.x + Math.sign(dx || player.facing) * push));
      }
      burst(enemy.x, enemy.y + 20, special ? '#ffd174' : '#ff8b83', special ? 10 : 6, 140);
      floaters.push({ x: enemy.x + random(-8, 8), y: enemy.y - 10, text: dealt.critical ? `${dealt.amount} CRIT` : String(dealt.amount), color: dealt.critical || special || finisher ? '#ffe06b' : '#fff5e8', life: .92, maxLife: .92, critical: dealt.critical || finisher || special });
      if (enemy.hp <= 0) defeat(enemy);
    }
    if (hitCount > 0) emit('audio', 'hit');
  }

  function defeat(enemy) {
    if (enemy.trainingDummy) { enemy.hp = enemy.maxHp; return; }
    if (enemy.dead) return;
    enemy.dead = true;
    enemy.deathTime = 0;
    kills++;
    const reward = profile.rewardEnemy(enemy.kind, enemy.heavy, enemy.elite, area().depth, difficultyIndex, enemy.boss);
    runRewards.coins += reward.coins;
    runRewards.xp += reward.xp;
    burst(enemy.x, enemy.y + enemy.h / 2, '#fb91b4', 15, 190);
    floaters.push({ x: enemy.x, y: enemy.y - 24, text: `+${reward.coins} ◆  +${reward.xp} XP`, color: '#f6ce7b', life: 1.25 });
    if (reward.item) floaters.push({ x: enemy.x, y: enemy.y - 50, text: reward.item.name, color: database.rarity[reward.item.rarity].color, life: 1.8, critical: true });
    if (reward.levels > 0) {
      const stats = profile.combatStats();
      player.maxHp = stats.maxHp;
      player.hp = player.maxHp;
      player.speed = baseRunSpeed * stats.speedMultiplier;
      player.chakraRegen = stats.chakraRegen;
      showCombo(`NÍVEL ${profile.data.level}!`);
    }
    if (kills >= waveTarget) {
      gateOpen = true;
      enemyProjectiles = [];
      showToast(waveIndex === wavePlan.length - 1 ? 'FASE CONCLUÍDA' : 'SALA LIBERADA',
        'Siga a seta e atravesse a saída à direita.', 3000);
    }
  }

  function burst(x, y, color, amount, force) {
    const settings = profile.data.settings;
    if (settings && !settings.effects) return;
    if (settings?.particles === 'low') amount = Math.max(2, Math.ceil(amount * .5));
    amount = Math.min(amount,(settings?.particles === "low" ? 60 : 180) - particles.length);
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = random(force * .3, force);
      particles.push(Object.assign(freeParticles.pop() || {}, { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 20, color, life: random(.22, .56), maxLife: .56, size: random(2, 5) }));
    }
  }

  function shakeScreen() {
    if (profile.data.settings.screenShake) emit('shake');
  }

  function castNinjaAction(action, move) {
    action.emitted = 1;
    if (move.mode === 'gate') {
      player.gateNumber = move.gate;
      player.gateUntil = clock + move.duration;
      player.gatePhysical = 1 + move.physicalBonus;
      player.gateSpeed = 1 + move.speedBonus;
      player.gateDrain = move.healthDrain;
      player.gateDrainTick = clock + 1;
      burst(player.x, player.y + player.h * .5, move.color, 18, 130);
    } else magic.cast(move, action.facing);
    emit('audio', move.sound);
    if (move.tier === 4) { shakeScreen(); burst(player.x, player.y + 45, move.color, 22, 180); }
  }

  function updateNinjaAction(dt) {
    const action = player.ninjaAction;
    if (!action) return;
    action.elapsed += dt;
    const move = moveFor(action.id);
    if (!action.emitted && action.elapsed >= move.prep) {
      castNinjaAction(action, move);
    }
    const channel = move.mode === 'cone' ? (move.pulses-1)*move.interval : 0;
    if(action.elapsed >= move.prep + channel + .17){
      player.ninjaAction = null;
      player.nextAttackAt = clock * 1000 + attackRecovery();
    }
  }

  function updateEnemyProjectiles(dt) {
    for (const shot of enemyProjectiles) {
      const from = shot.x;
      shot.x += shot.facing * shot.speed * dt;
      shot.life -= dt;
      if (magic.blockShot(from, shot.x, shot.y)) { shot.life=0; continue; }
      const reach = 14 + shot.radius;
      const crossedPlayer = Math.min(from, shot.x) <= player.x + reach &&
        Math.max(from, shot.x) >= player.x - reach;
      if (crossedPlayer && shot.y + shot.radius >= player.y && shot.y - shot.radius <= player.y + player.h) {
        damagePlayer(shot.damage, shot.facing, shot.onHit, shot.inflicts);
        burst(shot.x, shot.y, shot.color, 7, 105);
        shot.life = 0;
      }
    }
    enemyProjectiles = enemyProjectiles.filter(shot => shot.life > 0 && shot.x > -30 && shot.x < width + 30);
  }

  function update(dt) {
    if (transition) {
      clock += dt;
      if (!transition.swapped && clock >= transition.swapAt) {
        transition.swapped = true;
        enterNextRoom();
      }
      if (clock >= transition.endAt) transition = null;
      return;
    }
    if (bossIntro) {
      bossIntro.remaining -= dt;
      if (bossIntro.remaining <= 0) bossIntro = null;
      return;
    }
    clock += dt;
    if (gameState !== 'playing') return;
    const floor = groundY();
    if (player.burnTick <= player.burnUntil && clock >= player.burnTick) {
      player.burnTick += 1;
      player.hp = Math.max(0, player.hp - player.burnDamage);
      floaters.push({ x:player.x, y:player.y - 12, text:'−'+player.burnDamage+' queimadura', color:'#ff9159', life:.8 });
      if (!player.hp) { finishRun(false); return; }
    }
    if (player.poisonTicks && clock >= player.nextPoisonAt) {
      player.poisonTicks--;
      player.nextPoisonAt = clock + 1;
      player.hp = Math.max(0, player.hp - player.poisonDamage);
      floaters.push({x:player.x, y:player.y - 12, text:'−'+player.poisonDamage+' veneno', color:'#b8d76b', life:.8});
      if (!player.hp) { finishRun(false); return; }
    }
    const wasDashing = player.backDashRemaining > 0;
    const stunned = clock < player.stunnedUntil;
    if (stunned) player.backDashRemaining = 0;
    const dashing = player.backDashRemaining > 0;
    const axis = stunned ? 0 : (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const crouching = !stunned && !dashing && keys.has('crouch') && player.grounded && !player.comboSequence && !player.ninjaAction;
    player.channelingChakra = crouching && player.chakra < player.maxChakra;
    const regen = player.chakraRegen +
      (crouching ? config.chakra.crouchRegenPerSecond - config.chakra.regenPerSecond : 0);
    player.chakra = Math.min(player.maxChakra, player.chakra + regen * dt);
    player.ninjaCrouch = Math.max(0, Math.min(.2, player.ninjaCrouch + dt * (crouching ? 1 : -1)));
    player.ninjaRunTime = axis && player.grounded && !crouching && !player.ninjaAction ? player.ninjaRunTime + dt : 0;
    let speedFactor = 1;
    if (crouching) speedFactor = 0;
    else if (player.ninjaAction) speedFactor = player.grounded ? 0 : .35;
    else if (player.grounded && player.ninjaRunTime < .26) speedFactor = .6;
    if (player.gateNumber && clock >= player.gateUntil) {
      player.gateNumber = 0; player.gatePhysical = 1; player.gateSpeed = 1; player.gateDrain = 0;
    }
    if (player.gateNumber) {
      player.hp = Math.max(1, player.hp - player.maxHp * player.gateDrain * dt);
      if (clock >= player.gateDrainTick) {
        player.gateDrainTick += 1;
        floaters.push({x:player.x,y:player.y-14,text:`−${Math.ceil(player.maxHp*player.gateDrain)} HP · portão`,color:'#f59c8c',life:.8});
      }
    }
    player.vx = axis * player.speed * player.gateSpeed * speedFactor * (clock < player.slowUntil ? .55 : 1);
    if (dashing) {
      player.vx = player.backDashDirection * backDash.speed * (clock < player.slowUntil ? .55 : 1);
      player.facing = player.backDashFacing;
    } else faceDirection(axis);
    player.x += player.vx * (dashing ? Math.min(dt, player.backDashRemaining) : dt);
    player.backDashRemaining = Math.max(0, player.backDashRemaining - dt);
    player.x = Math.max(40, player.x);
    if (gateOpen && player.x >= width - 38) {
      player.x = width - 38;
      if (waveIndex === wavePlan.length - 1) { finishRun(true); return; }
      transition = { startAt:clock, swapAt:clock + .45, endAt:clock + .9, swapped:false };
      return;
    }
    player.x = Math.min(width - 38, player.x);
    player.vy += 1750 * dt;
    player.y += player.vy * dt;
    player.grounded = false;

    if (player.y + player.h >= floor) {
      player.y = floor - player.h;
      player.vy = 0;
      player.grounded = true;
    }
    if (wasDashing && player.backDashRemaining === 0) {
      emit('dashEnd', { x: player.x, y: player.y + player.h, facing: player.facing, direction: player.backDashDirection, airborne: !player.grounded });
    }
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.anim += dt * (axis ? 5.5 * pace * Math.abs(player.vx) / baseRunSpeed : 3);

    if (player.comboSequence) {
      const sequence = player.comboSequence;
      const now = clock * 1000;
      if (sequence.nextIndex < 3 && now >= sequence.nextAt) {
        emit('audio', sequence.nextIndex === 1 ? 'kick' : 'swing');
        if (sequence.nextIndex === 0) {
          performStrike('punch1', 15, 124);
        } else if (sequence.nextIndex === 1) {
          performStrike('kick', 24, 158);
        } else {
          performStrike('punch2', 34, 142, { finisher: true });
          sequence.endAt = sequence.nextAt + 100 / sequence.rate;
        }
        sequence.nextIndex += 1;
        if (sequence.nextIndex < 3) sequence.nextAt += 250 / sequence.rate;
      } else if (sequence.nextIndex >= 3 && now >= sequence.endAt) {
        player.comboSequence = null;
        player.nextAttackAt = sequence.endAt + attackRecovery(sequence.rate);
        player.comboRecoveryUntil = player.nextAttackAt;
      }
    }

    updateNinjaAction(dt);
    magic.tick(dt);
    if (gameState !== 'playing') return;

    for (const enemy of enemies) {
      if (enemy.dead) { enemy.deathTime += dt; continue; }
      if (enemy.trainingDummy) {
        enemy.x=enemy.homeX; enemy.y=floor-enemy.h; enemy.attackTime=0;
        enemy.hurtTime=Math.max(0,(enemy.hurtTime||0)-dt);
        continue;
      }
      const before = enemy.x;
      updateEnemy(enemy, dt, floor);
      magic.blockWalk(enemy,before);
    }
    updateEnemyProjectiles(dt);
    enemies = enemies.filter(enemy => !enemy.dead || enemy.deathTime < .65);
    // Keep humanoid opponents from standing exactly on top of one another.
    for (let i = 0; i < enemies.length; i++) {
      for (let j = i + 1; j < enemies.length; j++) {
        const a = enemies[i], b = enemies[j];
        if (a.dead || b.dead || a.trainingDummy || b.trainingDummy) continue;
        const dx = b.x - a.x, min = (a.w + b.w) * .4;
        if (Math.abs(dx) < min) {
          const push = Math.sign(dx || 1) * Math.min(min - Math.abs(dx), dt * 38);
          a.x = Math.max(48, Math.min(width - 42, a.x - push));
          b.x = Math.max(48, Math.min(width - 42, b.x + push));
        }
      }
    }

    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 210 * dt;
      p.vx *= .985;
      p.life -= dt;
    }
    for(let i=particles.length-1;i>=0;i--)if(particles[i].life<=0){
      const expired=particles[i];particles[i]=particles[particles.length-1];particles.pop();freeParticles.push(expired);
    }
    for (const wave of impactWaves) wave.life -= dt;
    impactWaves = impactWaves.filter(wave => wave.life > 0);
    for (const f of floaters) { f.y -= (f.critical ? 62 : 48) * dt; f.life -= dt; }
    floaters = floaters.filter(f => f.life > 0);

  }

  function damagePlayer(amount, direction, effect, inflicts) {
    if (player.invulnerable > 0 || gameState !== 'playing') return;
    const stats = profile.combatStats();
    if (Math.random() < stats.dodge) {
      player.invulnerable = .34;
      emit('audio', 'dodge');
      floaters.push({ x: player.x, y: player.y, text: 'ESQUIVA', color: '#8fe8ff', life: .8, critical: true });
      return;
    }
    if (clock < player.curseUntil) amount *= 1.2;
    if (clock < player.shieldUntil) amount *= .6;
    amount = Math.max(1, Math.round(amount * 100 / (100 + stats.defense * 4)));
    player.hp = Math.max(0, player.hp - amount);
    if (inflictOnPlayer(player, inflicts, clock, amount)) showCombo(effects[inflicts].name.toUpperCase());
    if (effect === 'poison') {
      if (!player.poisonTicks) player.nextPoisonAt = clock + 1;
      player.poisonTicks = 3;
      player.poisonDamage = Math.max(1, Math.round(amount * .12));
      showCombo('VENENO');
    } else if ((effect === 'paralysis' || effect === 'shock') && clock >= player.resistStunUntil) {
      player.stunnedUntil = clock + (effect === 'shock' ? .32 : .65);
      player.resistStunUntil = clock + 3;
      player.comboSequence = player.ninjaAction = null;
      player.comboRecoveryUntil = 0;
      player.nextAttackAt = player.stunnedUntil * 1000;
      showCombo(effect === 'shock' ? 'CHOQUE' : 'PARALISIA');
    } else if (effect === 'drain') {
      player.chakra = Math.max(0, player.chakra - 12);
      showCombo('ABSORÇÃO DE CHAKRA');
    }
    emit('audio', 'hurt');
    player.invulnerable = .72;
    player.x = Math.max(40, Math.min(width - 38, player.x + direction * 15));
    player.vy = -155;
    floaters.push({ x: player.x, y: player.y, text: String(amount), color: '#ff6961', life: .8 });
    burst(player.x, player.y + 54, '#ff6554', 12, 155);
    if (player.hp <= 0) finishRun(false);
  }

  function enemyAttackRange(enemy) {
    return enemy.projectileSpeed && enemy.areaAttack && enemy.attackCount % 2 === 1 ? 145 : enemy.attackRange;
  }

  function strikeFromEnemy(enemy, floor) {
    const range = enemyAttackRange(enemy);
    const projectile = enemy.projectileSpeed && (!enemy.areaAttack || enemy.attackCount % 2 === 0);
    enemy.attackCount++;
    if (projectile) {
      enemyProjectiles.push({ x: enemy.x + enemy.facing * 28, y: floor - enemy.h * .49,
        facing: enemy.facing, speed: enemy.projectileSpeed, art: enemy.projectileArt, life: 1.1 / pace, radius: 10, damage: enemy.damage, onHit:enemy.onHit, inflicts:enemy.inflicts, color: enemy.color });
      return;
    }
    const dx = player.x - enemy.x;
    const inFront = dx * enemy.facing >= -20;
    const withinHeight = player.y + player.h > floor - (enemy.heavy ? 65 : 90);
    if (enemy.areaAttack) {
      impactWaves.push({ x: enemy.x, y: floor - 3, life: .36, maxLife: .36, radius: range, height: 15, color: enemy.color });
      burst(enemy.x, floor - 8, enemy.color, 12, 125);
    } else if (enemy.dashSpeed) {
      burst(enemy.x + enemy.facing * 28, floor - 47, enemy.color, 9, 100);
    }
    if ((inFront || enemy.areaAttack) && Math.abs(dx) < range && withinHeight) {
      damagePlayer(enemy.damage, enemy.facing, enemy.onHit, enemy.inflicts);
      if (enemy.heavy) {
        if (!enemy.areaAttack) burst(enemy.x + enemy.facing * 75, floor - 8, '#eee9d9', 9, 120);
        shakeScreen();
      }
    }
  }

  function updateEnemy(enemy, dt, floor) {
    enemy.animationTime += dt;
    enemy.y = floor - enemy.h;
    if (clock < enemy.controlUntil) {
      if(!enemy.elite && enemy.control==='lift')enemy.y-=64*Math.sin(Math.PI*(enemy.controlUntil-clock)/enemy.controlDuration);
      return;
    }
    enemy.hurtTime = Math.max(0, enemy.hurtTime - dt);
    enemy.attackWait -= dt;
    if (enemy.hurtTime > 0) return;
    if (enemy.warp && enemy.attackTime <= 0 && clock >= enemy.nextWarpAt) {
      // Mark the landing point before relocating. The player can move out of the rift.
      if (enemy.riftX == null) {
        enemy.riftX = Math.max(48, Math.min(width - 48, player.x));
        enemy.nextWarpAt = clock + .9;
      } else {
        enemy.x = enemy.riftX;
        enemy.riftX = null;
        enemy.nextWarpAt = clock + 7;
        burst(enemy.x, floor - 48, enemy.color, 15, 165);
        if (Math.abs(player.x - enemy.x) < 60 && player.y + player.h > floor - 90) damagePlayer(enemy.damage, enemy.facing, enemy.onHit, enemy.inflicts);
      }
    }
    if (enemy.riftX != null) return;
    const dx = player.x - enemy.x;
    enemy.concealed = enemy.stealth && Math.abs(dx) > 150 && enemy.attackTime <= 0;
    if (enemy.herbalist && Math.abs(dx) > 250) enemy.hp = Math.min(enemy.maxHp, enemy.hp + dt * enemy.maxHp * .015);
    if (enemy.attackTime > 0) {
      const previous = enemy.attackDuration - enemy.attackTime;
      enemy.attackTime = Math.max(0, enemy.attackTime - dt);
      const elapsed = enemy.attackDuration - enemy.attackTime;
      if (enemy.dashSpeed) {
        const duration = Math.max(0, Math.min(elapsed, enemy.impactAt) - Math.max(previous, enemy.impactAt - .16 / pace));
        const travel = Math.min(enemy.dashSpeed * duration, Math.max(0, dx * enemy.facing - 25));
        enemy.x = Math.max(48, Math.min(width - 42, enemy.x + enemy.facing * travel));
      }
      if (!enemy.attackDone && elapsed >= enemy.impactAt) {
        enemy.attackDone = true;
        strikeFromEnemy(enemy, floor);
      }
      if (enemy.attackTime <= 0) { enemy.animation = 'stand'; enemy.animationTime = 0; }
      return;
    }
    enemy.facing = dx >= 0 ? 1 : -1;
    const startRange = enemyAttackRange(enemy) * .76 + (enemy.dashSpeed ? 32 : 0);
    // Higher tiers keep their distance, sidestep incoming jutsus and chain attacks.
    if ((difficultyIndex >= 2 || enemy.promoted) && clock >= enemy.nextEvadeAt &&
        projectiles.some(shot => Math.abs(shot.x - enemy.x) < 110 && (enemy.x - shot.x) * shot.vx > 0)) {
      enemy.x = Math.max(48, Math.min(width - 42, enemy.x - enemy.facing * 70));
      enemy.nextEvadeAt = clock + 4;
      burst(enemy.x, floor - 10, '#cfc5ae', 5, 80);
      return;
    }
    if ((enemy.kite || difficultyIndex >= 1) && enemy.projectileSpeed && enemy.attackWait > 0 && Math.abs(dx) < startRange * .55) {
      enemy.x = Math.max(48, Math.min(width - 42, enemy.x - enemy.facing * enemy.speed * dt * (clock < enemy.slowUntil ? .55 : 1)));
      enemy.animation = 'walk';
      return;
    }
    if (Math.abs(dx) > startRange) {
      let pace = clock < enemy.slowUntil ? .55 : 1;
      if (enemy.swarm && clock % 4 < 1.25) pace *= 1.9;
      if (enemy.experiment && enemy.hp < enemy.maxHp / 2) pace *= 1.6;
      if (enemy.puppet && !enemies.some(other => other.puppeteer && !other.dead)) pace *= .55;
      enemy.x += enemy.facing * enemy.speed * pace * dt;
      if (enemy.animation !== 'walk') { enemy.animation = 'walk'; enemy.animationTime = 0; }
    } else if (enemy.attackWait <= 0 && !(clock < enemy.illusionUntil)) {
      enemy.animation = 'attack';
      enemy.animationTime = 0;
      enemy.attackTime = enemy.attackDuration;
      enemy.attackDone = false;
      enemy.attackWait = enemy.attackDuration + enemy.recovery *
        ((difficultyIndex === 3 || enemy.specialist) && enemy.attackCount % 2 === 0 ? .25 : 1);
    } else if (enemy.animation !== 'stand') { enemy.animation = 'stand'; enemy.animationTime = 0; }
    enemy.x = Math.max(48, Math.min(width - 42, enemy.x));
  }


  buildRoom(stage);
  return {
    tick: update,
    get finished() { return gameState !== 'playing'; },
    input(held, actions) {
      if (this.finished) return;
      if (transition) return;
      if (bossIntro) {
        keys.clear();
        if (actions.includes('skipIntro')) bossIntro = null;
        return;
      }
      keys.clear();
      for (const key of ['left', 'right', 'crouch']) if (held?.[key] === true) keys.add(key);
      if (clock < player.stunnedUntil) return;
      const axis = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
      for (const action of actions) {
        if (action === 'tapLeft') { tapDirection(-1); faceDirection(-1); }
        else if (action === 'tapRight') { tapDirection(1); faceDirection(1); }
        else if (action === 'jump') jump();
        else if (action === 'attack') { faceDirection(axis); attack(); }
        else if (action === 'potion') drinkPotion();
        else if (Number.isInteger(action) && action >= 1 && action <= 4) { faceDirection(axis); useSkill(action - 1); }
      }
      faceDirection(axis);
    },
    snapshot(after) {
      return {
        training,
        gameState, areaIndex, difficultyIndex, roomIndex, waveIndex, waveCount: wavePlan.length, gateOpen, transition,
        waveEnemies: wavePlan[waveIndex], waveRemaining: waveTarget - kills,
        roomEnemies, kills,
        clock, bossIntro, player, enemies, particles, floaters,
        impactWaves, projectiles, fields:magic.entities, falling:magic.falling, enemyProjectiles, loadout, result,
        events: events.filter(event => event.id > after),
      };
    },
  };
}

function creatureCatalog(areaIndex = 0, difficultyIndex = 0, roomIndex = 0, lootOverrides = {}) {
  const area = config.areas[areaIndex];
  const difficulty = config.difficulties[difficultyIndex];
  const ids = [...new Set([...config.areas.flatMap(map => [...map.rooms.flat(), ...(map.hardEnemies || [])]), ...Object.keys(importedEnemies), 'zetsu-hunter', 'zetsu-root'])];
  return ids.map(id => {
    const custom = variants[id];
    const art = custom?.art || id;
    const type = { ...enemyTypes[art], ...custom };
    const stats = enemyCombatStats(type, area, difficulty, roomIndex);
    const locations = config.areas.filter(map => map.id === 'war' ? (id.startsWith('zetsu-') || id === 'madara') : map.rooms.some(room => room.includes(id)) || map.hardEnemies?.includes(id));
    return {
      id, name: type.name || creatureNames[id] || id, art, filter: type.filter || 'none',
      boss: Boolean(type.boss), heavy: Boolean(type.heavy),
      width: type.w, height: Math.round(type.h * (type.boss ? 1.15 : 1)),
      hp: stats.hp, damage: stats.damage, defense: rules[id].defense, effect: rules[id].effect,
      ...lootTable(id, type.heavy, type.boss, lootOverrides),
      speed: Math.round((type.speed + roomIndex * 3) * pace), attackRange: type.attackRange,
      attackDuration: (type.boss ? Math.max(type.impactAt, .85) + .4 : type.attackDuration) / pace,
      recovery: type.recovery / pace,
      projectileSpeed: (type.projectileSpeed || 0) * pace, dashSpeed: (type.dashSpeed || 0) * pace,
      maps: locations.map(map => map.name), mapIds: locations.map(map => map.id),
    };
  });
}

module.exports = { createRun, creatureCatalog, encounterWaves };
