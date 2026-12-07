'use strict';
const assert = require('node:assert/strict');
const config = require('../public/js/catalogos/rpg-config');
const items = require('../public/js/catalogos/item-database');
const { createProfile } = require('../server/profile');
const { createRun } = require('../server/combat');

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} !== ${expected}`);
const profile = createProfile(null, () => {});
profile.apply('createCharacter', [{ name: 'Chakra', element: 'fire' }]);
near(profile.combatStats().chakraRegen, config.chakra.regenPerSecond);

const scroll = { templateId: 'pergaminho-basico', rarity: 'rare', affix: 'siphon' };
const gearRegen = items.resolve(scroll).stats.chakraRegen;
assert.ok(gearRegen > 0);
profile.data.level = 11;
profile.data.attributePoints = 50;
for (let i = 0; i < 50; i++) assert.equal(profile.apply('spendAttribute', ['chakra']).ok, true);
profile.data.equipment.scroll = scroll;
const expected = config.chakra.regenPerSecond + 50 * config.attributeGrowth.chakraRegen + gearRegen;
near(profile.combatStats().chakraRegen, expected);
assert.equal(profile.combatStats().maxChakra, 250);

function runFor(seconds, held = {}, attack = false) {
  const run = createRun(profile, { areaIndex: 0, stage: 0, key: 'local/leaf', road: false }, 0);
  const state = run.snapshot(0);
  state.player.chakra = 0;
  let target;
  if (attack) {
    target = state.enemies[0];
    target.x = state.player.x + 45;
    target.attackWait = 100;
    target.hp = target.maxHp = 10000;
  }
  run.input(held, attack ? ['attack'] : []);
  for (let elapsed = 0; elapsed < seconds; elapsed += .02) run.tick(.02);
  if (attack) assert.ok(target.hp < 10000, 'O golpe precisa acertar para validar a ausência de ganho por acerto.');
  return run.snapshot(0).player.chakra;
}

near(runFor(.3), expected * .3);
near(runFor(.3, {}, true), expected * .3);
near(runFor(.3, { crouch: true }), (expected + config.chakra.crouchRegenPerSecond - config.chakra.regenPerSecond) * .3);
const training = createRun(profile, { areaIndex: 0, stage: 0, key: 'local/leaf', road: false, training: true }, 0);
training.snapshot(0).player.chakra = 0;
training.tick(.1);
near(training.snapshot(0).player.chakra, 10);
console.log('Regeneração por segundo, atributo, item, agachamento e golpe sem ganho de chakra: OK.');
