(() => {
  'use strict';
  const categories = ['Básico','Intermediário','Avançado','Ultimate'];
  // Parameters are in arena pixels and seconds. Mastery overrides apply only at rank five.
  function spell(id,name,mode,damage,chakraCost,cooldown,prep,description,params,mastery) {
    return {id,name,mode,damage,chakraCost:Math.ceil(chakraCost*1.2),cooldown,prep,description,radius:80,range:480,pulses:1,interval:.22,...params,mastery};
  }
  const elements = [
    {id:'fire', name:'Fogo', style:'Katon', icon:'🔥', color:'#ff874b', skills:[
      spell('fire-ball','Bola de Fogo','bolt',28,10,5,.23,'Explode no primeiro alvo e incendeia o grupo.',{speed:570,radius:18,splash:64,burn:3},{splash:102}),
      spell('fire-breath','Sopro Flamejante','cone',8,12,4,.18,'Canaliza um cone de fogo em cinco impactos e incendeia os alvos.',{radius:180,pulses:5,interval:.12},{radius:230}),
      spell('fire-burst','Rajada Incandescente','bolt',16,16,7,.28,'Três brasas explodem separadamente e incendeiam os alvos.',{speed:680,radius:12,splash:44,pulses:3,interval:.14},{splash:72}),
      spell('fire-mine','Mina Flamejante','mine',48,14,8,.34,'Arma uma mina no chão. Explode por proximidade.',{radius:108,trigger:50,duration:7,offset:85,burn:3},{trigger:80,radius:135}),
      spell('fire-circle','Círculo de Chamas','ring',16,22,10,.36,'Um anel acompanha o ninja e queima os inimigos próximos.',{radius:115,pulses:4,interval:.45,burn:3},{radius:155}),
      spell('fire-meteors','Chuva de Meteoros','meteor',22,28,12,.44,'Meteoros caem em pontos diferentes da região marcada e deixam queimadura.',{radius:80,range:400,pulses:4,interval:.28},{pulses:6,damage:18}),
      spell('fire-inferno','Dragão de Brasas','dragon',66,36,16,.57,'Um dragão perfura a linha inimiga e deixa queimadura.',{speed:520,radius:34,pierce:true,burn:3},{burn:5,radius:45}),
      spell('fire-devastation','Inferno Devastador','inferno',19,44,21,.68,'Explosões sucessivas mantêm uma região em chamas.',{radius:205,offset:170,pulses:5,interval:.54,burn:3},{pulses:7,damage:16}),
    ]},
    {id:'water',name:'Água',style:'Suiton',icon:'💧',color:'#72ceff',skills:[
      spell('water-wave','Onda d’Água','wave',23,9,5,.22,'Uma onda atravessa a frente e empurra o grupo.',{speed:500,radius:25,pierce:true,push:72},{push:115}),
      spell('water-orbs','Esferas Aquáticas','homing',10,12,5,.19,'Três esferas perseguem alvos próximos.',{speed:420,radius:13,pulses:3,interval:.13},{speed:570,range:680}),
      spell('water-jet','Jato Cortante','bolt',45,17,7,.25,'Jato veloz de alvo único. Causa 25% extra contra chefes.',{speed:950,radius:10,bossBonus:1.25},{bossBonus:1.45}),
      spell('water-whirl','Redemoinho Aquático','vortex',8,18,8,.33,'Uma corrente fixa atrai e desacelera inimigos.',{radius:150,offset:130,pulses:4,interval:.35,pull:34,slow:1.5},{slow:2.4}),
      spell('water-prison','Prisão d’Água','bubble',26,24,10,.38,'Congela os inimigos dentro de bolhas.',{radius:120,offset:115,bind:1.6},{bind:2.2}),
      spell('water-geyser','Gêiser Aquático','geyser',22,27,11,.41,'Erupções sob os alvos lançam criaturas comuns ao ar.',{radius:65,pulses:3,interval:.35,lift:.65},{radius:90,lift:.85}),
      spell('water-dragon','Dragão das Marés','dragon',37,37,16,.56,'Dragões consecutivos atravessam o grupo e aplicam lentidão.',{speed:620,radius:30,pierce:true,pulses:2,interval:.32,slow:1.8},{pulses:3,damage:30}),
      spell('water-tsunami','Tsunami','tsunami',18,43,20,.65,'Uma grande onda arrasta inimigos ao longo da arena.',{radius:110,speed:470,pulses:9,interval:.25,push:100},{radius:153,push:125}),
    ]},
    {id:'wind',name:'Vento',style:'Fūton',icon:'🌪',color:'#9fe2a4',skills:[
      spell('wind-blade','Lâmina de Vento','bolt',22,8,3,.15,'Corte rápido e estreito que atravessa alvos alinhados.',{radius:11,speed:880,pierce:true},{radius:20,speed:1050}),
      spell('wind-disc','Corte Giratório','return',16,11,5,.2,'Uma lâmina retorna ao ninja e acerta uma vez por trajeto.',{radius:22,speed:660,range:310,pierce:true},{range:435}),
      spell('wind-gust','Palma Vendaval','gust',30,14,6,.25,'Repulsão concentrada à frente do ninja.',{radius:92,offset:95,push:115},{push:175}),
      spell('wind-vortex','Vórtice de Vento','vortex',6,18,8,.31,'Agrupa inimigos com cinco puxões e aplica um genjutsu que interrompe seus ataques.',{radius:178,offset:150,illusion:1.2,pull:54,pulses:5,interval:.18},{radius:215,pull:72}),
      spell('wind-shears','Cortes Gêmeos','bolt',24,23,9,.36,'Dois cortes perfurantes consecutivos.',{speed:780,radius:15,pierce:true,pulses:2,interval:.18},{pulses:3,damage:20}),
      spell('wind-tornado','Tornado Errante','tornado',13,26,11,.4,'Tornado móvel que agrupa e golpeia inimigos no caminho.',{radius:96,speed:235,pulses:7,interval:.29,pull:28,lift:.27},{pulses:10,damage:11}),
      spell('wind-cyclone','Olho do Ciclone','vortex',19,35,15,.52,'Um ciclone amplo puxa o grupo para seu centro.',{radius:205,offset:105,pull:58,pulses:5,interval:.29},{radius:254,pull:76}),
      spell('wind-storm','Tempestade de Lâminas','blades',18,41,19,.59,'Uma tempestade fixa atinge repetidamente uma grande região.',{radius:235,offset:180,pulses:6,interval:.26},{pulses:8,damage:15}),
    ]},
    {id:'lightning',name:'Raio',style:'Raiton',icon:'⚡',color:'#c693ff',skills:[
      spell('lightning-spark','Centelha Rápida','chain',23,9,4,.15,'A descarga salta duas vezes, perdendo dano a cada salto.',{range:300,radius:125,jumps:2,falloff:.68},{jumps:3}),
      spell('lightning-dash','Investida Relâmpago','dash',27,12,5,.17,'O ninja atravessa os alvos em uma investida.',{range:215,radius:32},{range:315}),
      spell('lightning-spear','Lança Elétrica','bolt',40,16,6,.25,'Uma lança extremamente rápida perfura inimigos em linha.',{speed:1150,radius:13,pierce:true},{speed:1450,radius:21}),
      spell('lightning-sky','Raio Celestial','sky',45,18,8,.3,'Raio vertical concentrado com descarga nos vizinhos.',{range:540,radius:64,splash:64,bossBonus:1.18},{bossBonus:1.35,splash:90}),
      spell('lightning-field','Campo Estático','field',13,24,10,.37,'Descargas ao redor do ninja paralisam temporariamente.',{radius:136,pulses:3,interval:.38,stun:.4},{radius:168,stun:.55}),
      spell('lightning-chain','Corrente Elétrica','chain',33,27,11,.35,'A corrente percorre alvos distintos até seis vezes após o primeiro.',{range:455,radius:165,jumps:6,falloff:.84,stun:.2},{jumps:9,falloff:.86}),
      spell('lightning-storm','Tempestade Violeta','bolt',27,35,16,.5,'Três grandes descargas perfurantes em sequência.',{speed:970,radius:23,pierce:true,pulses:3,interval:.18,stun:.25},{radius:36,stun:.4}),
      spell('lightning-judgment','Julgamento Celestial','judgment',24,45,21,.6,'Amaldiçoa os alvos, que recebem 20% mais dano nos próximos três segundos, e termina com uma descarga ampla.',{curse:3,range:530,radius:58,pulses:5,interval:.31},{radius:83,pulses:6,damage:22}),
    ]},
    {id:'earth',name:'Terra',style:'Doton',icon:'⛰',color:'#dfaa74',skills:[
      spell('earth-spike','Espinho de Pedra','spikes',28,10,5,.25,'Espinhos emergem sob inimigos na faixa à frente.',{radius:83,offset:96,stagger:.25},{radius:111}),
      spell('earth-fist','Punho Rochoso','fist',36,11,5,.24,'Golpe curto de pedra com alto impacto e repulsão.',{radius:56,offset:62,push:88},{push:125,bossBonus:1.2}),
      spell('earth-boulder','Rocha Rolante','boulder',39,17,8,.34,'Uma rocha pesada atravessa e empurra os inimigos.',{speed:350,radius:30,pierce:true,push:84},{radius:44,push:115}),
      spell('earth-wall','Muralha de Pedra','wall',24,20,8,.35,'Bloqueia projéteis e criaturas comuns. Desmorona em área.',{offset:92,radius:96,duration:3.4},{duration:4.6,radius:135}),
      spell('earth-quake','Tremor do Solo','quake',42,25,11,.44,'Abala o solo ao redor do ninja e desequilibra inimigos.',{radius:165,stagger:.7},{radius:215}),
      spell('earth-golem','Golem de Pedra','golem',18,30,12,.45,'Caminha até o alvo, golpeia e intercepta projéteis.',{radius:80,speed:165,pulses:5,interval:.72,durability:3},{pulses:7,durability:5,damage:16}),
      spell('earth-mountain','Ascensão da Montanha','mountain',74,38,17,.66,'Erupção frontal que protege o ninja contra dano recebido.',{radius:168,offset:125,shield:3,stagger:.48},{shield:5}),
      spell('earth-collapse','Colapso Continental','fissure',32,44,22,.7,'Fissuras avançam pelo chão em erupções sucessivas.',{radius:115,speed:310,pulses:7,interval:.29,stagger:.2},{pulses:9,radius:135,damage:28}),
    ]},
  ];
  const circuit=elements.map(e=>e.id);
  const byElement=Object.fromEntries(elements.map(e=>[e.id,e]));
  const elementUnlockLevels=Object.freeze([0,10,25,50,75]);
  const skills={};
  for(const e of elements) e.skills.forEach((s,i)=>{
    if(e.id==='fire' && !s.burn)s.burn=3;
    const tier=1+Math.floor(i/2);
    Object.assign(s,{element:e.id,color:e.color,tier,level:[1,3,6,9,13,17,22,28][i],
      prerequisite:i ? e.skills[Math.max(0,i-2)].id : null,
      prepare:['wind','lightning'].includes(e.id)?'channel':'seals',pose:({earth:'summon',fire:'fire',water:'water'})[e.id]||'hand',
      sound:({earth:'summon',wind:'dodge',lightning:'chakra'})[e.id]||e.id});
    skills[s.id]=s;
  });
  const physical = [
    {id:'tai-quick-punch',name:'Punho Rápido',symbol:'拳',level:1,mode:'fist',damage:22,chakraCost:5,cooldown:2.5,prep:.09,radius:60,offset:48,description:'Um soco frontal rápido que interrompe o avanço de inimigos comuns.'},
    {id:'tai-rising-kick',name:'Chute Ascendente',symbol:'脚',level:3,mode:'fist',damage:31,chakraCost:7,cooldown:4,prep:.15,radius:76,offset:64,lift:.5,description:'Chute frontal que lança inimigos comuns para cima.'},
    {id:'tai-sweep',name:'Rasteira Circular',symbol:'旋',level:6,mode:'ring',damage:25,chakraCost:8,cooldown:5,prep:.18,radius:104,stagger:.45,visualShape:'fist',description:'Varre os inimigos próximos e os desequilibra.'},
    {id:'tai-rush',name:'Investida Relâmpago',symbol:'疾',level:10,mode:'dash',damage:37,chakraCost:10,cooldown:6,prep:.12,radius:52,range:320,pulses:1,description:'Avança através da linha inimiga e acerta os alvos no caminho.'},
    {id:'tai-heavy-fist',name:'Punho Demolidor',symbol:'破',level:15,mode:'fist',damage:48,chakraCost:12,cooldown:7,prep:.27,radius:88,offset:68,push:92,description:'Golpe pesado frontal com forte repulsão.'},
    {id:'tai-aerial-combo',name:'Combo Aéreo',symbol:'昇',level:20,mode:'fist',damage:19,chakraCost:14,cooldown:8,prep:.18,radius:90,offset:65,pulses:3,interval:.16,lift:.35,description:'Três golpes consecutivos que mantêm o alvo suspenso.'},
    {id:'tai-cyclone-kick',name:'Furacão de Chutes',symbol:'風',level:30,mode:'ring',damage:15,chakraCost:18,cooldown:10,prep:.22,radius:125,pulses:5,interval:.13,visualShape:'vortex',description:'Cinco chutes giratórios atingem os inimigos ao redor.'},
    {id:'tai-shadow-step',name:'Passo das Sombras',symbol:'瞬',level:40,mode:'dash',damage:54,chakraCost:20,cooldown:11,prep:.10,radius:65,range:430,pulses:1,stagger:.5,description:'Atravessa rapidamente os inimigos e os desequilibra.'},
    {id:'tai-primary-lotus',name:'Lótus Primária',symbol:'蓮',level:55,mode:'fist',damage:78,chakraCost:27,cooldown:15,prep:.34,radius:115,offset:78,lift:.8,description:'Sequência concentrada que lança o alvo e causa alto dano.'},
    {id:'tai-hidden-lotus',name:'Lótus Oculta',symbol:'極',level:75,mode:'ring',damage:32,chakraCost:38,cooldown:22,prep:.42,radius:165,pulses:4,interval:.18,stagger:.7,visualShape:'vortex',description:'Finalização em quatro impactos contra todos os alvos próximos.'},
  ];
  const gateNames=['Abertura','Cura','Vida','Dor','Limite','Visão','Maravilha','Morte'];
  const gateLevels=[5,10,20,30,45,60,75,100];
  const gates=gateNames.map((name,i)=>({id:`tai-gate-${i+1}`,name:`${i+1}º Portão: ${name}`,symbol:String(i+1),element:'taijutsu',gate:i+1,
    color:'#ec8273',tier:Math.min(4,1+Math.floor(i/2)),level:gateLevels[i],mode:'gate',damage:0,chakraCost:0,
    cooldown:26+i*5,prep:.18,duration:12-i*.45,physicalBonus:+(.08+i*.08).toFixed(2),speedBonus:+(.03+i*.04).toFixed(2),
    healthDrain:+(.005*(i+1)).toFixed(3),
    description:`Abre o ${i+1}º portão por ${+(12-i*.45).toFixed(1)} s: aumenta dano físico e velocidade, mas consome ${+(.5*(i+1)).toFixed(1)}% da vida máxima por segundo. Substitui qualquer portão já aberto.`,
    prerequisite:i?`tai-gate-${i}`:null,prepare:'hand',pose:'hand',sound:'chakra'}));
  physical.forEach((s,i)=>Object.assign(s,{element:'taijutsu',color:'#dfba76',tier:Math.min(4,1+Math.floor(i/3)),
    prerequisite:i ? physical[Math.max(0,i-2)].id : null,prepare:'hand',pose:i%3===1?'kick':'combo',sound:i%3===1?'kick':'swing',
    range:s.range||190,pulses:s.pulses||1,interval:s.interval||.18,mastery:{damage:Math.round(s.damage*1.15)}}));
  const taijutsu={id:'taijutsu',name:'Taijutsu',style:'Taijutsu',color:'#dfba76',skills:[...physical,...gates]};
  byElement.taijutsu=taijutsu;
  for(const skill of taijutsu.skills) skills[skill.id]=skill;
  const cache=new Map();
  function ranked(id,rank=1) {
    if(!skills[id]) return null;
    const key=id+':'+rank;
    if(cache.has(key)) return cache.get(key);
    const s={...skills[id]};
    if(rank>=2){
      const ranged = (s.mode==='bolt' && !s.pierce) || ['homing','chain','dash','return','sky','judgment'].includes(s.mode);
      if(ranged)s.range=Math.round(s.range*1.15);
      else s.radius=Math.round(s.radius*1.16);
    }
    if(rank>=3)s.chakraCost-=Math.max(1,Math.round(s.chakraCost*(['wall','vortex'].includes(s.mode) ? .18 : .12)));
    if(rank>=4)s.cooldown=+(s.cooldown*(s.tier===4 ? .9 : .86)).toFixed(1);
    if(rank===5)Object.assign(s,s.mastery);
    cache.set(key,s);return s;
  }
  function adjacent(id){const i=circuit.indexOf(id);return i<0?[]:[circuit[(i+4)%5],circuit[(i+1)%5]];}
  // Walk learned neighbors from the initial element, exposing one new ring edge at a time.
  function reachableElements(state) {
    const reachable = new Set();
    if (!byElement[state.baseElement]) return reachable;
    const queue = [state.baseElement];
    reachable.add(state.baseElement);
    for (const id of queue) {
      if (!state.learnedElements.includes(id)) continue;
      for (const neighbor of adjacent(id)) {
        if (reachable.has(neighbor)) continue;
        reachable.add(neighbor);
        queue.push(neighbor);
      }
    }
    return reachable;
  }
  function elementRequirement(state,id) {
    if(state.baseElement==='taijutsu')return 'Ninjas de Taijutsu não aprendem jutsus elementais.';
    if (!byElement[id] || state.learnedElements.includes(id)) return 'Elemento indisponível.';
    if (!reachableElements(state).has(id)) return 'Aprenda primeiro um elemento vizinho na roda.';
    const requiredLevel=elementUnlockLevels[state.learnedElements.length] ?? Infinity;
    return state.level < requiredLevel ? 'Requer ninja nível '+requiredLevel+' para aprender outro elemento.' : '';
  }
  function trainingRequirement(state, skill) {
    if(skill.element==='taijutsu'){
      if(state.level<skill.level)return 'Requer ninja nível '+skill.level+'.';
      if(skill.prerequisite&&!state.skillRanks[skill.prerequisite])return 'Aprenda '+skills[skill.prerequisite].name+' primeiro.';
      return '';
    }
    if (!state.learnedElements.includes(skill.element)) return elementRequirement(state,skill.element) || 'Aprenda '+byElement[skill.element].style+'.';
    if (state.skillRanks[skill.id]) return '';
    if (skill.prerequisite && !state.skillRanks[skill.prerequisite]) return 'Aprenda '+skills[skill.prerequisite].name+' primeiro.';
    return state.level < skill.level ? 'Requer ninja nível '+skill.level+'.' : '';
  }
  const catalog={elements,byElement,skills,ranked,categories,circuit,adjacent,reachableElements,elementRequirement,elementUnlockLevels,trainingRequirement,taijutsu,physical,gates,pointsPerLevel:5,elementCost:5,rankCap:5};
  if(typeof module==='object')module.exports=catalog;else window.ShinobiElements=catalog;
})();
