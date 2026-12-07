(() => {
  'use strict';
  const places = typeof module === 'object' ? require('../../assets/estagios/templates') : window.ShinobiStageTemplates;
  const difficulties = [
    {name:'Fácil',    hp:1,   damage:1,    quantity:1,   eliteChance:0,   xp:1,   drop:1},
    {name:'Médio',    hp:1.3, damage:1.25, quantity:1.1, eliteChance:.05, xp:1.3, drop:1.2},
    {name:'Difícil',  hp:1.7, damage:1.6,  quantity:1.2, eliteChance:.10, xp:1.7, drop:1.5},
    {name:'Hardcore', hp:2.2, damage:2,    quantity:1.3, eliteChance:.20, xp:2.2, drop:2},
  ];
  const tactics = {
    leaf:'Aprenda a distância dos golpes e o intervalo entre ataques.',
    sand:'Derrote o marionetista para enfraquecer as marionetes. Seus dardos causam veneno.',
    rain:'Os atiradores lançam projéteis e recuam para manter distância.',
    mist:'Espadachins se ocultam na névoa e reaparecem antes do golpe.',
    stone:'A armadura reduz o dano físico. Jutsus atravessam a defesa.',
    oto:'Pulsos sonoros paralisam por um breve intervalo.',
    sound:'Experimentos paralisam ao acertar e aceleram quando feridos.',
    akatsuki:'Patrulhas de especialistas combinam investidas e ataques de cobertura.',
    pain:'Os guardas alternam projéteis e pulsos de área.',
    cloud:'Ninjas velozes disparam raios que interrompem seu movimento.',
    war:'Hordas de Zetsus avançam juntas em surtos de velocidade.',
    tree:'Cada acerto inimigo drena chakra.',
    dimension:'Portais anunciam onde o inimigo vai surgir. Afaste-se da fenda antes do impacto.',
    bridge:'Duelistas encurtam a distância com investidas.',
    grass:'Inimigos feridos recuperam vida enquanto estão longe.',
    waterfall:'Jatos de água de longo alcance guardam as passagens.',
    iron:'Samurais bloqueiam golpes físicos que chegam pela frente.',
    steam:'Os guardas liberam vapor escaldante ao redor de si.',
  };
  const areas = places.map(({id,country,name,parent,depth,terrain,boss,bossId,foes,labels}) => ({
    id,country,name,parent,depth,terrain,boss,tactic:tactics[id],labels,subtitle:country+' · '+boss,
    background:'assets/estagios/cenarios/'+id+'.jpg',groundRatio:.88,
    hp:75+depth*42,hpPerRoom:5+depth,bossHp:230+depth*108,minDamage:6+depth*2,
    bossDamage:14+depth*3,damageBonus:depth*2,
    rooms:Array.from({length:10},(_,i)=>i===9?[...foes,bossId]:[foes[i%3],foes[(i+1)%3]])
  }));
  const progress = (s,key,d) => s.stageClears?.[key+':'+d] || 0;
  const localKey = a => 'local/'+a.id;
  const roadKey = a => 'road/'+a.id;
  const canEnterArea = (s,i) => !!areas[i] && (!areas[i].parent || progress(s,roadKey(areas[i]),0)===10);
  const roadOpen = (s,from,to) => to?.parent===from.id && progress(s,localKey(from),0)===10 &&
    (to.id!=='war' || ['sound','akatsuki','pain'].every(id=>progress(s,'local/'+id,0)===10));
  function mission(s,areaIndex,d,key,stage) {
    const from=areas[areaIndex];
    if(!canEnterArea(s,areaIndex)||!Number.isInteger(stage)||stage<0||stage>=10||stage>progress(s,key,d)) return null;
    if(key===localKey(from)) return {areaIndex,key,stage,road:false};
    const dest=areas.find(a=>roadKey(a)===key);
    return roadOpen(s,from,dest) ? {areaIndex:areas.indexOf(dest),key,stage,road:true} : null;
  }
  // Along a branch, each ten-phase crossing sits between two ten-phase locations.
  function firstLocalPhase(area) {
    let offset = 0;
    while (area.parent) {
      area = areas.find(parent => parent.id === area.parent);
      offset += 20;
    }
    return offset;
  }
  const localOffsets = areas.map(firstLocalPhase);
  const lastPhase = Math.max(...localOffsets) + 9;
  function encounterPlan(areaIndex, road, phase, difficulty) {
    const distance = localOffsets[areaIndex] - (road ? 10 : 0) + phase;
    const progress = distance / lastPhase;
    const count = 3 + Math.floor(22 * progress ** .75);
    // Add at least one opponent per phase along a route, then steepen the curve near the finale.
    const firstTotal = 12;
    const finalTotal = 25 * 14;
    const growth = (finalTotal - firstTotal - lastPhase) * progress ** 1.6;
    const easyTotal = firstTotal + distance + Math.round(growth);
    const total = Math.min(count * 15, Math.round(easyTotal * difficulties[difficulty].quantity));
    const base = Math.floor(total / count);
    const extra = total % count;
    const waves = Array.from({length: count}, (_, i) => base + Number(i >= count - extra));
    // Move enemies from opening groups to closing groups without changing the phase total.
    for (let i = 0; i < Math.floor(count / 2); i++) {
      const end = count - 1 - i;
      const shift = Math.min(1, waves[i] - 3, 15 - waves[end]);
      waves[i] -= shift;
      waves[end] += shift;
    }
    return waves.sort((a, b) => a - b);
  }
  const journey={areas,difficulties,encounterPlan,progress,localKey,roadKey,roadOpen,mission,canEnterArea};
  if(typeof module==='object') module.exports=journey;
  else window.ShinobiJourney=journey;
})();
