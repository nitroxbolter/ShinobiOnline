'use strict';
const assert = require('node:assert/strict');
const elementalCatalog=require('../public/js/catalogos/elements');
const {elements,skills,ranked}=elementalCatalog;
const {createProfile}=require('../server/profile');
const {createRun}=require('../server/combat');
const {createJutsuEngine}=require('../server/jutsu-engine');
const {applyStatus}=require('../server/elemental-status');
const {encounterPlan,areas}=require('../public/js/catalogos/journey');
const config=require('../public/js/catalogos/rpg-config');
assert.equal(skills['fire-ball'].chakraCost,12);
assert.equal(skills['fire-devastation'].chakraCost,53);

function fixture(rank=1,n=15){
  let clock=0;
  const player={x:350,y:400,h:100};
  const enemies=Array.from({length:n},(_,i)=>({id:String(i),x:385+i*15,y:400,h:100,w:40,elite:false,attackWait:0}));
  const hits=[],events=[];
  const engine=createJutsuEngine({player,enemies:()=>enemies,width:1280,floor:()=>500,now:()=>clock,
    move:id=>ranked(id,rank),strike:(e,id,power)=>{assert.ok(Number.isFinite(power)&&power>0,id);hits.push({e,id,power});},
    visual:(...v)=>events.push(v)});
  function advance(seconds){for(let i=0;i<Math.ceil(seconds*60);i++){clock+=1/60;engine.tick(1/60);}}
  return {player,enemies,hits,events,engine,advance};
}
const all=Object.values(skills).filter(skill=>skill.element!=='taijutsu');
assert.equal(all.length,40);
assert.equal(elementalCatalog.physical.length,10);
assert.equal(elementalCatalog.gates.length,8);
for(const el of elements)for(let tier=1;tier<=4;tier++)assert.equal(el.skills.filter(s=>s.tier===tier).length,2);
for(const skill of all){
  for(const rank of [1,5]){
    const f=fixture(rank),m=ranked(skill.id,rank);
    f.engine.cast(m,1);f.advance(10);
    assert.ok(f.hits.some(h=>h.id===m.id),m.id+' missing collision');
    assert.equal(f.engine.shots.length+f.engine.falling.length+f.engine.entities.length,0,m.id+' expired');
  }
  assert.ok(ranked(skill.id,3).chakraCost<skill.chakraCost);
  assert.ok(ranked(skill.id,4).cooldown<skill.cooldown);
  const p=createProfile(null,()=>{});p.data.attributes.chakra=50;p.data.skillRanks[skill.id]=5;p.data.loadout[skill.tier-1]=skill.id;
  const r=createRun(p,{areaIndex:0,stage:0,key:'local/leaf',road:false},0);
  const cast=()=>r.input({},[skill.tier]), snap=()=>r.snapshot(0).player;
  cast();const m=ranked(skill.id,5);
  assert.equal(snap().chakra,p.combatStats().maxChakra-m.chakraCost);assert.equal(snap().skillReadyAt[skill.tier-1],1000*m.cooldown);
  cast();assert.equal(snap().chakra,p.combatStats().maxChakra-m.chakraCost);
  for(let i=0;i<65;i++)r.tick(.02);
  const before=snap().chakra;cast();assert.equal(snap().chakra,before,'cooldown');
  const fresh=createRun(p,{areaIndex:0,stage:0,key:'local/leaf',road:false},0);
  fresh.snapshot(0).player.chakra=m.chakraCost-1;fresh.input({},[skill.tier]);assert.equal(fresh.snapshot(0).player.ninjaAction,null);
}
for(const [id,limit] of [['wind-blade',1],['wind-disc',2],['water-dragon',2],['wind-shears',2]]){
  const f=fixture(1,1);f.engine.cast(skills[id],1);f.advance(4);
  assert.equal(f.hits.length,limit,id+' hits on the same target');
}
const burning=fixture(1,1);burning.engine.cast(skills['fire-ball'],1);burning.advance(5);
assert.equal(burning.hits.filter(h=>h.power===4).length,3);
const wall=fixture();wall.engine.cast(skills['earth-wall'],1);
assert.ok(wall.engine.blockShot(430,451,470));const walker=wall.enemies[0];walker.x=442;wall.engine.blockWalk(walker,410);assert.ok(walker.x<430);
wall.advance(4);assert.equal(wall.engine.blockShot(430,451,470),false);
for(const elite of [false,true]){
  const e={x:450,attackWait:0,elite};
  applyStatus(e,skills['water-prison'],1,400,1,1280);
  const duration=e.controlUntil-1;assert.ok(elite?duration<=.181:duration>=1.5);
  const original=e.controlUntil;applyStatus(e,skills['water-prison'],1.1,400,1,1280);assert.equal(e.controlUntil,original);
}
const bossFight=fixture(1,1);
Object.assign(bossFight.enemies[0],{elite:true,boss:true});
bossFight.engine.cast(skills['water-jet'],1);bossFight.advance(1);
assert.equal(bossFight.hits[0].power,45*1.25);
const bossX=bossFight.enemies[0].x;
bossFight.engine.cast(skills['water-tsunami'],1);bossFight.advance(3);
assert.equal(bossFight.enemies[0].x,bossX);
const chain=fixture();chain.engine.cast(skills['lightning-chain'],1);chain.advance(1);
assert.equal(new Set(chain.hits.map(h=>h.e.id)).size,7);
assert.ok(chain.hits.every((h,i)=>!i||h.power<chain.hits[i-1].power));
const shield=fixture();shield.engine.cast(skills['earth-mountain'],1);shield.advance(.1);assert.ok(shield.player.shieldUntil>=3);
const mine=fixture(1,1);mine.enemies[0].x=1150;mine.engine.cast(skills['fire-mine'],1);
mine.advance(3);assert.equal(mine.hits.length,0);mine.enemies[0].x=430;mine.advance(.15);assert.equal(mine.hits.length,1);
const golem=fixture();golem.engine.cast(ranked('earth-golem',1),1);
for(let i=0;i<3;i++)assert.ok(golem.engine.blockShot(345,360,470));
assert.equal(golem.engine.blockShot(345,360,470),false);
const dash=fixture(1,1);dash.engine.cast(skills['lightning-dash'],1);dash.advance(.3);
assert.equal(dash.player.x,565);assert.equal(dash.hits.length,1);
const mixed=fixture(5);
for(const id of ['fire-meteors','wind-tornado','earth-golem','water-orbs','lightning-chain','earth-wall'])mixed.engine.cast(ranked(id,5),1);
mixed.advance(12);assert.ok(mixed.hits.length>40);assert.ok(mixed.enemies.every(e=>Number.isFinite(e.x)));
const saved={version:10,level:30,coins:1234,learnedElements:['fire'],skillRanks:{'fire-inferno':4,'fire-ball':5},
  loadout:['fire-inferno',null,'fire-ball',null],stageClears:{'local/leaf:0':7},baseElement:'fire'};
