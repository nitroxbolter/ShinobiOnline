'use strict';
const {randomUUID}=require('node:crypto');
const {createProfile}=require('./profile');
const items=require('../public/js/catalogos/item-database');
const elements=require('../public/js/catalogos/elements');
const slots=['weapon','helmet','armor','gloves','pants','boots','back','accessory','scroll'];
const weights={attack:3,defense:2,maxHp:.12,speed:1000,critical:300,dodge:300,lifeSteal:500,chakraRegen:40};
const instance=(item,rarity,affix)=>({instanceId:randomUUID(),templateId:item.id,rarity,affix});
function presetGear(preset){return Object.fromEntries(slots.map(slot=>{
 const available=items.items.filter(item=>item.category===slot);
 const score=item=>Object.entries(items.resolve({templateId:item.id,rarity:'legendary'}).stats).reduce((sum,[key,n])=>sum+n*(weights[key]||1),0);
 available.sort(preset==='best'?(a,b)=>score(b)-score(a)||b.requiredLevel-a.requiredLevel:(a,b)=>a.requiredLevel-b.requiredLevel||items.qualities.indexOf(a.rarity)-items.qualities.indexOf(b.rarity)||a.price-b.price);
 return [slot,instance(available[0],preset==='best'?'legendary':'common',preset==='best'?(slot==='weapon'?'fang':slot==='accessory'?'focus':'guard'):null)];
}));}
function presetInventory(preset){
 return items.items.map(item=>instance(item,preset==='best'?'legendary':'common',preset==='best'?(item.category==='weapon'?'fang':item.category==='accessory'?'focus':'guard'):null));
}
function createTrainingProfile(original){
 const profile=createProfile(null,()=>{}),s=profile.data;
 const physicalOnly=original.baseElement==='taijutsu';
 for(const key of ['ninjaHair','ninjaHairColor','ninjaSkinTone','settings'])s[key]=structuredClone(original[key]);
 Object.assign(s,{training:true,trainingPreset:'basic',accountType:'developer',ninjaName:'Ninja de teste',level:100,coins:1000000,attributePoints:495,skillPoints:500,
 baseElement:original.baseElement||'fire',learnedElements:physicalOnly?[]:elements.elements.map(e=>e.id),skillRanks:Object.fromEntries(Object.keys(elements.skills).filter(id=>!physicalOnly||elements.skills[id].element==='taijutsu').map(id=>[id,elements.skills[id].gate?1:5])),
 loadout:physicalOnly?['tai-quick-punch','tai-rising-kick','tai-rush','tai-gate-1']:['fire-ball','water-wave','wind-blade','lightning-spark'],equipment:presetGear('basic'),inventory:presetInventory('basic'),revision:original.revision+1});
 return profile;
}
function configureTraining(profile,data){
 if(data.action==='save'){profile.data.revision++;return {ok:true};}
 if(data.action!=='preset'||!['basic','best'].includes(data.preset))return {ok:false,reason:'Conjunto inválido.'};
 const s=profile.data;s.equipment=presetGear(data.preset);
 s.inventory=presetInventory(data.preset);s.trainingPreset=data.preset;s.revision++;
 return {ok:true};
}
module.exports={createTrainingProfile,configureTraining,presetGear};
