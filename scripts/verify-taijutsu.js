'use strict';
const assert = require('node:assert/strict');
const catalog = require('../public/js/catalogos/elements');
const {createProfile} = require('../server/profile');
const {createRun} = require('../server/combat');
const {createJutsuEngine} = require('../server/jutsu-engine');

assert.equal(catalog.physical.length, 10);
assert.equal(catalog.gates.length, 8);
assert.deepEqual(catalog.gates.map(gate => gate.level), [5,10,20,30,45,60,75,100]);
assert.ok(catalog.gates.every(gate => gate.chakraCost === 0 && gate.healthDrain > 0));

const specialist = createProfile(null, () => {});
assert.equal(specialist.apply('createCharacter', [{element:'taijutsu',name:'Especialista'}]).ok,true);
assert.equal(specialist.data.baseElement,'taijutsu');
assert.deepEqual(specialist.data.learnedElements,[]);
assert.equal(specialist.data.skillRanks['tai-quick-punch'],1);
assert.equal(specialist.data.loadout[0],'tai-quick-punch');
specialist.data.level=100; specialist.data.skillPoints=100;
assert.equal(specialist.apply('learnElement',['fire']).ok,false);
assert.equal(specialist.apply('upgradeSkill',['fire-ball']).ok,false);
assert.equal(specialist.apply('equipSkill',[1,'fire-ball']).ok,false);
assert.equal(specialist.apply('upgradeSkill',['tai-gate-1']).ok,true);
assert.equal(specialist.apply('equipSkill',[1,'tai-gate-1']).ok,true);
const gateRun=createRun(specialist,{areaIndex:0,stage:0,key:'local/leaf',road:false,training:true},0);
const gatePlayer=gateRun.snapshot(0).player;
gateRun.input({},[2]);
for(let i=0;i<65;i++)gateRun.tick(.02);
assert.equal(gatePlayer.gateNumber,1);
assert.ok(gatePlayer.hp < gatePlayer.maxHp,'portão deve consumir vida por segundo');
for(let i=0;i<650;i++)gateRun.tick(.02);
assert.equal(gatePlayer.gateNumber,0);
const afterGate=gatePlayer.hp;
for(let i=0;i<60;i++)gateRun.tick(.02);
assert.equal(gatePlayer.hp,afterGate);
assert.equal(specialist.apply('resetSkills',[]).refunded,1);
assert.deepEqual(specialist.data.learnedElements,[]);
assert.deepEqual(specialist.data.skillRanks,{'tai-quick-punch':1});

const learner = createProfile(null, () => {});
learner.apply('createCharacter', [{element:'fire',name:'Teste'}]);
learner.data.level = 100;
learner.data.skillPoints = 100;
assert.equal(learner.apply('upgradeSkill', ['tai-gate-2']).ok, false);
for (const skill of catalog.physical) assert.equal(learner.apply('upgradeSkill', [skill.id]).ok, true, skill.id);
for (const gate of catalog.gates) assert.equal(learner.apply('upgradeSkill', [gate.id]).ok, true, gate.id);
assert.equal(learner.apply('upgradeSkill', ['tai-gate-8']).ok, false);
for (let i = 1; i < 5; i++) assert.equal(learner.apply('upgradeSkill', ['tai-quick-punch']).ok, true);
assert.equal(learner.apply('equipSkill', [1, 'tai-gate-8']).ok, true);
assert.equal(learner.apply('equipSkill', [2, 'tai-hidden-lotus']).ok, true);
assert.equal(learner.apply('resetSkills', []).refunded, 22);
assert.equal(learner.data.skillPoints, 100);
assert.deepEqual(learner.data.skillRanks, {'fire-ball':1});

for (const skill of catalog.physical) {
  const player = {x:350,y:400,h:100};
  const enemies = [{id:'dummy',x:400,y:400,h:100,w:40,elite:false,attackWait:0}];
  const hits = [];
  const engine = createJutsuEngine({player,enemies:()=>enemies,width:1280,floor:()=>500,now:()=>0,
    move:id=>catalog.ranked(id,1),strike:(_enemy,id,power)=>hits.push({id,power}),visual:()=>{}});
  engine.cast(skill,1);
  for (let i = 0; i < 60; i++) engine.tick(1/60);
  assert.ok(hits.some(hit=>hit.id===skill.id), `${skill.name} não acertou o alvo`);
}

function damage(skillId, attributes = {}, gate = false, weapon = false) {
  const profile = createProfile(null, () => {});
  profile.apply('createCharacter', [{element:'fire',name:'Dano'}]);
  Object.assign(profile.data.attributes,attributes);
  if (weapon) profile.data.equipment.weapon = {templateId:'tchaco-folha'};
  profile.data.skillRanks[skillId] = 1;
  profile.data.loadout = gate ? ['tai-gate-1',skillId,null,null] : [skillId,null,null,null];
  const run = createRun(profile,{areaIndex:0,stage:0,key:'local/leaf',road:false,training:true},0);
  const scene = run.snapshot(0);
  scene.player.x = 450;
  const target = scene.enemies[0];
  if (gate) {
    run.input({},[1]);
    for (let i=0;i<40;i++) run.tick(.02);
    assert.equal(scene.player.gateNumber,1);
  }
  const before = target.hp;
  run.input({},[gate?2:1]);
  for (let i=0;i<55;i++) run.tick(.02);
  return before - target.hp;
}
const random = Math.random;
Math.random = () => .9;
try {
  const physical = damage('tai-quick-punch');
  assert.ok(damage('tai-quick-punch',{taijutsu:50}) > physical);
  assert.ok(damage('tai-quick-punch',{},false,true) > physical);
  assert.equal(damage('tai-quick-punch',{chakra:50}),physical);
  const elemental = damage('earth-fist');
  assert.equal(damage('earth-fist',{taijutsu:50}),elemental);
  assert.equal(damage('earth-fist',{},false,true),elemental);
  assert.ok(damage('earth-fist',{chakra:50}) > elemental);
  assert.ok(damage('tai-quick-punch',{},true) > physical);
} finally { Math.random = random; }
console.log('Caminho Taijutsu, 10 técnicas, 8 portões, custo de vida, pontos, reset, colisões e dano físico/elemental: OK.');