const p=createProfile(saved,()=>{});assert.deepEqual(p.data.loadout,['fire-inferno',null,'fire-ball',null]);
assert.equal(p.data.skillRanks['fire-inferno'],4);assert.equal(p.data.coins,1234);assert.equal(p.data.stageClears['local/leaf:0'],7);
assert.equal(p.apply('equipSkill',[3,'fire-devastation']).ok,true);
assert(p.apply('equipSkill',[3,'fire-ball']).ok);
assert.deepEqual(createProfile(p.data,()=>{}).data.loadout,['fire-inferno',null,'fire-devastation','fire-ball']);
const starter=createProfile(null,()=>{});starter.apply('createCharacter',[{element:'fire',name:'Teste'}]);
assert.equal(starter.data.skillRanks['fire-devastation'],undefined);assert.equal(starter.data.loadout[0],'fire-ball');
starter.data.level=25;starter.data.skillPoints=50;
assert(!starter.apply('learnElement',['wind']).ok);
assert(!starter.apply('learnElement',['lightning']).ok);
assert(starter.apply('learnElement',['water']).ok);
assert(starter.apply('learnElement',['wind']).ok);
assert(starter.apply('upgradeSkill',['fire-breath']).ok);
assert(starter.apply('upgradeSkill',['fire-ball']).ok);
assert(starter.apply('equipSkill',[2,'fire-ball']).ok);
assert(starter.apply('equipSkill',[1,'fire-breath']).ok);
assert.equal(starter.apply('resetSkills',[]).refunded,12);
assert.deepEqual(starter.data.skillRanks,{'fire-ball':1});
assert.deepEqual(starter.data.learnedElements,['fire']);
assert.deepEqual(starter.data.loadout,[null,null,'fire-ball',null]);
assert.equal(starter.data.skillPoints,50);
assert(!starter.apply('learnElement',['wind']).ok);
assert(starter.apply('learnElement',['earth']).ok);
const legacy=createProfile({...starter.data, level:11, skillPoints:40, learnedElements:['fire','water','wind'],
  purchasedSkillUnlocks:[], skillRanks:{'fire-ball':1,'fire-breath':1,'fire-mine':1,'water-wave':1,'wind-blade':1}},()=>{});
assert.equal(elementalCatalog.trainingRequirement(legacy.data,skills['wind-blade']),'');
assert.equal(legacy.apply('resetSkills',[]).refunded,10);
assert.deepEqual(legacy.data.skillRanks,{'fire-ball':1});
assert.equal(createProfile(legacy.data,()=>{}).apply('resetSkills',[]).refunded,0);
const suiton=createProfile(null,()=>{});suiton.apply('createCharacter',[{element:'water',name:'Água'}]);suiton.data.skillPoints=20;
suiton.data.level=25;
assert(!suiton.apply('learnElement',['earth']).ok);assert(!suiton.apply('learnElement',['lightning']).ok);
assert(suiton.apply('learnElement',['wind']).ok);assert(suiton.apply('learnElement',['fire']).ok);
assert.equal(suiton.apply('resetSkills',[]).refunded,10);assert.deepEqual(suiton.data.skillRanks,{'water-wave':1});
const progression=createProfile(null,()=>{});progression.apply('createCharacter',[{element:'fire',name:'Progressão'}]);
progression.data.skillPoints=100;
for(const [before,unlocked,id] of [[9,10,'water'],[24,25,'wind'],[49,50,'lightning'],[74,75,'earth']]){
  progression.data.level=before;
  assert.equal(progression.apply('learnElement',[id]).ok,false);
  assert.match(elementalCatalog.elementRequirement(progression.data,id),new RegExp(String(unlocked)));
  progression.data.level=unlocked;
  assert.equal(elementalCatalog.elementRequirement(progression.data,id),'');
  assert.equal(progression.apply('learnElement',[id]).ok,true);
}
for(const [i,a] of areas.entries())for(const road of a.parent?[true,false]:[false])for(let n=0;n<10;n++)for(const d of config.difficulties.keys()){
  const w=encounterPlan(i,road,n,d);assert.ok(w.length>=3&&w.length<=25&&w.every(v=>v>=3&&v<=15));
}
console.log('40 técnicas × níveis 1 e 5, custos, recargas, colisões, controle, hordas, migração e campanha: OK.');

