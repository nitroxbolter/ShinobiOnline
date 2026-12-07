'use strict';
const assert = require('node:assert/strict');
const { createProfile } = require('../server/profile');
const { createRun, creatureCatalog } = require('../server/combat');
const { areas } = require('../public/js/catalogos/journey');

function newRun(stage = 0) {
  const profile = createProfile(null, () => {});
  profile.apply('createCharacter', [{ name: 'Teste', element: 'fire' }]);
  return createRun(profile, { areaIndex: 0, stage, key: 'local/leaf', road: false }, 0);
}
function clearRoom(run) {
  const state = run.snapshot(0);
  const count = state.waveEnemies;
  assert.equal(state.enemies.length, count);
  for (const enemy of state.enemies) {
    enemy.x = state.player.x + 50;
    enemy.hp = 1;
    enemy.defense = 0;
    enemy.attackWait = Infinity;
  }
  run.input({}, ['attack']);
  for (let i = 0; i < 18; i++) run.tick(.02);
  const cleared = run.snapshot(0);
  const finalRoom = state.waveIndex === state.waveCount - 1;
  assert.equal(cleared.gateOpen, !finalRoom);
  assert.equal(cleared.waveRemaining, 0);
  assert.equal(cleared.gameState, finalRoom ? 'victory' : 'playing');
  if (finalRoom) {
    assert.equal(cleared.result.won, true, 'A última sala deve terminar ao derrotar o último inimigo.');
    return;
  }
  run.tick(1.5);
  assert.equal(run.snapshot(0).waveIndex, state.waveIndex, 'A próxima sala não deve surgir sozinha.');
}
function crossExit(run, randomValue) {
  run.input({ right: true }, []);
  for (let i = 0; i < 400 && !run.snapshot(0).transition && !run.finished; i++) run.tick(.02);
  if (run.finished) return;
  const leaving = run.snapshot(0);
  assert.ok(leaving.transition && !leaving.transition.swapped);
  assert.equal(leaving.gateOpen, true);
  const originalRandom = Math.random;
  try {
    Math.random = () => randomValue;
    run.tick(.46);
  } finally { Math.random = originalRandom; }
  const arrived = run.snapshot(0);
  assert.equal(arrived.waveIndex, leaving.waveIndex + 1);
  assert.equal(arrived.transition.swapped, true);
  assert.equal(arrived.gateOpen, false);
  assert.equal(arrived.enemies.length, arrived.waveEnemies);
  run.tick(.45);
  assert.equal(run.snapshot(0).transition, null);
}

const run = newRun();
assert.equal(run.snapshot(0).player.chakra, 50);
const dash = newRun();
dash.input({}, ['tapRight']);
dash.tick(.1);
dash.input({}, ['tapRight']);
assert.equal(dash.snapshot(0).player.chakra, 40);
clearRoom(run);
crossExit(run, .01);
assert.equal(run.snapshot(0).enemies.filter(enemy => enemy.id.includes('-L-')).length, 1);
assert.equal(run.snapshot(0).enemies.filter(enemy => enemy.id.includes('-R-')).length, 3);
clearRoom(run);
crossExit(run, .99);
clearRoom(run);
assert.equal(run.snapshot(0).gameState, 'victory');
assert.equal(run.snapshot(0).result.won, true);

const alternate = newRun();
clearRoom(alternate);
crossExit(alternate, .99);
assert.equal(alternate.snapshot(0).enemies.filter(enemy => enemy.id.includes('-L-')).length, 3);
assert.equal(alternate.snapshot(0).enemies.filter(enemy => enemy.id.includes('-R-')).length, 1);
const balanced = newRun();
clearRoom(balanced);
crossExit(balanced, .5);
assert.equal(balanced.snapshot(0).enemies.filter(enemy => enemy.id.includes('-L-')).length, 2);
assert.equal(balanced.snapshot(0).enemies.filter(enemy => enemy.id.includes('-R-')).length, 2);
const bossRun = newRun(9);
const roomCount = bossRun.snapshot(0).waveCount;
for (let room = 0; room < roomCount; room++) {
  if (bossRun.snapshot(0).bossIntro) bossRun.input({}, ['skipIntro']);
  clearRoom(bossRun);
  if (room < roomCount - 1) crossExit(bossRun, .5);
}
assert.equal(bossRun.snapshot(0).result.won, true);
const locations = creatureCatalog();
for (const creature of locations) {
  assert.equal(creature.mapIds.length, creature.maps.length);
  for (let i=0;i<creature.mapIds.length;i++)
    assert.equal(areas.find(area=>area.id===creature.mapIds[i])?.name, creature.maps[i]);
}
assert.ok(locations.find(creature=>creature.id==='leaf').mapIds.includes('leaf'));
assert.ok(locations.find(creature=>creature.id==='zetsu-hunter').mapIds.includes('war'));
console.log('Saída manual nas salas intermediárias, vitória imediata na última sala, fade, divisões 1+3/2+2/3+1 e locais das criaturas: OK.');
