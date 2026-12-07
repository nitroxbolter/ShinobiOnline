(() => {
  'use strict';
  const j = window.ShinobiJourney;
  const save = window.RPGSaveSystem;
  const el = id => document.getElementById('journey-'+id);
  const points = [[6,76],[15,64],[21,77],[29,62],[24,43],[33,31],[41,45],[50,58],[55,39],[62,25]];
  const checkpoints = ['Partida','Posto avançado','Estrada antiga','Travessia','Acampamento','Desfiladeiro','Posto de vigia','Fronteira','Última patrulha','Entrada'];
  let destination = null;
  let stage = 0;
  function current() {
    const state=save.get(), origin=state.selectedArea, difficulty=state.selectedDifficulty, place=j.areas[origin];
    const key=destination ? j.roadKey(destination) : j.localKey(place);
    return {state,origin,difficulty,place,key,done:j.progress(state,key,difficulty)};
  }
  function next() { stage=Math.min(9,current().done); }
  function routeNote(place,target,state) {
    if (j.progress(state,j.localKey(place),0)<10) return 'Vença '+place.boss+' no Fácil para abrir a rota.';
    if (!j.roadOpen(state,place,target)) return 'Conclua também os esconderijos de Orochimaru, da Akatsuki e de Pain no Fácil.';
    return 'Complete a travessia no Fácil para liberar o cartão do destino.';
  }
  function render() {
    const {state,place,difficulty,done,key,origin}=current();
    const chart=el('chart'), exits=destination?[]:j.areas.filter(a=>a.parent===place.id);
    const path=destination?points.map(([x,y])=>[x*1.4,y]):points;
    const exitY=i=> exits.length===1 ? 48 : 13+i*73/(exits.length-1);
    const canPlay=!!j.mission(state,origin,difficulty,key,stage);
    el('back').textContent=destination?'‹  '+place.name:'‹  Territórios';
    el('country').textContent=place.country+'  /  '+(destination?'Travessia':'Campanha');
    el('name').textContent=destination?'Rota · '+destination.name:place.name;
    el('tier').textContent=window.RPG_CONFIG.difficulties[difficulty].name+' · '+done+'/10';
    let lines='';
    function line([x,y],[u,v],active) {
      lines+='<path d="M '+x*10+' '+y*4+' Q '+((x+u)*5)+' '+y*4+' '+u*10+' '+v*4+'" class="'+(active?'cleared':'')+'"/>';
    }
    path.slice(1).forEach((p,i)=>line(path[i],p,i<done));
    exits.forEach((target,i)=>line(path[9],[82,exitY(i)],j.roadOpen(state,place,target)));
    chart.innerHTML='<svg viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>';
    path.forEach(([x,y],i)=>{
      const node=document.createElement('button');
      const available = !!j.mission(state,origin,difficulty,key,i);
      const status = !available ? 'locked' : i < done ? 'cleared' : 'available';
      node.type='button';node.className='atlas-node '+status+(i===stage?' selected':'')+(i===9?' final':'');
      node.style.left=x+'%';node.style.top=y+'%';node.textContent=i<done?'✓':String(i+1);
      node.title='Fase '+(i+1)+' · '+(destination?checkpoints[i]:place.labels[i]);
      node.setAttribute('aria-label',node.title+' · '+({locked:'bloqueada',cleared:'concluída',available:'disponível'})[status]);
      node.setAttribute('aria-pressed',String(i===stage));
      node.disabled=!available;
      node.onclick=()=>{stage=i;render();chart.querySelector('.selected').focus({preventScroll:true});};chart.append(node);
    });
    exits.forEach((target,i)=>{
      const b=document.createElement('button');b.type='button';b.className='atlas-exit';b.style.top=exitY(i)+'%';
      b.disabled=!j.roadOpen(state,place,target);
      b.title=b.disabled?routeNote(place,target,state):target.name;
      b.innerHTML='<small>'+ (j.roadOpen(state,place,target)?'ROTA ABERTA':'ROTA BLOQUEADA')+'</small>'+target.name+' ›';
      b.onclick=()=>{destination=target;next();render();};chart.append(b);
    });
    const waves = j.encounterPlan(destination ? j.areas.indexOf(destination) : origin, !!destination, stage, difficulty);
    const totalEnemies = waves.reduce((total, size) => total + size, 0);
    el('number').textContent=(destination?'Travessia':'Missão local')+'  /  '+String(stage+1).padStart(2,'0')+' de 10 · '+waves.length+' estágios · '+totalEnemies+' inimigos';
    el('mission').textContent=destination?checkpoints[stage]+' · '+destination.name:place.labels[stage];
    const arrived=destination&&stage===9&&j.canEnterArea(state,j.areas.indexOf(destination))&&done===10;
    el('note').textContent=destination?routeNote(place,destination,state):stage===9?'Chefe · '+place.boss:(stage<done?'Fase concluída':'Chefe da região · '+place.boss);
    el('note').textContent += ' · '+(destination || place).tactic;
    el('fight').disabled=!canPlay;
    el('fight').textContent=arrived?'ABRIR DESTINO':stage<done?'REPETIR FASE':'JOGAR FASE';
  }
  el('back').onclick=()=>{if(destination){destination=null;next();render();}else window.RPG.openMenu('play');};
  window.JourneyMap={
    open(){destination=null;next();window.RPG.openMenu('journey');render();},
    resume(){next();window.RPG.openMenu('journey');render();},
    async play(start){
      const {state,key,origin,difficulty,done}=current();
      if(destination&&stage===9&&done===10&&j.canEnterArea(state,j.areas.indexOf(destination))){
        const i=j.areas.indexOf(destination);const res=await save.action('selectArea',i);
        if(!res.ok)return window.RPG.showMessage(res.reason);
        window.RPG.displayArea(i);this.open();return;
      }
      if(j.mission(state,origin,difficulty,key,stage))await start({origin,difficulty,key,stage});
    }
  };
})();
