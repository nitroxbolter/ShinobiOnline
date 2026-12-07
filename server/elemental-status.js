'use strict';

const effects = {
  burn: { name: 'Queimadura', description: 'Causa dano a cada segundo. Novos acertos renovam a duração.' },
  freeze: { name: 'Congelamento', description: 'Imobiliza o alvo e interrompe o ataque em andamento.' },
  slow: { name: 'Lentidão', description: 'Reduz a velocidade de caminhada em 45%.' },
  curse: { name: 'Maldição', description: 'O alvo recebe 20% mais dano nos próximos golpes.' },
  shock: { name: 'Eletrificação', description: 'Uma descarga interrompe o ataque e paralisa brevemente.' },
  illusion: { name: 'Genjutsu', description: 'Interrompe ataques e impede o uso de golpes e jutsus. O alvo ainda pode caminhar.' },
};
function skillEffects(skill) {
  const keys = { burn:'burn', bind:'freeze', slow:'slow', curse:'curse', stun:'shock', illusion:'illusion' };
  return Object.entries(keys).filter(([key]) => skill[key]).map(([, effect]) => effect);
}

function inflictOnPlayer(player, effect, clock, damage) {
  if (effect === 'burn') {
    if (!(player.burnUntil >= clock)) player.burnTick = clock + 1;
    player.burnUntil = clock + 3;
    player.burnDamage = Math.max(1, Math.round(damage * .15));
  } else if (effect === 'slow') player.slowUntil = clock + 2;
  else if (effect === 'curse') player.curseUntil = clock + 3;
  else if (['freeze', 'shock', 'illusion'].includes(effect)) {
    if (clock < player.resistStunUntil) return false;
    const duration = { freeze: .85, shock: .32, illusion: 1.2 }[effect];
    if (effect === 'illusion') player.illusionUntil = clock + duration;
    else player.stunnedUntil = clock + duration;
    player.resistStunUntil = clock + 3;
    player.comboSequence = player.ninjaAction = null;
    player.nextAttackAt = (clock + duration) * 1000;
  } else return false;
  return true;
}

const clampX=(x,width)=>Math.max(48,Math.min(width-42,x));
function applyStatus(e,s,clock,center,direction,width) {
  if(e.dead)return;
  if(s.burn){
    if(!e.burnSource || clock > e.burnUntil)e.burnTick=clock+1;
    e.burnUntil=clock+s.burn;
    e.burnSource=s.id;
  }
  if(s.slow)e.slowUntil=clock+s.slow*(e.elite ? .5 : 1);
  if(s.curse)e.curseUntil=clock+s.curse;
  if(s.illusion && clock >= (e.controlGuard||0)){
    const duration=e.elite ? .18 : s.illusion;
    e.illusionUntil=clock+duration;
    e.controlGuard=e.illusionUntil+(e.elite?2.8:.3);
    e.attackTime=0;
    e.attackWait=Math.max(e.attackWait,duration);
  }
  const hold=s.bind||s.stun||s.stagger||s.lift;
  if(hold && clock >= (e.controlGuard||0)){
    const duration=e.elite?Math.min(.18,hold*.2):hold;
    e.controlUntil=clock+duration;e.controlGuard=e.controlUntil+(e.elite?2.8:.3);
    e.control=s.bind?'bubble':s.lift?'lift':s.stun?'spark':'stagger';
    e.controlDuration=duration;e.attackTime=0;e.attackWait=Math.max(e.attackWait,duration+.2);
  }
  if(e.elite || e.boss)return;
  if(s.pull)e.x+=Math.sign(center-e.x)*Math.min(Math.abs(center-e.x),s.pull);
  if(s.push)e.x+=direction*s.push;
  e.x=clampX(e.x,width);
}
module.exports={applyStatus,clampX,effects,skillEffects,inflictOnPlayer};

